/**
 * Figures of the Minimum Spanning Tree page (EN and VI import the same functions). Every frame is a step of an engine
 * run on the worked example, picked by what happens in it (never by a hard-coded index); figures.test.ts asserts every
 * number the page prints about them. Vertex numbers in step arguments are the printed 1..n.
 */
import { collect } from '../kit/types';
import type { GAStep, GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { kruskalPageDef } from './kruskal';
import { primDef, primSquareDef, sptSquareDef, mstWeight } from './prim';
import { mstExample, squareExample } from './example';

export { kruskalPageDef, primDef, primSquareDef, sptSquareDef, mstWeight };

const runOf = (def: GraphAlgoDef, g: GraphInput, source = 1): GAStep[] => collect(def.run(g, { source: source - 1 }), 5000);
export const kruskalRun = (g: GraphInput = mstExample) => runOf(kruskalPageDef, g);
export const primRun = (g: GraphInput = mstExample, root = 1) => runOf(primDef, g, root);

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (Kruskal, then Prim from 1), in page order. */
export function workedFrames() {
	const k = kruskalRun();
	const p = primRun();
	return {
		/** the edges sorted by weight, every vertex its own set. */
		sorted: find(k, 'sorted'),
		/** 4-6 (6) joins vertex 6 to the set {1, 4}. */
		takeFourSix: find(k, 'accept', { u: 4, v: 6 }),
		/** 2-5 (7) is read: the sets {1, 2, 4, 6} and {3, 5} are the two sides of a cut (overview figure). */
		cut: find(k, 'consider', { u: 2, v: 5 }),
		/** 2-5 (7) merges {1, 2, 4, 6} with {3, 5}. */
		mergeBig: find(k, 'accept', { u: 2, v: 5 }),
		/** 2-3 (8): both ends already in one set, skipped. */
		rejectTwoThree: find(k, 'reject', { u: 2, v: 3 }),
		/** 5-7 (9) completes the tree; the remaining edges are never read. */
		full: find(k, 'full'),
		kruskalLast: k.length - 1,
		kruskalCount: k.length,
		primLast: p.length - 1,
		primCount: p.length,
	};
}

/** Kruskal's result on a graph: total, the taken edges as printed "u-v (w)" in order, and the input numbers 1..m. */
export function kruskalAnswer(g: GraphInput = mstExample) {
	const st = kruskalRun(g);
	const res = st[st.length - 1].state.result as { total: number; taken: number[]; connected: boolean };
	return {
		total: res.total,
		connected: res.connected,
		ids: res.taken.map((i) => i + 1),
		edges: res.taken.map((i) => `${g.edges[i].u + 1}-${g.edges[i].v + 1} (${g.edges[i].w})`),
		rejected: st.filter((s) => s.msg === 'reject').map((s) => `${s.args!.u}-${s.args!.v}`),
		considered: st.filter((s) => s.msg === 'consider').length,
	};
}

/** Prim's result from `root`: total, parent[1..n] (0 = none), the order in which vertices join, stale pops. */
export function primAnswer(g: GraphInput = mstExample, root = 1) {
	const st = primRun(g, root);
	const res = st[st.length - 1].state.result as { total: number; parent: number[]; connected: boolean };
	return {
		total: res.total,
		parent: res.parent.map((p) => p + 1),
		order: st.filter((s) => s.msg === 'pop').map((s) => s.args!.u as number),
		stale: st.filter((s) => s.msg === 'stale').length,
	};
}

/** Counterexample: Prim vs Dijkstra's shortest-path tree on the square 1-2 (1), 2-3 (1), 3-4 (1), 1-4 (2). */
export function squareCounterexample() {
	const p = runOf(primSquareDef, squareExample);
	const d = runOf(sptSquareDef, squareExample);
	const pr = p[p.length - 1].state.result as { total: number; parent: number[] };
	const dr = d[d.length - 1].state.result as { total: number; parent: number[]; key: number[] };
	return {
		mst: pr.total,
		mstParent: pr.parent.map((x) => x + 1),
		spt: dr.total,
		sptParent: dr.parent.map((x) => x + 1),
		sptDist: dr.key,
	};
}

/**
 * Memory at the limits of Road Reparation (n = 1e5, m = 2e5), in bytes, from the sizes of the solution's structures:
 * Road {int, int, long long} = 16 bytes; DSU parent and size = 2 int arrays of n + 1.
 * Template Prim on the same graph: adjacency 24 bytes per list header + 16 per stored edge (2m), key 8(n + 1),
 * parent 4(n + 1), in_tree 1(n + 1), heap at most m + 1 pairs of 16 bytes.
 */
export function memory(n = 100000, m = 200000) {
	const roads = 16 * m;
	const dsu = 2 * 4 * (n + 1);
	const kruskal = roads + dsu;
	const adj = 24 * (n + 1) + 16 * 2 * m;
	const prim = adj + 8 * (n + 1) + 4 * (n + 1) + (n + 1) + 16 * (m + 1);
	const templateEdges = 24 * m; // the template's Edge has an extra int id (padded to 24) and is copied once
	return { roads, dsu, kruskal, adj, prim, templateKruskal: 2 * templateEdges + dsu + 4 * (n - 1) };
}

/** Number of spanning trees of the complete graph K_n (Cayley: n^(n-2)), for the brute-force paragraph. */
export const cayley = (n: number) => n ** (n - 2);

/** A complete graph on n points: the explicit edge list (16-byte edges) against prim_dense (key 8 bytes + in_tree 1 byte). */
export function denseNumbers(n = 5000) {
	const edges = (n * (n - 1)) / 2;
	return { edges, edgeBytes: 16 * edges, primSteps: n * n, primBytes: 9 * (n + 1) };
}
