/**
 * Vertex cover of size at most k (templates/advanced/vertex-cover-fpt.cpp), step by step on the graph-algo engine:
 * the Buss kernel (forced high-degree vertices, the k^2 edge count), then the bounded search tree on the first
 * uncovered edge. The search tree is drawn as a forest panel. Vertices are printed 1..n, as in the template.
 * The budget k is chosen with a node picker (value v means k = v + 1), so k ranges over 1..n.
 */
import template from '../../../../../templates/advanced/vertex-cover-fpt.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem } from '../engines/graph-algo/types';

export const VC_CODE = extractBlock(template, 'bool buss_kernel(', 'optional<vector<int>> vertex_cover_at_most_k');
export const vcLines = lineTable(VC_CODE, {
	start: 'bool buss_kernel(',
	force: 'gone[v] = 1, forced.push_back(v)',
	zero: 'if (k == 0) return false;            // an edge remains',
	count: 'return (long long)edges.size() <= (long long)k * k;',
	scan: 'while (i < e.size()',
	found: 'if (i == e.size()) return true;',
	dead: 'if (k == 0) return false;                        // an uncovered edge',
	take: 'in[x] = 1, pick.push_back(x);',
	undo: 'in[x] = 0, pick.pop_back();',
	fail: ['in[x] = 0, pick.pop_back();', 'return false;'],
});

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) });

/** The worked example (vertices 1..7), k = 3: vertex 1 is forced, then the search finds {1, 2, 6}. */
export const VC_EXAMPLE = und(7, [
	[1, 2],
	[1, 3],
	[1, 4],
	[1, 5],
	[2, 3],
	[4, 6],
	[6, 7],
]);
export const VC_K = 3;
const positions = [
	{ x: 0.45, y: 0.45 },
	{ x: 0.12, y: 0.12 },
	{ x: 0.12, y: 0.8 },
	{ x: 0.75, y: 0.2 },
	{ x: 0.45, y: 0.92 },
	{ x: 0.98, y: 0.5 },
	{ x: 0.75, y: 0.9 },
];

const legend: LegendItem[] = [
	{ mark: 'done', label: { en: 'in the cover (forced, or the final answer)', vi: 'trong phủ (bị ép, hoặc đáp án cuối)' } },
	{ mark: 'visited', label: { en: 'taken on the current branch', vi: 'đã lấy trên nhánh hiện tại' } },
	{ mark: 'active', label: { en: 'the uncovered edge being branched on', vi: 'cạnh chưa phủ đang rẽ nhánh' } },
	{ mark: 'bad', label: { en: 'dead branch: budget 0, an edge uncovered', vi: 'nhánh chết: hết ngân sách, còn cạnh chưa phủ' } },
	{ mark: 'muted', label: { en: 'covered edge', vi: 'cạnh đã được phủ' } },
];

