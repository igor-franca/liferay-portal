/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {fireEvent, render, screen, within} from '@testing-library/react';
import React from 'react';

import '@testing-library/jest-dom';

import ArrangeOrderPanel from '../../components/ArrangeOrder/ArrangeOrderPanel';

const objectDefinition = {
	defaultLanguageId: 'en_US',
	label: {en_US: 'Thread'},
	name: 'Thread',
	objectFields: [
		{
			businessType: 'Text',
			id: 1,
			label: {en_US: 'Title'},
			name: 'title',
			priority: 1000,
		},
		{
			businessType: 'LongText',
			id: 2,
			label: {en_US: 'Body'},
			name: 'body',
			priority: 2000,
		},
	],
	objectRelationships: [
		{
			id: 3,
			label: {en_US: 'Messages'},
			name: 'messages',
			priority: 3000,
			reverse: false,
			type: 'oneToMany',
		},
	],
} as unknown as ObjectDefinition;

function getRowNames() {
	return screen
		.getAllByRole('row')
		.slice(1)
		.map((row) => (row as HTMLTableRowElement).cells[1].textContent);
}

function renderArrangeOrderPanel() {
	const onClose = jest.fn();
	const onSave = jest.fn(() => Promise.resolve());

	render(
		<ArrangeOrderPanel
			objectDefinition={objectDefinition}
			onClose={onClose}
			onSave={onSave}
		/>
	);

	return {onClose, onSave};
}

describe('ArrangeOrderPanel', () => {
	it('asks before discarding the moved rows', async () => {
		const {onClose} = renderArrangeOrderPanel();

		const [, , , messages] = screen.getAllByRole('row');

		fireEvent.click(
			within(messages).getByRole('button', {name: 'actions-for-x'})
		);
		fireEvent.click(screen.getByRole('menuitem', {name: 'move-up'}));

		expect(within(messages).getByText('moved')).toBeInTheDocument();
		expect(screen.getByText('1-item-moved')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', {name: 'cancel'}));

		expect(onClose).not.toHaveBeenCalled();

		fireEvent.click(await screen.findByRole('button', {name: 'discard'}));

		expect(onClose).toHaveBeenCalled();
	});

	it('cancels a keyboard move with Escape', () => {
		renderArrangeOrderPanel();

		const [, title] = screen.getAllByRole('row');

		const handle = within(title).getByRole('button', {
			name: 'move-x,-position-x-of-x',
		});

		fireEvent.keyDown(handle, {key: ' '});
		fireEvent.keyDown(handle, {key: 'ArrowDown'});
		fireEvent.keyDown(handle, {key: 'Escape'});

		expect(getRowNames()).toEqual(['Title', 'Body', 'Messages']);
		expect(screen.getByRole('button', {name: 'save'})).toBeDisabled();
	});

	it('labels relationships as parent or child', () => {
		render(
			<ArrangeOrderPanel
				objectDefinition={
					{
						...objectDefinition,
						objectFields: [
							{
								businessType: 'Relationship',
								id: 4,
								label: {en_US: 'Forum'},
								name: 'r_forumThreads_c_forumId',
								priority: 1000,
							},
						],
					} as unknown as ObjectDefinition
				}
				onClose={jest.fn()}
				onSave={jest.fn()}
			/>
		);

		const [, forum, messages] = screen.getAllByRole('row');

		expect(within(forum).getByText('child')).toBeInTheDocument();
		expect(within(messages).getByText('parent')).toBeInTheDocument();
	});

	it('lists the fields and relationships in their saved order', () => {
		renderArrangeOrderPanel();

		expect(getRowNames()).toEqual(['Title', 'Body', 'Messages']);
		expect(screen.getByRole('button', {name: 'save'})).toBeDisabled();
	});

	it('moves a row with the actions menu', () => {
		renderArrangeOrderPanel();

		const [, , , messages] = screen.getAllByRole('row');

		fireEvent.click(
			within(messages).getByRole('button', {name: 'actions-for-x'})
		);
		fireEvent.click(screen.getByRole('menuitem', {name: 'move-to-top'}));

		expect(getRowNames()).toEqual(['Messages', 'Title', 'Body']);
	});

	it('moves a row with the keyboard', () => {
		renderArrangeOrderPanel();

		const [, title] = screen.getAllByRole('row');

		const handle = within(title).getByRole('button', {
			name: 'move-x,-position-x-of-x',
		});

		fireEvent.keyDown(handle, {key: ' '});

		expect(handle).toHaveAttribute('aria-pressed', 'true');

		fireEvent.keyDown(handle, {key: 'End'});
		fireEvent.keyDown(handle, {key: ' '});

		expect(getRowNames()).toEqual(['Body', 'Messages', 'Title']);
		expect(handle).toHaveAttribute('aria-pressed', 'false');
	});

	it('saves the order after dragging a row', () => {
		const {onSave} = renderArrangeOrderPanel();

		const [, title, , messages] = screen.getAllByRole('row');

		fireEvent.dragStart(messages, {
			dataTransfer: {setData: jest.fn()},
		});
		fireEvent.dragOver(title);
		fireEvent.drop(title);

		expect(getRowNames()).toEqual(['Messages', 'Title', 'Body']);

		fireEvent.click(screen.getByRole('button', {name: 'save'}));

		expect(onSave).toHaveBeenCalledWith([
			'objectRelationship#3',
			'objectField#1',
			'objectField#2',
		]);
	});

	it('turns dragging off while searching', () => {
		renderArrangeOrderPanel();

		fireEvent.change(
			screen.getByRole('searchbox', {
				name: 'search-fields-and-relationships',
			}),
			{target: {value: 'mess'}}
		);

		expect(getRowNames()).toEqual(['Messages']);
		expect(
			screen.getByText(
				'dragging-is-off-while-searching.-use-the-actions-menu,-or-clear-the-search'
			)
		).toBeInTheDocument();
		expect(
			screen.getByRole('button', {name: 'move-x,-position-x-of-x'})
		).toBeDisabled();
	});
});
