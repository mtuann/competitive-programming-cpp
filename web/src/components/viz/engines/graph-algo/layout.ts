/** Automatic layout for the graph-algo engine (pure, unit-tested). */
import { circleLayout, edgeBends as kitEdgeBends, layeredLayout } from '../../kit/layout';
import type { GraphInput } from './types';

export interface Pos {
	x: number;
	y: number;
}

/** Topological layers by longest path from a source; null when the directed graph has a cycle. */
export function dagLayers(g: GraphInput): number[][] | null {
	const indeg = Array(g.n).fill(0);
	const out: number[][] = Array.from({ length: g.n }, () => []);
	for (const e of g.edges) {
		out[e.u].push(e.v);
		indeg[e.v] += 1;
	}
	const level = Array(g.n).fill(0);
	const queue = [...Array(g.n).keys()].filter((v) => indeg[v] === 0);
	let seen = 0;
	while (queue.length) {
		const u = queue.shift()!;
		seen += 1;
		for (const v of out[u]) {
			level[v] = Math.max(level[v], level[u] + 1);
			if (--indeg[v] === 0) queue.push(v);
		}
	}
	if (seen < g.n) return null;
	return group(level);
}

/** BFS layers from `source` (edges used in both directions); unreachable nodes form a last layer. */
export function bfsLayers(g: GraphInput, source: number): number[][] {
	const adj: number[][] = Array.from({ length: g.n }, () => []);
	for (const e of g.edges) {
		adj[e.u].push(e.v);
		adj[e.v].push(e.u);
	}
	const dist = Array(g.n).fill(-1);
	dist[source] = 0;
	const q = [source];
	while (q.length) {
		const u = q.shift()!;
		for (const v of adj[u]) if (dist[v] < 0) (dist[v] = dist[u] + 1), q.push(v);
	}
	const far = Math.max(...dist) + 1;
	return group(dist.map((d) => (d < 0 ? far : d)));
}

function group(level: number[]): number[][] {
	const layers: number[][] = [];
	level.forEach((l, v) => (layers[l] ??= []).push(v));
	return layers.filter(Boolean);
}

/** Orders each layer by the mean position of its neighbours in the previous layer (fewer crossings). */
export function orderLayers(g: GraphInput, layers: number[][]): number[][] {
	const nb: number[][] = Array.from({ length: g.n }, () => []);
	for (const e of g.edges) {
		nb[e.u].push(e.v);
		nb[e.v].push(e.u);
	}
	const rank = new Map<number, number>();
	return layers.map((layer, k) => {
		const key = (v: number) => {
			const prev = nb[v].filter((x) => rank.has(x)).map((x) => rank.get(x)!);
			return prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : v;
		};
		const sorted = k === 0 ? [...layer] : [...layer].sort((a, b) => key(a) - key(b) || a - b);
		sorted.forEach((v, j) => rank.set(v, layer.length === 1 ? 0.5 : j / (layer.length - 1)));
		return sorted;
	});
}

export type LayoutMode = 'auto' | 'bfs' | 'circle';

export interface GraphLayout {
	pos: Pos[];
	/** Bend per input edge (GraphView `bend`). */
	bends: number[];
	width: number;
	height: number;
	radius: number;
}

/**
 * Picks positions: `hand` (if given) > layered (DAG, or BFS layers for mode 'bfs') > circle.
 * Layers run left to right; a layer with one node is centred. Then bends edges that would cross a node
 * or overlap an antiparallel twin.
 */
export function autoLayout(g: GraphInput, mode: LayoutMode = 'auto', source = 0, hand?: Pos[]): GraphLayout {
	const radius = 18;
	let pos: Pos[];
	let width = 480;
	let height = 280;
	let layers: number[][] | null = null;
	if (hand && hand.length >= g.n) pos = hand.slice(0, g.n);
	else {
		if (mode === 'bfs') layers = bfsLayers(g, Math.min(Math.max(source, 0), g.n - 1));
		else if (mode === 'auto' && g.directed) layers = dagLayers(g);
		if (layers && layers.length > 1) {
			const placed = layeredLayout(orderLayers(g, layers));
			pos = Array.from({ length: g.n }, (_, v) => placed.get(v) ?? { x: 0.5, y: 0.5 });
			const tallest = Math.max(...layers.map((l) => l.length));
			height = Math.max(180, Math.min(320, 70 * tallest + 40));
			width = Math.max(320, Math.min(560, 110 * layers.length));
		} else {
			pos = circleLayout(g.n);
			width = 400;
			height = 300;
		}
	}
	return { pos, bends: edgeBends(g, pos, width, height, radius), width, height, radius };
}

/** Bends for the input edges (kit/layout.ts `edgeBends`): antiparallel pairs get ±16, edges through a node curve. */
export function edgeBends(g: GraphInput, pos: Pos[], width: number, height: number, radius: number): number[] {
	return kitEdgeBends(g.edges.map((e) => ({ from: e.u, to: e.v })), pos, { directed: g.directed, width, height, radius });
}
