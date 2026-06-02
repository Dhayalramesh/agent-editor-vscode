/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { URI } from '../../../../../base/common/uri.js';
import { IAgentIndexChunk } from './agentIndex.js';

const DEFAULT_LINES_PER_CHUNK = 40;
const DEFAULT_OVERLAP_LINES = 8;

const INDEXABLE_EXTENSIONS = new Set([
	'.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
	'.py', '.go', '.rs', '.java', '.kt', '.cs',
	'.cpp', '.c', '.h', '.hpp', '.md', '.json',
	'.yaml', '.yml', '.toml', '.sql', '.sh', '.bash',
	'.css', '.scss', '.html', '.vue', '.svelte',
]);

export function shouldIndexUri(uri: URI): boolean {
	if (uri.scheme !== 'file') {
		return false;
	}
	const path = uri.path.toLowerCase();
	if (path.includes('/node_modules/') || path.includes('/.git/') || path.includes('/dist/') || path.includes('/out/')) {
		return false;
	}
	const dot = path.lastIndexOf('.');
	if (dot === -1) {
		return false;
	}
	return INDEXABLE_EXTENSIONS.has(path.substring(dot));
}

export function chunkFileContent(uri: URI, content: string, linesPerChunk = DEFAULT_LINES_PER_CHUNK, overlap = DEFAULT_OVERLAP_LINES): IAgentIndexChunk[] {
	const lines = content.split(/\r?\n/);
	const chunks: IAgentIndexChunk[] = [];
	let start = 0;
	let chunkIndex = 0;

	while (start < lines.length) {
		const end = Math.min(start + linesPerChunk, lines.length);
		const slice = lines.slice(start, end);
		const startLine = start + 1;
		const endLine = end;
		chunks.push({
			id: `${uri.toString()}#${chunkIndex}`,
			uri,
			startLine,
			endLine,
			content: slice.join('\n'),
		});
		if (end >= lines.length) {
			break;
		}
		start = Math.max(start + 1, end - overlap);
		chunkIndex++;
	}

	return chunks;
}
