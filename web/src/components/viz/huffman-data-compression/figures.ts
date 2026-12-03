/**
 * Figures and printed numbers of the Huffman page (EN and VI import the same functions). Step figures are
 * steps of the visualizer's generator on the worked example; the overview, tie and counterexample trees are
 * built from merge sequences computed here. huffman.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, huffman, huffmanSteps, symbolName } from './huffman';

/** Step indices of the worked example: merge k (1-based) pops at 2k - 1 and merges at 2k. */
export function workedSteps() {
	const s = collect(huffmanSteps(EXAMPLE));
	const find = (msg: string, nth = 0) => {
		const hits = s.map((x, i) => ({ x, i })).filter(({ x }) => x.msg === msg);
		if (hits.length <= nth) throw new Error(`no step ${msg} #${nth}`);
		return hits[nth].i;
	};
	return { total: s.length, init: 0, pop1: find('pop', 0), merge1: find('merge', 0), merge3: find('merge', 2), last: find('mergeLast'), codes: find('codes'), done: find('done') };
}

/** Numbers of the worked example. */
export function workedNumbers() {
	const r = huffman(EXAMPLE);
	const lengths = r.codes.map((c) => c.length);
	return {
		merges: r.merges.map((m) => m.weight),
		cost: r.cost,
		codes: r.codes,
		lengths,
		weighted: EXAMPLE.reduce((s, x, i) => s + x * lengths[i], 0),
		fixed: EXAMPLE.reduce((s, x) => s + x, 0) * Math.ceil(Math.log2(EXAMPLE.length)),
		total: EXAMPLE.reduce((s, x) => s + x, 0),
	};
}

type TNode = { id: string; parent: string | null; label: string; sub?: string; mark?: Mark; edgeLabel?: string };

/**
 * A merge tree as TreeView nodes from a merge order: `order` lists pairs of current tree indices into a
 * working list (the merged tree replaces the first index and the second is removed).
 */
function treeFrom(w: number[], pick: (weights: number[], ids: number[]) => [number, number], opts: { leafSub?: (i: number, depth: number) => string; innerSub?: (weight: number) => string; mark?: (leaf: boolean) => Mark | undefined } = {}) {
	type T = { id: string; weight: number; kids: [T, T] | null; sym: number };
	let forest: T[] = w.map((x, i) => ({ id: `l${i}`, weight: x, kids: null, sym: i }));
	let next = 0;
	let cost = 0;
	while (forest.length > 1) {
		const [i, j] = pick(
			forest.map((t) => t.weight),
			forest.map((t) => t.sym),
		);
		const t: T = { id: `m${next++}`, weight: forest[i].weight + forest[j].weight, kids: [forest[i], forest[j]], sym: Math.min(forest[i].sym, forest[j].sym) };
		cost += t.weight;
		forest = forest.filter((_, k) => k !== i && k !== j);
		forest.push(t);
	}
	const nodes: TNode[] = [];
	const depth: number[] = Array(w.length).fill(0);
	const visit = (t: T, parent: string | null, d: number, edge?: string) => {
		const leaf = t.kids === null;
		if (leaf) depth[t.sym] = d;
		nodes.push({
			id: t.id,
			parent,
			label: String(t.weight),
			sub: leaf ? opts.leafSub?.(t.sym, d) ?? symbolName(t.sym) : opts.innerSub?.(t.weight),
			mark: opts.mark?.(leaf),
			edgeLabel: edge,
		});
		if (t.kids) {
			visit(t.kids[0], t.id, d + 1, '0');
			visit(t.kids[1], t.id, d + 1, '1');
		}
	};
	visit(forest[0], null, 0);
	return { nodes, cost, depth };
}

/** The two smallest by (weight, smallest symbol), as the template. */
const templatePick = (ws: number[], syms: number[]): [number, number] => {
	const idx = ws.map((_, i) => i).sort((a, b) => ws[a] - ws[b] || syms[a] - syms[b]);
	return [idx[0], idx[1]];
};
/** The two smallest, preferring trees created earlier (leaves first) on equal weight. */
const leavesFirstPick = (ws: number[]): [number, number] => {
	const idx = ws.map((_, i) => i).sort((a, b) => ws[a] - ws[b] || a - b);
	return [idx[0], idx[1]];
};
/** The left-to-right chain: merge the first two weights, then always the newest tree with the next input weight. */
const chainPick = (n: number) => (ws: number[]): [number, number] => (ws.length === n ? [0, 1] : [ws.length - 1, 0]);

