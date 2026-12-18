/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	ApiHelper,
	deleteAssetEntriesBulkAction,
} from '@liferay/site-cms-site-initializer';

import deleteTasksBulkAction from '../../js/utils/deleteTasksBulkAction';

jest.mock('@liferay/site-cms-site-initializer', () => ({
	ApiHelper: {get: jest.fn()},
	deleteAssetEntriesBulkAction: jest.fn(),
}));

const liferayLanguageGet = Liferay.Language.get;

function getSelectedData() {
	return (deleteAssetEntriesBulkAction as jest.Mock).mock.calls[0][0]
		.selectedData;
}

function getTask(id: number, scopeKey = 'scope1') {
	return {embedded: {id, scopeKey}};
}

function getTitle() {
	const {getCustomBulkDeleteMessage, selectedData} = (
		deleteAssetEntriesBulkAction as jest.Mock
	).mock.calls[0][0];

	return getCustomBulkDeleteMessage(selectedData).title;
}

function mockParentTaskIds(
	...parentTaskIdsList: Array<{[id: number]: number}>
) {
	parentTaskIdsList.forEach((parentTaskIds) =>
		(ApiHelper.get as jest.Mock).mockResolvedValueOnce({
			data: {
				items: Object.entries(parentTaskIds).map(
					([id, parentTaskId]) => ({
						embedded: {
							id: Number(id),
							r_cmpTaskToCMPTasks_c_cmpTaskId: parentTaskId,
						},
					})
				),
			},
		})
	);
}

function mockSubtaskIds(...subtaskIdsList: number[][]) {
	subtaskIdsList.forEach((subtaskIds) =>
		(ApiHelper.get as jest.Mock).mockResolvedValueOnce({
			data: {items: subtaskIds.map((id) => ({id}))},
		})
	);
}

function runDeleteTasksBulkAction(
	tasks: Array<ReturnType<typeof getTask>>,
	selectAll = false,
	selectedItemsCount = 0,
	selectedData = {}
) {
	return deleteTasksBulkAction({
		apiURL: '/o/search/v1.0/search?filter=(objectDefinitionId eq 1)',
		dataSetId: 'tasks',
		selectedData: {
			items: tasks,
			selectAll,
			selectedItemsCount,
			...selectedData,
		} as any,
	});
}

describe('deleteTasksBulkAction', () => {
	beforeAll(() => {
		Liferay.Language.get = (key: string) =>
			key === 'delete-x-tasks'
				? 'Delete {0} Tasks'
				: liferayLanguageGet(key);
	});

	afterAll(() => {
		Liferay.Language.get = liferayLanguageGet;
	});

	beforeEach(() => {
		jest.clearAllMocks();

		Liferay.FeatureFlags['LPD-107678'] = true;
	});

	afterEach(() => {
		Liferay.FeatureFlags['LPD-107678'] = false;
	});

	it('counts a subtask selected with its parent task once', async () => {
		mockSubtaskIds([2]);

		await runDeleteTasksBulkAction([getTask(1), getTask(2)]);

		expect(getTitle()).toBe('Delete 2 Tasks');
	});

	it('counts only the selected tasks when LPD-107678 is disabled', async () => {
		Liferay.FeatureFlags['LPD-107678'] = false;

		await runDeleteTasksBulkAction([getTask(1), getTask(2)]);

		expect(ApiHelper.get).not.toHaveBeenCalled();
		expect(getTitle()).toBe('Delete 2 Tasks');
	});

	it('counts the subtasks of every level', async () => {
		mockSubtaskIds([2], [3], []);

		await runDeleteTasksBulkAction([getTask(1)]);

		expect(getTitle()).toBe('Delete 3 Tasks');
	});

	it('does not delete the parents of a subtask unchecked after Select All', async () => {
		mockParentTaskIds({3: 2}, {2: 1}, {1: 0}, {1: 0, 2: 1});

		await runDeleteTasksBulkAction([], true, 9, {excludedKeyValues: [3]});

		expect(getSelectedData().excludedKeyValues).toEqual([3, 2, 1]);
		expect(getSelectedData().selectedItemsCount).toBe(7);
		expect(getTitle()).toBe('Delete 7 Tasks');
	});

	it('does not discount a parent that the search left out of Select All', async () => {
		mockParentTaskIds({3: 2}, {2: 0}, {});

		await runDeleteTasksBulkAction([], true, 4, {
			excludedKeyValues: [3],
			filters: [{odataFilterString: "cmpState eq 'done'"}],
			searchQuery: 'report',
		});

		const url = new URL((ApiHelper.get as jest.Mock).mock.calls[2][0]);

		expect(url.searchParams.get('filter')).toBe(
			"(objectDefinitionId eq 1) and cmpState eq 'done' and entryClassPK in (2)"
		);
		expect(url.searchParams.get('search')).toBe('report');
		expect(getSelectedData().excludedKeyValues).toEqual([3, 2]);
		expect(getTitle()).toBe('Delete 4 Tasks');
	});

	it('does not open the confirmation when every selected task is the parent of an unchecked subtask', async () => {
		mockParentTaskIds({2: 1}, {1: 0}, {1: 0});

		await runDeleteTasksBulkAction([], true, 1, {excludedKeyValues: [2]});

		expect(deleteAssetEntriesBulkAction).not.toHaveBeenCalled();
	});

	it('ignores a new delete while the tasks are being counted', async () => {
		mockSubtaskIds([]);

		await Promise.all([
			runDeleteTasksBulkAction([getTask(1)]),
			runDeleteTasksBulkAction([getTask(1)]),
		]);

		expect(ApiHelper.get).toHaveBeenCalledTimes(1);
		expect(deleteAssetEntriesBulkAction).toHaveBeenCalledTimes(1);
	});

	it('leaves the selection as it is when the unchecked tasks have no parent', async () => {
		mockParentTaskIds({5: 0});

		await runDeleteTasksBulkAction([], true, 21, {excludedKeyValues: [5]});

		expect(ApiHelper.get).toHaveBeenCalledTimes(1);
		expect(getSelectedData().excludedKeyValues).toEqual([5]);
		expect(getTitle()).toBe('Delete 21 Tasks');
	});

	it('looks up the subtasks in the scope of each task', async () => {
		mockSubtaskIds([], []);

		await runDeleteTasksBulkAction([
			getTask(1, 'scope1'),
			getTask(2, 'scope2'),
		]);

		expect(ApiHelper.get).toHaveBeenCalledWith(
			expect.stringContaining('/o/cmp/tasks/scopes/scope1?')
		);
		expect(ApiHelper.get).toHaveBeenCalledWith(
			expect.stringContaining('/o/cmp/tasks/scopes/scope2?')
		);
		expect(getTitle()).toBe('Delete 2 Tasks');
	});

	it('shows the number of selected tasks when every task is selected', async () => {
		await runDeleteTasksBulkAction([], true, 77);

		expect(ApiHelper.get).not.toHaveBeenCalled();
		expect(getTitle()).toBe('Delete 77 Tasks');
	});

	it('shows the single task title when the task has no subtasks', async () => {
		mockSubtaskIds([]);

		await runDeleteTasksBulkAction([getTask(1)]);

		expect(getTitle()).toBe('delete-task');
	});
});
