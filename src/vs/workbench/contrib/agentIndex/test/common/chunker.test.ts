/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import { URI } from '../../../../../../base/common/uri.js';
import { chunkFileContent, shouldIndexUri } from '../../common/chunker.js';
import { cosineSimilarity, mockEmbed } from '../../common/embeddings.js';

suite('Agent Index - chunker', () => {
	test('shouldIndexUri accepts ts files', () => {
		assert.strictEqual(shouldIndexUri(URI.file('/proj/src/foo.ts')), true);
	});

	test('shouldIndexUri rejects node_modules', () => {
		assert.strictEqual(shouldIndexUri(URI.file('/proj/node_modules/pkg/index.ts')), false);
	});

	test('chunkFileContent splits lines', () => {
		const lines = Array.from({ length: 100 }, (_, i) => `line ${i}`);
		const chunks = chunkFileContent(URI.file('/a/b.ts'), lines.join('\n'), 40, 8);
		assert.ok(chunks.length >= 2);
		assert.strictEqual(chunks[0].startLine, 1);
		assert.ok(chunks[0].content.includes('line 0'));
	});
});

suite('Agent Index - embeddings', () => {
	test('mockEmbed returns normalized vector', () => {
		const a = mockEmbed('hello world');
		let sum = 0;
		for (let i = 0; i < a.length; i++) {
			sum += a[i] * a[i];
		}
		assert.ok(Math.abs(sum - 1) < 0.01);
	});

	test('similar texts have higher cosine similarity', () => {
		const a = mockEmbed('authenticate user login session');
		const b = mockEmbed('user authentication and login flow');
		const c = mockEmbed('database migration sql schema');
		assert.ok(cosineSimilarity(a, b) > cosineSimilarity(a, c));
	});
});
