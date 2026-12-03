import { describe, expect, it } from 'vitest';
import { parseTemplateHeader } from './template-header';

const files = import.meta.glob<string>('../../../../templates/**/*.cpp', { query: '?raw', import: 'default', eager: true });

describe('template headers', () => {
	it('reads name, signal (with continuation lines), complexity and topic links', () => {
		const h = parseTemplateHeader(
			[
				'// Template: BFS',
				'// Signal: unweighted shortest path',
				'// on a graph or grid.',
				'// Complexity: O(n + m).',
				'// Links:',
				'//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bfs-dfs/',
				'#include <bits/stdc++.h>',
			].join('\n'),
		);
		expect(h).toEqual({ name: 'BFS', signal: 'unweighted shortest path on a graph or grid.', complexity: 'O(n + m).', topics: ['topics/graphs/bfs-dfs'] });
	});
	it('falls back to the first comment block after the includes', () => {
		const h = parseTemplateHeader('#include <cstdio>\n\n// Builds a de Bruijn sequence\n// of order n.\nint main() {}\n');
		expect(h.name).toBe('');
		expect(h.signal).toBe('Builds a de Bruijn sequence of order n.');
	});
	it('every template in the repo yields a name or a summary ', () => {
		const missing = Object.entries(files)
			.filter(([path]) => !path.endsWith('.test.cpp'))
			.filter(([, code]) => {
				const h = parseTemplateHeader(code);
				return !h.name && !h.signal;
			})
			.map(([path]) => path);
		expect(missing).toEqual([]);
	});
});
