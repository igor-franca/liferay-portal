/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {render, screen} from '@testing-library/react';
import React from 'react';

import '@testing-library/jest-dom';

import LabelRenderer from '../../components/LabelRenderer';

describe('LabelRenderer', () => {
	it('shows the description under the label', () => {
		render(
			<LabelRenderer
				description="Also listed in Relationships."
				onClick={jest.fn()}
				value={'Thread' as unknown as LocalizedValue<string>}
			/>
		);

		expect(screen.getByRole('link', {name: 'Thread'})).toBeInTheDocument();
		expect(
			screen.getByText('Also listed in Relationships.')
		).toBeInTheDocument();
	});
});
