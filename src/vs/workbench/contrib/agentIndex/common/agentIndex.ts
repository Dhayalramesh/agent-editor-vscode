/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Event } from '../../../../../base/common/event.js';
import { createDecorator } from '../../../../../platform/instantiation/common/instantiation.js';
import { URI } from '../../../../../base/common/uri.js';

export const IAgentIndexService = createDecorator<IAgentIndexService>('agentIndexService');

export interface IAgentIndexChunk {
	readonly id: string;
	readonly uri: URI;
	readonly startLine: number;
	readonly endLine: number;
	readonly content: string;
}

export interface IAgentIndexSearchResult {
	readonly chunk: IAgentIndexChunk;
	readonly score: number;
}

export interface IAgentIndexStatus {
	readonly indexedFiles: number;
	readonly indexedChunks: number;
	readonly isIndexing: boolean;
	readonly lastIndexedAt: number | undefined;
}

export interface IAgentIndexService {
	readonly _serviceBrand: undefined;

	readonly onDidChangeStatus: Event<void>;

	getStatus(): IAgentIndexStatus;

	/**
	 * Rebuild the index for all workspace folders.
	 */
	reindexWorkspace(): Promise<void>;

	/**
	 * Semantic-ish search over indexed chunks (mock embeddings in MVP).
	 */
	search(query: string, maxResults?: number): Promise<IAgentIndexSearchResult[]>;
}
