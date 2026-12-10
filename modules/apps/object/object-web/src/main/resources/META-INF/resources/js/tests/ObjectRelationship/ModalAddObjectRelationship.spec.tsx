/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom';
import {cleanup, render, screen} from '@testing-library/react';

// @ts-ignore

import fetchMock from 'fetch-mock';
import React from 'react';

import {ModalAddObjectRelationship} from '../../components/ObjectRelationship/ModalAddObjectRelationship';

const objectDefinition = {
	externalReferenceCode: '123',
	id: 1,
	label: {en_US: 'Warranty Claim'},
	name: 'WarrantyClaim',
};

jest.mock('frontend-js-web', () => ({
	...(jest.requireActual('frontend-js-web') as object),
	createResourceURL: jest.fn(() => {
		return {
			href: 'http://localhost/url',
		};
	}),
}));

const renderComponent = () =>
	render(
		<ModalAddObjectRelationship
			baseResourceURL="baseResourceURL"
			handleOnClose={() => {}}
			learnResources={{}}
			objectDefinitionExternalReferenceCode1="123"
			objectRelationshipParameterRequired={false}
		/>
	);

afterAll(() => {
	jest.restoreAllMocks();
});

afterEach(() => {
	Liferay.FeatureFlags['LPD-110248'] = false;

	fetchMock.hardReset();
});

beforeEach(() => {
	fetchMock.mockGlobal();

	fetchMock.get('http://localhost/url', {
		objectRelationshipTypes: ['oneToMany'],
	});
	fetchMock.get(
		/\/o\/object-admin\/v1\.0\/object-definitions\/by-external-reference-code\/.+/,
		objectDefinition
	);
	fetchMock.get(/\/o\/object-admin\/v1\.0\/object-definitions\?.*/, {
		items: [objectDefinition],
		totalCount: 1,
	});
});

describe('ModalAddObjectRelationship', () => {
	it('tells users that new relationships go to the end of the order', async () => {
		renderComponent();

		expect(await screen.findByText('new-relationship')).toBeInTheDocument();
		expect(
			screen.queryByText('new-items-are-added-at-the-end-of-the-order')
		).not.toBeInTheDocument();

		cleanup();

		Liferay.FeatureFlags['LPD-110248'] = true;

		renderComponent();

		expect(
			await screen.findByText(
				'new-items-are-added-at-the-end-of-the-order'
			)
		).toBeInTheDocument();
	});
});
