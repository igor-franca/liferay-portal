/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {ClayCheckbox} from '@clayui/form';
import {sub} from 'frontend-js-web';
import React, {useContext} from 'react';

import FrontendDataSetContext from '../../FrontendDataSetContext';

interface SelectionCheckboxProps {
	handleCheckboxClick: () => void;
	items: Array<any>;
	selectAllInOneStep?: boolean;
	selectedItemsValue: any;
	total?: number;
}

const SelectionCheckbox = ({
	handleCheckboxClick,
	items,
	selectAllInOneStep,
	selectedItemsValue,
	total,
}: SelectionCheckboxProps) => {
	const {allItemsSelectedActive, excludedItemsValue} = useContext(
		FrontendDataSetContext
	);

	const hasSelectedItems =
		allItemsSelectedActive || !!selectedItemsValue.length;

	let label = sub(
		Liferay.Language.get('select-all-x-on-the-page'),
		Liferay.Language.get('items')
	);

	if (hasSelectedItems) {
		label = sub(
			Liferay.Language.get(
				'clear-selection.-there-are-currently-x-of-x-x-selected'
			),
			selectAllInOneStep && allItemsSelectedActive
				? String((total ?? 0) - excludedItemsValue.length)
				: selectedItemsValue.length.toString(),
			selectAllInOneStep ? String(total) : items.length.toString(),
			Liferay.Language.get('items')
		);
	}
	else if (selectAllInOneStep) {
		label = Liferay.Language.get('select-all');
	}

	return (
		<>
			<ClayCheckbox
				aria-labelledby="itemsSelectorLabel"
				checked={hasSelectedItems}
				indeterminate={
					allItemsSelectedActive
						? !!excludedItemsValue.length
						: !!selectedItemsValue.length &&
							items.length !== selectedItemsValue.length
				}
				name="items-selector"
				onChange={handleCheckboxClick}
				title={
					hasSelectedItems
						? Liferay.Language.get('clear-selection')
						: Liferay.Language.get('select-items')
				}
			>
				<span className="sr-only" id="itemsSelectorLabel">
					{label}
				</span>
			</ClayCheckbox>
		</>
	);
};

export default SelectionCheckbox;
