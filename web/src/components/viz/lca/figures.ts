/**
 * Figures and numbers of the LCA page (EN and VI import the same functions). Every frame is one step of the
 * page definition (lca.ts) on the worked example, picked by what happens in it; figures.test.ts asserts every
 * number the page prints. Vertices are printed 1..n (engine id + 1).
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { TOStep, TreeInput } from '../engines/tree-ops/types';
import { EXAMPLE, QUERY, lcaPageDef, type LcaResult } from './lca';

export { EXAMPLE, QUERY, lcaPageDef };

export function lcaRun(t: TreeInput = EXAMPLE, sel: Record<string, number> = QUERY): TOStep[] {
	return collect(lcaPageDef.run(t, sel), 2000);
}

export function lcaResult(t: TreeInput = EXAMPLE, sel: Record<string, number> = QUERY): LcaResult {
	const st = lcaRun(t, sel);
	return st[st.length - 1].state.result as unknown as LcaResult;
}

/** Step indices of the worked example (query lca(12, 7)), in page order. */
export function lcaFrames() {
	const st = lcaRun();
	const idx = (pred: (s: TOStep) => boolean) => st.findIndex(pred);
	const fills = st.map((s, i) => (s.msg === 'fill' ? i : -1)).filter((i) => i >= 0);
	const lifts = st.map((s, i) => (s.msg === 'lift' ? i : -1)).filter((i) => i >= 0);
	return {
		/** the BFS is over: row k = 0 (parents) and depths are complete */
		bfsDone: fills[0] - 1,
		/** row k = 1 (grandparents) */
		row1: fills[0],
		/** the whole table (overview figure) */
		tableDone: fills[fills.length - 1],
		/** the deeper vertex 12 has been lifted to depth 3 */
		lifted: lifts[lifts.length - 1],
		/** k = 2: the same ancestor, skip */
		skip2: idx((s) => s.msg === 'skip' && s.vars?.k === 2),
		/** k = 1: different ancestors, jump both */
		jump1: idx((s) => s.msg === 'jump' && s.vars?.k === 1),
		last: st.length - 1,
		count: st.length,
	};
}

/** Brute force: walk up parent pointers (engine ids). */
export function bruteLca(t: TreeInput, a: number, b: number): number {
	const anc = new Set<number>();
	for (let u = a; u >= 0; u = t.parent[u]) anc.add(u);
	let u = b;
	while (!anc.has(u)) u = t.parent[u];
	return u;
}

/** k-th ancestor by bits (k <= depth), engine ids. */
export function kthAncestor(r: LcaResult, v: number, k: number): number {
	let u = v;
	for (let j = 0; j < r.logn; j += 1) if (k & (1 << j)) u = r.up[j][u];
	return u;
}

/** The vertex k edges from u on the path u → v (0 <= k <= dist), engine ids. */
export function kthOnPath(t: TreeInput, u: number, v: number, k: number): number {
	const r = lcaResult(t, { a: u, b: v });
	const left = r.depth[u] - r.depth[r.lca];
	const right = r.depth[v] - r.depth[r.lca];
	return k <= left ? kthAncestor(r, u, k) : kthAncestor(r, v, left + right - k);
}

export function dist(t: TreeInput, u: number, v: number): number {
	return lcaResult(t, { a: u, b: v }).dist;
}

/** Bits of a jump length, largest first: 13 → [8, 4, 1]. */
export function powersOf(k: number): number[] {
	const out: number[] = [];
	for (let j = 30; j >= 0; j -= 1) if (k & (1 << j)) out.push(1 << j);
	return out;
}

/** LOG of the template: the smallest L with 2^L > n. */
export function logOf(n: number): number {
	let L = 1;
	while (1 << L <= n) L += 1;
	return L;
}

/** Memory of the template at n vertices (bytes): jump table, adjacency lists, depth and order. */
export function memory(n: number) {
	const LOG = logOf(n);
	const upInts = LOG * (n + 1) * 4;
	const upHeaders = LOG * 24;
	const adj = 2 * (n - 1) * 4 + (n + 1) * 24;
	const depthOrder = 2 * (n + 1) * 4;
	// Euler tour + sparse table: 2n - 1 tour entries, floor(log2(2n - 1)) + 1 levels of ints
	const tour = 2 * n - 1;
	const stLevels = Math.floor(Math.log2(tour)) + 1;
	return { LOG, upInts, upHeaders, adj, depthOrder, total: upInts + upHeaders + adj + depthOrder, tour, stLevels, sparse: stLevels * tour * 4 };
}

/** Operation counts of How Far It Scales (n vertices, q queries). */
export function cost(n: number, q: number) {
	const LOG = logOf(n);
	return { LOG, build: n * LOG, perQuery: 2 * LOG, queries: q * 2 * LOG, bruteChain: q * n };
}

const T = {
	en: {
		cx: 'lca(12, 9) after lifting 12 to 4: the rule "stop at the first k where the ancestors are equal" (red) answers 1; the template skips every equal row and answers up[0][4] = 2',
		a: 'up[k][a=4]',
		b: 'up[k][b=9]',
		wrong: 'first equal → stop',
	},
	vi: {
		cx: 'lca(12, 9) sau khi nâng 12 lên 4: quy tắc "dừng ở k đầu tiên mà hai tổ tiên bằng nhau" (đỏ) trả lời 1; template bỏ qua mọi hàng bằng nhau và trả lời up[0][4] = 2',
		a: 'up[k][a=4]',
		b: 'up[k][b=9]',
		wrong: 'bằng nhau đầu tiên → dừng',
	},
};

/** Counterexample: for lca(12, 9) (engine ids 11, 8), the rows k = LOG-1 … 0 of a = 4 and b = 9 after lifting. */
export function stopAtEqualMatrix(lang: Lang) {
	const r = lcaResult(EXAMPLE, { a: 11, b: 8 });
	const a = 3;
	const b = 8;
	const ks = Array.from({ length: r.logn }, (_, i) => r.logn - 1 - i);
	const rowA = ks.map((k) => r.up[k][a] + 1);
	const rowB = ks.map((k) => r.up[k][b] + 1);
	const first = ks.findIndex((k) => r.up[k][a] === r.up[k][b]);
	const marks: Record<string, Mark> = { [`0,${first}`]: 'bad', [`1,${first}`]: 'bad', [`0,${ks.length - 1}`]: 'done', [`1,${ks.length - 1}`]: 'done' };
	return {
		rows: [rowA, rowB],
		rowHeaders: [T[lang].a, T[lang].b],
		colHeaders: ks.map((k) => `k=${k}`),
		marks,
		caption: T[lang].cx,
	};
}

/** The answers of the counterexample: the wrong rule and the template (page labels). */
export function stopAtEqualAnswers() {
	const r = lcaResult(EXAMPLE, { a: 11, b: 8 });
	const ks = Array.from({ length: r.logn }, (_, i) => r.logn - 1 - i);
	const first = ks.find((k) => r.up[k][3] === r.up[k][8])!;
	return { wrongAnswer: r.up[first][3] + 1, rightAnswer: r.lca + 1 };
}
