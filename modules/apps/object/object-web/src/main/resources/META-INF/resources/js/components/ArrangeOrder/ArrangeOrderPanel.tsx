/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import {SidePanel} from '@clayui/core';
import {stringUtils} from '@liferay/object-js-components-web';
import {sub} from 'frontend-js-web';
import React, {useRef, useState} from 'react';

import {getOrderItems, moveOrderItem} from '../../utils/arrangeOrder';
import ArrangeOrderRow from './ArrangeOrderRow';

import type {OrderItem} from '../../utils/arrangeOrder';

interface ArrangeOrderPanelProps {
	objectDefinition: ObjectDefinition;
	onClose: () => void;
	onSave: (keys: string[]) => Promise<void>;
}

export default function ArrangeOrderPanel({
	objectDefinition,
	onClose,
	onSave,
}: ArrangeOrderPanelProps) {
	const containerRef = useRef<HTMLDivElement>(null);

	const [dragIndex, setDragIndex] = useState<number | null>(null);
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	const [movedKeys, setMovedKeys] = useState(new Set<string>());
	const [orderItems, setOrderItems] = useState(() =>
		getOrderItems(objectDefinition)
	);
	const [saving, setSaving] = useState(false);

	const getLabel = ({item}: OrderItem) =>
		stringUtils.getLocalizableLabel({
			fallbackLabel: item.name,
			fallbackLanguageId: objectDefinition.defaultLanguageId,
			labels: item.label,
		});

	const move = (fromIndex: number, toIndex: number) => {
		if (fromIndex === toIndex) {
			return;
		}

		setMovedKeys(new Set(movedKeys).add(orderItems[fromIndex].key));
		setOrderItems(moveOrderItem(orderItems, fromIndex, toIndex));
	};

	return (
		<div ref={containerRef}>
			<SidePanel
				backdrop
				className="lfr-object__arrange-order"
				containerRef={containerRef}
				onOpenChange={(open) => {
					if (!open) {
						onClose();
					}
				}}
				open
				panelWidth={760}
				position="fixed"
			>
				<SidePanel.Header
					messages={{closeAriaLabel: Liferay.Language.get('close')}}
				>
					<SidePanel.Title>
						{Liferay.Language.get('arrange-order')}
					</SidePanel.Title>
				</SidePanel.Header>

				<SidePanel.Body>
					<p>
						{sub(
							Liferay.Language.get(
								'set-the-order-of-the-fields-and-relationships-of-x'
							),
							stringUtils.getLocalizableLabel({
								fallbackLabel: objectDefinition.name,
								fallbackLanguageId:
									objectDefinition.defaultLanguageId,
								labels: objectDefinition.label,
							})
						)}
					</p>

					<table
						aria-label={Liferay.Language.get(
							'fields-and-relationships'
						)}
						className="table table-autofit table-list"
					>
						<thead>
							<tr>
								<th aria-label={Liferay.Language.get('move')} />

								<th>{Liferay.Language.get('name')}</th>

								<th>{Liferay.Language.get('type')}</th>

								<th>{Liferay.Language.get('source')}</th>
							</tr>
						</thead>

						<tbody>
							{orderItems.map((orderItem, index) => (
								<ArrangeOrderRow
									dropTarget={
										dragIndex !== null &&
										dropIndex === index &&
										dropIndex !== dragIndex
									}
									key={orderItem.key}
									label={getLabel(orderItem)}
									onDragEnd={() => {
										setDragIndex(null);
										setDropIndex(null);
									}}
									onDragOver={() => setDropIndex(index)}
									onDragStart={() => setDragIndex(index)}
									onDrop={() => {
										if (dragIndex !== null) {
											move(dragIndex, index);
										}

										setDragIndex(null);
										setDropIndex(null);
									}}
									orderItem={orderItem}
									position={index + 1}
									total={orderItems.length}
								/>
							))}
						</tbody>
					</table>
				</SidePanel.Body>

				<SidePanel.Footer>
					<ClayButton.Group spaced>
						<ClayButton displayType="secondary" onClick={onClose}>
							{Liferay.Language.get('cancel')}
						</ClayButton>

						<ClayButton
							disabled={!movedKeys.size || saving}
							onClick={async () => {
								setSaving(true);

								await onSave(orderItems.map(({key}) => key));

								setSaving(false);
							}}
						>
							{Liferay.Language.get('save')}
						</ClayButton>
					</ClayButton.Group>
				</SidePanel.Footer>
			</SidePanel>
		</div>
	);
}
