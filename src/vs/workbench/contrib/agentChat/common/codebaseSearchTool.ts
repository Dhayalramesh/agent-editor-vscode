/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { CancellationToken } from '../../../../../base/common/cancellation.js';
import { Codicon } from '../../../../../base/common/codicons.js';
import { ThemeIcon } from '../../../../../base/common/themables.js';
import { localize } from '../../../../../nls.js';
import { IAgentIndexService } from '../../agentIndex/common/agentIndex.js';
import { createToolSimpleTextResult } from '../../chat/common/tools/builtinTools/toolHelpers.js';
import { CountTokensCallback, IPreparedToolInvocation, IToolData, IToolImpl, IToolInvocation, IToolInvocationPreparationContext, IToolResult, ToolDataSource, ToolProgress } from '../../chat/common/tools/languageModelToolsService.js';

export const CodebaseSearchToolId = 'agent_codebase_search';

export interface ICodebaseSearchToolInput {
	query: string;
	maxResults?: number;
}

export class CodebaseSearchTool implements IToolImpl {

	constructor(
		@IAgentIndexService private readonly agentIndexService: IAgentIndexService,
	) { }

	getToolData(): IToolData {
		return {
			id: CodebaseSearchToolId,
			toolReferenceName: 'codebase_search',
			canBeReferencedInPrompt: true,
			icon: ThemeIcon.fromId(Codicon.search.id),
			displayName: localize('tool.codebaseSearch.displayName', 'Codebase Search'),
			userDescription: localize('tool.codebaseSearch.userDescription', 'Search the workspace index by meaning'),
			modelDescription: `Search the indexed workspace for code chunks relevant to a natural-language query. Use this before editing unfamiliar code.

Input:
- "query": What to search for (required).
- "maxResults": Maximum chunks to return (optional, default 8).`,
			source: ToolDataSource.Internal,
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Natural language search query.' },
					maxResults: { type: 'number', description: 'Max results (default 8).' },
				},
				required: ['query'],
			},
		};
	}

	async prepareToolInvocation(context: IToolInvocationPreparationContext, _token: CancellationToken): Promise<IPreparedToolInvocation | undefined> {
		const input = context.parameters as ICodebaseSearchToolInput;
		return {
			invocationMessage: localize('tool.codebaseSearch.invocation', 'Searching codebase for "{0}"', input.query),
		};
	}

	async invoke(invocation: IToolInvocation, _countTokens: CountTokensCallback, _progress: ToolProgress, token: CancellationToken): Promise<IToolResult> {
		const input = invocation.parameters as ICodebaseSearchToolInput;
		const status = this.agentIndexService.getStatus();
		if (status.indexedChunks === 0 && !status.isIndexing) {
			await this.agentIndexService.reindexWorkspace();
		}
		if (token.isCancellationRequested) {
			return createToolSimpleTextResult('Search cancelled.');
		}
		const results = await this.agentIndexService.search(input.query, input.maxResults ?? 8);
		if (results.length === 0) {
			return createToolSimpleTextResult('No matching chunks found. Try rebuilding the index (command: Rebuild AI Workspace Index).');
		}
		const lines = results.map((r, i) => {
			const rel = r.chunk.uri.fsPath;
			return `### Result ${i + 1} (score ${r.score.toFixed(3)})\nFile: ${rel}\nLines ${r.chunk.startLine}-${r.chunk.endLine}\n\`\`\`\n${r.chunk.content}\n\`\`\``;
		});
		return createToolSimpleTextResult(lines.join('\n\n'));
	}
}
