/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { localize, localize2 } from '../../../../../nls.js';
import { Action2, registerAction2 } from '../../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../../platform/instantiation/common/instantiation.js';
import { registerSingleton, InstantiationType } from '../../../../../platform/instantiation/common/extensions.js';
import { IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { IAgentIndexService } from '../common/agentIndex.js';
import { AgentIndexService } from '../node/agentIndexService.js';
import { IStatusbarService, StatusbarAlignment } from '../../../services/statusbar/browser/statusbar.js';
import { Disposable, DisposableStore } from '../../../../../base/common/lifecycle.js';
import { IWorkspaceContextService } from '../../../../../platform/workspace/common/workspace.js';

registerSingleton(IAgentIndexService, AgentIndexService, InstantiationType.Delayed);

class AgentIndexStatusContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.agentIndexStatus';

	private readonly statusEntry = this._register(new DisposableStore());

	constructor(
		@IAgentIndexService private readonly agentIndexService: IAgentIndexService,
		@IStatusbarService private readonly statusbarService: IStatusbarService,
	) {
		super();
		this._register(agentIndexService.onDidChangeStatus(() => this._updateStatus()));
		this._updateStatus();
	}

	private _updateStatus(): void {
		this.statusEntry.clear();
		const status = this.agentIndexService.getStatus();
		const text = status.isIndexing
			? localize('agentIndex.indexing', 'Indexing workspace…')
			: localize('agentIndex.ready', 'AI index: {0} files, {1} chunks', status.indexedFiles, status.indexedChunks);
		this.statusEntry.add(this.statusbarService.addEntry(
			{ name: localize('agentIndex.status', 'AI Index'), text, ariaLabel: text },
			'agentIndex.status',
			StatusbarAlignment.RIGHT,
			100,
		));
	}
}

class AgentIndexStartupContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.agentIndexStartup';

	constructor(
		@IAgentIndexService private readonly agentIndexService: IAgentIndexService,
		@IWorkspaceContextService private readonly workspaceContextService: IWorkspaceContextService,
	) {
		super();
		this._register(workspaceContextService.onDidChangeWorkspaceFolders(() => {
			this.agentIndexService.reindexWorkspace().catch(() => undefined);
		}));
		if (workspaceContextService.getWorkspace().folders.length > 0) {
			this.agentIndexService.reindexWorkspace().catch(() => undefined);
		}
	}
}

registerAction2(class RebuildAgentIndexAction extends Action2 {
	constructor() {
		super({
			id: 'agentIndex.rebuild',
			title: localize2('agentIndex.rebuild', 'Rebuild AI Workspace Index'),
			category: localize2('agentIndex.category', 'AI Index'),
			f1: true,
		});
	}

	async run(accessor: ServicesAccessor): Promise<void> {
		const agentIndexService = accessor.get(IAgentIndexService);
		await agentIndexService.reindexWorkspace();
	}
});

registerWorkbenchContribution2(AgentIndexStatusContribution.ID, AgentIndexStatusContribution, WorkbenchPhase.AfterRestored);
registerWorkbenchContribution2(AgentIndexStartupContribution.ID, AgentIndexStartupContribution, WorkbenchPhase.AfterRestored);
