/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	IBulkActionFDSData,
	deleteAssetEntriesBulkAction,
} from '@liferay/site-cms-site-initializer';
import {sub} from 'frontend-js-web';

import {getTasksByIds, getTasksByParentTaskIds} from './api';

let countingTasks = false;

async function addParentTaskIds(
	apiURL: string,
	excludedTaskIds: Set<number>,
	taskIds: number[]
) {
	const {data} = await getTasksByIds({apiURL, taskIds});

	const parentTaskIds = (data?.items ?? [])
		.map(({embedded}) => embedded.r_cmpTaskToCMPTasks_c_cmpTaskId)
		.filter(
			(parentTaskId): parentTaskId is number =>
				!!parentTaskId && !excludedTaskIds.has(parentTaskId)
		);

	if (!parentTaskIds.length) {
		return;
	}

	parentTaskIds.forEach((parentTaskId) => excludedTaskIds.add(parentTaskId));

	await addParentTaskIds(apiURL, excludedTaskIds, parentTaskIds);
}

async function addSubtaskIds(
	allTaskIds: Set<number>,
	scopeKey: string,
	taskIds: number[]
) {
	const {data} = await getTasksByParentTaskIds({scopeKey, taskIds});

	const subtaskIds = (data?.items ?? [])
		.map(({id}) => id)
		.filter((id) => !allTaskIds.has(id));

	if (!subtaskIds.length) {
		return;
	}

	subtaskIds.forEach((subtaskId) => allTaskIds.add(subtaskId));

	await addSubtaskIds(allTaskIds, scopeKey, subtaskIds);
}

async function excludeParentTasks(
	apiURL: string,
	selectedData: IBulkActionFDSData
): Promise<IBulkActionFDSData> {
	const {
		excludedKeyValues = [],
		filters = [],
		searchQuery,
		selectedItemsCount = 0,
	} = selectedData;

	if (!excludedKeyValues.length) {
		return selectedData;
	}

	const taskIds: number[] = [...excludedKeyValues];

	const excludedTaskIds = new Set(taskIds);

	await addParentTaskIds(apiURL, excludedTaskIds, taskIds);

	const parentTaskIds = [...excludedTaskIds].filter(
		(excludedTaskId) => !taskIds.includes(excludedTaskId)
	);

	if (!parentTaskIds.length) {
		return selectedData;
	}

	const {data} = await getTasksByIds({
		apiURL,
		filters: filters.map(({odataFilterString}) => odataFilterString),
		search: searchQuery,
		taskIds: parentTaskIds,
	});

	return {
		...selectedData,
		excludedKeyValues: [...excludedTaskIds],
		selectedItemsCount: selectedItemsCount - (data?.items.length ?? 0),
	};
}

async function getCount({
	items: tasks = [],
	selectAll,
	selectedItemsCount = 0,
}: IBulkActionFDSData) {
	if (selectAll) {
		return selectedItemsCount;
	}

	const allTaskIds = new Set(tasks.map(({embedded}) => embedded.id));

	if (!Liferay.FeatureFlags['LPD-107678']) {
		return allTaskIds.size;
	}

	const taskIdsByScopeKey = new Map<string, number[]>();

	tasks.forEach(({embedded: {id, scopeKey}}) => {
		taskIdsByScopeKey.set(scopeKey, [
			...(taskIdsByScopeKey.get(scopeKey) ?? []),
			id,
		]);
	});

	await Promise.all(
		[...taskIdsByScopeKey].map(([scopeKey, taskIds]) =>
			addSubtaskIds(allTaskIds, scopeKey, taskIds)
		)
	);

	return allTaskIds.size;
}

async function getTitle(selectedData: IBulkActionFDSData) {
	const count = await getCount(selectedData);

	if (count > 1) {
		return sub(Liferay.Language.get('delete-x-tasks'), [count]);
	}

	return Liferay.Language.get('delete-task');
}

export default async function deleteTasksBulkAction({
	apiURL,
	dataSetId,
	selectedData,
}: {
	apiURL: string;
	dataSetId: string;
	selectedData: IBulkActionFDSData;
}) {
	if (countingTasks) {
		return;
	}

	countingTasks = true;

	try {
		const tasksSelectedData = await excludeParentTasks(
			apiURL,
			selectedData
		);

		if (
			tasksSelectedData.excludedKeyValues?.length &&
			!tasksSelectedData.selectedItemsCount
		) {
			return;
		}

		const title = await getTitle(tasksSelectedData);

		deleteAssetEntriesBulkAction({
			apiURL,
			dataSetId,
			getCustomBulkDeleteMessage: () => ({
				messages: [Liferay.Language.get('delete-tasks-confirmation')],
				title,
			}),
			selectedData: tasksSelectedData,
			showConfirmationModal: true,
		});
	}
	finally {
		countingTasks = false;
	}
}
