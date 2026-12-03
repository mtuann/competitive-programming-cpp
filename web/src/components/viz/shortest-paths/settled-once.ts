/**
 * Counterexample generator: the textbook "settle once" Dijkstra (a vertex is closed the first time it is popped and
 * never expanded again) on a graph with a negative edge. Drawn with the graph-algo engine (`base: 1`).
 * The page's template is the lazy version (it re-expands a vertex whose dist improved), compared in figures.ts.
 */
import { extractBlock } from '../kit/stepper/code';
import template from '../../../../../templates/graphs/dijkstra.cpp?raw';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';
import { fmtD } from './bellman-ford';
import { negExample, negPositions } from './example';

export const onceMessages = {
	en: {
		pop: 'Settle {u} with dist {d} (closed for good) and relax its edges.',
		relax: 'Edge {u} → {v} (w = {w}): dist[{v}] = {cand}.',
		late: 'Edge {u} → {v} (w = {w}): dist[{v}] drops to {cand}, but {v} is already settled, so its edges are never relaxed again.',
		done: 'Settle-once Dijkstra ends with dist[4] = {d4}, but the path 1 → 3 → 2 → 4 has length {true4}.',
	},
	vi: {
		pop: 'Chốt {u} với dist {d} (đóng hẳn) rồi nới lỏng các cạnh của nó.',
		relax: 'Cạnh {u} → {v} (w = {w}): dist[{v}] = {cand}.',
		late: 'Cạnh {u} → {v} (w = {w}): dist[{v}] giảm còn {cand}, nhưng {v} đã chốt nên các cạnh của nó không bao giờ được nới lỏng lại.',
		done: 'Dijkstra "chốt một lần" kết thúc với dist[4] = {d4}, nhưng đường 1 → 3 → 2 → 4 dài {true4}.',
	},
};

const L1 = (v: number) => v + 1;

/** Settle-once Dijkstra (a settled vertex is skipped when popped again). */
export function* settleOnceSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const adj = adjacency(g);
	const dist = Array(g.n).fill(Infinity);
	const settled = Array(g.n).fill(false);
	let pq: [number, number][] = [[0, s]];
	dist[s] = 0;
	const c = new Canvas(g);
	const sub = () => dist.forEach((d, v) => (c.sub[v] = `d=${fmtD(d)}`));
	sub();
	while (pq.length) {
		pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
		const [d, u] = pq.shift()!;
		if (settled[u]) continue;
		settled[u] = true;
		c.mark[u] = 'done';
		yield c.step('pop', { args: { u: L1(u), d }, nodeMarks: { [u]: 'active' } });
		for (const { to: v, w, id } of adj[u]) {
			if (d + w < dist[v]) {
				dist[v] = d + w;
				pq.push([dist[v], v]);
				sub();
				const late = settled[v];
				c.edgeMark[id] = late ? 'bad' : 'visited';
				yield c.step(late ? 'late' : 'relax', { args: { u: L1(u), v: L1(v), w, cand: dist[v] }, edgeMarks: { [id]: 'active' }, nodeMarks: late ? { [v]: 'bad' } : {} });
			}
		}
	}
	const truth = bellmanFordDist(g, s);
	dist.forEach((d, v) => d !== truth[v] && (c.mark[v] = 'bad'));
	yield c.step('done', { args: { d4: fmtD(dist[3]), true4: fmtD(truth[3]) }, result: { dist: [...dist], truth } });
}

/** Plain Bellman-Ford distances (no negative cycle assumed), the reference for the counterexample. */
export function bellmanFordDist(g: GraphInput, s: number): number[] {
	const d = Array(g.n).fill(Infinity);
	d[s] = 0;
	for (let r = 1; r < g.n; r += 1) for (const e of g.edges) if (d[e.u] + e.w < d[e.v]) d[e.v] = d[e.u] + e.w;
	return d;
}

export const settleOnceDef: GraphAlgoDef = {
	key: 'once',
	code: extractBlock(template, 'DijkstraResult dijkstra('),
	messages: onceMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-20, 20],
	example: negExample,
	positions: negPositions,
	legend: [
		{ mark: 'done', label: { en: 'settled, right distance', vi: 'đã chốt, khoảng cách đúng' } },
		{ mark: 'bad', label: { en: 'wrong distance / improvement that comes too late', vi: 'khoảng cách sai / cải thiện đến quá muộn' } },
		{ mark: 'visited', label: { en: 'edge that set a dist', vi: 'cạnh đã đặt dist' } },
	],
	run: settleOnceSteps,
};
