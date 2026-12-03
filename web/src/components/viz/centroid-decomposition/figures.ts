/**
 * Figures and numbers of the Centroid Decomposition page (EN and VI import the same functions). Every frame is one
 * step of the page definition (centroid.ts) on the worked example, picked by what happens in it; figures.test.ts
 * asserts every number the page prints. Vertices are printed 1..n (engine id + 1).
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { TOStep, TreeInput } from '../engines/tree-ops/types';
import { EXAMPLE, cdPageDef, letter, type CdResult } from './centroid';

export { EXAMPLE, cdPageDef, letter };

export function cdRun(t: TreeInput = EXAMPLE): TOStep[] {
	return collect(cdPageDef.run(t, {}), 2000);
}

export function cdResult(t: TreeInput = EXAMPLE): CdResult {
	const st = cdRun(t);
	return st[st.length - 1].state.result as unknown as CdResult;
}

/** Step indices of the worked example, in page order. */
export function cdFrames() {
	const st = cdRun();
	const all = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	const sizes = all('sizes');
	const walks = all('walk');
	const found = all('found');
	return {
		/** sizes of the whole tree counted from vertex 1 */
		sizes0: sizes[0],
		/** the walk has reached 2 (first move) */
		walk1: walks[0],
		/** first centroid found: 3 */
		found0: found[0],
		/** the component of 4 (6 vertices) with its sizes */
		sizes4: sizes[2],
		/** its centroid 6 */
		found6: found[2],
		last: st.length - 1,
		count: st.length,
	};
}

/** Letters of a plan, vertex 1 first. */
export const plan = (level: number[]) => level.map(letter).join(' ');

/** A path 1 - 2 - ... - n drawn rooted at 1. */
export const pathTree = (n: number): TreeInput => ({ n, parent: Array.from({ length: n }, (_, v) => v - 1), root: 0 });

/** Levels when every round removes the entry vertex instead of the centroid (on a path: an endpoint). */
export function entryLevels(t: TreeInput): number[] {
	const n = t.n;
	const adj: number[][] = Array.from({ length: n }, () => []);
	t.parent.forEach((p, v) => p >= 0 && (adj[p].push(v), adj[v].push(p)));
	const removed = Array(n).fill(false);
	const level = Array(n).fill(-1);
	const todo: [number, number][] = [[t.root, 0]];
	while (todo.length) {
		const [e, lv] = todo.pop()!;
		level[e] = lv;
		removed[e] = true;
		for (const v of adj[e]) if (!removed[v]) todo.push([v, lv + 1]);
	}
	return level;
}

const T = {
	en: { cx: 'A path of 10 vertices. Removing the entry vertex (an end of the path) every time needs 10 letters, one per level; removing centroids needs 4.', a: 'entry vertex', b: 'centroid' },
	vi: { cx: 'Một đường đi 10 đỉnh. Lần nào cũng xóa đỉnh vào (một đầu đường đi) thì cần 10 chữ, mỗi tầng một chữ; xóa trọng tâm chỉ cần 4.', a: 'đỉnh vào', b: 'trọng tâm' },
};

/** Counterexample: removing any vertex instead of a centroid (the path of 10 of the statement's sample 2). */
export function entryVsCentroidMatrix(lang: Lang) {
	const t = pathTree(10);
	const bad = entryLevels(t);
	const good = cdResult(t).level;
	const marks: Record<string, Mark> = {};
	bad.forEach((lv, v) => lv >= 4 && (marks[`0,${v}`] = 'bad'));
	good.forEach((lv, v) => lv === 0 && (marks[`1,${v}`] = 'done'));
	return {
		rows: [bad.map(letter), good.map(letter)],
		rowHeaders: [T[lang].a, T[lang].b],
		colHeaders: Array.from({ length: 10 }, (_, v) => v + 1),
		marks,
		caption: T[lang].cx,
	};
}

/** Memory (bytes) and work of the template at n vertices (How Far It Scales, Check Yourself). */
export function costs(n: number) {
	let levels = 0;
	while (1 << levels <= n) levels += 1; // floor(log2 n) + 1 levels at most
	const ancDist = 2 * n * levels * 4;
	const headers = 2 * (n + 1) * 24;
	const adjTwice = 2 * (2 * (n - 1) * 4 + (n + 1) * 24);
	const arrays = 6 * (n + 1) * 4 + (n + 1);
	return { levels, work: n * levels, ancDist, headers, adjTwice, arrays, total: ancDist + headers + adjTwice + arrays };
}

/** Nearest marked vertex with best[c] along the centroid ancestors (Variants), engine ids. */
export function nearestMarked(r: CdResult, marked: number[], v: number): number {
	const best = new Map<number, number>();
	for (const x of marked) r.anc[x].forEach((c, i) => best.set(c, Math.min(best.get(c) ?? Infinity, r.dist[x][i])));
	return Math.min(...r.anc[v].map((c, i) => (best.get(c) ?? Infinity) + r.dist[v][i]));
}
