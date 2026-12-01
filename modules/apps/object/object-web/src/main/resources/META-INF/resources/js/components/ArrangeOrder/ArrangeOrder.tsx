/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import {FDS_EVENT} from '@liferay/frontend-data-set-web';
import {API} from '@liferay/object-js-components-web';
import {openToast} from 'frontend-js-components-web';
import React, {useState} from 'react';

import {getOrderItems, saveOrder} from '../../utils/arrangeOrder';
import ArrangeOrderPanel from './ArrangeOrderPanel';

import './ArrangeOrder.scss';

interface ArrangeOrderProps {
	fdsId: string;
	objectDefinitionExternalReferenceCode: string;
}

export default function ArrangeOrder({
	fdsId,
	objectDefinitionExternalReferenceCode,
}: ArrangeOrderProps) {
	const [objectDefinition, setObjectDefinition] =
		useState<ObjectDefinition | null>(null);

	const save = async (keys: string[]) => {
		try {
			await saveOrder({keys, objectDefinitionExternalReferenceCode});
		}
		catch (error) {
			openToast({message: (error as Error).message, type: 'danger'});

			return false;
		}

		Liferay.fire(FDS_EVENT.UPDATE_DISPLAY, {id: fdsId});

		return true;
	};

	const saveWithUndo = async (keys: string[], previousKeys: string[]) => {
		if (!(await save(keys))) {
			return;
		}

		setObjectDefinition(null);

		openToast({
			autoClose: 10000,
			message: Liferay.Language.get(
				'the-order-of-the-fields-and-relationships-was-saved'
			),
			toastProps: {
				actions: (
					<ClayButton
						alert
						onClick={async () => {
							if (await save(previousKeys)) {
								openToast({
									message: Liferay.Language.get(
										'the-previous-order-was-restored'
									),
								});
							}
						}}
						size="sm"
					>
						{Liferay.Language.get('undo')}
					</ClayButton>
				),
			},
		});
	};

	return (
		<>
			<div className="lfr-object__arrange-order-toolbar">
				<ClayButton
					aria-haspopup="dialog"
					displayType="secondary"
					onClick={async () =>
						setObjectDefinition(
							await API.getObjectDefinitionByExternalReferenceCode(
								objectDefinitionExternalReferenceCode
							)
						)
					}
					size="sm"
				>
					{Liferay.Language.get('arrange-order')}
				</ClayButton>
			</div>

			{objectDefinition && (
				<ArrangeOrderPanel
					objectDefinition={objectDefinition}
					onClose={() => setObjectDefinition(null)}
					onSave={(keys) =>
						saveWithUndo(
							keys,
							getOrderItems(objectDefinition).map(({key}) => key)
						)
					}
				/>
			)}
		</>
	);
}
