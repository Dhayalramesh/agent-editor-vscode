/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable, DisposableStore } from 'vs/base/common/lifecycle';
import { localize, localize2 } from 'vs/nls';
import { Action2, registerAction2 } from 'vs/platform/actions/common/actions';
import { registerSingleton, InstantiationType } from 'vs/platform/instantiation/common/extensions';
import { ServicesAccessor } from 'vs/platform/instantiation/common/instantiation';
import { IWorkspaceContextService } from 'vs/platform/workspace/common/workspace';
import { IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from 'vs/workbench/common/contributions';
import { IStatusbarService, StatusbarAlignment } from 'vs/workbench/services/statusbar/browser/statusbar';
import { IAgentIndexService } from 'vs/workbench/contrib/agentIndex/common/agentIndex';
import { AgentIndexService } from 'vs/workbench/contrib/agentIndex/common/agentIndexService';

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
