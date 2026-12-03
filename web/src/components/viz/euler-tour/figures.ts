/**
 * Figures of the Euler Tour / Subtree Queries page (EN and VI import the same functions). Every frame is one step
 * of the tree-ops run of tour.ts on the worked example (the 8-vertex tree of the Trees page, values = digits of pi),
 * picked by what happens in it; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { TOStep, TreeInput } from '../engines/tree-ops/types';
import { EXAMPLE, tourDef, valueOf, type TourResult } from './tour';

export { EXAMPLE, tourDef };

const DEFAULT_SEL = { s: 4, w: 3 };

export function tourRun(t: TreeInput = EXAMPLE, sel: Record<string, number> = DEFAULT_SEL): TOStep[] {
	return collect(tourDef.run(t, sel), 2000);
}

export function tourResult(t: TreeInput = EXAMPLE, sel: Record<string, number> = DEFAULT_SEL): TourResult {
	const st = tourRun(t, sel);
	return st[st.length - 1].state.result as unknown as TourResult;
}

const find = (steps: TOStep[], msg: string, args: Record<string, number>) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order (args are page labels 1..n). */
export function tourFrames() {
	const st = tourRun();
	return {
		/** 3 is left: its subtree {3, 6, 7} got the times 2..4 */
		leaveThree: find(st, 'leave', { u: 3 }),
		/** back at 5, the DFS enters 2 at time 6 */
		enterTwo: find(st, 'enter', { v: 2 }),
		/** the root is left: the tour is complete, tout[1] = 8 */
		leaveRoot: find(st, 'leave', { u: 1 }),
		fill: st.findIndex((s) => s.msg === 'fill'),
		query: st.findIndex((s) => s.msg === 'query'),
		update: st.findIndex((s) => s.msg === 'update'),
		requery: st.length - 1,
		count: st.length,
	};
}

/** Brute force: the subtree of s (1-based) by walking up from every vertex; the sum of its values. */
export function subtreeSumBrute(t: TreeInput, s: number, value: (v: number) => number = valueOf): number {
	let sum = 0;
	for (let v = 0; v < t.n; v += 1)
		for (let u = v; u >= 0; u = t.parent[u])
			if (u === s - 1) {
				sum += value(v + 1);
				break;
			}
	return sum;
}

/** BFS order of a tree, children in increasing id (page labels 1..n). */
export function bfsOrder(t: TreeInput = EXAMPLE): number[] {
	const ch: number[][] = Array.from({ length: t.n }, () => []);
	t.parent.forEach((p, v) => p >= 0 && ch[p].push(v));
	const order = [t.root];
	for (let i = 0; i < order.length; i += 1) order.push(...ch[order[i]]);
	return order.map((v) => v + 1);
}

/** Vertices of the subtree of s (page labels). */
export function subtreeOf(s: number, t: TreeInput = EXAMPLE): number[] {
	const out: number[] = [];
	for (let v = 0; v < t.n; v += 1)
		for (let u = v; u >= 0; u = t.parent[u])
			if (u === s - 1) {
				out.push(v + 1);
				break;
			}
	return out;
}

const T = {
	en: {
		dfs: 'DFS entry order: the subtree of 5 is one block',
		bfs: 'BFS order: the subtree of 5 is split (red = a gap inside the span)',
	},
	vi: {
		dfs: 'Thứ tự vào DFS: cây con của 5 là một khối',
		bfs: 'Thứ tự BFS: cây con của 5 bị tách (đỏ = khe hở bên trong)',
	},
};

/** Counterexample figure: the subtree of s in DFS entry order (contiguous) and in BFS order (not contiguous). */
export function orderStrips(lang: Lang, s = 5) {
	const sub = new Set(subtreeOf(s));
	const strip = (order: number[], title: string) => {
		const pos = order.map((v, i) => (sub.has(v) ? i : -1)).filter((i) => i >= 0);
		const lo = Math.min(...pos);
		const hi = Math.max(...pos);
		const marks: Record<number, Mark> = {};
		order.forEach((v, i) => {
			if (sub.has(v)) marks[i] = 'range';
			else if (i > lo && i < hi) marks[i] = 'bad';
		});
		return { values: order, marks, indexBase: 1, caption: title };
	};
	return {
		dfs: strip(tourResult().order, T[lang].dfs),
		bfs: strip(bfsOrder(), T[lang].bfs),
	};
}

/**
 * Memory of the template at n vertices (bytes, 4-byte int, 8-byte long long, 24-byte vector header):
 * adjacency lists, the five int arrays of euler_tour (tin, tout, order, parent, next) and its stack,
 * the Fenwick tree and the value array (long long).
 */
export function memoryBytes(n: number) {
	const adj = 2 * (n - 1) * 4 + (n + 1) * 24;
	const tour = 5 * (n + 1) * 4 + n * 4;
	const fenwick = 2 * (n + 1) * 8;
	return { adj, tour, fenwick, total: adj + tour + fenwick };
}

/** Operation counts behind the "fits in 1 second?" table: brute force q * n on a chain vs the tour + Fenwick. */
export function opCounts(n: number, q = n) {
	const log = Math.ceil(Math.log2(n + 1));
	return { brute: q * n, fast: 3 * n + n * log + q * 2 * log };
}

/** f[v] = sum of the values on the path root .. v (page labels; index 0 unused). */
export function rootPathSums(t: TreeInput = EXAMPLE, value: (v: number) => number = valueOf): number[] {
	const f = Array(t.n + 1).fill(0);
	for (let v = 0; v < t.n; v += 1) for (let u = v; u >= 0; u = t.parent[u]) f[v + 1] += value(u + 1);
	return f;
}
