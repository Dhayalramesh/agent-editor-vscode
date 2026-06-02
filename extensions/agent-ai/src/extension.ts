/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import * as vscode from 'vscode';

const VENDOR = 'agent-ai';
const MODEL_ID = 'agent-mock-1';

function getDelayMs(): number {
	return vscode.workspace.getConfiguration('agentAi').get<number>('mockDelayMs', 200);
}

function messageText(message: vscode.LanguageModelChatRequestMessage): string {
	const parts: string[] = [];
	for (const part of message.content) {
		if (part instanceof vscode.LanguageModelTextPart) {
			parts.push(part.value);
		}
	}
	return parts.join('\n');
}

function buildMockReply(messages: readonly vscode.LanguageModelChatRequestMessage[]): string {
	const lastUser = [...messages].reverse().find(m => m.role === vscode.LanguageModelChatMessageRole.User);
	const prompt = lastUser ? messageText(lastUser) : '';
	const toolHint = prompt.toLowerCase().includes('codebase') || prompt.includes('#codebase')
		? '\n\n(Tip: use the `codebase_search` tool for indexed workspace context.)'
		: '';
	return `[Agent AI Mock] Received your message (${prompt.length} chars). This is a placeholder response from the built-in mock provider. Wire OpenAI or Ollama here for real completions.${toolHint}`;
}

export function activate(context: vscode.ExtensionContext): void {
	const provider: vscode.LanguageModelChatProvider = {
		async provideLanguageModelChatInformation(_options, _token) {
			return [{
				id: MODEL_ID,
				name: 'Agent Mock',
				family: 'agent-mock',
				version: '1.0.0',
				maxInputTokens: 128_000,
				maxOutputTokens: 8_192,
				capabilities: {
					toolCalling: true,
				},
			}];
		},
		async provideLanguageModelChatResponse(_model, messages, _options, progress, token) {
			const reply = buildMockReply(messages);
			const delay = getDelayMs();
			const words = reply.split(/(\s+)/);
			for (const word of words) {
				if (token.isCancellationRequested) {
					return;
				}
				progress.report(new vscode.LanguageModelTextPart(word));
				if (delay > 0 && word.trim().length > 0) {
					await new Promise(r => setTimeout(r, Math.min(delay, 50)));
				}
			}
		},
		async provideTokenCount(_model, text, _token) {
			const len = typeof text === 'string' ? text.length : messageText(text).length;
			return Math.ceil(len / 4);
		},
	};

	context.subscriptions.push(
		vscode.lm.registerLanguageModelChatProvider(VENDOR, provider),
	);
}

export function deactivate(): void { }
