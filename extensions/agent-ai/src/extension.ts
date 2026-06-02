import * as vscode from 'vscode';

const VENDOR = 'agent-ai';
const MODEL_ID = 'agent-ollama';
const WORKING_MODEL = 'qwen2.5-coder:1.5b';
const OLLAMA_URL = 'http://localhost:11434';

async function callOllama(messages: any[], onChunk: (text: string) => void): Promise<void> {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: WORKING_MODEL,
            messages: messages,
            stream: true,
            options: { temperature: 0.7, num_predict: 512 }
        })
    });

    if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    
    while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const lines = decoder.decode(value).split('\n');
        for (const line of lines) {
            if (line.trim()) {
                try {
                    const data = JSON.parse(line);
                    if (data.message?.content) onChunk(data.message.content);
                } catch (e) {}
            }
        }
    }
}

function extractTextContent(message: vscode.LanguageModelChatRequestMessage): string {
    let text = '';
    for (const part of message.content) {
        if (part instanceof vscode.LanguageModelTextPart) text += part.value;
    }
    return text;
}

function convertMessages(messages: readonly vscode.LanguageModelChatRequestMessage[]): any[] {
    return messages.map(m => ({
        role: m.role === vscode.LanguageModelChatMessageRole.User ? 'user' :
              m.role === vscode.LanguageModelChatMessageRole.Assistant ? 'assistant' : 'system',
        content: extractTextContent(m)
    }));
}

export function activate(context: vscode.ExtensionContext) {
    const provider: vscode.LanguageModelChatProvider = {
        async provideLanguageModelChatInformation() {
            return [{ id: MODEL_ID, name: 'Agent Ollama', family: 'qwen', version: '1.0.0', maxInputTokens: 128000, maxOutputTokens: 4096, capabilities: { toolCalling: true } }];
        },
        async provideLanguageModelChatResponse(_model, messages, _options, progress, token) {
            if (token.isCancellationRequested) return;
            await callOllama(convertMessages(messages), (chunk) => {
                if (!token.isCancellationRequested) progress.report(new vscode.LanguageModelTextPart(chunk));
            });
        },
        async provideTokenCount(_model, text) {
            const len = typeof text === 'string' ? text.length : extractTextContent(text).length;
            return Math.ceil(len / 4);
        }
    };
    context.subscriptions.push(vscode.lm.registerLanguageModelChatProvider(VENDOR, provider));
    vscode.window.showInformationMessage(`🤖 Agent AI: Using ${WORKING_MODEL}`);
}
export function deactivate() {}
