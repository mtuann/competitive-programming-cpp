import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { pageKey } from '../components/finder/progress';
import { crumbs, neighbors, searchNames, whatNext, type NavGroup, type NavLink } from './page-nav';
import aliases from './search-aliases.json';

const link = (id: string, isCurrent = false): NavLink => ({ type: 'link', label: id, href: `/b/${id}`, isCurrent });
const group = (label: string, ...entries: (NavLink | NavGroup)[]): NavGroup => ({ type: 'group', label, entries });
const idOf = (h: string) => pageKey(h, '/b/');
const bar = (current: string) => {
	const l = (id: string) => link(id, id === current);
	return [
		l('docs/start-here/'),
		l('docs/for-teachers/'),
		l('docs/setup/'),
		group('Zero', l('docs/zero/')),
		group('Learn', l('topics/'), group('Graphs', l('topics/graphs/'), l('topics/graphs/lca/'))),
		group('Practice', l('practice/'), l('practice/notes/')),
		group('Reference', l('notebook/'), l('notebook/#hot-sheets'), l('docs/glossary/')),
	];
};
const near = (current: string) => {
	const { prev, next } = neighbors(bar(current), idOf, ['docs/for-teachers']);
	return [prev?.label, next?.label];
};

describe('page navigation', () => {
	it('keeps previous / next inside one part of the site', () => {
		expect(near('docs/start-here/')).toEqual([undefined, 'docs/setup/']);
		expect(near('docs/zero/')).toEqual(['docs/setup/', 'topics/']);
		expect(near('topics/graphs/lca/')).toEqual(['topics/graphs/', undefined]);
		expect(near('practice/')).toEqual([undefined, 'practice/notes/']);
		expect(near('docs/for-teachers/')).toEqual([undefined, undefined]);
		expect(near('notebook/')).toEqual([undefined, 'docs/glossary/']);
		expect(near('nowhere')).toEqual([undefined, undefined]);
	});

	it('reads the links of "What to learn next", inline or as a list', () => {
		expect(whatNext('x\n\n**What to learn next:** [LCA](../lca/), then [Tree DP](../../dp/tree-dp/#x)\nand [LCA](../lca/).\n\n[no](../no/)', 'topics/graphs/trees')).toEqual(['topics/graphs/lca', 'topics/dp/tree-dp']);
		expect(whatNext('**Học gì tiếp theo:**\n\n- [LCA](../lca/)\n- [S](../../../practice/)', 'vi/topics/graphs/trees')).toEqual(['topics/graphs/lca']);
		expect(whatNext('nothing', 'topics/graphs/trees')).toEqual([]);
	});

	it('finds a next step on nearly every topic page', () => {
		const root = new URL('../content/docs/', import.meta.url);
		const ids = readdirSync(new URL('topics/', root), { recursive: true }).map(String).filter((f) => f.includes('/') && f.endsWith('.mdx')).map((f) => `topics/${f.slice(0, -4)}`);
		for (const l of ['', 'vi/']) {
			const without = ids.filter((id) => whatNext(readFileSync(new URL(`${l}${id}.mdx`, root), 'utf8'), l + id).length === 0);
			expect(without.length, without.join(' ')).toBeLessThan(10);
		}
	});

	it('gives the way up from pages outside the sidebar', () => {
		const ids = (r: string) => crumbs(r, () => 'topics/graphs/lca', () => 'notebook/graph-cheatsheet').map((c) => c.id);
		expect(ids('practice/ladders/graphs')).toEqual(['practice', 'practice/ladders']);
		expect(ids('practice/ladders/graphs/lca')).toEqual(['practice', 'practice/ladders', 'practice/ladders/graphs', 'topics/graphs/lca']);
		expect(ids('practice/ladders/graphs/lca/x')).toEqual(['practice', 'practice/ladders', 'practice/ladders/graphs', 'topics/graphs/lca', 'practice/ladders/graphs/lca']);
		expect(ids('notebook/lca-hot-sheet')).toEqual(['notebook', 'notebook/graph-cheatsheet', 'topics/graphs/lca']);
		expect(ids('practice/mixed-rounds/a')).toEqual(['practice', 'practice/mixed-rounds']);
		expect(ids('topics/graphs/lca')).toEqual([]);
	});

	it('collects search names: title, aliases, English title, forms without đ', () => {
		const a = { en: ['Dijkstra'], vi: ['đường ngắn'] };
		expect(searchNames({ title: 'Shortest Paths', aliases: a, vi: false, topic: true })).toEqual(['Shortest Paths', 'Dijkstra']);
		expect(searchNames({ title: 'Đường đi ngắn nhất', aliases: a, englishTitle: 'Shortest Paths', vi: true, topic: true })).toEqual(['Đường đi ngắn nhất', 'Dijkstra', 'đường ngắn', 'Shortest Paths', 'duong di ngan nhat', 'duong ngan']);
		expect(searchNames({ title: 'Practice', vi: false, topic: false })).toEqual([]);
	});

	it('names only pages that exist in search-aliases.json', () => {
		const root = new URL('../content/docs/', import.meta.url);
		for (const [id, a] of Object.entries(aliases).filter(([k]) => k !== '$comment')) {
			expect(existsSync(new URL(`${id}.mdx`, root)), id).toBe(true);
			expect(Array.isArray((a as { en: string[] }).en) && Array.isArray((a as { vi: string[] }).vi), id).toBe(true);
		}
	});
});
