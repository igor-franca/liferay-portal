/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {ObjectRelationshipAPI} from '@liferay/object-admin-rest-client-js/v1_0';

import {DataApiHelpers} from '../../../helpers/ApiHelpers';
import {getFreshObjectRelationshipName} from './getFreshObjectRelationshipName';

export async function postOneToOneObjectRelationship({
	apiHelpers,
}: {
	apiHelpers: DataApiHelpers;
}) {
	const childObjectDefinition =
		await apiHelpers.objectAdmin.postRandomObjectDefinition({
			status: {code: 0},
			titleObjectFieldName: 'textField',
		});

	apiHelpers.data.push({
		id: childObjectDefinition.id,
		type: 'objectDefinition',
	});

	const parentObjectDefinition =
		await apiHelpers.objectAdmin.postRandomObjectDefinition({
			status: {code: 0},
			titleObjectFieldName: 'textField',
		});

	apiHelpers.data.push({
		id: parentObjectDefinition.id,
		type: 'objectDefinition',
	});

	const objectRelationshipAPIClient = await apiHelpers.buildRestClient(
		ObjectRelationshipAPI
	);

	const {body: objectRelationship} =
		await objectRelationshipAPIClient.postObjectDefinitionByExternalReferenceCodeObjectRelationship(
			parentObjectDefinition.externalReferenceCode!,
			{
				deletionType: 'disassociate',
				label: {en_US: 'One to One'},
				name: await getFreshObjectRelationshipName(apiHelpers, [
					parentObjectDefinition.externalReferenceCode!,
					childObjectDefinition.externalReferenceCode!,
				]),
				objectDefinitionExternalReferenceCode1:
					parentObjectDefinition.externalReferenceCode,
				objectDefinitionExternalReferenceCode2:
					childObjectDefinition.externalReferenceCode,
				objectDefinitionId1: parentObjectDefinition.id,
				objectDefinitionId2: childObjectDefinition.id,
				type: 'oneToOne',
			}
		);

	apiHelpers.data.push({
		id: objectRelationship.id,
		type: 'objectRelationship',
	});

	return {childObjectDefinition, parentObjectDefinition};
}
