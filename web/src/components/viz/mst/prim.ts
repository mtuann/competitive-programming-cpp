/**
 * Prim (binary heap, lazy deletion) on the graph-algo engine, the way `prim` in templates/graphs/prim.cpp runs it:
 * vertices 1..n (`base: 1`), key[v] = the lightest edge from the tree to v, a popped vertex already in the tree is
 * skipped. Code panel = the `prim` function of the template.
 * With `mode: 'spt'` the same loop keys a vertex by key[u] + w (Dijkstra on the undirected graph): the counterexample
 * that shows the shortest-path tree is not the MST.
 */
import template from '../../../../../templates/graphs/prim.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, fmtDist, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';
import { mstExample, mstPositions, squareExample, squarePositions } from './example';

export const primCode = extractBlock(template, 'PrimResult prim(');
export const primLines = lineTable(primCode, {
	init: 'pq.push({0, root});',
	pop: 'pq.pop();',
	stale: 'if (in_tree[u]) continue;',
	add: 'total += k;',
	check: 'if (!in_tree[e.to] && e.weight < key[e.to])',
	push: 'pq.push({key[e.to], e.to});',
	end: 'return {total, parent, taken == n};',
});
const L = primLines;

export const primMessages = {
	en: {
		start: 'Start: key[{s}] = 0, every other key is ∞; the heap holds (0, {s}).',
		pop: 'Pop ({k}, {u}): {u} joins the tree through its cheapest edge (weight {k}); total = {total}.',
		stale: 'Pop ({k}, {u}), but {u} is already in the tree: a stale entry. Skip it.',
		relax: 'Edge {u}-{v} (w = {w}) is cheaper than key[{v}] = {old}: key[{v}] = {w}, parent[{v}] = {u}, push ({w}, {v}).',
		keep: 'Edge {u}-{v} (w = {w}) is not cheaper than key[{v}] = {old}.',
		done: 'The heap is empty: the green edges form a minimum spanning tree of weight {total}.',
		disconnected: 'The heap is empty but only {k} of {n} vertices joined: the graph is not connected.',
		sptPop: 'Dijkstra pops ({k}, {u}): dist[{u}] = {k} is final; the edge into {u} weighs {w}.',
		sptRelax: 'Edge {u}-{v}: {du} + {w} = {cand} < {old}, so dist[{v}] = {cand}, parent[{v}] = {u}.',
		sptKeep: 'Edge {u}-{v}: {du} + {w} = {cand} is not better than dist[{v}] = {old}.',
		sptDone: 'Shortest-path tree from {s}: its edges weigh {total} in all, but the MST weighs {mst}.',
	},
	vi: {
		start: 'Bắt đầu: key[{s}] = 0, mọi key khác là ∞; heap chứa (0, {s}).',
		pop: 'Lấy ({k}, {u}): {u} vào cây qua cạnh rẻ nhất của nó (trọng số {k}); tổng = {total}.',
		stale: 'Lấy ({k}, {u}), nhưng {u} đã ở trong cây: phần tử lỗi thời. Bỏ qua.',
		relax: 'Cạnh {u}-{v} (w = {w}) rẻ hơn key[{v}] = {old}: key[{v}] = {w}, parent[{v}] = {u}, đẩy ({w}, {v}).',
		keep: 'Cạnh {u}-{v} (w = {w}) không rẻ hơn key[{v}] = {old}.',
		done: 'Heap rỗng: các cạnh xanh lá tạo thành một cây khung nhỏ nhất có trọng số {total}.',
		disconnected: 'Heap rỗng nhưng chỉ {k} trên {n} đỉnh vào cây: đồ thị không liên thông.',
		sptPop: 'Dijkstra lấy ({k}, {u}): dist[{u}] = {k} không đổi nữa; cạnh đi vào {u} nặng {w}.',
		sptRelax: 'Cạnh {u}-{v}: {du} + {w} = {cand} < {old}, nên dist[{v}] = {cand}, parent[{v}] = {u}.',
		sptKeep: 'Cạnh {u}-{v}: {du} + {w} = {cand} không tốt hơn dist[{v}] = {old}.',
		sptDone: 'Cây đường đi ngắn nhất từ {s}: tổng trọng số các cạnh là {total}, nhưng cây khung nhỏ nhất chỉ nặng {mst}.',
	},
};

const L1 = (v: number) => v + 1;

/** Weight of a minimum spanning forest (Kruskal), the reference printed by the counterexample. */
export function mstWeight(g: GraphInput): number {
	const p = Array.from({ length: g.n }, (_, i) => i);
	const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
	let t = 0;
	[...g.edges].sort((a, b) => a.w - b.w).forEach((e) => {
		const a = f(e.u);
		const b = f(e.v);
		if (a !== b) (p[b] = a), (t += e.w);
	});
	return t;
}

