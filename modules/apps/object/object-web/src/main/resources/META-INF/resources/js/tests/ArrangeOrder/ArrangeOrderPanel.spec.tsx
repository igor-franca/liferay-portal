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
		.getAllByRole('row', {hidden: true})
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

		const handle = within(messages).getByRole('button', {name: /^drag/});

		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.keyDown(handle, {key: 'ArrowUp'});
		fireEvent.keyDown(handle, {key: 'Enter'});

		expect(within(messages).getByText('moved')).toBeInTheDocument();
		expect(screen.getByText('1-item-moved')).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', {name: 'cancel'}));

		expect(onClose).not.toHaveBeenCalled();

		fireEvent.click(await screen.findByRole('button', {name: 'discard'}));

		expect(onClose).toHaveBeenCalled();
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
			within(messages).getByRole('button', {name: 'actions'})
		);

		expect(
			screen.queryByRole('menuitem', {name: 'move-down'})
		).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole('menuitem', {name: 'move-to-top'}));

		expect(getRowNames()).toEqual(['Messages', 'Title', 'Body']);
	});

	it('saves the order after moving a row', () => {
		const {onSave} = renderArrangeOrderPanel();

		const [, , , messages] = screen.getAllByRole('row');

		const handle = within(messages).getByRole('button', {name: /^drag/});

		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.keyDown(handle, {key: 'ArrowUp'});
		fireEvent.keyDown(handle, {key: 'ArrowUp'});
		fireEvent.keyDown(handle, {key: 'Enter'});

		expect(getRowNames()).toEqual(['Messages', 'Title', 'Body']);

		fireEvent.click(screen.getByRole('button', {name: 'save'}));

		expect(onSave).toHaveBeenCalledWith([
			'objectRelationship#3',
			'objectField#1',
			'objectField#2',
		]);
	});
});
