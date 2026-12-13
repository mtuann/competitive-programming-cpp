import { describe, expect, it } from 'vitest';
import levels from '../../lib/levels.json';
import { areaRows, notebookKind, notebookSort } from './notebook-pages';

describe('notebook pages', () => {
	it('decides the kind from the file name', () => {
		expect(notebookKind('dp-cheatsheet')).toBe('cheatsheet');
		expect(notebookKind('fenwick-tree-hot-sheet')).toBe('hot-sheet');
		expect(notebookKind('stress-testing-workflow')).toBe('workflow');
	});

	it('sorts hot sheets alphabetically and listed workflows first', () => {
		expect(notebookSort('hot-sheet', ['treap-implicit-hot-sheet', 'dsu-hot-sheet'])).toEqual(['dsu-hot-sheet', 'treap-implicit-hot-sheet']);
		const sorted = notebookSort('workflow', ['zzz-workflow', 'build-and-debug-workflow']);
		expect(sorted[0]).toBe('build-and-debug-workflow');
	});

	it('gives every Learn area one row and keeps only cheatsheets that exist', () => {
		const have = new Set(['dp-cheatsheet', 'number-theory-cheatsheet', 'combinatorics-cheatsheet']);
		const rows = areaRows(levels.areas, 'en', (n) => have.has(n));
		expect(rows.map((r) => r.slug)).toEqual(levels.areas.map((a) => a.slug));
		const math = rows.find((r) => r.slug === 'math')!;
		expect(math.cheatsheets).toEqual(['number-theory-cheatsheet', 'combinatorics-cheatsheet']);
		expect(math.overview).toBe('topics/math');
		expect(rows.find((r) => r.slug === 'graphs')!.cheatsheets).toEqual([]);
		expect(areaRows(levels.areas, 'vi', () => true)[0].label).toBe(levels.areas[0].vi);
	});
});
