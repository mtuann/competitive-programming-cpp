/**
 * The worked example of the Shortest Paths page: the graph of templates/graphs/dijkstra.tests/1.in (vertices 1..6,
 * stored 0-based as engine ids) and its hand positions. It is the example of the engine's Dijkstra demo, so the
 * Dijkstra and Bellman-Ford players open on the same input.
 */
import { dijkstraDef } from '../engines/graph-algo/demos/dijkstra';
import type { GraphInput } from '../engines/graph-algo/types';

export const spExample: GraphInput = dijkstraDef.example;
export const spPositions = dijkstraDef.positions!;

/** Counterexample graph (printed 1..4): 1 → 2 (2), 1 → 3 (5), 3 → 2 (−10), 2 → 4 (1). */
export const negExample: GraphInput = {
	n: 4,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 2 },
		{ u: 0, v: 2, w: 5 },
		{ u: 2, v: 1, w: -10 },
		{ u: 1, v: 3, w: 1 },
	],
};
export const negPositions = [
	{ x: 0, y: 0.5 },
	{ x: 0.55, y: 0 },
	{ x: 0.3, y: 1 },
	{ x: 1, y: 0.3 },
];

/** Floyd-Warshall example (templates/graphs/floyd-warshall.tests/1.in), printed 1..4. */
export const fwExample: GraphInput = {
	n: 4,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 5 },
		{ u: 1, v: 2, w: 3 },
		{ u: 2, v: 3, w: 1 },
		{ u: 0, v: 3, w: 10 },
		{ u: 3, v: 0, w: 2 },
	],
};
export const fwPositions = [
	{ x: 0, y: 0 },
	{ x: 1, y: 0 },
	{ x: 1, y: 1 },
	{ x: 0, y: 1 },
];
