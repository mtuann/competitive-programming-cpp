/**
 * Figures of the Eulerian Path / Cycle page (EN and VI import the same functions). Every frame is one step of
 * the Hierholzer run on the worked example, found by what happens in it (never a hard-coded index);
 * figures.test.ts asserts every number the page prints about them.
 */
import { collect } from '../kit/types';
import type { GAStep, GraphInput } from '../engines/graph-algo/types';
import { eulerExample, hierholzerDef, type HierholzerResult } from './hierholzer';

export { hierholzerDef, eulerExample };

const graph = (n: number, edges: number[][]): GraphInput => ({ n, directed: false, weighted: false, edges: edges.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) });

/** Counterexample: every degree even, but two separate triangles (Mail Delivery edge case 4). */
export const twoTriangles = graph(6, [
	[1, 2],
	[2, 3],
	[3, 1],
	[4, 5],
	[5, 6],
	[6, 4],
]);
/** Odd degrees: the path 1 - 2 - 3. */
export const path3 = graph(3, [
	[1, 2],
	[2, 3],
]);

export function eulerRun(g: GraphInput = eulerExample, start = 1): GAStep[] {
	return collect(hierholzerDef.run(g, { start: start - 1 }), 2000);
}

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (vertex numbers are the printed 1..6). */
export function eulerFrames() {
	const st = eulerRun();
	return {
		/** 1 -> 2 -> 3 -> 1: back at 1, which has no unused edge left: popped first although 6 edges are unused. */
		loopClosed: find(st, 'popEarly', { v: 1 }),
		/** The detour starts at 3: 3 still has the unused edge 3-5. */
		detour: find(st, 'take', { v: 3, to: 5 }),
		/** The detour comes back to 3 through 6-3: every edge is used. */
		detourBack: find(st, 'takeSkip', { v: 6, to: 3 }),
		/** 3 is stuck again: popped second, right after 1. */
		firstPops: find(st, 'pop', { v: 3 }),
		last: st.length - 1,
		count: st.length,
	};
}

export function eulerRoute(g: GraphInput = eulerExample, start = 1): number[] {
	const st = eulerRun(g, start);
	return (st[st.length - 1].state.result as unknown as HierholzerResult).route.map((v) => v + 1);
}

/**
 * Memory of Mail Delivery's solution (and EulerUndirected) at the given limits, bytes on a 64-bit build:
 * adjacency entries {to, id} 8 bytes, a vector header 24 bytes, int 4 bytes, char 1 byte. The stack and the
 * route hold at most m + 1 vertices each.
 */
export function eulerMemory(n: number, m: number) {
	const adj = 2 * m * 8 + (n + 1) * 24;
	const arrays = 2 * (n + 1) * 4 + m; // deg, ptr, used
	const stacks = 2 * (m + 1) * 4; // st, route
	return { adj, arrays, stacks, total: adj + arrays + stacks };
}

/** Number of edge orders the brute force may try in the worst case is bounded by m!; m = 2n for the table. */
export function factorial(k: number): number {
	let f = 1;
	for (let i = 2; i <= k; i += 1) f *= i;
	return f;
}
