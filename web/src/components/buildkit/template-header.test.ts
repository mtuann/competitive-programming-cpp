import { describe, expect, it } from 'vitest';
import { parseTemplateHeader, splitName } from './template-header';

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
	it('takes "Use when" with or without a colon, and as the signal when there is none', () => {
		const h = parseTemplateHeader('// Template: prefix sum 2D\n// Use when a grid is static\n// and queries are many.\n// Signal: many rectangles.\n');
		expect([h.name, h.signal]).toEqual(['prefix sum 2D', 'many rectangles.']);
		expect(parseTemplateHeader('// Template: x\n// Use when a grid is static.\n').signal).toBe('a grid is static.');
		expect(parseTemplateHeader('// Template: x\n// Use when: a grid is static.\n').signal).toBe('a grid is static.');
	});
	it('ends a field at any label, so "State:" and "Note:" do not run into the signal or the cost', () => {
		const h = parseTemplateHeader(
			'// Template: x\n// Signal: one capacity,\n// many items.\n// State: dp[i][j] = best value\n// so far.\n// Complexity: O(n).\n// Recurrence (0/1): dp = max.\n// Note: is_good is monotone.\n',
		);
		expect([h.signal, h.complexity]).toEqual(['one capacity, many items.', 'O(n).']);
	});
	it('no signal or cost in the repo contains another header label', () => {
		const bad = Object.entries(files)
			.filter(([path]) => !path.endsWith('.test.cpp'))
			.filter(([, code]) => {
				const h = parseTemplateHeader(code);
				return /(?:^|[.)] )(?:State|Idea|Note|Main trap|Exposes|Assumes):/.test(`${h.signal} ${h.complexity}`);
			})
			.map(([path]) => path);
		expect(bad).toEqual([]);
	});
	it('splits a name into the part to scan by and the rest', () => {
		expect(splitName('fast I/O')).toEqual(['fast I/O', '']);
		expect(splitName('hash map (open addressing), fast')).toEqual(['hash map', ' (open addressing), fast']);
		expect(splitName('coordinate compression, with the way back')).toEqual(['coordinate compression', ', with the way back']);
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
