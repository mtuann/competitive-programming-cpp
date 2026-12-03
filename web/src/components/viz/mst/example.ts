/**
 * Inputs of the MST page (engine ids 0..n-1 inside; the page prints 1..n).
 * mstExample: the worked example, 7 vertices and 11 undirected edges (the engine's Kruskal example), MST weight 39.
 * squareExample: the counterexample 1-2 (1), 2-3 (1), 3-4 (1), 1-4 (2): MST 3, shortest-path tree from 1 weighs 4.
 */
import { kruskalDef } from '../engines/graph-algo/demos/kruskal';
import type { GraphInput } from '../engines/graph-algo/types';

export const mstExample: GraphInput = kruskalDef.example;
export const mstPositions = kruskalDef.positions!;

export const squareExample: GraphInput = {
	n: 4,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 1, v: 2, w: 1 },
		{ u: 2, v: 3, w: 1 },
		{ u: 0, v: 3, w: 2 },
	],
};
export const squarePositions = [
	{ x: 0, y: 0 },
	{ x: 1, y: 0 },
	{ x: 1, y: 1 },
	{ x: 0, y: 1 },
];
