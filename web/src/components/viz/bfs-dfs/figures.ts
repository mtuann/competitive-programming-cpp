/**
 * Figures of the BFS And DFS page (EN and VI import the same functions). Every frame is one step of an
 * engine run on the worked example, picked by what happens in it (never by a hard-coded index), and
 * figures.test.ts asserts every number the page prints about them.
 */
import { collect } from '../kit/types';
import { bfsDef } from '../engines/graph-algo/demos/bfs';
import type { GAStep, GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { dfsDef } from './dfs';

/** The BFS player of the page: the engine's BFS definition (templates/graphs/bfs.cpp), on the worked example. */
export const bfsPageDef: GraphAlgoDef = bfsDef;
export { dfsDef };

export const example: GraphInput = bfsDef.example;

export function bfsRun(g: GraphInput = example, source = 0): GAStep[] {
	return collect(bfsDef.run(g, { source }), 2000);
}
export function dfsRun(g: GraphInput = example, source = 0): GAStep[] {
	return collect(dfsDef.run(g, { source }), 2000);
}

const find = (steps: GAStep[], msg: string, args: Record<string, number>) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (BFS from 0), in page order. */
export function bfsFrames() {
	const st = bfsRun();
	return {
		/** 0 popped, both neighbours found: layer 1 = {1, 2} in the queue. */
		layer1: find(st, 'found', { u: 0, v: 2 }),
		/** 1 popped: 3 and 4 found at distance 2. */
		fromOne: find(st, 'found', { u: 1, v: 4 }),
		/** 2 popped, neighbour 4 already has dist 2: skipped (mark on push). */
		seenFour: find(st, 'seen', { v: 4 }),
		/** 7 found from 5 at distance 3. */
		sevenFound: find(st, 'found', { u: 5, v: 7 }),
		last: st.length - 1,
		count: st.length,
	};
}

/** Final arrays of the worked example and the route 0 → 7 read back through parent. */
export function bfsAnswer(g: GraphInput = example, source = 0, target = 7) {
	const st = bfsRun(g, source);
	const res = st[st.length - 1].state.result as { dist: number[]; parent: number[] };
	const path: number[] = [];
	for (let v = target; v !== -1; v = res.parent[v]) path.push(v);
	path.reverse();
	return { dist: res.dist, parent: res.parent, path };
}

/** The DFS order of the worked example and the depth of each vertex in the DFS tree. */
export function dfsAnswer(g: GraphInput = example, source = 0) {
	const st = dfsRun(g, source);
	const order = (st[st.length - 1].state.result as { order: number[] }).order;
	const skips = st.filter((s) => s.msg === 'skip').length;
	return { order, skips, count: st.length };
}

/** Counterexample: the cycle 0-1-2-3-0. DFS reaches 3 through 0-1-2-3 (depth 3), BFS gives dist[3] = 1. */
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

/** Depth of every vertex in the DFS tree of `g` (the tree edges are the blue edges of the last frame). */
export function dfsTreeDepth(g: GraphInput, source = 0): number[] {
	const st = dfsRun(g, source);
	const last = st[st.length - 1].state;
	const depth = Array(g.n).fill(-1);
	depth[source] = 0;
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
