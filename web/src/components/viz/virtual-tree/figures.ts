/**
 * Figures and numbers of the Virtual Tree page (EN and VI import the same functions). Every frame is one step of
 * the page definitions (virtual-tree.ts) on the worked example, picked by what happens in it; figures.test.ts
 * asserts every number the page prints. Vertices are printed 1..n.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { TOStep, TreeInput } from '../engines/tree-ops/types';
import { EXAMPLE, KEYS, kdPageDef, vtPageDef, type VtResult } from './virtual-tree';

export { EXAMPLE, KEYS, kdPageDef, vtPageDef };

export function vtRun(t: TreeInput = EXAMPLE, sel: Record<string, number> = KEYS): TOStep[] {
	return collect(vtPageDef.run(t, sel), 2000);
}
export function kdRun(t: TreeInput = EXAMPLE, sel: Record<string, number> = KEYS): TOStep[] {
	return collect(kdPageDef.run(t, sel), 2000);
}
export function vtResult(t: TreeInput = EXAMPLE, sel: Record<string, number> = KEYS): VtResult {
	const st = vtRun(t, sel);
	return st[st.length - 1].state.result as unknown as VtResult;
}
export function kdResult(t: TreeInput = EXAMPLE, sel: Record<string, number> = KEYS): VtResult {
	const st = kdRun(t, sel);
	return st[st.length - 1].state.result as unknown as VtResult;
}

/** Step indices of the worked example (keys 13 6 2 14 8), in page order. */
export function vtFrames() {
	const st = vtRun();
	const kd = kdRun();
	const at = (steps: TOStep[], msg: string, v?: number) =>
		steps.findIndex((s) => s.msg === msg && (v === undefined || s.args?.v === v || s.args?.l === v));
	return {
		/** the keys sorted by tin */
		sorted: at(st, 'sorted'),
		/** lca(2, 6) = 2, already a key */
		lcaDup: at(st, 'lca_dup'),
		/** lca(6, 14) = 4, new */
		lcaNew: at(st, 'lca_new', 4),
		/** sorted again, duplicates removed */
		unique: at(st, 'unique'),
		/** 8: pop 14 and 4, parent 2 */
		pop8: at(st, 'pop_attach', 8),
		/** the finished virtual tree (overview) */
		done: st.length - 1,
		count: st.length,
		/** Kingdom: capture 4 */
		cap4: at(kd, 'g_cap', 4),
		/** Kingdom: important 2 cuts its open child 8 */
		key2: at(kd, 'g_key', 2),
		/** Kingdom: the root 1 is captured too */
		cap1: at(kd, 'g_cap', 1),
		answer: kd.length - 1,
		kdCount: kd.length,
	};
}

/* ------------------------------------------------------------------ counterexample: which LCAs to add */

const T = {
	en: {
		cx: 'Keys 6, 8, 14 of the worked example, given in this input order. Adding the LCA of every pair is correct but costs k(k − 1)/2 calls; neighbours in tin order are enough; neighbours in input order miss lca(6, 14) = 4.',
		rows: ['every pair', 'neighbours in tin order', 'neighbours in input order'],
		cols: ['LCA calls', 'nodes', 'missing'],
		none: '–',
	},
	vi: {
		cx: 'Các đỉnh khóa 6, 8, 14 của ví dụ minh họa, cho theo thứ tự đầu vào này. Thêm LCA của mọi cặp thì đúng nhưng tốn k(k − 1)/2 lần gọi; các cặp kề nhau theo thứ tự tin là đủ; các cặp kề nhau theo thứ tự đầu vào bỏ sót lca(6, 14) = 4.',
		rows: ['mọi cặp', 'kề nhau theo tin', 'kề nhau theo thứ tự đầu vào'],
		cols: ['số lần gọi LCA', 'các đỉnh', 'bị thiếu'],
		none: '–',
	},
};

/** Labels 1..n; returns, for each method, the LCA calls and the node set (sorted by tin). */
export function lcaMethods(keys: number[] = [6, 8, 14], t: TreeInput = EXAMPLE) {
	const res = vtResult(t, { k1: keys[0] - 1, k2: keys[1] - 1, k3: keys[2] - 1, k4: keys[0] - 1, k5: keys[0] - 1 });
	const tin = res.tin;
	const isAnc = (u: number, v: number) => {
		for (let x = v; x >= 0; x = t.parent[x]) if (x === u) return true;
		return false;
	};
	const lca = (a: number, b: number) => {
		while (!isAnc(a, b)) a = t.parent[a];
		return a;
	};
	const ids = keys.map((x) => x - 1);
	const byTin = (a: number, b: number) => tin[a] - tin[b];
	const pairs = new Set(ids);
	let pairCalls = 0;
	for (let i = 0; i < ids.length; i += 1)
		for (let j = i + 1; j < ids.length; j += 1) (pairs.add(lca(ids[i], ids[j])), (pairCalls += 1));
	const neighbours = (order: number[]) => {
		const s = new Set(order);
		for (let i = 0; i + 1 < order.length; i += 1) s.add(lca(order[i], order[i + 1]));
		return s;
	};
	const sorted = neighbours([...ids].sort(byTin));
	const unsorted = neighbours(ids);
	const fmt = (s: Set<number>) => [...s].sort(byTin).map((x) => x + 1);
	const truth = fmt(pairs);
	const row = (calls: number, s: Set<number>) => ({ calls, nodes: fmt(s), missing: truth.filter((x) => !s.has(x - 1)) });
	return [row(pairCalls, pairs), row(ids.length - 1, sorted), row(ids.length - 1, unsorted)];
}

export function lcaMatrix(lang: Lang) {
	const rows = lcaMethods();
	const marks: Record<string, Mark> = {};
	rows.forEach((r, i) => (marks[`${i},2`] = r.missing.length ? 'bad' : 'done'));
	return {
		rows: rows.map((r) => [r.calls, r.nodes.join(' '), r.missing.length ? r.missing.join(' ') : T[lang].none]),
		rowHeaders: T[lang].rows,
		colHeaders: T[lang].cols,
		marks,
		caption: T[lang].cx,
	};
}

/** How Far It Scales: memory (bytes) of the template and operation counts at n vertices and a total of K keys. */
export function costs(n: number, K: number) {
	let LOG = 1;
	while (1 << LOG < n) LOG += 1;
	const up = LOG * (n + 1) * 4 + LOG * 24;
	const ints = 3 * (n + 1) * 4;
	const adj = (n + 1) * 24 + 2 * (n - 1) * 4;
	const lg = Math.ceil(Math.log2(Math.max(2, K)));
	return {
		LOG,
		up,
		ints,
		adj,
		total: up + ints + adj,
		/** one DP over the whole tree per query, with one key per query in the worst case */
		brute: n * K,
		/** per key: two sorts and one LCA (LOG jumps), about K (2 lg K + LOG) */
		vt: K * (2 * lg + LOG),
	};
}
