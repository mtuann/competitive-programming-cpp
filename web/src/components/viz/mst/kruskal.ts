/**
 * Kruskal on the graph-algo engine, the way templates/graphs/kruskal.cpp runs it: vertices 1..n (`base: 1`, every
 * printed vertex is engine id + 1), edges sorted by weight with ties in input order (stable), DSU with union by size
 * and path compression, stop as soon as n - 1 edges are taken. Code panel = the `kruskal` function of the template.
 */
import template from '../../../../../templates/graphs/kruskal.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';
import { mstExample, mstPositions } from './example';

export const kruskalCode = extractBlock(template, 'KruskalResult kruskal(');
export const kruskalPageLines = lineTable(kruskalCode, {
	sort: 'stable_sort(edges.begin()',
	full: 'if ((int)chosen.size() == n - 1) break;',
	unite: 'if (dsu.unite(e.u, e.v))',
	take: 'chosen.push_back(e.id);',
	end: 'return {total, chosen',
});
const L = kruskalPageLines;

export const kruskalMessages = {
	en: {
		sorted: 'Sort the {m} edges by weight (equal weights keep their input order). Every vertex is its own DSU set.',
		consider: 'Next edge {u}-{v} (w = {w}): find({u}) = {ru}, find({v}) = {rv}.',
		reject: 'Same set (root {ru}): {u} and {v} are already joined by lighter edges, so {u}-{v} would close a cycle. Skip it.',
		accept: 'Different sets: take {u}-{v}, total = {total}. Root {b} goes under root {a} (smaller set under the larger).',
		full: '{k} = n − 1 edges are taken: the tree is complete, the remaining {left} edges are never looked at.',
		done: 'Done: the green edges form a minimum spanning tree of weight {total}.',
		disconnected: 'All edges scanned but only {k} < n − 1 = {need} taken: the graph is not connected (IMPOSSIBLE); the green edges form a minimum spanning forest of weight {total}.',
	},
	vi: {
		sorted: 'Sắp xếp {m} cạnh theo trọng số (bằng nhau thì giữ thứ tự nhập). Mỗi đỉnh là một tập DSU riêng.',
		consider: 'Cạnh tiếp theo {u}-{v} (w = {w}): find({u}) = {ru}, find({v}) = {rv}.',
		reject: 'Cùng một tập (gốc {ru}): {u} và {v} đã được nối bằng các cạnh nhẹ hơn, nên {u}-{v} sẽ tạo chu trình. Bỏ qua.',
		accept: 'Khác tập: chọn {u}-{v}, tổng = {total}. Gốc {b} treo dưới gốc {a} (tập nhỏ hơn treo dưới tập lớn hơn).',
		full: 'Đã chọn {k} = n − 1 cạnh: cây đã đủ, {left} cạnh còn lại không cần xét.',
		done: 'Xong: các cạnh xanh lá tạo thành một cây khung nhỏ nhất có trọng số {total}.',
		disconnected: 'Đã duyệt hết các cạnh nhưng chỉ chọn được {k} < n − 1 = {need}: đồ thị không liên thông (IMPOSSIBLE); các cạnh xanh lá tạo thành rừng khung nhỏ nhất có trọng số {total}.',
	},
};

const L1 = (v: number) => v + 1;

