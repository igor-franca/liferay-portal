/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import fetchMock from 'fetch-mock';
import {openToast} from 'frontend-js-components-web';
import React from 'react';

import '@testing-library/jest-dom';

import ArrangeOrder from '../../components/ArrangeOrder/ArrangeOrder';

jest.mock('frontend-js-components-web', () => ({
	...jest.requireActual('frontend-js-components-web'),
	openToast: jest.fn(),
}));

const objectDefinition = {
	defaultLanguageId: 'en_US',
	externalReferenceCode: 'thread',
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
	objectRelationships: [],
};

const url =
	'path:/o/object-admin/v1.0/object-definitions/by-external-reference-code/thread';

function getPutPriorities() {
	const {objectFields} = JSON.parse(
		fetchMock.callHistory.lastCall('put')?.options.body as string
	);

	return objectFields.map(({name, priority}: ObjectField) => [
		name,
		priority,
	]);
}

describe('ArrangeOrder', () => {
	afterEach(() => {
		fetchMock.hardReset();
	});

	beforeEach(() => {
		fetchMock.mockGlobal();
	});

	it('restores the previous order with Undo', async () => {
		fetchMock.get(url, objectDefinition);
		fetchMock.put(url, 200, {name: 'put'});

		render(
			<ArrangeOrder
				fdsId="objectFields"
				objectDefinitionExternalReferenceCode="thread"
			/>
		);

		fireEvent.click(screen.getByRole('button', {name: 'arrange-order'}));

		const [, , body] = await screen.findAllByRole('row');

		const handle = within(body).getByRole('button', {name: /^drag/});

		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.keyDown(handle, {key: 'ArrowUp'});
		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.click(screen.getByRole('button', {name: 'save'}));

		await waitFor(() => expect(openToast).toHaveBeenCalled());

		expect(getPutPriorities()).toEqual([
			['title', 2000],
			['body', 1000],
		]);
		expect(screen.queryByRole('row')).not.toBeInTheDocument();

		const [[{toastProps}]] = (openToast as jest.Mock).mock.calls;

		render(toastProps.actions);

		fireEvent.click(screen.getByRole('button', {name: 'undo'}));

		await waitFor(() =>
			expect(openToast).toHaveBeenLastCalledWith({
				message: 'the-previous-order-was-restored',
			})
		);

		expect(getPutPriorities()).toEqual([
			['title', 1000],
			['body', 2000],
		]);
	});
});
