/** Demo generator: BFS layers (undirected, unweighted). Code panel = templates/graphs/bfs.cpp. */
import template from '../../../../../../../templates/graphs/bfs.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../types';

const code = extractBlock(template, 'int n = static_cast', 'cout << dist');
export const bfsLines = lineTable(code, {
	init: 'dist[source] = 0;',
	pop: 'int u = q.front();',
	check: 'if (dist[v] != -1)',
	set: 'dist[v] = dist[u] + 1;',
	push: ['dist[v] = dist[u] + 1;', 'q.push(v);'],
	end: 'while (!q.empty())',
});
const L = bfsLines;

export const messages = {
	en: {
		start: 'Start: dist[{s}] = 0 and the queue holds only the source {s}.',
		pop: 'Pop u = {u} from the front. Its distance is {d}, so its new neighbours will be at distance {d1}.',
		seen: 'Neighbour {v} already has dist = {dv}: it was reached earlier by a path at most as short, skip it.',
		found: 'Neighbour {v} is new: dist[{v}] = {d1}, parent[{v}] = {u}, push it at the back of the queue.',
		done: 'The queue is empty. Every reachable node has its shortest distance; green edges form the BFS tree.',
	},
	vi: {
		start: 'Bắt đầu: dist[{s}] = 0 và hàng đợi chỉ có đỉnh nguồn {s}.',
		pop: 'Lấy u = {u} ở đầu hàng đợi. Khoảng cách của nó là {d}, nên các đỉnh kề mới sẽ có khoảng cách {d1}.',
		seen: 'Đỉnh kề {v} đã có dist = {dv}: nó đã được tới trước đó bằng đường không dài hơn, bạn bỏ qua.',
		found: 'Đỉnh kề {v} là đỉnh mới: dist[{v}] = {d1}, parent[{v}] = {u}, đẩy nó vào cuối hàng đợi.',
		done: 'Hàng đợi rỗng. Mọi đỉnh tới được đều đã có khoảng cách ngắn nhất; các cạnh xanh lá tạo thành cây BFS.',
	},
};

export function* bfsSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const adj = adjacency(g);
	const dist = Array(g.n).fill(-1);
	const parent = Array(g.n).fill(-1);
	const via = Array(g.n).fill(-1); // edge id that discovered each node
	const q = [s];
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{ kind: 'queue', title: { en: 'Queue q', vi: 'Hàng đợi q' }, items: [...q], marks: q.map(() => 'candidate') },
		{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: [dist, parent], rowHeaders: ['dist', 'parent'] },
	];
	dist[s] = 0;
	c.mark[s] = 'candidate';
	c.sub[s] = 'd=0';
	yield c.step('start', { line: L.init, vars: { source: s }, args: { s }, panels: panels() });
	while (q.length) {
		const u = q.shift()!;
		c.mark[u] = 'active';
		yield c.step('pop', { line: L.pop, vars: { u, 'dist[u]': dist[u] }, args: { u, d: dist[u], d1: dist[u] + 1 }, panels: panels() });
		for (const { to: v, id } of adj[u]) {
			if (dist[v] !== -1) {
				yield c.step('seen', { line: L.check, vars: { u, v, 'dist[v]': dist[v] }, args: { v, dv: dist[v] }, edgeMarks: { [id]: 'bad' }, panels: panels() });
				continue;
			}
			dist[v] = dist[u] + 1;
			parent[v] = u;
			via[v] = id;
			q.push(v);
			c.mark[v] = 'candidate';
			c.sub[v] = `d=${dist[v]}`;
			c.edgeMark[id] = 'visited';
			yield c.step('found', { line: L.push, vars: { u, v, 'dist[v]': dist[v] }, args: { u, v, d1: dist[v] }, edgeMarks: { [id]: 'active' }, panels: panels() });
		}
		c.mark[u] = 'visited';
	}
	for (let v = 0; v < g.n; v += 1) c.mark[v] = dist[v] >= 0 ? 'done' : 'muted';
	via.forEach((id) => id >= 0 && (c.edgeMark[id] = 'done'));
	yield c.step('done', { line: L.end, panels: panels(), result: { dist: [...dist], parent: [...parent] } });
}

export const bfsDef: GraphAlgoDef = {
	key: 'bfs',
	code,
	messages,
	directed: false,
	weighted: false,
	layout: 'bfs',
	selectors: [{ id: 'source', label: { en: 'Source', vi: 'Đỉnh nguồn' }, default: 0 }],
	example: {
		n: 8,
		directed: false,
		weighted: false,
		edges: [
			{ u: 0, v: 1, w: 1 },
			{ u: 0, v: 2, w: 1 },
			{ u: 1, v: 3, w: 1 },
			{ u: 1, v: 4, w: 1 },
			{ u: 2, v: 4, w: 1 },
			{ u: 2, v: 5, w: 1 },
			{ u: 4, v: 6, w: 1 },
			{ u: 5, v: 7, w: 1 },
			{ u: 6, v: 7, w: 1 },
		],
	},
	legend: [
		{ mark: 'active', label: { en: 'u being processed / edge just checked', vi: 'đỉnh u đang xử lý / cạnh vừa xét' } },
		{ mark: 'candidate', label: { en: 'in the queue', vi: 'trong hàng đợi' } },
		{ mark: 'visited', label: { en: 'popped; blue edge = BFS tree edge', vi: 'đã lấy ra; cạnh xanh dương = cạnh cây BFS' } },
		{ mark: 'done', label: { en: 'end: reached, distance final; green edges = BFS tree', vi: 'kết thúc: tới được, khoảng cách đã chốt; cạnh xanh lá = cây BFS' } },
		{ mark: 'bad', label: { en: 'neighbour already seen', vi: 'đỉnh kề đã thấy rồi' } },
	],
	run: bfsSteps,
};
