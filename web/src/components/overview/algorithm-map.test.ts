import { describe, expect, it } from 'vitest';
import { areaOf, buildAlgorithmMap, compareAreas, localizedLink, pageHref, prerequisiteDepths, type DocInput } from './algorithm-map';

const BASE = '/competitive-programming-cpp/';

const docs: DocInput[] = [
	{ id: 'index', title: 'Home' },
	{ id: 'topics', title: 'Topics' },
	{ id: 'topics/foundations', title: 'Foundations' },
	{ id: 'topics/data-structures', title: 'Data Structures' },
	{ id: 'topics/foundations/cpp-language', title: 'C++ Language', level: 0, reviewStatus: 'reviewed' },
	{ id: 'topics/foundations/patterns/prefix-sums', title: 'Prefix Sums', level: 0, prerequisites: ['topics/foundations/cpp-language'], reviewStatus: 'in-review' },
	{
		id: 'topics/data-structures/fenwick-tree',
		title: 'Fenwick Tree',
		level: 1,
		prerequisites: ['topics/foundations/patterns/prefix-sums', 'topics/foundations/stl', 'topics/foundations/patterns/prefix-sums/'],
	},
	{ id: 'topics/data-structures/segment-tree', title: 'Segment Tree', level: 1, prerequisites: ['topics/data-structures/fenwick-tree'] },
	{ id: 'topics/data-structures/dsu', title: 'DSU' },
	{ id: 'topics/graphs/bfs-dfs', title: 'BFS / DFS', level: 2, draft: true },
	{ id: 'vi/topics/data-structures/fenwick-tree', title: 'Cây Fenwick' },
	{ id: 'vi/topics/foundations', title: 'Nền tảng (VI)' },
	{ id: 'docs/start-here', title: 'Start Here', level: 0 },
];

describe('links', () => {
	it('builds routes with base and trailing slash', () => {
		expect(pageHref('/competitive-programming-cpp', 'topics/dp', 'en')).toBe('/competitive-programming-cpp/topics/dp/');
		expect(pageHref(BASE, 'topics/dp/', 'vi')).toBe('/competitive-programming-cpp/vi/topics/dp/');
	});
	it('uses the Vietnamese twin when it exists, else falls back to English', () => {
		const vi = new Set(['topics/a/b']);
		expect(localizedLink(BASE, 'topics/a/b', 'vi', vi)).toEqual({ href: `${BASE}vi/topics/a/b/`, fallback: false });
		expect(localizedLink(BASE, 'topics/a/c', 'vi', vi)).toEqual({ href: `${BASE}topics/a/c/`, fallback: true });
		expect(localizedLink(BASE, 'topics/a/b', 'en', vi)).toEqual({ href: `${BASE}topics/a/b/`, fallback: false });
	});
	it('finds the area of topic pages only', () => {
		expect(areaOf('topics/foundations/patterns/sorting')).toBe('foundations');
		expect(areaOf('topics/foundations')).toBeUndefined();
		expect(areaOf('docs/start-here')).toBeUndefined();
	});
	it('orders known areas first, new ones alphabetically after', () => {
		expect(['zeta', 'advanced', 'alpha', 'foundations'].sort(compareAreas)).toEqual(['foundations', 'advanced', 'alpha', 'zeta']);
	});
});

describe('prerequisiteDepths', () => {
	it('is the longest chain and survives cycles', () => {
		const d = prerequisiteDepths(
			new Map([
				['a', []],
				['b', ['a']],
				['c', ['a', 'b']],
				['x', ['y']],
				['y', ['x']],
			]),
		);
		expect(d.get('a')).toBe(0);
		expect(d.get('c')).toBe(2);
		expect([d.get('x'), d.get('y')].sort()).toEqual([1, 2]);
	});
});

describe('buildAlgorithmMap', () => {
	const en = buildAlgorithmMap(docs, 'en', BASE);
	const vi = buildAlgorithmMap(docs, 'vi', BASE);
	const chip = (m: typeof en, id: string) => m.levels.flatMap((l) => l.areas.flatMap((a) => a.chips)).find((c) => c.id === id)!;

	it('groups topic pages by level then area, skipping drafts and non-topic pages', () => {
		expect(en.levels.map((l) => l.level)).toEqual([0, 1]);
		expect(en.levels[0].areas.map((a) => a.area)).toEqual(['foundations']);
		expect(en.levels[1].areas[0].chips.map((c) => c.id)).toEqual([
			'topics/data-structures/dsu',
			'topics/data-structures/fenwick-tree',
			'topics/data-structures/segment-tree',
		]);
		expect(en.total).toBe(5);
		expect(en.areas.map((a) => a.area)).toEqual(['foundations', 'data-structures']);
	});
	it('gives a page without a level the most common level of its area', () => {
		expect(chip(en, 'topics/data-structures/dsu').level).toBe(1);
	});
	it('orders chips in a cell by prerequisite depth', () => {
		expect(en.levels[0].areas[0].chips.map((c) => c.title)).toEqual(['C++ Language', 'Prefix Sums']);
	});
	it('counts reviewed pages per level and overall', () => {
		expect(en.levels.map((l) => [l.reviewed, l.total])).toEqual([
			[1, 2],
			[0, 3],
		]);
		expect(en.reviewed).toBe(1);
	});
	it('keeps only prerequisites on the map, deduplicated, and finds dependents', () => {
		const f = chip(en, 'topics/data-structures/fenwick-tree');
		expect(f.prereqs).toEqual(['topics/foundations/patterns/prefix-sums']);
		expect(f.dependents).toEqual(['topics/data-structures/segment-tree']);
		expect(chip(en, 'topics/foundations/cpp-language').dependents).toEqual(['topics/foundations/patterns/prefix-sums']);
	});
	it('links area headers to the overview page in the right language', () => {
		expect(en.levels[0].areas[0]).toMatchObject({ title: 'Foundations', href: `${BASE}topics/foundations/`, fallback: false });
		expect(vi.levels[0].areas[0]).toMatchObject({ title: 'Nền tảng (VI)', href: `${BASE}vi/topics/foundations/`, fallback: false });
		expect(vi.levels[1].areas[0]).toMatchObject({ title: 'Cấu trúc dữ liệu', href: `${BASE}topics/data-structures/`, fallback: true });
	});
	it('uses Vietnamese titles and links when a twin exists, English with a fallback flag otherwise', () => {
		expect(chip(vi, 'topics/data-structures/fenwick-tree')).toMatchObject({
			title: 'Cây Fenwick',
			href: `${BASE}vi/topics/data-structures/fenwick-tree/`,
			fallback: false,
		});
		expect(chip(vi, 'topics/data-structures/segment-tree')).toMatchObject({
			title: 'Segment Tree',
			href: `${BASE}topics/data-structures/segment-tree/`,
			fallback: true,
		});
		expect(chip(en, 'topics/data-structures/fenwick-tree').fallback).toBe(false);
	});
});
