/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from 'vs/base/common/lifecycle';
import { IInstantiationService } from 'vs/platform/instantiation/common/instantiation';
import { IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from 'vs/workbench/common/contributions';
import { ILanguageModelToolsService } from 'vs/workbench/contrib/chat/common/tools/languageModelToolsService';
import { CodebaseSearchTool } from 'vs/workbench/contrib/agentChat/common/codebaseSearchTool';

export class AgentChatToolsContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.agentChatTools';

	constructor(
		@ILanguageModelToolsService toolsService: ILanguageModelToolsService,
		@IInstantiationService instantiationService: IInstantiationService,
	) {
		super();
		const tool = this._register(instantiationService.createInstance(CodebaseSearchTool));
		const data = tool.getToolData();
		this._register(toolsService.registerTool(data, tool));
		this._register(toolsService.vscodeToolSet.addTool(data));
	}
}

registerWorkbenchContribution2(AgentChatToolsContribution.ID, AgentChatToolsContribution, WorkbenchPhase.BlockRestore);
