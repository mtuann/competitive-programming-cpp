/**
 * The graph model of a grid map: every floor cell '.' is a vertex (numbered in row-major order, the order
 * the solution's double loop meets them), every pair of side-adjacent floor cells is an edge.
 */
import type { GraphInput } from '../engines/graph-algo/types';

export interface GridModel {
	map: string[];
	input: GraphInput;
	/** cell[v] = [row, col] of vertex v. */
	cell: [number, number][];
	/** id[r][c] = vertex of a floor cell, -1 for a wall. */
	id: number[][];
	positions: { x: number; y: number }[];
}

/** Coordinates of grid graphs built here, keyed by the edge list (the player may copy the input object). */
const registry = new Map<string, [number, number][]>();
export const graphKey = (g: GraphInput) => `${g.n}|${g.edges.map((e) => `${e.u}-${e.v}`).join(',')}`;
export const cellsOf = (g: GraphInput) => registry.get(graphKey(g));

export function gridModel(map: string[]): GridModel {
	const n = map.length;
	const m = map[0].length;
	const id = map.map((row) => [...row].map(() => -1));
	const cell: [number, number][] = [];
	for (let r = 0; r < n; r += 1)
		for (let c = 0; c < m; c += 1)
			if (map[r][c] === '.') {
				id[r][c] = cell.length;
				cell.push([r, c]);
			}
	const edges: { u: number; v: number; w: number }[] = [];
	for (const [r, c] of cell) {
		if (c + 1 < m && id[r][c + 1] >= 0) edges.push({ u: id[r][c], v: id[r][c + 1], w: 1 });
		if (r + 1 < n && id[r + 1][c] >= 0) edges.push({ u: id[r][c], v: id[r + 1][c], w: 1 });
	}
	const input: GraphInput = { n: cell.length, directed: false, weighted: false, edges };
	registry.set(graphKey(input), cell);
	const positions = cell.map(([r, c]) => ({ x: m > 1 ? c / (m - 1) : 0.5, y: n > 1 ? r / (n - 1) : 0.5 }));
	return { map, input, cell, id, positions };
}

/** Rooms by brute force (label propagation), for tests: room[v] = 1-based room number in discovery order. */
export function roomsBrute(map: string[]): number {
	const g = gridModel(map);
	const label = g.cell.map((_, v) => v);
	for (let changed = true; changed; ) {
		changed = false;
		for (const e of g.input.edges) {
			const x = Math.min(label[e.u], label[e.v]);
			if (label[e.u] !== x || label[e.v] !== x) (label[e.u] = label[e.v] = x), (changed = true);
		}
	}
	return new Set(label).size;
}

/** A random map of at most 10 floor cells (the engine's limit), 3 x 5. */
export function randomMap(rand: () => number): string[] {
	for (;;) {
		const map = Array.from({ length: 3 }, () => Array.from({ length: 5 }, () => (rand() < 0.45 ? '#' : '.')).join(''));
		const floors = map.join('').split('').filter((ch) => ch === '.').length;
		if (floors >= 4 && floors <= 10) return map;
	}
}