export function* primSteps(g: GraphInput, sel: Record<string, number>, mode: 'prim' | 'spt' = 'prim'): Generator<GAStep> {
	const s = sel.source ?? 0;
	const spt = mode === 'spt';
	const name = spt ? 'dist' : 'key';
	const adj = adjacency(g);
	const key = Array(g.n).fill(Infinity);
	const parent = Array(g.n).fill(-1);
	const via = Array(g.n).fill(-1);
	const inTree = Array(g.n).fill(false);
	let pq: [number, number][] = [];
	const push = (d: number, v: number) => (pq = [...pq, [d, v] as [number, number]].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
	const c = new Canvas(g);
	let total = 0;
	let joined = 0;
	const panels = (top?: 'active' | 'bad'): Panel[] => [
		{
			kind: 'pq',
			title: { en: 'Heap pq', vi: 'Heap pq' },
			items: pq.map(([d, v], i) => ({ key: d, value: `v=${L1(v)}`, mark: i === 0 && top ? top : inTree[v] || d !== key[v] ? 'muted' : 'candidate' })),
		},
		{
			kind: 'table',
			title: { en: 'Arrays', vi: 'Các mảng' },
			rows: [key.map(fmtDist), parent.map(L1)],
			rowHeaders: [name, 'parent'],
			colHeaders: Array.from({ length: g.n }, (_, v) => L1(v)),
			colMarks: Object.fromEntries(inTree.map((x, v) => [v, x ? 'done' : undefined])),
		},
	];
	const sub = (v: number) => (c.sub[v] = `${spt ? 'd' : 'key'}=${fmtDist(key[v])}`);
	key[s] = 0;
	push(0, s);
	for (let v = 0; v < g.n; v += 1) sub(v);
	c.mark[s] = 'candidate';
	yield c.step('start', { line: L.init, args: { s: L1(s) }, vars: { root: L1(s) }, panels: panels() });
	while (pq.length) {
		const [k, u] = pq[0];
		if (inTree[u]) {
			yield c.step('stale', { line: L.stale, vars: { u: L1(u), k }, args: { u: L1(u), k }, nodeMarks: { [u]: 'bad' }, panels: panels('bad') });
			pq = pq.slice(1);
			continue;
		}
		const w = via[u] >= 0 ? g.edges[via[u]].w : 0;
		total += spt ? w : k;
		joined += 1;
		if (via[u] >= 0) c.edgeMark[via[u]] = 'done';
		yield c.step(spt ? 'sptPop' : 'pop', { line: L.add, vars: { u: L1(u), k, total }, args: { u: L1(u), k, w, total }, nodeMarks: { [u]: 'active' }, panels: panels('active') });
		pq = pq.slice(1);
		inTree[u] = true;
		c.mark[u] = 'active';
		for (const { to: v, w: ew, id } of adj[u]) {
			if (inTree[v]) continue;
			const cand = spt ? k + ew : ew;
			const old = fmtDist(key[v]);
			const args = { u: L1(u), v: L1(v), w: ew, du: k, cand, old };
			if (cand < key[v]) {
				key[v] = cand;
				parent[v] = u;
				if (via[v] >= 0) c.edgeMark[via[v]] = undefined;
				via[v] = id;
				c.edgeMark[id] = 'visited';
				c.mark[v] = 'candidate';
				sub(v);
				push(cand, v);
				yield c.step(spt ? 'sptRelax' : 'relax', { line: L.push, vars: { u: L1(u), 'e.to': L1(v), 'e.weight': ew }, args, edgeMarks: { [id]: 'active' }, panels: panels() });
			} else {
				yield c.step(spt ? 'sptKeep' : 'keep', { line: L.check, vars: { u: L1(u), 'e.to': L1(v), 'e.weight': ew }, args, edgeMarks: { [id]: 'bad' }, panels: panels() });
			}
		}
		c.mark[u] = 'done';
	}
	for (let v = 0; v < g.n; v += 1) if (!inTree[v]) c.mark[v] = 'muted';
	const result = { total, parent: [...parent], key: [...key], connected: joined === g.n };
	const msg = spt ? 'sptDone' : joined === g.n ? 'done' : 'disconnected';
	yield c.step(msg, { line: L.end, args: { total, k: joined, n: g.n, s: L1(s), mst: mstWeight(g) }, panels: panels(), result });
}

const legend = [
	{ mark: 'active' as const, label: { en: 'vertex joining the tree / edge being checked', vi: 'đỉnh đang vào cây / cạnh đang xét' } },
	{ mark: 'candidate' as const, label: { en: 'outside, with a key in the heap', vi: 'ở ngoài, có key trong heap' } },
	{ mark: 'visited' as const, label: { en: 'current cheapest edge into an outside vertex', vi: 'cạnh rẻ nhất hiện tại vào một đỉnh ngoài' } },
	{ mark: 'done' as const, label: { en: 'in the tree / tree edge', vi: 'trong cây / cạnh của cây' } },
	{ mark: 'bad' as const, label: { en: 'not cheaper / stale entry', vi: 'không rẻ hơn / phần tử lỗi thời' } },
];

export const primDef: GraphAlgoDef = {
	key: 'prim',
	code: primCode,
	messages: primMessages,
	directed: false,
	weighted: true,
	base: 1,
	weightRange: [-20, 30],
	selectors: [{ id: 'source', label: { en: 'Root', vi: 'Gốc' }, default: 0 }],
	example: mstExample,
	positions: mstPositions,
	legend,
	run: (g, sel) => primSteps(g, sel, 'prim'),
};

/** The counterexample: Prim and Dijkstra (`spt`) on the square 1-2 (1), 2-3 (1), 3-4 (1), 1-4 (2). */
export const primSquareDef: GraphAlgoDef = { ...primDef, key: 'primsq', example: squareExample, positions: squarePositions };
export const sptSquareDef: GraphAlgoDef = {
	...primSquareDef,
	key: 'sptsq',
	weightRange: [0, 30],
	legend: [
		{ mark: 'done', label: { en: 'shortest-path tree edge', vi: 'cạnh của cây đường đi ngắn nhất' } },
		{ mark: 'bad', label: { en: 'no improvement', vi: 'không cải thiện' } },
	],
	run: (g, sel) => primSteps(g, sel, 'spt'),
};
