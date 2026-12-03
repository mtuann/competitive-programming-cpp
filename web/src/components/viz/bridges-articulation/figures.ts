/**
 * Figures of the Bridges And Articulation Points page (EN and VI import the same functions). Every frame is one
 * step of the low-link run on the worked example, found by what happens in it (never a hard-coded index);
 * figures.test.ts asserts every number the page prints about them.
 */
import { collect } from '../kit/types';
import type { GAStep, GraphInput } from '../engines/graph-algo/types';
import { lowlinkDef, lowlinkExample, type LowlinkResult } from './lowlink';

export { lowlinkDef, lowlinkExample };

export function lowlinkRun(g: GraphInput = lowlinkExample): GAStep[] {
	return collect(lowlinkDef.run(g, {}), 2000);
}

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (vertex numbers are the printed 1..8). */
export function lowlinkFrames() {
	const st = lowlinkRun();
	return {
		/** The back edge 5–1: low[5] drops to tin[1] = 0. */
		backEdge: find(st, 'back', { v: 5, to: 1 }),
		/** 7 finished: 4–7 is a bridge, 4 a cut vertex. */
		leafBridge: find(st, 'finBridge', { v: 7, p: 4 }),
		/** 4 finished: 5–4 is a bridge, 5 a cut vertex. */
		chainBridge: find(st, 'finBridge', { v: 4, p: 5 }),
		/** 6 finished: low[6] = tin[2], 2 is a cut vertex but 2–6 is not a bridge. */
		equalCase: find(st, 'finCut', { v: 6, p: 2 }),
		/** 2 finished: 3–2 is a bridge, 3 a cut vertex. */
		blockBridge: find(st, 'finBridge', { v: 2, p: 3 }),
		/** 3 finished at the root: low[3] = tin[1], the root waits for its own rule. */
		rootWait: find(st, 'finCutRoot', { v: 3, p: 1 }),
		/** The root rule: 1 has one DFS child. */
		root: find(st, 'rootNot', { r: 1 }),
		last: st.length - 1,
		count: st.length,
	};
}

/** The final answer of the worked example, printed 1-based. */
export function lowlinkAnswer(g: GraphInput = lowlinkExample) {
	const st = lowlinkRun(g);
	const r = st[st.length - 1].state.result as unknown as LowlinkResult;
	return {
		tin: r.tin,
		low: r.low,
		bridges: r.bridges.map((id) => [g.edges[id].u + 1, g.edges[id].v + 1]),
		cuts: r.cut.map((x, v) => (x ? v + 1 : 0)).filter(Boolean),
	};
}

/**
 * Memory of the template at the given limits (bytes, 64-bit build): vector<pair<int,int>> entries are 8 bytes,
 * a vector header 24 bytes, int 4 bytes, char 1 byte. Worst cases: the edge stack holds every edge, the DFS
 * stack every vertex, the blocks list n + m vertex entries plus one header per block (at most m blocks).
 */
export function lowlinkMemory(n: number, m: number) {
	const adj = 2 * m * 8 + (n + 1) * 24;
	const edges = m * 8;
	const arrays = 6 * (n + 1) * 4 + (n + 1); // tin, low, parent_edge, it, children, seen + is_cut
	const stacks = n * 4 + m * 4; // st, edge_st
	const output = (n - 1) * 4 + (n + m) * 4 + m * 24; // bridges, block entries, block headers
	return { adj, edges, arrays, stacks, output, total: adj + edges + arrays + stacks + output };
}

/** Operation counts of the "n up to ... in 1 second?" table: m = 2n. */
export function scaleRows(ns: number[] = [1e3, 1e4, 1e5, 1e6]) {
	return ns.map((n) => ({ n, m: 2 * n, brute: 2 * n * (n + 2 * n), lowlink: n + 2 * n }));
}

/** Memory without blocks: adjacency, edge list, tin / low / parent_edge / it / children + is_cut, the DFS stack, the bridges. */
export function lowlinkMemoryLean(n: number, m: number) {
	return 2 * m * 8 + (n + 1) * 24 + m * 8 + 5 * (n + 1) * 4 + (n + 1) + n * 4 + (n - 1) * 4;
}
