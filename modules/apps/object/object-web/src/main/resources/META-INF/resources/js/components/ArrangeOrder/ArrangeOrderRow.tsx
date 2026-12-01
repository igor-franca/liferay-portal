/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {ClayButtonWithIcon} from '@clayui/button';
import ClayLabel from '@clayui/label';
import classNames from 'classnames';
import {sub} from 'frontend-js-web';
import React from 'react';

import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

import type {OrderItem} from '../../utils/arrangeOrder';

interface ArrangeOrderRowProps {
	dropTarget: boolean;
	label: string;
	onDragEnd: () => void;
	onDragOver: () => void;
	onDragStart: () => void;
	onDrop: () => void;
	orderItem: OrderItem;
	position: number;
	total: number;
}

export default function ArrangeOrderRow({
	dropTarget,
	label,
	onDragEnd,
	onDragOver,
	onDragStart,
	onDrop,
	orderItem,
	position,
	total,
}: ArrangeOrderRowProps) {
	const {item, type} = orderItem;

	return (
		<tr
			className={classNames({
				'lfr-object__arrange-order-row--drop-target': dropTarget,
			})}
			draggable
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
					aria-label={sub(
						Liferay.Language.get('move-x,-position-x-of-x'),
						label,
						position,
						total
					)}
					borderless
					displayType="secondary"
					size="sm"
					symbol="drag"
				/>
			</td>

			<td className="table-cell-expand">
				<span className="table-title">{label}</span>
			</td>

			<td>
				{type === 'objectField'
					? getObjectFieldBusinessTypeLabel(item.businessType)
					: Liferay.Language.get('relationship')}
			</td>

			<td>
				<ClayLabel displayType={item.system ? 'info' : 'warning'}>
					{item.system
						? Liferay.Language.get('system')
						: Liferay.Language.get('custom')}
				</ClayLabel>
			</td>
		</tr>
	);
}
