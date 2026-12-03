/**
 * Figures and numbers of the Heavy-Light Decomposition page (EN and VI import the same functions). Every frame is
 * one step of the page definition (hld.ts) on the worked example, picked by what happens in it; figures.test.ts
 * asserts every number the page prints. Vertices and positions are printed 1..n.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { TOStep, TreeInput } from '../engines/tree-ops/types';
import { EXAMPLE, QUERY, VALS, hldPageDef, type HldResult } from './hld';

export { EXAMPLE, QUERY, VALS, hldPageDef };

export function hldRun(t: TreeInput = EXAMPLE, sel: Record<string, number> = QUERY): TOStep[] {
	return collect(hldPageDef.run(t, sel), 2000);
}

export function hldResult(t: TreeInput = EXAMPLE, sel: Record<string, number> = QUERY): HldResult {
	const st = hldRun(t, sel);
	return st[st.length - 1].state.result as unknown as HldResult;
}

/** Step indices of the worked example (query 8 - 11), in page order. */
export function hldFrames() {
	const st = hldRun();
	const all = (pred: (s: TOStep) => boolean) => st.map((s, i) => (pred(s) ? i : -1)).filter((i) => i >= 0);
	const sizes = all((s) => s.msg.startsWith('size_'));
	const chains = all((s) => s.msg.startsWith('chain'));
	const segs = all((s) => s.msg === 'seg');
	return {
		/** child 4 of 2 replaces 5 as the heavy child */
		heavy2: sizes.find((i) => st[i].vars?.u === 2 && st[i].vars?.v === 4)!,
		/** all sizes and heavy children known */
		sizesDone: sizes[sizes.length - 1],
		/** the first chain 1-2-4-6-12 */
		chain1: chains[0],
		/** every chain laid out (overview) */
		chainsDone: chains[chains.length - 1],
		seg1: segs[0],
		seg2: segs[1],
		last: st.length - 1,
		count: st.length,
	};
}

/** Brute force: walk the path with parent pointers (engine ids), max of the values. */
export function bruteMax(t: TreeInput, a: number, b: number): number {
	const depth = (v: number) => {
		let d = 0;
		for (let x = v; t.parent[x] >= 0; x = t.parent[x]) d += 1;
		return d;
	};
	const val = (v: number) => VALS[v % VALS.length];
	let res = Math.max(val(a), val(b));
	let u = a;
	let w = b;
	while (u !== w) {
		if (depth(u) < depth(w)) [u, w] = [w, u];
		u = t.parent[u];
		res = Math.max(res, val(u));
	}
	return res;
}

/**
 * A comb: a spine 1 - 2 - ... - k, and every spine vertex i < k also has a leaf child with a smaller id than its
 * spine child (ids: spine vertex i is 2i - 1, its leaf 2i, its spine child 2i + 1). Returns the number of light
 * edges on the path from the bottom of the spine to the root, with the heavy child chosen by size or as the first child.
 */
export function combLightEdges(k: number) {
	const n = 2 * k - 1;
	const parent = Array(n).fill(-1);
	for (let i = 1; i < k; i += 1) {
		const s = 2 * (i - 1); // engine id of spine vertex i
		parent[s + 1] = s; // leaf
		parent[s + 2] = s; // next spine vertex
	}
	const t: TreeInput = { n, parent, root: 0 };
	const bySize = hldResult(t, { a: n - 1, b: 0 });
	let firstChild = 0;
	for (let x = n - 1; parent[x] >= 0; x = parent[x]) if (x !== parent[x] + 1) firstChild += 1;
	let light = 0;
	for (let x = n - 1; parent[x] >= 0; x = parent[x]) if (bySize.heavy[parent[x]] !== x) light += 1;
	return { n, bySize: light, firstChild, segmentsBySize: bySize.segments.length };
}

const T = {
	en: { cx: 'A comb (a spine with one leaf on each spine vertex). Light edges on the path from the bottom of the spine to the root: heavy child by subtree size vs "the first child in the list" (the leaf).', a: 'largest subtree', b: 'first child' },
	vi: { cx: 'Một cây răng lược (một xương sống, mỗi đỉnh trên xương sống có thêm một lá). Số cạnh nhẹ trên đường đi từ đáy xương sống lên gốc: con nặng theo kích thước cây con so với "con đầu tiên trong danh sách" (chiếc lá).', a: 'cây con lớn nhất', b: 'con đầu tiên' },
};

export const COMB_KS = [4, 8, 16, 32, 64];

/** Counterexample: choosing the heavy child by anything but size loses the O(log n) bound. */
export function combMatrix(lang: Lang) {
	const rows = COMB_KS.map((k) => combLightEdges(k));
	const marks: Record<string, Mark> = {};
	rows.forEach((_, j) => ((marks[`0,${j}`] = 'done'), (marks[`1,${j}`] = 'bad')));
	return {
		rows: [rows.map((r) => r.bySize), rows.map((r) => r.firstChild)],
		rowHeaders: [T[lang].a, T[lang].b],
		colHeaders: rows.map((r) => `n=${r.n}`),
		marks,
		caption: T[lang].cx,
	};
}

/** How Far It Scales: memory (bytes) of the template and operation counts at n vertices and q queries. */
export function costs(n: number, q: number) {
	let lg = 0;
	while (2 << lg <= n) lg += 1; // floor(log2 n): light edges on one root path
	const logN = Math.ceil(Math.log2(n));
	const seg = 2 * (n + 1) * 8; // long long bottom-up segment tree
	const ints = 6 * (n + 1) * 4; // parent, depth, sz, heavy, head, pos
	const adj = 2 * (n - 1) * 4 + (n + 1) * 24;
	const vals = (n + 1) * 8;
	const order = n * 4;
	return {
		lg,
		segmentsMax: 2 * lg + 1,
		seg,
		ints,
		adj,
		total: seg + ints + adj + vals + order,
		brute: q * n,
		hld: q * logN * logN,
	};
}
