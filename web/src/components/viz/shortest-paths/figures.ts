/**
 * Figures of the Shortest Paths page (EN and VI import the same functions). Every frame is a step of an engine run
 * on the worked example, picked by what happens in it (never by a hard-coded index); figures.test.ts asserts every
 * number the page prints about them. Vertex numbers in step arguments are the printed 1..n.
 */
import { collect } from '../kit/types';
import { dijkstraDef } from '../engines/graph-algo/demos/dijkstra';
import type { GAStep, GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { bellmanFordDef } from './bellman-ford';
import { floydDef } from './floyd';
import { settleOnceDef } from './settled-once';
import { negExample, negPositions, spExample } from './example';

export { dijkstraDef, bellmanFordDef, floydDef, settleOnceDef };

/** The template's (lazy) Dijkstra on the counterexample graph, drawn with the counterexample's positions. */
export const lazyNegDef: GraphAlgoDef = { ...dijkstraDef, key: 'dneg', example: negExample, positions: negPositions };

const runOf = (def: GraphAlgoDef, g: GraphInput, source = 1): GAStep[] => collect(def.run(g, { source: source - 1 }), 5000);
export const dijkstraRun = (g: GraphInput = spExample, source = 1) => runOf(dijkstraDef, g, source);
export const bellmanFordRun = (g: GraphInput = spExample, source = 1) => runOf(bellmanFordDef, g, source);
export const floydRun = (g: GraphInput = floydDef.example) => runOf(floydDef, g);

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example (Dijkstra from 1, then Bellman-Ford from 1), in page order. */
export function workedFrames() {
	const d = dijkstraRun();
	const b = bellmanFordRun();
	return {
		/** 1 settled; both its edges relaxed: heap (1, 3), (4, 2). */
		firstPop: find(d, 'relax', { u: 1, v: 3 }),
		/** 3 settled; 3 → 2 improves dist[2] from 4 to 3: the first offer was not final. */
		improveTwo: find(d, 'relax', { u: 3, v: 2 }),
		/** the old pair (4, 2) comes out of the heap: stale, skipped. */
		stale: find(d, 'stale', { u: 2 }),
		/** 5 settled at 7; 5 → 6 gives 8 < 9. */
		lastRelax: find(d, 'relax', { u: 5, v: 6 }),
		dijkstraLast: d.length - 1,
		dijkstraCount: d.length,
		/** Bellman-Ford: round 2 changes nothing, stop early. */
		bfStop: find(b, 'stop'),
		bfLast: b.length - 1,
		bfCount: b.length,
	};
}

/** Final numbers of a run, printed 1..n: dist (∞ as null), parent with 0 = none. */
export function answer(steps: GAStep[]) {
	const res = steps[steps.length - 1].state.result as { dist: number[]; parent: number[] };
	return { dist: res.dist.map((d) => (Number.isFinite(d) ? d : null)), parent: res.parent.map((p) => p + 1) };
}

/** Counterexample: settle-once Dijkstra vs the template (lazy) vs the truth on 1 → 2 (2), 1 → 3 (5), 3 → 2 (−10), 2 → 4 (1). */
export function counterexample() {
	const once = runOf(settleOnceDef, negExample);
	const lazy = runOf(lazyNegDef, negExample);
	const res = once[once.length - 1].state.result as { dist: number[]; truth: number[] };
	return {
		onceDist: res.dist,
		truth: res.truth,
		lazyDist: (lazy[lazy.length - 1].state.result as { dist: number[] }).dist,
		/** how many times the template pops a pair that matches dist (expands a vertex) */
		lazyExpansions: lazy.filter((s) => s.msg === 'pop').length,
		onceLast: once.length - 1,
		lazyLast: lazy.length - 1,
	};
}

/**
 * How Far It Scales: bytes of the main structures at the real limits (64-bit: int 4, long long 8, a std::vector
 * header 24; an adjacency entry {int to; long long weight} is 16 bytes after padding; a heap pair<long long, int> 16).
 */
export function memory(n: number, m: number) {
	const adj = 24 * (n + 1) + 16 * m;
	const dist = 8 * (n + 1);
	const parent = 4 * (n + 1);
	const heap = 16 * (m + 1);
	return { adj, dist, parent, heap, total: adj + dist + parent + heap };
}
/** Floyd-Warshall matrix of long long for vertices 1..n: (n + 1)^2 cells. */
export const floydBytes = (n: number) => 8 * (n + 1) * (n + 1);
/** Bellman-Ford edge list {int, int, long long}: 16 bytes per edge. */
export const edgeListBytes = (m: number) => 16 * m;
