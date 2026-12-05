import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	areaOf,
	buildAlgorithmMap,
	compareAreas,
	learningSort,
	localizedLink,
	pageHref,
	PrerequisiteCycleError,
	prerequisiteDepths,
	type DocInput,
} from './algorithm-map';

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
	{
		id: 'topics/data-structures/segment-tree',
		title: 'Segment Tree',
		level: 1,
		prerequisites: ['topics/data-structures/fenwick-tree'],
		related: ['topics/data-structures/dsu', 'topics/data-structures/fenwick-tree', 'topics/graphs/missing', 'topics/data-structures/segment-tree'],
	},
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
	it('is the longest chain', () => {
		const d = prerequisiteDepths(
			new Map([
				['a', []],
				['b', ['a']],
				['c', ['a', 'b']],
				['d', ['c', 'off-map']],
			]),
		);
		expect([...d]).toEqual([
			['a', 0],
			['b', 1],
			['c', 2],
			['d', 3],
		]);
	});
	it('refuses cycles instead of cutting them, naming the cycle', () => {
		const cyclic = new Map([
			['a', []],
			['x', ['a', 'y']],
			['y', ['z']],
			['z', ['x']],
		]);
		expect(() => prerequisiteDepths(cyclic)).toThrow(PrerequisiteCycleError);
		try {
			prerequisiteDepths(cyclic);
		} catch (e) {
			expect((e as PrerequisiteCycleError).cycle).toEqual(['x', 'y', 'z', 'x']);
			expect((e as Error).message).toContain('lint_topics.py');
		}
		expect(() => prerequisiteDepths(new Map([['s', ['s']]]))).toThrow(PrerequisiteCycleError);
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
	it('keeps related pages on the map as secondary info, never as prerequisites or dependents', () => {
		const s = chip(en, 'topics/data-structures/segment-tree');
		expect(s.related).toEqual(['topics/data-structures/dsu']);
		expect(s.prereqs).toEqual(['topics/data-structures/fenwick-tree']);
		expect(chip(en, 'topics/data-structures/dsu').dependents).toEqual([]);
		expect(chip(en, 'topics/data-structures/fenwick-tree').related).toEqual([]);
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

describe('learningSort', () => {
	const page = (id: string, depth: number, prereqs: string[] = []) => ({ id, depth, prereqs });
	it('puts prerequisites first, then the learning order, then the shorter chain, then the route', () => {
		const items = [page('d', 0), page('c', 1, ['b']), page('b', 0), page('a', 0), page('e', 2, ['c'])];
		expect(learningSort(items, []).map((x) => x.id)).toEqual(['a', 'b', 'd', 'c', 'e']);
		expect(learningSort(items, ['c', 'd', 'b']).map((x) => x.id)).toEqual(['d', 'b', 'c', 'a', 'e']);
	});
	it('ignores prerequisites outside the list', () => {
		expect(learningSort([page('y', 3, ['elsewhere']), page('x', 5, ['y'])], []).map((x) => x.id)).toEqual(['y', 'x']);
	});
});

/** Minimal front matter reader for the consistency check below (title, level, prerequisites, draft). */
function readTopicDocs(dir: URL): DocInput[] {
	const out: DocInput[] = [];
	const walk = (url: URL, rel: string) => {
		for (const e of readdirSync(url, { withFileTypes: true })) {
			if (e.isDirectory()) walk(new URL(`${e.name}/`, url), `${rel}${e.name}/`);
			else if (/\.mdx?$/.test(e.name)) {
				const text = readFileSync(new URL(e.name, url), 'utf8');
				const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
				const level = /^level:\s*(\d+)\s*$/m.exec(fm)?.[1];
				const block = /^prerequisites:[ \t]*\r?\n((?:[ \t]+-.*(?:\r?\n|$))*)/m.exec(fm)?.[1] ?? '';
				out.push({
					id: `${rel}${e.name.replace(/\.mdx?$/, '')}`,
					title: /^title:\s*"?(.*?)"?\s*$/m.exec(fm)?.[1] ?? '',
					level: level === undefined ? undefined : Number(level),
					prerequisites: block.split('\n').map((l) => l.trim().replace(/^-\s*/, '').replace(/^['"]|['"]$/g, '')).filter(Boolean),
					draft: /^draft:\s*true\s*$/m.test(fm),
				});
			}
		}
	};
	walk(dir, 'topics/');
	return out;
}

describe('sidebar "Learn" group (scripts/build_sidebar.py)', () => {
	type Item = { label: string; slug?: string; items?: Item[] };
	type Spec = { label?: string; overview?: string; further?: boolean; routes?: string[]; subgroups?: { label: string; overview?: string; routes: string[] }[] };
	const sidebar: Item[] = JSON.parse(readFileSync(new URL('../../sidebar.json', import.meta.url), 'utf8'));
	const levels = JSON.parse(readFileSync(new URL('../../lib/levels.json', import.meta.url), 'utf8'));
	const table: { order: string[]; groups: Record<string, Spec> } = levels.sidebarGroups;
	const learn = sidebar.find((g) => g.label === 'Learn')!;
	const topicDocs = readTopicDocs(new URL('../../content/docs/topics/', import.meta.url));
	const map = buildAlgorithmMap(topicDocs, 'en', BASE);
	const slugs = (items: Item[]): string[] => items.flatMap((i) => (i.items ? slugs(i.items) : i.slug ? [i.slug] : []));
	const groups = learn.items!.filter((g) => g.items);
	const tableRoutes = (spec: Spec) => [...(spec.routes ?? []), ...(spec.subgroups ?? []).flatMap((s) => s.routes)];
	const listed = new Set(Object.values(table.groups).flatMap(tableRoutes));
	const pages = topicDocs.filter((d) => d.level !== undefined && !d.draft);

	it('places every topic page and every area overview exactly once', () => {
		const all = slugs(learn.items!);
		const overviews = topicDocs.filter((d) => d.level === undefined && d.id.split('/').length === 2).map((d) => d.id);
		for (const id of [...pages.map((d) => d.id), ...overviews]) expect(all.filter((s) => s === id).length, id).toBe(1);
		expect(new Set(all).size).toBe(all.length);
	});

	it('lists the sidebarGroups table in its order, each page in the group and sub-group the table gives', () => {
		const ids = table.order.filter((id) => table.groups[id] || pages.some((d) => areaOf(d.id) === id));
		expect(groups.length).toBeGreaterThanOrEqual(ids.length);
		ids.forEach((id, i) => {
			const spec = table.groups[id];
			const group = groups[i];
			if (spec?.label) expect(group.label).toBe(spec.label);
			else expect(group.items![0].slug).toBe(`topics/${id}`);
			for (const sub of spec?.subgroups ?? []) {
				const box = group.items!.find((x) => x.items && x.label === sub.label);
				expect(box, `${id} / ${sub.label}`).toBeDefined();
				expect(new Set(slugs(box!.items!))).toEqual(new Set([...(sub.overview ? [sub.overview] : []), ...sub.routes]));
			}
			if (spec?.routes) for (const r of spec.routes) expect(slugs(group.items!)).toContain(r);
		});
	});

	it('keeps prerequisites first inside every group and sub-group', () => {
		const prereqs = new Map(pages.map((d) => [d.id, (d.prerequisites ?? []).map((q) => q.replace(/\/$/, ''))]));
		const check = (items: Item[]) => {
			const order = slugs(items);
			order.forEach((id, i) => {
				for (const q of prereqs.get(id) ?? []) if (order.includes(q)) expect(order.indexOf(q), `${q} before ${id}`).toBeLessThan(i);
			});
			for (const x of items) if (x.items) check(x.items);
		};
		for (const g of groups) check(g.items!);
	});

	it('orders an area that the table does not regroup exactly like the map', () => {
		for (const { area } of map.areas) {
			if (table.groups[area] || pages.some((d) => areaOf(d.id) === area && listed.has(d.id))) continue;
			const group = groups.find((g) => g.items![0].slug === `topics/${area}`)!;
			const fromMap = map.levels.flatMap((l) => l.areas.filter((a) => a.area === area).flatMap((a) => a.chips.map((c) => c.id)));
			expect(slugs(group.items!).slice(1), area).toEqual(fromMap);
		}
	});
});
