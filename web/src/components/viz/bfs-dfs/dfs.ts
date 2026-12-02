/**
 * graph-algo definition: iterative DFS of templates/graphs/dfs-iterative.cpp (mark on pop, neighbours pushed in
 * reverse so the visit order equals the recursive preorder). The stack panel shows the template's `st`.
 * Vertices are printed 1..n like the template (`base: 1`); the generator itself runs on 0..n-1.
 */
import template from '../../../../../templates/graphs/dfs-iterative.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';
import { bfsDef } from '../engines/graph-algo/demos/bfs';

export const dfsCode = extractBlock(template, 'int n = static_cast', 'for (int x : order)');
export const dfsLines = lineTable(dfsCode, {
	init: 'st.push(source);',
	pop: 'int u = st.top();',
	skip: ['if (visited[u])', 'continue;'],
	visit: 'order.push_back(u);',
	push: ['if (!visited[v])', 'st.push(v);'],
	end: 'while (!st.empty())',
});
const L = dfsLines;

export const dfsMessages = {
	en: {
		start: 'Start: the stack holds only the source {s}. Nothing is visited yet.',
		visit: 'Pop {u}: not visited yet, so visit it (it is number {k} in the order). Push its unvisited neighbours {list} in reverse, so the smallest one is on top.',
		leaf: 'Pop {u}: not visited yet, so visit it (number {k}). It has no unvisited neighbour, so nothing is pushed: the search will back up.',
		skip: 'Pop {u}: already visited (it was pushed twice, once per edge). Skip this stale entry.',
		done: 'The stack is empty. The order is {order}; the blue edges form the DFS tree. Unreached vertices stay grey.',
	},
	vi: {
		start: 'Bắt đầu: ngăn xếp chỉ có đỉnh nguồn {s}. Chưa đỉnh nào được thăm.',
		visit: 'Lấy {u} ra: chưa thăm, nên thăm nó (thứ {k} trong thứ tự duyệt). Đẩy các đỉnh kề chưa thăm {list} theo thứ tự ngược, để đỉnh nhỏ nhất nằm trên đỉnh ngăn xếp.',
		leaf: 'Lấy {u} ra: chưa thăm, nên thăm nó (thứ {k}). Nó không còn đỉnh kề nào chưa thăm, nên không đẩy gì: phép tìm sẽ lùi lại.',
		skip: 'Lấy {u} ra: đã thăm rồi (nó được đẩy hai lần, mỗi cạnh một lần). Bỏ qua phần tử cũ này.',
		done: 'Ngăn xếp rỗng. Thứ tự duyệt là {order}; các cạnh xanh dương tạo thành cây DFS. Các đỉnh không tới được vẫn màu xám.',
	},
};

export function* dfsSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const adj = adjacency(g);
	const visited = Array(g.n).fill(0);
	const order: number[] = [];
	const st: { v: number; via: number }[] = [{ v: s, via: -1 }];
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{ kind: 'stack', title: { en: 'Stack st (top right)', vi: 'Ngăn xếp st (đỉnh bên phải)' }, items: st.map((e) => e.v + 1), marks: st.map((e) => (visited[e.v] ? 'muted' : 'candidate')) },
		{ kind: 'array', title: 'order', values: order.map((v) => v + 1), indexBase: 1 },
	];
	c.mark[s] = 'candidate';
	yield c.step('start', { line: L.init, vars: { source: s + 1 }, args: { s: s + 1 }, panels: panels() });
	while (st.length) {
		const { v: u, via } = st.pop()!;
		if (visited[u]) {
			yield c.step('skip', { line: L.skip, vars: { u: u + 1 }, args: { u: u + 1 }, nodeMarks: { [u]: 'bad' }, edgeMarks: via >= 0 ? { [via]: 'bad' } : {}, panels: panels() });
			continue;
		}
		visited[u] = 1;
		order.push(u);
		c.sub[u] = `#${order.length}`;
		if (via >= 0) c.edgeMark[via] = 'visited';
		const fresh = adj[u].filter((a) => !visited[a.to]);
		for (let i = fresh.length - 1; i >= 0; i -= 1) {
			st.push({ v: fresh[i].to, via: fresh[i].id });
			if (c.mark[fresh[i].to] !== 'visited') c.mark[fresh[i].to] = 'candidate';
		}
		c.mark[u] = 'active';
		const em: Record<number, 'active'> = {};
		if (via >= 0) em[via] = 'active';
		yield c.step(fresh.length ? 'visit' : 'leaf', {
			line: fresh.length ? L.push : L.visit,
			vars: { u: u + 1 },
			args: { u: u + 1, k: order.length, list: fresh.map((a) => a.to + 1).join(', ') },
			edgeMarks: em,
			panels: panels(),
		});
		c.mark[u] = 'visited';
	}
	for (let v = 0; v < g.n; v += 1) c.mark[v] = visited[v] ? 'done' : 'muted';
	yield c.step('done', { line: L.end, args: { order: order.map((v) => v + 1).join(' ') }, panels: panels(), result: { order: [...order] } });
}

export const dfsDef: GraphAlgoDef = {
	key: 'dfs',
	code: dfsCode,
	messages: dfsMessages,
	directed: false,
	weighted: false,
	layout: 'bfs',
	base: 1,
	selectors: [{ id: 'source', label: { en: 'Source', vi: 'Đỉnh nguồn' }, default: 0 }],
	example: bfsDef.example,
	legend: [
		{ mark: 'active', label: { en: 'vertex just visited / edge it came by', vi: 'đỉnh vừa thăm / cạnh dẫn tới nó' } },
		{ mark: 'candidate', label: { en: 'waiting in the stack', vi: 'đang chờ trong ngăn xếp' } },
		{ mark: 'visited', label: { en: 'visited; blue edge = DFS tree edge', vi: 'đã thăm; cạnh xanh dương = cạnh cây DFS' } },
		{ mark: 'bad', label: { en: 'stale stack entry, skipped', vi: 'phần tử cũ trong ngăn xếp, bỏ qua' } },
	],
	run: dfsSteps,
};
