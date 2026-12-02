/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {API} from '@liferay/object-js-components-web';

export type OrderItem =
	| {item: ObjectField; key: string; type: 'objectField'}
	| {item: ObjectRelationship; key: string; type: 'objectRelationship'};

export function getMovedOrderItem<T extends OrderItem>(
	orderItems: T[],
	newOrderItems: T[]
) {
	const firstIndex = orderItems.findIndex(
		(orderItem, index) => orderItem !== newOrderItems[index]
	);

	let lastIndex = orderItems.length - 1;

	while (orderItems[lastIndex] === newOrderItems[lastIndex]) {
		lastIndex--;
	}

	return newOrderItems[firstIndex] === orderItems[lastIndex]
		? orderItems[lastIndex]
		: orderItems[firstIndex];
}

export function getOrderItems({
	objectFields = [],
	objectRelationships = [],
}: Partial<ObjectDefinition>): OrderItem[] {
	const orderItems: OrderItem[] = [
		...objectFields.map((objectField) => ({
			item: objectField,
			key: `objectField#${objectField.id}`,
			type: 'objectField' as const,
		})),
		...objectRelationships
			.filter(
				(objectRelationship) =>
					!objectRelationship.reverse ||
					objectRelationship.type === 'manyToMany'
			)
			.map((objectRelationship) => ({
				item: objectRelationship,
				key: `objectRelationship#${objectRelationship.id}`,
				type: 'objectRelationship' as const,
			})),
	];

	return orderItems.sort(
		(orderItem1, orderItem2) =>
			orderItem1.item.priority! - orderItem2.item.priority! ||
			orderItem1.item.id - orderItem2.item.id
	);
}

export function getPriorities(orderItems: OrderItem[]) {
	const priorities = new Map<string, number>();

	const sortedPriorities = orderItems
		.map(({item}) => item.priority!)
		.sort((priority1, priority2) => priority1 - priority2);

	let previousPriority = -Infinity;

	orderItems.forEach((orderItem, index) => {
		const priority = Math.max(
			sortedPriorities[index],
			previousPriority + 1
		);

		if (priority !== orderItem.item.priority) {
			priorities.set(orderItem.key, priority);
		}

		previousPriority = priority;
	});

	return priorities;
}

export function moveOrderItem<T extends OrderItem>(
	orderItems: T[],
	fromIndex: number,
	toIndex: number
) {
	const newOrderItems = [...orderItems];

	const [orderItem] = newOrderItems.splice(fromIndex, 1);

	newOrderItems.splice(toIndex, 0, orderItem);

	return newOrderItems;
}

export async function saveOrder({
	keys,
	objectDefinitionExternalReferenceCode,
}: {
	keys: string[];
	objectDefinitionExternalReferenceCode: string;
}) {
	const objectDefinition =
		await API.getObjectDefinitionByExternalReferenceCode(
			objectDefinitionExternalReferenceCode
		);

	const orderItems = new Map(
		getOrderItems(objectDefinition).map((orderItem) => [
			orderItem.key,
			orderItem,
		])
	);

	if (
		keys.length !== orderItems.size ||
		keys.some((key) => !orderItems.has(key))
	) {
		throw {
			message: Liferay.Language.get(
				'the-fields-or-relationships-changed-since-you-opened-this-panel.-close-it-and-arrange-the-order-again'
			),
		};
	}

	const priorities = getPriorities(keys.map((key) => orderItems.get(key)!));

	for (const [key, priority] of priorities) {
		orderItems.get(key)!.item.priority = priority;
	}

	await API.save({
		item: objectDefinition,
		method: 'PUT',
		url: `/o/object-admin/v1.0/object-definitions/by-external-reference-code/${objectDefinitionExternalReferenceCode}`,
	});
}