export const vcMessages = {
	en: {
		start: 'Budget k = {k}. Kernel first: the subs show each vertex degree (distinct neighbors).',
		force: 'Vertex {v} has degree {d} > k = {kold}: a cover of size ≤ {kold} without {v} would need all {d} neighbors. {v} is forced; k = {k}.',
		zero: 'Vertex {v} still has an uncovered edge but the budget is 0: no cover of size ≤ {korig}.',
		many: 'Every remaining degree is ≤ k = {k}, so k vertices cover at most k² = {kk} edges, but {m} remain: no.',
		kernelOk: 'Kernel done: {m} edges left, at most k² = {kk}. Now the bounded search tree with budget {k}.',
		take: 'First uncovered edge {u}-{v}: one end is in every cover. Branch 1: take {x} (budget {k} → {k1}).',
		take2: 'The branch with {y} failed; undo it. Branch 2: take {x} (budget {k} → {k1}).',
		dead: 'Edge {u}-{v} is uncovered and the budget is 0: this branch fails.',
		back: 'Both branches on edge {u}-{v} failed: return false to the parent.',
		found: 'No uncovered edge is left: the cover is {cover} (size {s} ≤ {korig}).',
		none: 'The search tree is exhausted: every vertex cover has more than {korig} vertices.',
	},
	vi: {
		start: 'Ngân sách k = {k}. Hạt nhân trước: số dưới mỗi đỉnh là bậc (số láng giềng khác nhau).',
		force: 'Đỉnh {v} có bậc {d} > k = {kold}: một phủ cỡ ≤ {kold} không chứa {v} phải chứa cả {d} láng giềng. {v} bị ép vào phủ; k = {k}.',
		zero: 'Đỉnh {v} vẫn còn cạnh chưa phủ nhưng ngân sách bằng 0: không có phủ cỡ ≤ {korig}.',
		many: 'Mọi bậc còn lại ≤ k = {k}, nên k đỉnh phủ tối đa k² = {kk} cạnh, nhưng còn {m} cạnh: không có.',
		kernelOk: 'Xong hạt nhân: còn {m} cạnh, tối đa k² = {kk}. Giờ là cây tìm kiếm bị chặn với ngân sách {k}.',
		take: 'Cạnh chưa phủ đầu tiên {u}-{v}: mọi phủ chứa một đầu của nó. Nhánh 1: lấy {x} (ngân sách {k} → {k1}).',
		take2: 'Nhánh lấy {y} thất bại; hoàn tác. Nhánh 2: lấy {x} (ngân sách {k} → {k1}).',
		dead: 'Cạnh {u}-{v} chưa được phủ và ngân sách bằng 0: nhánh này thất bại.',
		back: 'Cả hai nhánh trên cạnh {u}-{v} đều thất bại: trả về false cho nút cha.',
		found: 'Không còn cạnh chưa phủ: phủ là {cover} (cỡ {s} ≤ {korig}).',
		none: 'Đã duyệt hết cây tìm kiếm: mọi phủ đỉnh đều có hơn {korig} đỉnh.',
	},
};

interface TreeNode {
	id: number;
	parent: number | null;
	label: string;
	sub?: string;
	mark?: Mark;
}

export type VcResult = {
	cover: number[] | null;
	forced: number[];
	kernelEdges: number;
	calls: number;
};

