/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

const EMBEDDING_DIMS = 64;

/**
 * Deterministic mock embedding for MVP plumbing (replace with OpenAI/Ollama later).
 */
export function mockEmbed(text: string): Float32Array {
	const v = new Float32Array(EMBEDDING_DIMS);
	for (let i = 0; i < text.length; i++) {
		const idx = (text.charCodeAt(i) + i) % EMBEDDING_DIMS;
		v[idx] += 1;
	}
	let norm = 0;
	for (let i = 0; i < v.length; i++) {
		norm += v[i] * v[i];
	}
	norm = Math.sqrt(norm) || 1;
	for (let i = 0; i < v.length; i++) {
		v[i] /= norm;
	}
	return v;
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
	let dot = 0;
	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
	}
	return dot;
}
