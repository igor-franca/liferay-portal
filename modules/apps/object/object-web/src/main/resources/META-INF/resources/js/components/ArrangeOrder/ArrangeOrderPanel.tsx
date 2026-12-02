/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import {SidePanel} from '@clayui/core';
import ClayLabel from '@clayui/label';
import {stringUtils} from '@liferay/object-js-components-web';
import {OrderableTable} from 'frontend-js-components-web';
import {sub} from 'frontend-js-web';
import React, {useRef, useState} from 'react';

import {getOrderItems, moveOrderItem} from '../../utils/arrangeOrder';
import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

import type {OrderItem} from '../../utils/arrangeOrder';

type Row = OrderItem & {label: string; typeLabel: string};

interface ArrangeOrderPanelProps {
	objectDefinition: ObjectDefinition;
	onClose: () => void;
	onSave: (keys: string[]) => Promise<void>;
}

function getSourceLabel({item}: Row) {
	return item.system
		? Liferay.Language.get('system')
		: Liferay.Language.get('custom');
}

function SourceCell({item: row}: {item: Row}) {
	return (
		<ClayLabel displayType={row.item.system ? 'info' : 'warning'}>
			{getSourceLabel(row)}
		</ClayLabel>
	);
}

export default function ArrangeOrderPanel({
	objectDefinition,
	onClose,
	onSave,
}: ArrangeOrderPanelProps) {
	const containerRef = useRef<HTMLDivElement>(null);

	const [initialRows] = useState(() =>
		getOrderItems(objectDefinition).map(
			(orderItem): Row => ({
				...orderItem,
				label: stringUtils.getLocalizableLabel({
					fallbackLabel: orderItem.item.name,
					fallbackLanguageId: objectDefinition.defaultLanguageId,
					labels: orderItem.item.label,
				}),
				typeLabel:
					orderItem.type === 'objectField'
						? getObjectFieldBusinessTypeLabel(
								orderItem.item.businessType
							)
						: Liferay.Language.get('relationship'),
			})
		)
	);
	const [rows, setRows] = useState(initialRows);
	const [saving, setSaving] = useState(false);

	const isFirst = ({item}: {item: Row}) => item === rows[0];
	const isLast = ({item}: {item: Row}) => item === rows[rows.length - 1];

	const move = (row: Row, toIndex: number) =>
		setRows(moveOrderItem(rows, rows.indexOf(row), toIndex));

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

					<OrderableTable<Row>
						actions={[
							{
								isVisible: (row) => !isFirst(row),
								label: Liferay.Language.get('move-to-top'),
								onClick: ({item}) => move(item, 0),
							},
							{
								isVisible: (row) => !isFirst(row),
								label: Liferay.Language.get('move-up'),
								onClick: ({item}) =>
									move(item, rows.indexOf(item) - 1),
							},
							{
								isVisible: (row) => !isLast(row),
								label: Liferay.Language.get('move-down'),
								onClick: ({item}) =>
									move(item, rows.indexOf(item) + 1),
							},
							{
								isVisible: (row) => !isLast(row),
								label: Liferay.Language.get('move-to-bottom'),
								onClick: ({item}) =>
									move(item, rows.length - 1),
							},
						]}
						fields={[
							{
								headingTitle: true,
								label: Liferay.Language.get('name'),
								name: 'label',
							},
							{
								label: Liferay.Language.get('type'),
								name: 'typeLabel',
							},
							{
								contentRenderer: {
									component: SourceCell,
									textMatch: getSourceLabel,
								},
								label: Liferay.Language.get('source'),
								name: 'source',
							},
						]}
						getItemId={({key}) => key}
						items={rows}
						noItemsDescription={Liferay.Language.get(
							'sorry,-no-results-were-found'
						)}
						noItemsTitle={Liferay.Language.get('no-results-found')}
						onOrderChange={({items}) => setRows(items)}
					/>
				</SidePanel.Body>

				<SidePanel.Footer>
					<ClayButton.Group spaced>
						<ClayButton displayType="secondary" onClick={onClose}>
							{Liferay.Language.get('cancel')}
						</ClayButton>

						<ClayButton
							disabled={
								saving ||
								rows.every((row, index) => row === initialRows[index])
							}
							onClick={async () => {
								setSaving(true);

								await onSave(rows.map(({key}) => key));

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
