/** Demo generator: Kruskal MST with a DSU panel (forest + parent array). Code = templates/graphs/kruskal.cpp. */
import template from '../../../../../../../templates/graphs/kruskal.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../types';

const code = extractBlock(template, 'struct DSU', 'cout << total');
export const kruskalLines = lineTable(code, {
	sort: 'sort(edges.begin()',
	unite: 'if (dsu.unite(e.u, e.v))',
	same: 'if (a == b) return false;',
	link: 'parent[b] = a;',
	end: 'for (const Edge &e : edges)',
});
const L = kruskalLines;

export const messages = {
	en: {
		sorted: 'Sort the edges by weight (ties keep input order). Every node starts as its own set in the DSU.',
		consider: 'Next lightest edge {u}-{v} (w = {w}). find({u}) = {ru}, find({v}) = {rv}.',
		reject: 'Same set (root {ru}): adding {u}-{v} would close a cycle. Reject it.',
		accept: 'Different sets: take {u}-{v}, total = {total}. Hang root {b} under root {a} (the smaller set goes under the larger).',
		done: 'All edges checked. The {k} green edges form a minimum spanning forest of total weight {total}.',
	},
	vi: {
		sorted: 'Sắp xếp các cạnh theo trọng số (bằng nhau thì giữ thứ tự nhập). Ban đầu mỗi đỉnh là một tập riêng trong DSU.',
		consider: 'Cạnh nhẹ nhất tiếp theo {u}-{v} (w = {w}). find({u}) = {ru}, find({v}) = {rv}.',
		reject: 'Cùng một tập (gốc {ru}): thêm {u}-{v} sẽ tạo chu trình. Loại cạnh này.',
		accept: 'Khác tập: chọn {u}-{v}, tổng = {total}. Treo gốc {b} dưới gốc {a} (tập nhỏ hơn treo dưới tập lớn hơn).',
		done: 'Đã xét hết các cạnh. {k} cạnh xanh lá tạo thành rừng khung nhỏ nhất với tổng trọng số {total}.',
	},
};

export function* kruskalSteps(g: GraphInput): Generator<GAStep> {
	const order = g.edges.map((_, i) => i).sort((a, b) => g.edges[a].w - g.edges[b].w || a - b);
	const parent = Array.from({ length: g.n }, (_, i) => i);
	const size = Array(g.n).fill(1);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	const peek = (x: number): number => (parent[x] === x ? x : peek(parent[x]));
	const status: ('take' | 'skip' | undefined)[] = Array(g.edges.length).fill(undefined);
	const c = new Canvas(g);
	let total = 0;
	const panels = (cur = -1, link?: number): Panel[] => [
		{
			kind: 'array',
			title: { en: 'Edges sorted by weight', vi: 'Cạnh đã sắp theo trọng số' },
			values: order.map((i) => `${g.edges[i].u}-${g.edges[i].v}`),
			subs: order.map((i) => `w=${g.edges[i].w}`),
			marks: Object.fromEntries(order.map((i, k) => [k, k === cur ? 'active' : status[i] === 'take' ? 'done' : status[i] === 'skip' ? 'bad' : undefined])),
			indexBase: null,
			pointers: cur >= 0 ? [{ at: cur, label: 'e' }] : [],
		},
		{
			kind: 'forest',
			directed: 'up',
			title: { en: 'DSU forest (arrow up = parent)', vi: 'Rừng DSU (đi lên = cha)' },
			nodes: parent.map((p, x) => ({ id: x, parent: p === x ? null : p, label: x, sub: p === x ? `sz ${size[x]}` : undefined, edgeMark: x === link ? 'active' : undefined })),
		},
		{ kind: 'array', title: 'parent', values: [...parent] },
	];
	const comp = (r: number) => [...Array(g.n).keys()].filter((x) => peek(x) === r);
	const subs = () => [...Array(g.n).keys()].forEach((x) => (c.sub[x] = `find=${peek(x)}`));
	subs();
	yield c.step('sorted', { line: L.sort, panels: panels() });
	for (let k = 0; k < order.length; k += 1) {
		const i = order[k];
		const { u, v, w } = g.edges[i];
		const ru = find(u);
		const rv = find(v);
		subs();
		const marks: Record<number, Mark> = {};
		comp(ru).forEach((x) => (marks[x] = 'candidate'));
		comp(rv).forEach((x) => (marks[x] = ru === rv ? 'bad' : 'visited'));
		yield c.step('consider', { line: L.unite, vars: { u, v, w, 'find(u)': ru, 'find(v)': rv }, args: { u, v, w, ru, rv }, nodeMarks: marks, edgeMarks: { [i]: 'active' }, panels: panels(k) });
		if (ru === rv) {
			status[i] = 'skip';
			c.edgeMark[i] = 'muted';
			yield c.step('reject', { line: L.same, vars: { u, v, w }, args: { u, v, ru }, nodeMarks: marks, edgeMarks: { [i]: 'bad' }, panels: panels(k) });
			continue;
		}
		let [a, b] = [ru, rv];
		if (size[a] < size[b]) [a, b] = [b, a];
		parent[b] = a;
		size[a] += size[b];
		total += w;
		status[i] = 'take';
		c.edgeMark[i] = 'done';
		subs();
		const merged: Record<number, Mark> = {};
		comp(a).forEach((x) => (merged[x] = 'done'));
		yield c.step('accept', { line: L.link, vars: { u, v, w, total }, args: { u, v, a, b, total }, nodeMarks: merged, panels: panels(k, b) });
	}
	const taken = status.filter((s) => s === 'take').length;
	yield c.step('done', {
		line: L.end,
		vars: { total },
		args: { total, k: taken },
		panels: panels(),
		result: { total, taken: status.map((s, i) => (s === 'take' ? i : -1)).filter((i) => i >= 0) },
	});
}

export const kruskalDef: GraphAlgoDef = {
	key: 'kruskal',
	code,
	messages,
	directed: false,
	weighted: true,
	example: {
		n: 7,
		directed: false,
		weighted: true,
		edges: [
			{ u: 0, v: 1, w: 7 },
			{ u: 0, v: 3, w: 5 },
			{ u: 1, v: 2, w: 8 },
			{ u: 1, v: 3, w: 9 },
			{ u: 1, v: 4, w: 7 },
			{ u: 2, v: 4, w: 5 },
			{ u: 3, v: 4, w: 15 },
			{ u: 3, v: 5, w: 6 },
			{ u: 4, v: 5, w: 8 },
			{ u: 4, v: 6, w: 9 },
			{ u: 5, v: 6, w: 11 },
		],
	},
	positions: [
		{ x: 0, y: 0 },
		{ x: 0.45, y: 0.05 },
		{ x: 1, y: 0 },
		{ x: 0.1, y: 0.55 },
		{ x: 0.6, y: 0.5 },
		{ x: 0.3, y: 1 },
		{ x: 0.85, y: 1 },
	],
	legend: [
		{ mark: 'active', label: { en: 'edge being considered', vi: 'cạnh đang xét' } },
		{ mark: 'candidate', label: { en: "u's set", vi: 'tập của u' } },
		{ mark: 'visited', label: { en: "v's set", vi: 'tập của v' } },
		{ mark: 'done', label: { en: 'MST edge / merged set', vi: 'cạnh của cây khung / tập vừa gộp' } },
		{ mark: 'bad', label: { en: 'same set → cycle, rejected', vi: 'cùng tập → chu trình, bị loại' } },
	],
	run: kruskalSteps,
};