/** The algorithm of the template on 0-based ids; yields engine steps. k is the budget (>= 0). */
export function* vcRun(g: GraphInput, k0: number): Generator<GAStep> {
	const c = new Canvas(g);
	const n = g.n;
	const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
	// dedupe like the template: normalize u < v, sort, unique
	const seen = new Map<string, number[]>();
	g.edges.forEach((e, i) => {
		const kk = key(e.u, e.v);
		if (!seen.has(kk)) seen.set(kk, []);
		seen.get(kk)!.push(i);
	});
	let edges = [...seen.keys()].map((s) => s.split(',').map(Number) as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const ids = (a: number, b: number) => seen.get(key(a, b))!;
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [u, v] of edges) adj[u].push(v), adj[v].push(u);
	const deg = adj.map((a) => a.length);
	const gone = Array(n).fill(false);
	const forced: number[] = [];
	let k = k0;
	const subs = () => {
		for (let v = 0; v < n; v++) c.sub[v] = gone[v] ? undefined : `d=${deg[v]}`;
	};
	const tree: TreeNode[] = [];
	const panel = () => [{ kind: 'forest' as const, title: { en: 'search tree', vi: 'cây tìm kiếm' }, nodes: tree.map((t) => ({ ...t })) }];
	const result = (cover: number[] | null, calls: number): VcResult => ({ cover, forced: forced.map((v) => v + 1), kernelEdges: edges.length, calls });
	subs();
	yield c.step('start', { line: vcLines.start, args: { k } });
	for (let changed = true; changed; ) {
		changed = false;
		for (let v = 0; v < n; v++)
			if (!gone[v] && deg[v] > k) {
				if (k === 0) {
					yield c.step('zero', { line: vcLines.zero, nodeMarks: { [v]: 'bad' }, args: { v: v + 1, korig: k0 }, result: result(null, 0) });
					return;
				}
				const d = deg[v];
				gone[v] = true;
				forced.push(v);
				k -= 1;
				changed = true;
				c.mark[v] = 'done';
				for (const w of adj[v]) {
					if (!gone[w]) deg[w] -= 1;
					for (const i of ids(v, w)) c.edgeMark[i] = 'muted';
				}
				subs();
				yield c.step('force', { line: vcLines.force, args: { v: v + 1, d, kold: k + 1, k } });
			}
	}
	edges = edges.filter(([u, v]) => !gone[u] && !gone[v]);
	if (edges.length > k * k) {
		yield c.step('many', { line: vcLines.count, args: { m: edges.length, k, kk: k * k }, result: result(null, 0) });
		return;
	}
	yield c.step('kernelOk', { line: vcLines.count, args: { m: edges.length, kk: k * k, k } });
	for (let v = 0; v < n; v++) c.sub[v] = undefined;

	const inC = Array(n).fill(false);
	const pick: number[] = [];
	let calls = 0;
	tree.push({ id: 0, parent: null, label: `k=${k}`, mark: 'active' });
	const setPath = (node: number, mark: Mark | undefined) => {
		for (let x: number | null = node; x !== null; x = tree[x].parent) tree[x].mark = mark;
	};
	const res: { cover: number[] | null } = { cover: null };
	function* branch(i: number, kk: number, node: number): Generator<GAStep, boolean> {
		calls += 1;
		while (i < edges.length && (inC[edges[i][0]] || inC[edges[i][1]])) i += 1;
		if (i === edges.length) {
			const cover = [...forced, ...pick].map((v) => v + 1).sort((a, b) => a - b);
			res.cover = cover;
			for (const v of pick) c.mark[v] = 'done';
			setPath(node, 'done');
			yield c.step('found', { line: vcLines.found, args: { cover: `{${cover.join(', ')}}`, s: cover.length, korig: k0 }, panels: panel(), result: result(cover, calls) });
			return true;
		}
		const [u, v] = edges[i];
		const em: Record<number, Mark> = {};
		for (const id of ids(u, v)) em[id] = 'active';
		if (kk === 0) {
			tree[node].mark = 'bad';
			yield c.step('dead', { line: vcLines.dead, edgeMarks: em, args: { u: u + 1, v: v + 1 }, panels: panel() });
			return false;
		}
		let prev = -1;
		for (const x of [u, v]) {
			inC[x] = true;
			pick.push(x);
			c.mark[x] = 'visited';
			const me = tree.length;
			tree.push({ id: me, parent: node, label: `+${x + 1}`, sub: `k=${kk - 1}`, mark: 'active' });
			if (tree[node].mark !== 'bad') tree[node].mark = 'visited';
			const covered: number[] = [];
			for (const w of adj[x]) for (const id of ids(x, w)) if (c.edgeMark[id] === undefined) (c.edgeMark[id] = 'muted'), covered.push(id);
			yield c.step(prev < 0 ? 'take' : 'take2', { line: vcLines.take, edgeMarks: em, nodeMarks: { [x]: 'active' }, args: { u: u + 1, v: v + 1, x: x + 1, y: prev + 1, k: kk, k1: kk - 1 }, panels: panel() });
			if (yield* branch(i + 1, kk - 1, me)) return true;
			if (tree[me].mark !== 'bad') tree[me].mark = 'bad';
			inC[x] = false;
			pick.pop();
			c.mark[x] = undefined;
			for (const id of covered) c.edgeMark[id] = undefined;
			prev = x;
		}
		tree[node].mark = 'bad';
		if (node !== 0) yield c.step('back', { line: vcLines.fail, edgeMarks: em, args: { u: u + 1, v: v + 1 }, panels: panel() });
		return false;
	}
	const ok = yield* branch(0, k, 0);
	if (!ok) yield c.step('none', { line: vcLines.fail, args: { korig: k0 }, panels: panel(), result: result(null, calls) });
}

/** Final result of the template's algorithm (for tests and figures). */
export function vcResult(g: GraphInput, k: number): VcResult {
	let last: GAStep | undefined;
	for (const s of vcRun(g, k)) last = s;
	return last!.state.result as unknown as VcResult;
}

export const vcDef: GraphAlgoDef = {
	key: 'vc',
	code: VC_CODE,
	directed: false,
	weighted: false,
	base: 1,
	example: VC_EXAMPLE,
	positions,
	selectors: [{ id: 'k', label: { en: 'Budget k', vi: 'Ngân sách k' }, default: VC_K - 1 }],
	legend,
	messages: vcMessages,
	run: (g, sel) => vcRun(g, (sel.k ?? VC_K - 1) + 1),
};
