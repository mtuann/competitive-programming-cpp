/**
 * Figures of the BFS And DFS page (EN and VI import the same functions). Every frame is one step of an
 * engine run on the worked example, picked by what happens in it (never by a hard-coded index), and
 * figures.test.ts asserts every number the page prints about them.
 */
import { collect } from '../kit/types';
import { bfsDef } from '../engines/graph-algo/demos/bfs';
import type { GAStep, GraphAlgoDef, GraphInput, Panel } from '../engines/graph-algo/types';
import { dfsDef } from './dfs';

/**
 * Vertex numbers as the page prints them: the templates use vertices 1..n, the engine runs on 0..n-1 inside.
 * Step arguments and variables that name a vertex, the queue and the parent row get + 1 (parent -1, "none",
 * becomes 0 like the template's parent 0); the table columns are headed 1..n.
 */
const VERTEX_KEYS = new Set(['s', 'u', 'v', 'source']);
function oneBased(st: GAStep, n: number): GAStep {
	const shift = (o?: Record<string, string | number>) =>
		o && Object.fromEntries(Object.entries(o).map(([k, x]) => [k, VERTEX_KEYS.has(k) && typeof x === 'number' ? x + 1 : x]));
	const panels: Panel[] = st.state.panels.map((p) => {
		if (p.kind === 'queue') return { ...p, items: p.items.map((x) => Number(x) + 1) };
		if (p.kind === 'table') {
			const rows = p.rows.map((r, i) => (p.rowHeaders[i] === 'parent' ? r.map((x) => Number(x) + 1) : r));
			return { ...p, rows, colHeaders: Array.from({ length: n }, (_, v) => v + 1) };
		}
		return p;
	});
	return { ...st, args: shift(st.args), vars: shift(st.vars), state: { ...st.state, panels } };
}

/** The BFS player of the page: the engine's BFS run (templates/graphs/bfs.cpp lines), labelled 1..n. */
export const bfsPageDef: GraphAlgoDef = {
	...bfsDef,
	base: 1,
	*run(g, sel) {
		for (const st of bfsDef.run(g, sel)) yield oneBased(st, g.n);
	},
};
export { dfsDef };

export const example: GraphInput = bfsDef.example;

/** Runs on vertex labels 1..n (`source` is the printed label); args and panels of the steps are 1-based too. */
export function bfsRun(g: GraphInput = example, source = 1): GAStep[] {
	return collect(bfsPageDef.run(g, { source: source - 1 }), 2000);
}
export function dfsRun(g: GraphInput = example, source = 1): GAStep[] {
	return collect(dfsDef.run(g, { source: source - 1 }), 2000);
}

const find = (steps: GAStep[], msg: string, args: Record<string, number>) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (BFS from 1), in page order; vertex numbers are the printed 1..n. */
export function bfsFrames() {
	const st = bfsRun();
	return {
		/** 1 popped, both neighbours found: layer 1 = {2, 3} in the queue. */
		layer1: find(st, 'found', { u: 1, v: 3 }),
		/** 2 popped: 4 and 5 found at distance 2. */
		fromOne: find(st, 'found', { u: 2, v: 5 }),
		/** 3 popped, neighbour 5 already has dist 2: skipped (mark on push). */
		seenFour: find(st, 'seen', { v: 5 }),
		/** 8 found from 6 at distance 3. */
		sevenFound: find(st, 'found', { u: 6, v: 8 }),
		last: st.length - 1,
		count: st.length,
	};
}

/**
 * Final arrays of the worked example as the template prints them (dist[1..n], parent[1..n] with 0 = none) and the
 * route 1 → 8 read back through parent.
 */
export function bfsAnswer(g: GraphInput = example, source = 1, target = 8) {
	const st = bfsRun(g, source);
	const res = st[st.length - 1].state.result as { dist: number[]; parent: number[] };
	const parent = res.parent.map((p) => p + 1);
	const path: number[] = [];
	for (let v = target; v !== 0; v = parent[v - 1]) path.push(v);
	path.reverse();
	return { dist: res.dist, parent, path };
}

/** The DFS order of the worked example (labels 1..n) and the number of stale entries. */
export function dfsAnswer(g: GraphInput = example, source = 1) {
	const st = dfsRun(g, source);
	const order = (st[st.length - 1].state.result as { order: number[] }).order.map((v) => v + 1);
	const skips = st.filter((s) => s.msg === 'skip').length;
	return { order, skips, count: st.length };
}

/** Counterexample: the cycle 1-2-3-4-1 (stored 0-based). DFS reaches 4 through 1-2-3-4 (depth 3), BFS gives dist[4] = 1. */
export const cycle4: GraphInput = {
	n: 4,
	directed: false,
	weighted: false,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 1, v: 2, w: 1 },
		{ u: 2, v: 3, w: 1 },
		{ u: 0, v: 3, w: 1 },
	],
};

/** Depth of vertices 1..n (array index v - 1) in the DFS tree of `g` (the blue edges of the last frame). */
export function dfsTreeDepth(g: GraphInput, source = 1): number[] {
	const st = dfsRun(g, source);
	const last = st[st.length - 1].state;
	const depth = Array(g.n).fill(-1);
	depth[source - 1] = 0;
	for (let changed = true; changed; ) {
		changed = false;
		g.edges.forEach((e, i) => {
			if (last.edges[i].mark !== 'visited') return;
			if (depth[e.u] >= 0 && depth[e.v] < 0) (depth[e.v] = depth[e.u] + 1), (changed = true);
			if (depth[e.v] >= 0 && depth[e.u] < 0) (depth[e.u] = depth[e.v] + 1), (changed = true);
		});
	}
	return depth;
}
