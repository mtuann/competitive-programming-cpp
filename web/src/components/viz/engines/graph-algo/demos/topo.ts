/** Demo generator: Kahn's topological sort (directed). Code = templates/graphs/toposort-kahn.cpp. */
import template from '../../../../../../../templates/graphs/toposort-kahn.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../types';

const code = extractBlock(template, 'int n = static_cast', 'for (int x : order)');
export const topoLines = lineTable(code, {
	indeg: '++indeg[v];',
	seed: 'if (indeg[i] == 0)',
	pop: 'int u = q.front();',
	dec: 'if (--indeg[v] == 0)',
	push: ['if (--indeg[v] == 0)', 'q.push(v);'],
	end: 'while (!q.empty())',
});
const L = topoLines;

export const messages = {
	en: {
		indeg: 'Count incoming edges: indeg[v] is shown under each node.',
		seed: 'Nodes with indeg 0 have no prerequisite left: push {list} into the queue.',
		pop: 'Pop u = {u} and append it to the order (position {k}). Now remove its outgoing edges.',
		dec: 'Remove edge {u} → {v}: indeg[{v}] drops to {dv}; {v} still waits for other edges.',
		push: 'Remove edge {u} → {v}: indeg[{v}] drops to 0, every prerequisite of {v} is placed, push {v}.',
		done: 'The queue is empty and the order has all {n} nodes: a valid topological order.',
		cycle: 'The queue is empty but only {k} of {n} nodes are placed: the red nodes lie on or behind a cycle, so no topological order exists.',
	},
	vi: {
		indeg: 'Đếm số cạnh đi vào: indeg[v] ghi dưới mỗi đỉnh.',
		seed: 'Các đỉnh có indeg 0 không còn điều kiện trước nào: đẩy {list} vào hàng đợi.',
		pop: 'Lấy u = {u} và thêm vào thứ tự (vị trí {k}). Giờ bạn xoá các cạnh đi ra từ nó.',
		dec: 'Xoá cạnh {u} → {v}: indeg[{v}] giảm còn {dv}; {v} vẫn chờ các cạnh khác.',
		push: 'Xoá cạnh {u} → {v}: indeg[{v}] về 0, mọi điều kiện trước của {v} đã xếp xong, đẩy {v} vào hàng đợi.',
		done: 'Hàng đợi rỗng và thứ tự có đủ {n} đỉnh: đây là một thứ tự tô-pô hợp lệ.',
		cycle: 'Hàng đợi rỗng nhưng mới xếp được {k} trên {n} đỉnh: các đỉnh đỏ nằm trên hoặc sau một chu trình, nên không có thứ tự tô-pô.',
	},
};

export function* topoSteps(g: GraphInput): Generator<GAStep> {
	const adj = adjacency(g);
	const indeg = Array(g.n).fill(0);
	for (const e of g.edges) indeg[e.v] += 1;
	const q: number[] = [];
	const order: number[] = [];
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{ kind: 'queue', title: { en: 'Queue q', vi: 'Hàng đợi q' }, items: [...q], marks: q.map(() => 'candidate') },
		{ kind: 'array', title: 'indeg', values: [...indeg], marks: Object.fromEntries(indeg.map((d, v) => [v, d === 0 && !order.includes(v) ? 'candidate' : undefined])) },
		{ kind: 'array', title: 'order', values: [...order], marks: Object.fromEntries(order.map((_, i) => [i, 'done'])) },
	];
	const sub = (v: number) => (c.sub[v] = `in=${indeg[v]}`);
	for (let v = 0; v < g.n; v += 1) sub(v);
	yield c.step('indeg', { line: L.indeg, panels: panels() });
	for (let v = 0; v < g.n; v += 1) if (indeg[v] === 0) (q.push(v), (c.mark[v] = 'candidate'));
	yield c.step('seed', { line: L.seed, args: { list: q.join(', ') || '—' }, panels: panels() });
	while (q.length) {
		const u = q.shift()!;
		order.push(u);
		c.mark[u] = 'active';
		yield c.step('pop', { line: L.pop, vars: { u }, args: { u, k: order.length }, panels: panels() });
		for (const { to: v, id } of adj[u]) {
			indeg[v] -= 1;
			sub(v);
			c.edgeMark[id] = 'muted';
			c.edgeLabel[id] = undefined;
			if (indeg[v] === 0) {
				q.push(v);
				c.mark[v] = 'candidate';
				yield c.step('push', { line: L.push, vars: { u, v, 'indeg[v]': 0 }, args: { u, v }, edgeMarks: { [id]: 'active' }, panels: panels() });
			} else {
				yield c.step('dec', { line: L.dec, vars: { u, v, 'indeg[v]': indeg[v] }, args: { u, v, dv: indeg[v] }, edgeMarks: { [id]: 'active' }, panels: panels() });
			}
		}
		c.mark[u] = 'done';
	}
	const ok = order.length === g.n;
	if (!ok) for (let v = 0; v < g.n; v += 1) if (!order.includes(v)) c.mark[v] = 'bad';
	yield c.step(ok ? 'done' : 'cycle', { line: L.end, args: { n: g.n, k: order.length }, panels: panels(), result: { order: [...order] } });
}

export const topoDef: GraphAlgoDef = {
	key: 'topo',
	code,
	messages,
	directed: true,
	weighted: false,
	example: {
		n: 8,
		directed: true,
		weighted: false,
		edges: [
			{ u: 0, v: 2, w: 1 },
			{ u: 1, v: 2, w: 1 },
			{ u: 1, v: 3, w: 1 },
			{ u: 2, v: 4, w: 1 },
			{ u: 3, v: 4, w: 1 },
			{ u: 3, v: 5, w: 1 },
			{ u: 4, v: 6, w: 1 },
			{ u: 5, v: 6, w: 1 },
			{ u: 0, v: 7, w: 1 },
			{ u: 6, v: 7, w: 1 },
		],
	},
	legend: [
		{ mark: 'active', label: { en: 'just popped / edge being removed', vi: 'vừa lấy ra / cạnh đang xoá' } },
		{ mark: 'candidate', label: { en: 'indeg 0, in the queue', vi: 'indeg 0, trong hàng đợi' } },
		{ mark: 'done', label: { en: 'placed in the order', vi: 'đã xếp vào thứ tự' } },
		{ mark: 'muted', label: { en: 'removed edge', vi: 'cạnh đã xoá' } },
	],
	run: topoSteps,
};
