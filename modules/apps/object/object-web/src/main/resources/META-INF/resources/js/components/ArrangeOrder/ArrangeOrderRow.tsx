/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {ClayButtonWithIcon} from '@clayui/button';
import {ClayDropDownWithItems} from '@clayui/drop-down';
import ClayLabel from '@clayui/label';
import classNames from 'classnames';
import {sub} from 'frontend-js-web';
import React from 'react';

import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

import type {OrderItem} from '../../utils/arrangeOrder';

interface ArrangeOrderRowProps {
	draggable: boolean;
	dropTarget: boolean;
	grabbed: boolean;
	keyboardHelpId: string;
	label: string;
	moved: boolean;
	onDragEnd: () => void;
	onDragOver: () => void;
	onDragStart: () => void;
	onDrop: () => void;
	onKeyDown: (event: React.KeyboardEvent) => void;
	onMove: (toIndex: number) => void;
	orderItem: OrderItem;
	position: number;
	total: number;
}

function getHierarchy({item, type}: OrderItem) {
	if (type === 'objectRelationship') {
		return item.reverse ? 'child' : 'parent';
	}

	return item.businessType === 'Relationship' ? 'child' : null;
}

export default function ArrangeOrderRow({
	draggable,
	dropTarget,
	grabbed,
	keyboardHelpId,
	label,
	moved,
	onDragEnd,
	onDragOver,
	onDragStart,
	onDrop,
	onKeyDown,
	onMove,
	orderItem,
	position,
	total,
}: ArrangeOrderRowProps) {
	const {item, type} = orderItem;

	const hierarchy = getHierarchy(orderItem);

	return (
		<tr
			className={classNames({
				'lfr-object__arrange-order-row--drop-target': dropTarget,
				'lfr-object__arrange-order-row--grabbed': grabbed,
			})}
			draggable={draggable}
			onDragEnd={onDragEnd}
			onDragOver={(event) => {
				event.preventDefault();

				onDragOver();
			}}
			onDragStart={(event) => {
				event.dataTransfer.effectAllowed = 'move';
				event.dataTransfer.setData('text/plain', orderItem.key);

				onDragStart();
			}}
			onDrop={(event) => {
				event.preventDefault();

				onDrop();
			}}
		>
			<td className="lfr-object__arrange-order-handle">
				<ClayButtonWithIcon
					aria-describedby={keyboardHelpId}
					aria-label={sub(
						Liferay.Language.get('move-x,-position-x-of-x'),
						label,
						position,
						total
					)}
					aria-pressed={grabbed}
					borderless
					data-key={orderItem.key}
					disabled={!draggable}
					displayType="secondary"
					onKeyDown={onKeyDown}
					size="sm"
					symbol="drag"
					title={Liferay.Language.get(
						'drag,-or-press-space-and-use-the-arrow-keys'
					)}
				/>
			</td>

			<td className="table-cell-expand">
				<span className="table-title">{label}</span>
			</td>

			<td>
				<span className="lfr-object__arrange-order-labels">
					{type === 'objectField'
						? getObjectFieldBusinessTypeLabel(item.businessType)
						: Liferay.Language.get('relationship')}

					{hierarchy && (
						<ClayLabel
							displayType={
								hierarchy === 'child' ? 'info' : 'success'
							}
						>
							{hierarchy === 'child'
								? Liferay.Language.get('child')
								: Liferay.Language.get('parent')}
						</ClayLabel>
					)}
				</span>
			</td>

			<td>
				<span className="lfr-object__arrange-order-labels">
					<ClayLabel displayType={item.system ? 'info' : 'warning'}>
						{item.system
							? Liferay.Language.get('system')
							: Liferay.Language.get('custom')}
					</ClayLabel>

					{moved && (
						<ClayLabel displayType="secondary">
							{Liferay.Language.get('moved')}
						</ClayLabel>
					)}
				</span>
			</td>

			<td>
				<ClayDropDownWithItems
					items={[
						{
							disabled: position === 1,
							label: Liferay.Language.get('move-to-top'),
							onClick: () => onMove(0),
						},
						{
							disabled: position === 1,
							label: Liferay.Language.get('move-up'),
							onClick: () => onMove(position - 2),
						},
						{
							disabled: position === total,
							label: Liferay.Language.get('move-down'),
							onClick: () => onMove(position),
						},
						{
							disabled: position === total,
							label: Liferay.Language.get('move-to-bottom'),
							onClick: () => onMove(total - 1),
						},
					]}
					trigger={
						<ClayButtonWithIcon
							aria-label={sub(
								Liferay.Language.get('actions-for-x'),
								label
							)}
							borderless
							displayType="secondary"
							size="sm"
							symbol="ellipsis-v"
						/>
					}
				/>
			</td>
		</tr>
	);
}
