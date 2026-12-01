/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAlert from '@clayui/alert';
import ClayButton from '@clayui/button';
import {SidePanel} from '@clayui/core';
import {ClayInput} from '@clayui/form';
import ClayModal, {useModal} from '@clayui/modal';
import {stringUtils} from '@liferay/object-js-components-web';
import {sub} from 'frontend-js-web';
import React, {useEffect, useRef, useState} from 'react';

import {getOrderItems, moveOrderItem} from '../../utils/arrangeOrder';
import ArrangeOrderRow from './ArrangeOrderRow';

import type {OrderItem} from '../../utils/arrangeOrder';

const KEYBOARD_HELP_ID = 'lfr-object__arrange-order-keyboard-help';

interface ArrangeOrderPanelProps {
	objectDefinition: ObjectDefinition;
	onClose: () => void;
	onSave: (keys: string[]) => Promise<void>;
}

interface Grab {
	key: string;
	movedKeys: Set<string>;
	orderItems: OrderItem[];
}

export default function ArrangeOrderPanel({
	objectDefinition,
	onClose,
	onSave,
}: ArrangeOrderPanelProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const focusKeyRef = useRef<string | null>(null);

	const [announcement, setAnnouncement] = useState('');
	const [dragIndex, setDragIndex] = useState<number | null>(null);
	const [dropIndex, setDropIndex] = useState<number | null>(null);
	const [grab, setGrab] = useState<Grab | null>(null);
	const [movedKeys, setMovedKeys] = useState(new Set<string>());
	const [orderItems, setOrderItems] = useState(() =>
		getOrderItems(objectDefinition)
	);
	const [query, setQuery] = useState('');
	const [saving, setSaving] = useState(false);
	const [showDiscardModal, setShowDiscardModal] = useState(false);

	const {observer, onClose: closeDiscardModal} = useModal({
		onClose: () => setShowDiscardModal(false),
	});

	useEffect(() => {
		if (focusKeyRef.current) {
			containerRef.current
				?.querySelector<HTMLButtonElement>(
					`[data-key="${focusKeyRef.current}"]`
				)
				?.focus();

			focusKeyRef.current = null;
		}
	}, [orderItems]);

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

		setAnnouncement(
			sub(
				Liferay.Language.get('x-moved-to-position-x-of-x'),
				getLabel(orderItems[fromIndex]),
				toIndex + 1,
				orderItems.length
			)
		);
	};

	const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
		const orderItem = orderItems[index];

		if (grab && grab.key !== orderItem.key) {
			return;
		}

		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();

			setAnnouncement(
				sub(
					grab
						? Liferay.Language.get('x-dropped-at-position-x-of-x')
						: Liferay.Language.get(
								'x-picked-up,-position-x-of-x.-use-the-arrow-keys-to-move-it,-space-to-drop-it,-or-escape-to-cancel'
							),
					getLabel(orderItem),
					index + 1,
					orderItems.length
				)
			);
			setGrab(grab ? null : {key: orderItem.key, movedKeys, orderItems});

			return;
		}

		if (!grab) {
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();

			focusKeyRef.current = orderItem.key;

			setAnnouncement(
				sub(
					Liferay.Language.get(
						'move-canceled.-x-is-back-at-position-x-of-x'
					),
					getLabel(orderItem),
					grab.orderItems.indexOf(orderItem) + 1,
					orderItems.length
				)
			);
			setGrab(null);
			setMovedKeys(grab.movedKeys);
			setOrderItems(grab.orderItems);

			return;
		}

		const toIndex = new Map([
			['ArrowDown', index + 1],
			['ArrowUp', index - 1],
			['End', orderItems.length - 1],
			['Home', 0],
		]).get(event.key);

		if (toIndex === undefined) {
			return;
		}

		event.preventDefault();

		if (toIndex >= 0 && toIndex < orderItems.length) {
			focusKeyRef.current = orderItem.key;

			move(index, toIndex);
		}
	};

	const requestClose = () => {
		if (movedKeys.size) {
			setShowDiscardModal(true);
		}
		else {
			onClose();
		}
	};

	const normalizedQuery = query.trim().toLowerCase();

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

					<p
						className="lfr-object__arrange-order-help"
						id={KEYBOARD_HELP_ID}
					>
						{Liferay.Language.get(
							'drag-a-row,-or-focus-its-handle,-press-space,-move-it-with-the-arrow-keys,-and-press-space-again-to-drop-it'
						)}
					</p>

					<ClayInput
						aria-label={Liferay.Language.get(
							'search-fields-and-relationships'
						)}
						onChange={(event) => setQuery(event.target.value)}
						placeholder={Liferay.Language.get('search')}
						type="search"
						value={query}
					/>

					{normalizedQuery && (
						<ClayAlert
							className="lfr-object__arrange-order-alert"
							displayType="warning"
						>
							{Liferay.Language.get(
								'dragging-is-off-while-searching.-use-the-actions-menu,-or-clear-the-search'
							)}
						</ClayAlert>
					)}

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

								<th
									aria-label={Liferay.Language.get('actions')}
								/>
							</tr>
						</thead>

						<tbody>
							{orderItems.map((orderItem, index) => {
								const label = getLabel(orderItem);

								if (
									normalizedQuery &&
									!label
										.toLowerCase()
										.includes(normalizedQuery) &&
									!orderItem.item.name
										.toLowerCase()
										.includes(normalizedQuery)
								) {
									return null;
								}

								return (
									<ArrangeOrderRow
										draggable={!normalizedQuery}
										dropTarget={
											dragIndex !== null &&
											dropIndex === index &&
											dropIndex !== dragIndex
										}
										grabbed={grab?.key === orderItem.key}
										key={orderItem.key}
										keyboardHelpId={KEYBOARD_HELP_ID}
										label={label}
										moved={movedKeys.has(orderItem.key)}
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
										onKeyDown={(event) =>
											handleKeyDown(event, index)
										}
										onMove={(toIndex) =>
											move(index, toIndex)
										}
										orderItem={orderItem}
										position={index + 1}
										total={orderItems.length}
									/>
								);
							})}
						</tbody>
					</table>

					<div
						aria-live="assertive"
						className="lfr-object__arrange-order-announcement"
					>
						{announcement}
					</div>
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

					{!!movedKeys.size && (
						<span className="lfr-object__arrange-order-count">
							{movedKeys.size === 1
								? Liferay.Language.get('1-item-moved')
								: sub(
										Liferay.Language.get('x-items-moved'),
										movedKeys.size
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
