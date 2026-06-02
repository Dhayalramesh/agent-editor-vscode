/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Emitter, Event } from 'vs/base/common/event';
import { Disposable } from 'vs/base/common/lifecycle';
import { URI } from 'vs/base/common/uri';
import { IFileService } from 'vs/platform/files/common/files';
import { IWorkspaceContextService } from 'vs/platform/workspace/common/workspace';
import { IAgentIndexChunk, IAgentIndexSearchResult, IAgentIndexService, IAgentIndexStatus } from 'vs/workbench/contrib/agentIndex/common/agentIndex';
import { chunkFileContent, shouldIndexUri } from 'vs/workbench/contrib/agentIndex/common/chunker';
import { cosineSimilarity, mockEmbed } from 'vs/workbench/contrib/agentIndex/common/embeddings';

interface IndexedChunk {
	readonly chunk: IAgentIndexChunk;
	readonly embedding: Float32Array;
}

export class AgentIndexService extends Disposable implements IAgentIndexService {

	declare readonly _serviceBrand: undefined;

	private readonly _onDidChangeStatus = this._register(new Emitter<void>());
	readonly onDidChangeStatus: Event<void> = this._onDidChangeStatus.event;

	private _chunks: IndexedChunk[] = [];
	private _indexedFiles = 0;
	private _isIndexing = false;
	private _lastIndexedAt: number | undefined;

	constructor(
		@IFileService private readonly fileService: IFileService,
		@IWorkspaceContextService private readonly workspaceContextService: IWorkspaceContextService,
	) {
		super();
	}

	getStatus(): IAgentIndexStatus {
		return {
			indexedFiles: this._indexedFiles,
			indexedChunks: this._chunks.length,
			isIndexing: this._isIndexing,
			lastIndexedAt: this._lastIndexedAt,
		};
	}

	async reindexWorkspace(): Promise<void> {
		if (this._isIndexing) {
			return;
		}
		this._isIndexing = true;
		this._fireStatus();

		const allChunks: IndexedChunk[] = [];
		let fileCount = 0;

		try {
			const folders = this.workspaceContextService.getWorkspace().folders;
			for (const folder of folders) {
				await this._walkFolder(folder.uri, async uri => {
					if (!shouldIndexUri(uri)) {
						return;
					}
					try {
						const content = await this.fileService.readFile(uri);
						const text = content.value.toString();
						const chunks = chunkFileContent(uri, text);
						for (const chunk of chunks) {
							allChunks.push({
								chunk,
								embedding: mockEmbed(chunk.content),
							});
						}
						fileCount++;
					} catch {
						// ignore unreadable files
					}
				});
			}
			this._chunks = allChunks;
			this._indexedFiles = fileCount;
			this._lastIndexedAt = Date.now();
		} finally {
			this._isIndexing = false;
			this._fireStatus();
		}
	}

	async search(query: string, maxResults = 8): Promise<IAgentIndexSearchResult[]> {
		const trimmed = query.trim();
		if (!trimmed || this._chunks.length === 0) {
			return [];
		}
		const queryEmbedding = mockEmbed(trimmed);
		const scored = this._chunks.map(entry => ({
			chunk: entry.chunk,
			score: cosineSimilarity(queryEmbedding, entry.embedding),
		}));
		scored.sort((a, b) => b.score - a.score);
		return scored.slice(0, maxResults);
	}

	private async _walkFolder(root: URI, onFile: (uri: URI) => Promise<void>): Promise<void> {
		const stat = await this.fileService.resolve(root);
		if (!stat.isDirectory) {
			if (shouldIndexUri(stat.resource)) {
				await onFile(stat.resource);
			}
			return;
		}
		for (const child of stat.children ?? []) {
			if (child.isDirectory) {
				const name = child.name;
				if (name === 'node_modules' || name === '.git' || name === 'dist' || name === 'out' || name === 'build') {
					continue;
				}
				await this._walkFolder(child.resource, onFile);
			} else if (child.isFile) {
				await onFile(child.resource);
			}
		}
	}

	private _fireStatus(): void {
		this._onDidChangeStatus.fire();
	}
}