export function* kruskalPageSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const order = g.edges.map((_, i) => i).sort((a, b) => g.edges[a].w - g.edges[b].w || a - b);
	const parent = Array.from({ length: n }, (_, i) => i);
	const size = Array(n).fill(1);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	const peek = (x: number): number => (parent[x] === x ? x : peek(parent[x]));
	const status: ('take' | 'skip' | undefined)[] = Array(g.edges.length).fill(undefined);
	const c = new Canvas(g);
	let total = 0;
	let taken = 0;
	const panels = (cur = -1, link?: number): Panel[] => [
		{
			// chips wrap at phone width (an 11-cell array strip would not fit 390 px)
			kind: 'chips',
			title: { en: 'Edges sorted by weight', vi: 'Cạnh đã sắp theo trọng số' },
			items: order.map((i, k) => ({
				text: `${L1(g.edges[i].u)}-${L1(g.edges[i].v)}`,
				sub: `w=${g.edges[i].w}`,
				mark: k === cur ? 'active' : status[i] === 'take' ? 'done' : status[i] === 'skip' ? 'bad' : undefined,
			})),
		},
		{
			kind: 'forest',
			directed: 'up',
			title: { en: 'DSU forest (arrow up = parent)', vi: 'Rừng DSU (mũi tên lên = cha)' },
			nodes: parent.map((p, x) => ({ id: x, parent: p === x ? null : p, label: L1(x), sub: p === x ? `sz ${size[x]}` : undefined, edgeMark: x === link ? 'active' : undefined })),
		},
		{ kind: 'array', title: 'parent', values: parent.map(L1), indexBase: 1 },
	];
	const comp = (r: number) => [...Array(n).keys()].filter((x) => peek(x) === r);
	const subs = () => [...Array(n).keys()].forEach((x) => (c.sub[x] = `find=${L1(peek(x))}`));
	subs();
	yield c.step('sorted', { line: L.sort, args: { m: g.edges.length }, panels: panels() });
	let k = 0;
	for (; k < order.length; k += 1) {
		if (taken === n - 1) break;
		const i = order[k];
		const { u, v, w } = g.edges[i];
		const ru = find(u);
		const rv = find(v);
		subs();
		const marks: Record<number, Mark> = {};
		comp(ru).forEach((x) => (marks[x] = 'candidate'));
		comp(rv).forEach((x) => (marks[x] = ru === rv ? 'bad' : 'visited'));
		const shown = { u: L1(u), v: L1(v), w, ru: L1(ru), rv: L1(rv) };
		yield c.step('consider', { line: L.unite, vars: { 'e.u': L1(u), 'e.v': L1(v), 'e.w': w }, args: shown, nodeMarks: marks, edgeMarks: { [i]: 'active' }, panels: panels(k) });
		if (ru === rv) {
			status[i] = 'skip';
			c.edgeMark[i] = 'muted';
			yield c.step('reject', { line: L.unite, vars: { 'e.u': L1(u), 'e.v': L1(v) }, args: shown, nodeMarks: marks, edgeMarks: { [i]: 'bad' }, panels: panels(k) });
			continue;
		}
		let [a, b] = [ru, rv];
		if (size[a] < size[b]) [a, b] = [b, a];
		parent[b] = a;
		size[a] += size[b];
		total += w;
		taken += 1;
		status[i] = 'take';
		c.edgeMark[i] = 'done';
		subs();
		const merged: Record<number, Mark> = {};
		comp(a).forEach((x) => (merged[x] = 'done'));
		yield c.step('accept', { line: L.take, vars: { total }, args: { ...shown, a: L1(a), b: L1(b), total }, nodeMarks: merged, panels: panels(k, b) });
	}
	const connected = taken === n - 1;
	if (connected && k < order.length) yield c.step('full', { line: L.full, args: { k: taken, left: order.length - k }, panels: panels() });
	for (let x = 0; x < n; x += 1) c.mark[x] = 'done';
	const result = { total, taken: order.filter((i) => status[i] === 'take'), connected };
	yield c.step(connected ? 'done' : 'disconnected', { line: L.end, vars: { total }, args: { total, k: taken, need: n - 1 }, panels: panels(), result });
}

export const kruskalPageDef: GraphAlgoDef = {
	key: 'kruskal',
	code: kruskalCode,
	messages: kruskalMessages,
	directed: false,
	weighted: true,
	base: 1,
	weightRange: [-20, 30],
	example: mstExample,
	positions: mstPositions,
	legend: [
		{ mark: 'active', label: { en: 'edge being considered', vi: 'cạnh đang xét' } },
		{ mark: 'candidate', label: { en: "u's set", vi: 'tập của u' } },
		{ mark: 'visited', label: { en: "v's set", vi: 'tập của v' } },
		{ mark: 'done', label: { en: 'MST edge / merged set', vi: 'cạnh của cây khung / tập vừa gộp' } },
		{ mark: 'bad', label: { en: 'same set → cycle, skipped', vi: 'cùng tập → chu trình, bỏ qua' } },
	],
	run: kruskalPageSteps,
};
