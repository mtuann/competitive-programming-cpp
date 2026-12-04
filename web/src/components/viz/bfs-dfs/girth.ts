/**
 * Static figures of the section "Shortest Cycle (Girth)": one BFS of solutions/graphs/bfs-dfs/graphgirth.cpp from a
 * chosen start (adjacency in input order, `v != parent[u]` marks a non-tree edge), with every candidate
 * dist[u] + dist[v] + 1 it meets. Vertices are printed 1..n (`base: 1`); the code works on 0..n-1.
 * girth.test.ts checks the numbers the page prints and the all-starts minimum against a brute force.
 */
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';

/** The CSES Graph Girth sample: girth 3 (the triangle 2-4-5). */
export const girthExample: GraphInput = {
	n: 5,
	directed: false,
	weighted: false,
	edges: [
		[1, 2],
		[1, 3],
		[2, 4],
		[2, 5],
		[3, 4],
		[4, 5],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

export interface GirthBfs {
	dist: number[];
	tree: boolean[];
	/** Non-tree edges met (edge id, candidate length), in the order the BFS meets them (each once). */
	found: { id: number; len: number }[];
	best: number;
}

/** One BFS of graphgirth.cpp from s (0-based), without the early exit, recording every candidate. */
export function girthBfs(g: GraphInput, s: number): GirthBfs {
	const adj = adjacency(g);
	const dist = Array(g.n).fill(-1);
	const parent = Array(g.n).fill(-1);
	const tree = g.edges.map(() => false);
	const found: { id: number; len: number }[] = [];
	dist[s] = 0;
	const q = [s];
	for (let h = 0; h < q.length; h += 1) {
		const u = q[h];
		for (const { to: v, id } of adj[u]) {
			if (dist[v] === -1) {
				dist[v] = dist[u] + 1;
				parent[v] = u;
				tree[id] = true;
				q.push(v);
			} else if (v !== parent[u] && !found.some((f) => f.id === id)) {
				found.push({ id, len: dist[u] + dist[v] + 1 });
			}
		}
	}
	return { dist, tree, found, best: Math.min(Infinity, ...found.map((f) => f.len)) };
}

/** The answer of graphgirth.cpp: the minimum over all starts (Infinity for a forest). */
export function girth(g: GraphInput): number {
	let best = Infinity;
	for (let s = 0; s < g.n; s += 1) best = Math.min(best, girthBfs(g, s).best);
	return best;
}

const girthMessages = {
	en: {
		bfs: 'BFS from {s}; the label under each vertex is its distance. Non-tree edges met, with dist[u] + dist[v] + 1: {list}. The smallest candidate from {s} is {best}.',
	},
	vi: {
		bfs: 'BFS từ {s}; số dưới mỗi đỉnh là khoảng cách. Các cạnh không thuộc cây gặp được, kèm dist[u] + dist[v] + 1: {list}. Ứng viên nhỏ nhất khi bắt đầu từ {s} là {best}.',
	},
};

function* girthRun(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const r = girthBfs(g, s);
	const c = new Canvas(g);
	r.tree.forEach((t, i) => (c.edgeMark[i] = t ? 'visited' : 'candidate'));
	const bestEdge = r.found.find((f) => f.len === r.best);
	if (bestEdge) c.edgeMark[bestEdge.id] = 'active';
	for (const f of r.found) c.edgeLabel[f.id] = String(f.len);
	r.dist.forEach((d, v) => (c.sub[v] = d < 0 ? '—' : `d=${d}`));
	c.mark[s] = 'done';
	const list = r.found
		.map((f) => {
			const e = g.edges[f.id];
			return `${e.u + 1}–${e.v + 1}: ${r.dist[e.u]} + ${r.dist[e.v]} + 1 = ${f.len}`;
		})
		.join('; ');
	yield c.step('bfs', { args: { s: s + 1, list, best: Number.isFinite(r.best) ? r.best : '∞' }, result: { best: r.best } });
}

export const girthDef: GraphAlgoDef = {
	key: 'girth',
	code: '',
	messages: girthMessages,
	directed: false,
	weighted: false,
	base: 1,
	example: girthExample,
	layout: 'bfs',
	selectors: [{ id: 'source', label: { en: 'Start', vi: 'Đỉnh bắt đầu' }, default: 0 }],
	legend: [
		{ mark: 'done', label: { en: 'start of this BFS', vi: 'đỉnh bắt đầu của lần BFS này' } },
		{ mark: 'visited', label: { en: 'BFS tree edge', vi: 'cạnh cây BFS' } },
		{ mark: 'candidate', label: { en: 'non-tree edge, labeled with its candidate length', vi: 'cạnh không thuộc cây, ghi độ dài ứng viên' } },
		{ mark: 'active', label: { en: 'the smallest candidate of this start', vi: 'ứng viên nhỏ nhất của lần bắt đầu này' } },
	],
	run: (g, sel) => girthRun(g, sel),
};
