/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../../base/common/lifecycle.js';
import { IInstantiationService } from '../../../../../platform/instantiation/common/instantiation.js';
import { IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { ILanguageModelToolsService } from '../../chat/common/tools/languageModelToolsService.js';
import { CodebaseSearchTool } from '../common/codebaseSearchTool.js';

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