const OV = {
	en: { cut: (w: number) => `cut ${w}`, leaf: (i: number, d: number) => `${d} cut${d === 1 ? '' : 's'}` },
	vi: { cut: (w: number) => `cắt ${w}`, leaf: (_i: number, d: number) => `${d} lần cắt` },
} as const;

/** Overview: Stick Divisions sample 8 = 2 + 3 + 3 read backwards as merges (internal node = one cut). */
export const OVERVIEW = [2, 3, 3];
export function overviewTree(lang: Lang) {
	const t = OV[lang];
	return treeFrom(OVERVIEW, templatePick, { innerSub: (w) => t.cut(w), leafSub: (i, d) => t.leaf(i, d), mark: (leaf) => (leaf ? 'done' : 'active') });
}

/** Ties: 1 1 2 2 with the template's rule (lengths 3 3 2 1) and with "leaves first" (2 2 2 2); both cost 12. */
export const TIES = [1, 1, 2, 2];
export const tieTrees = () => ({
	template: treeFrom(TIES, templatePick, { leafSub: (i, d) => `${symbolName(i)} ·${d}` }),
	leavesFirst: treeFrom(TIES, (ws) => leavesFirstPick(ws), { leafSub: (i, d) => `${symbolName(i)} ·${d}` }),
});

/** Counterexample: four equal weights, the left-to-right chain (cost 9) against Huffman (cost 8). */
export const CHAIN = [1, 1, 1, 1];
export const chainTrees = () => ({
	chain: treeFrom(CHAIN, chainPick(CHAIN.length), { mark: (leaf) => (leaf ? undefined : 'bad') }),
	huffman: treeFrom(CHAIN, templatePick, { mark: (leaf) => (leaf ? undefined : 'done') }),
});

/** Shannon–Fano (top-down: split the sorted list where the two halves are closest) vs Huffman. */
export function shannonFano(w: number[]): number[] {
	const len = Array(w.length).fill(0);
	const order = w.map((_, i) => i).sort((a, b) => w[b] - w[a] || a - b);
	const split = (ids: number[], d: number) => {
		if (ids.length === 1) {
			len[ids[0]] = d;
			return;
		}
		const total = ids.reduce((s, i) => s + w[i], 0);
		let best = 1;
		let bestDiff = Infinity;
		let left = 0;
		for (let k = 1; k < ids.length; k++) {
			left += w[ids[k - 1]];
			const diff = Math.abs(total - 2 * left);
			if (diff < bestDiff) (bestDiff = diff), (best = k);
		}
		split(ids.slice(0, best), d + 1);
		split(ids.slice(best), d + 1);
	};
	split(order, 0);
	return len;
}
export const SHANNON = [15, 7, 6, 6, 5];

/**
 * The deepest Huffman tree for a total weight W: the weights 1, 1, 1, 2, 3, 5, 8, ... (a 1, then the Fibonacci
 * numbers) make every merge take the newest tree, so the first leaves end up count - 1 levels deep. Their sum
 * is a Fibonacci number. Returns the weights that fit (sum <= W) and the depth.
 */
export function fibonacciDepth(W: number) {
	const weights: number[] = [1];
	let a = 1;
	let b = 1;
	let sum = 1;
	while (sum + a <= W) {
		weights.push(a);
		sum += a;
		[a, b] = [b, a + b];
	}
	return { weights, count: weights.length, depth: weights.length - 1, sum };
}

/** How Far It Scales: the subset DP (3^n) against the heap (n log2 n), at about 1e8 simple steps per second. */
export function scaleRows() {
	return [10, 15, 20, 200000].map((n) => ({ n, subsets: n <= 20 ? 3 ** n : Infinity, heap: Math.round(n * Math.log2(n)) }));
}

/** Memory at the real limits (n = 2e5), in bytes. */
export function memoryAtLimits() {
	const n = 200000;
	return {
		stickHeap: 8 * n, // priority_queue<long long>: 1.6 MB
		templateChildren: 2 * 4 * (2 * n - 1), // left / right int arrays over 2n - 1 nodes: 3.2 MB
		templateHeap: 16 * n, // tuple<long long, int, int>: 16 bytes
		codeObjects: 32 * n, // one std::string object each (libstdc++: 32 bytes, 15 chars inline)
		maxCost: 200000 * 1e9 * Math.ceil(Math.log2(n)), // sum(w) * ceil(log2 n): 3.6e15 < 9.2e18
	};
}
