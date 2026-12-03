/**
 * Demo generator: Dijkstra with a binary-heap priority queue and stale-entry skip. Code = the `dijkstra` function of
 * templates/graphs/dijkstra.cpp, which numbers vertices 1..n: the definition has `base: 1`, so the drawing, the pickers
 * and every printed vertex (messages, heap, table columns, parent row with 0 = none) are 1-based; `run` and `result`
 * stay 0-based inside (engine ids).
 */
import template from '../../../../../../../templates/graphs/dijkstra.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { Canvas, adjacency, fmtDist, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../types';

const code = extractBlock(template, 'DijkstraResult dijkstra(');
export const dijkstraLines = lineTable(code, {
	init: 'pq.push({0, source});',
	pop: 'pq.pop();',
	stale: 'if (current_dist != dist[u])',
	check: 'if (candidate < dist[e.to])',
	push: 'pq.push({dist[e.to], e.to});',
	end: 'return {dist, parent};',
});
const L = dijkstraLines;

export const messages = {
	en: {
		start: 'Start: dist[{s}] = 0, every other dist is ∞, and the heap holds the pair (0, {s}).',
		pop: 'Pop the smallest pair ({d}, {u}). It matches dist[{u}] = {d}, so {u} is settled: no shorter path can appear later.',
		stale: 'Pop ({d}, {u}), but dist[{u}] is already {du} < {d}: this entry is stale (an older, longer offer). Skip it.',
		relax: 'Edge {u} → {v} (w = {w}): {d} + {w} = {cand} < {old}, so improve dist[{v}] = {cand}, parent[{v}] = {u}, push ({cand}, {v}).',
		keep: 'Edge {u} → {v} (w = {w}): {d} + {w} = {cand} is not better than dist[{v}] = {old}. Nothing changes.',
		done: 'The heap is empty. The settled distances are final; green edges form the shortest-path tree.',
	},
	vi: {
		start: 'Bắt đầu: dist[{s}] = 0, các dist khác là ∞, và heap chứa cặp (0, {s}).',
		pop: 'Lấy cặp nhỏ nhất ({d}, {u}). Nó khớp dist[{u}] = {d}, nên {u} được chốt: không thể có đường ngắn hơn xuất hiện sau.',
		stale: 'Lấy ({d}, {u}), nhưng dist[{u}] đã là {du} < {d}: đây là bản ghi cũ (một đề nghị cũ, dài hơn). Bạn bỏ qua nó.',
		relax: 'Cạnh {u} → {v} (w = {w}): {d} + {w} = {cand} < {old}, nên cập nhật dist[{v}] = {cand}, parent[{v}] = {u}, đẩy ({cand}, {v}).',
		keep: 'Cạnh {u} → {v} (w = {w}): {d} + {w} = {cand} không tốt hơn dist[{v}] = {old}. Không đổi gì.',
		done: 'Heap rỗng. Các khoảng cách đã chốt là cuối cùng; các cạnh xanh lá tạo thành cây đường đi ngắn nhất.',
	},
};

/** Printed label of engine vertex v (the template's vertices are 1..n). */
const L1 = (v: number) => v + 1;

