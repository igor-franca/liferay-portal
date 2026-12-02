/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import {SidePanel} from '@clayui/core';
import ClayLabel from '@clayui/label';
import ClayModal, {useModal} from '@clayui/modal';
import {stringUtils} from '@liferay/object-js-components-web';
import {Highlight, OrderableTable} from 'frontend-js-components-web';
import {sub} from 'frontend-js-web';
import React, {useRef, useState} from 'react';

import {
	getMovedOrderItem,
	getOrderItems,
	moveOrderItem,
} from '../../utils/arrangeOrder';
import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

import type {OrderItem} from '../../utils/arrangeOrder';

type Row = OrderItem & {label: string; moved?: boolean; typeLabel: string};

interface ArrangeOrderPanelProps {
	objectDefinition: ObjectDefinition;
	onClose: () => void;
	onSave: (keys: string[]) => Promise<void>;
}

function getHierarchy({item, type}: Row) {
	if (type === 'objectRelationship') {
		return item.reverse ? 'child' : 'parent';
	}

	return item.businessType === 'Relationship' ? 'child' : null;
}

function getSourceLabel({item}: Row) {
	return item.system
		? Liferay.Language.get('system')
		: Liferay.Language.get('custom');
}

function SourceCell({item: row}: {item: Row}) {
	return (
		<span className="lfr-object__arrange-order-labels">
			<ClayLabel displayType={row.item.system ? 'info' : 'warning'}>
				{getSourceLabel(row)}
			</ClayLabel>

			{row.moved && (
				<ClayLabel displayType="secondary">
					{Liferay.Language.get('moved')}
				</ClayLabel>
			)}
		</span>
	);
}

function TypeCell({item: row, query}: {item: Row; query: string}) {
	const hierarchy = getHierarchy(row);

	return (
		<span className="lfr-object__arrange-order-labels">
			<Highlight query={query} text={row.typeLabel} />

			{hierarchy && (
				<ClayLabel
					displayType={hierarchy === 'child' ? 'info' : 'success'}
				>
					{hierarchy === 'child'
						? Liferay.Language.get('child')
						: Liferay.Language.get('parent')}
				</ClayLabel>
			)}
		</span>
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
	const [showDiscardModal, setShowDiscardModal] = useState(false);

	const {observer, onClose: closeDiscardModal} = useModal({
		onClose: () => setShowDiscardModal(false),
	});

	const changed = rows.some(
		(row, index) => row.key !== initialRows[index].key
	);
	const movedCount = rows.filter(({moved}) => moved).length;

	const isFirst = ({item}: {item: Row}) => item === rows[0];
	const isLast = ({item}: {item: Row}) => item === rows[rows.length - 1];

	const updateRows = (newRows: Row[], movedRow: Row) =>
		setRows(
			newRows.map((row) =>
				row === movedRow ? {...row, moved: true} : row
			)
		);

	const move = (row: Row, toIndex: number) =>
		updateRows(moveOrderItem(rows, rows.indexOf(row), toIndex), row);

	const requestClose = () => {
		if (changed) {
			setShowDiscardModal(true);
		}
		else {
			onClose();
		}
	};

	return (
		<div ref={containerRef}>
			<SidePanel
				backdrop
				className="lfr-object__arrange-order"
				containerRef={containerRef}
				onOpenChange={(open) => {
					if (!open) {
						requestClose();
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
								contentRenderer: {
									component: TypeCell,
									textMatch: ({typeLabel}) => typeLabel,
								},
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
						onOrderChange={({items}) =>
							updateRows(items, getMovedOrderItem(rows, items))
						}
					/>
				</SidePanel.Body>

				<SidePanel.Footer className="lfr-object__arrange-order-footer">
					<ClayButton.Group spaced>
						<ClayButton
							displayType="secondary"
							onClick={requestClose}
						>
							{Liferay.Language.get('cancel')}
						</ClayButton>

						<ClayButton
							disabled={!changed || saving}
							onClick={async () => {
								setSaving(true);

								await onSave(rows.map(({key}) => key));

								setSaving(false);
							}}
						>
							{Liferay.Language.get('save')}
						</ClayButton>
					</ClayButton.Group>

					{!!movedCount && (
						<span className="lfr-object__arrange-order-count">
							{movedCount === 1
								? Liferay.Language.get('1-item-moved')
								: sub(
										Liferay.Language.get('x-items-moved'),
										movedCount
									)}
						</span>
					)}
				</SidePanel.Footer>
			</SidePanel>

			{showDiscardModal && (
				<ClayModal observer={observer} status="warning">
					<ClayModal.Header
						closeButtonAriaLabel={Liferay.Language.get('close')}
					>
						{Liferay.Language.get('discard-unsaved-changes')}
					</ClayModal.Header>

					<ClayModal.Body>
						{Liferay.Language.get(
							'if-you-close-the-panel,-the-new-order-is-lost'
						)}
					</ClayModal.Body>

					<ClayModal.Footer
						last={
							<ClayButton.Group spaced>
								<ClayButton
									displayType="secondary"
									onClick={closeDiscardModal}
								>
									{Liferay.Language.get('keep-editing')}
								</ClayButton>

								<ClayButton
									displayType="warning"
									onClick={onClose}
								>
									{Liferay.Language.get('discard')}
								</ClayButton>
							</ClayButton.Group>
						}
					/>
				</ClayModal>
			)}
		</div>
	);
}
