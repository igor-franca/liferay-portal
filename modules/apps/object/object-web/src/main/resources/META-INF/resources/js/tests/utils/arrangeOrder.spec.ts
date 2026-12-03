/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fetchMock from 'fetch-mock';

import {
	getMovedOrderItem,
	getOrderItems,
	getPriorities,
	moveOrderItem,
	saveOrder,
} from '../../utils/arrangeOrder';

function field(id: number, priority: number) {
	return {id, name: `field${id}`, priority} as ObjectField;
}

function relationship(
	id: number,
	priority: number,
	{reverse = false, type = 'oneToMany'} = {}
) {
	return {
		id,
		name: `relationship${id}`,
		priority,
		reverse,
		type,
	} as ObjectRelationship;
}

describe('getMovedOrderItem', () => {
	const orderItems = getOrderItems({
		objectFields: [field(1, 1000), field(2, 2000), field(3, 3000)],
	});

	it('finds the item moved down', () => {
		expect(
			getMovedOrderItem(orderItems, moveOrderItem(orderItems, 0, 2))
		).toBe(orderItems[0]);
	});

	it('finds the item moved up', () => {
		expect(
			getMovedOrderItem(orderItems, moveOrderItem(orderItems, 2, 0))
		).toBe(orderItems[2]);
	});
});

describe('getOrderItems', () => {
	it('leaves out the child side of a one to many relationship', () => {
		expect(
			getOrderItems({
				objectFields: [field(1, 1000)],
				objectRelationships: [
					relationship(2, 2000, {reverse: true}),
					relationship(3, 3000, {reverse: true, type: 'manyToMany'}),
				],
			}).map(({key}) => key)
		).toEqual(['objectField#1', 'objectRelationship#3']);
	});

	it('sorts by priority, then by id', () => {
		expect(
			getOrderItems({
				objectFields: [field(4, 2000), field(3, 1000)],
				objectRelationships: [relationship(1, 1000)],
			}).map(({key}) => key)
		).toEqual(['objectRelationship#1', 'objectField#3', 'objectField#4']);
	});
});

describe('getPriorities', () => {
	it('changes nothing when the order did not change', () => {
		expect(
			getPriorities(
				getOrderItems({objectFields: [field(1, 1000), field(2, 2000)]})
			).size
		).toBe(0);
	});

	it('gives the stored priorities to the items in their new order', () => {
		const orderItems = getOrderItems({
			objectFields: [field(1, 1000), field(2, 2000), field(3, 3000)],
			objectRelationships: [relationship(1, 4000)],
		});

		expect(getPriorities(moveOrderItem(orderItems, 3, 1))).toEqual(
			new Map([
				['objectField#2', 3000],
				['objectField#3', 4000],
				['objectRelationship#1', 2000],
			])
		);
	});

	it('separates the items that have the same priority', () => {
		const orderItems = getOrderItems({
			objectFields: [field(1, 1000), field(2, 1000), field(3, 1000)],
		});

		expect(getPriorities(moveOrderItem(orderItems, 0, 2))).toEqual(
			new Map([
				['objectField#1', 1002],
				['objectField#3', 1001],
			])
		);
	});
});

describe('saveOrder', () => {
	const objectDefinition = {
		id: 42,
		objectActions: [{externalReferenceCode: 'notify', name: 'notify'}],
		objectFields: [field(1, 1000), field(2, 2000)],
		objectRelationships: [relationship(1, 3000)],
		objectValidationRules: [{externalReferenceCode: 'rule', name: 'rule'}],
	};

	const url =
		'path:/o/object-admin/v1.0/object-definitions/by-external-reference-code/thread';

	afterEach(() => {
		fetchMock.hardReset();
	});

	beforeEach(() => {
		fetchMock.mockGlobal();
	});

	it('sends the object definition with the new priorities only', async () => {
		fetchMock.get(url, objectDefinition);
		fetchMock.put(url, 200, {name: 'put'});

		await saveOrder({
			keys: ['objectField#1', 'objectRelationship#1', 'objectField#2'],
			objectDefinitionExternalReferenceCode: 'thread',
		});

		expect(
			JSON.parse(
				fetchMock.callHistory.lastCall('put')?.options.body as string
			)
		).toEqual({
			...objectDefinition,
			objectFields: [field(1, 1000), field(2, 3000)],
			objectRelationships: [relationship(1, 2000)],
		});
	});

	it('stops when the fields changed since the order was loaded', async () => {
		fetchMock.get(url, {
			...objectDefinition,
			objectFields: [...objectDefinition.objectFields, field(3, 4000)],
		});
		fetchMock.put(url, 200, {name: 'put'});

		await expect(
			saveOrder({
				keys: [
					'objectField#1',
					'objectRelationship#1',
					'objectField#2',
				],
				objectDefinitionExternalReferenceCode: 'thread',
			})
		).rejects.toEqual({
			message:
				'the-fields-or-relationships-changed-since-you-opened-this-panel.-close-it-and-arrange-the-order-again',
		});

		expect(fetchMock.callHistory.called('put')).toBe(false);
	});

	it('throws the message of a failed save', async () => {
		fetchMock.get(url, objectDefinition);
		fetchMock.put(url, {body: {title: 'Something failed'}, status: 400});

		await expect(
			saveOrder({
				keys: [
					'objectField#1',
					'objectRelationship#1',
					'objectField#2',
				],
				objectDefinitionExternalReferenceCode: 'thread',
			})
		).rejects.toMatchObject({message: 'Something failed'});
	});
});