export function* dijkstraSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const adj = adjacency(g);
	const dist = Array(g.n).fill(Infinity);
	const parent = Array(g.n).fill(-1);
	const via = Array(g.n).fill(-1);
	const settled = Array(g.n).fill(false);
	let pq: [number, number][] = [];
	const push = (d: number, v: number) => (pq = [...pq, [d, v] as [number, number]].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
	const c = new Canvas(g);
	const panels = (top?: 'active' | 'bad'): Panel[] => [
		{
			kind: 'pq',
			title: { en: 'Heap pq', vi: 'Heap pq' },
			items: pq.map(([d, v], i) => ({ key: d, value: `v=${L1(v)}`, mark: i === 0 && top ? top : d !== dist[v] ? 'muted' : 'candidate' })),
		},
		{
			kind: 'table',
			title: { en: 'Arrays', vi: 'Các mảng' },
			rows: [dist.map(fmtDist), parent.map(L1)],
			rowHeaders: ['dist', 'parent'],
			colHeaders: Array.from({ length: g.n }, (_, v) => L1(v)),
			colMarks: Object.fromEntries(settled.map((x, v) => [v, x ? 'done' : undefined])),
		},
	];
	const sub = (v: number) => (c.sub[v] = `d=${fmtDist(dist[v])}`);
	dist[s] = 0;
	push(0, s);
	for (let v = 0; v < g.n; v += 1) sub(v);
	c.mark[s] = 'candidate';
	yield c.step('start', { line: L.init, args: { s: L1(s) }, vars: { source: L1(s) }, panels: panels() });
	while (pq.length) {
		const [d, u] = pq[0];
		if (d !== dist[u]) {
			yield c.step('stale', { line: L.stale, vars: { u: L1(u), current_dist: d, 'dist[u]': dist[u] }, args: { u: L1(u), d, du: dist[u] }, nodeMarks: { [u]: 'bad' }, panels: panels('bad') });
			pq = pq.slice(1);
			continue;
		}
		yield c.step('pop', { line: L.pop, vars: { u: L1(u), current_dist: d }, args: { u: L1(u), d }, nodeMarks: { [u]: 'active' }, panels: panels('active') });
		pq = pq.slice(1);
		settled[u] = true;
		c.mark[u] = 'active';
		for (const { to: v, w, id } of adj[u]) {
			const cand = d + w;
			const old = dist[v];
			const args = { u: L1(u), v: L1(v), w, d, cand, old: fmtDist(old) };
			if (cand < old) {
				dist[v] = cand;
				parent[v] = u;
				if (via[v] >= 0) c.edgeMark[via[v]] = undefined;
				via[v] = id;
				c.edgeMark[id] = 'visited';
				if (!settled[v]) c.mark[v] = 'candidate';
				sub(v);
				push(cand, v);
				yield c.step('relax', { line: L.push, vars: { u: L1(u), 'e.to': L1(v), candidate: cand }, args, edgeMarks: { [id]: 'active' }, panels: panels() });
			} else {
				yield c.step('keep', { line: L.check, vars: { u: L1(u), 'e.to': L1(v), candidate: cand }, args, edgeMarks: { [id]: 'bad' }, panels: panels() });
			}
		}
		c.mark[u] = 'done';
	}
	for (let v = 0; v < g.n; v += 1) if (!settled[v]) c.mark[v] = 'muted';
	via.forEach((id) => id >= 0 && (c.edgeMark[id] = 'done'));
	yield c.step('done', { line: L.end, panels: panels(), result: { dist: [...dist], parent: [...parent] } });
}

export const dijkstraDef: GraphAlgoDef = {
	key: 'dijkstra',
	code,
	messages,
	directed: true,
	weighted: true,
	weightRange: [0, 20],
	base: 1,
	selectors: [{ id: 'source', label: { en: 'Source', vi: 'Đỉnh nguồn' }, default: 0 }],
	check: (g) => (g.edges.some((e) => e.w < 0) ? { en: 'Dijkstra needs weights ≥ 0.', vi: 'Dijkstra cần trọng số ≥ 0.' } : null),
	example: {
		n: 6,
		directed: true,
		weighted: true,
		edges: [
			{ u: 0, v: 1, w: 4 },
			{ u: 0, v: 2, w: 1 },
			{ u: 2, v: 1, w: 2 },
			{ u: 1, v: 3, w: 1 },
			{ u: 2, v: 3, w: 5 },
			{ u: 3, v: 4, w: 3 },
			{ u: 1, v: 4, w: 7 },
			{ u: 2, v: 5, w: 8 },
			{ u: 4, v: 5, w: 1 },
		],
	},
	positions: [
		{ x: 0, y: 0.5 },
		{ x: 0.35, y: 0 },
		{ x: 0.35, y: 1 },
		{ x: 0.65, y: 0.35 },
		{ x: 0.9, y: 0 },
		{ x: 1, y: 0.85 },
	],
	legend: [
		{ mark: 'active', label: { en: 'node being settled / edge being relaxed', vi: 'đỉnh đang chốt / cạnh đang nới lỏng' } },
		{ mark: 'candidate', label: { en: 'has an entry in the heap', vi: 'có bản ghi trong heap' } },
		{ mark: 'done', label: { en: 'settled (final distance)', vi: 'đã chốt (khoảng cách cuối cùng)' } },
		{ mark: 'bad', label: { en: 'no improvement / stale entry', vi: 'không cải thiện / bản ghi cũ' } },
		{ mark: 'muted', label: { en: 'stale heap entry', vi: 'bản ghi cũ trong heap' } },
	],
	run: dijkstraSteps,
};
