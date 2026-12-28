/**
 * Strict second-best MST on the graph-algo engine, the way templates/graphs/mst-path-max.cpp computes it: build the
 * MST with a stable Kruskal (ties in input order), then for every non-tree edge (input order) read the two largest
 * distinct weights a > b on the tree path between its ends; the edge removed is a if a < w, else b (a == w would give
 * a tree of the same weight). Vertices 1..n (`base: 1`). Code panel = second_best_strict() of the template.
 * The example is the sample of Luogu P4180: MST 10, strict second best 11 (the plain maximum would answer 10).
 */
import template from '../../../../../templates/graphs/mst-path-max.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const secondBestCode = extractBlock(template, 'long long second_best_strict() const {');
export const secondBestLines = lineTable(secondBestCode, {
	skip: 'if (in_tree[i] || e[i].u == e[i].v) continue;',
	path: 'auto [a, b] = path_max2',
	out: 'long long out =',
	none: 'if (out == NONE) continue;',
	cand: 'long long cand =',
	ret: 'return best;',
});
const L = secondBestLines;

/** The sample of Luogu P4180 (engine ids 0-based): 1-2 (1), 1-3 (2), 2-4 (3), 3-5 (4), 3-4 (3), 4-5 (6). */
export const secondBestExample: GraphInput = {
	n: 5,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 0, v: 2, w: 2 },
		{ u: 1, v: 3, w: 3 },
		{ u: 2, v: 4, w: 4 },
		{ u: 2, v: 3, w: 3 },
		{ u: 3, v: 4, w: 6 },
	],
};
export const secondBestPositions = [
	{ x: 0.5, y: 0 },
	{ x: 0, y: 0.45 },
	{ x: 1, y: 0.45 },
	{ x: 0.2, y: 1 },
	{ x: 0.8, y: 1 },
];

export const secondBestMessages = {
	en: {
		tree: 'Kruskal builds an MST T (green) of weight {total}. Every other edge closes one cycle with a tree path.',
		loop: 'Edge {u}-{v} is a self-loop: no spanning tree contains it. Skip it.',
		path: 'Non-tree edge {u}-{v} (w = {w}) closes a cycle with the tree path {path}: largest weight a = {a}, largest strictly below it b = {b}.',
		less: 'a = {a} < w = {w}: swap out the path edge of weight {a}. Candidate tree: {total} + {w} − {a} = {cand}.',
		tie: 'a = {a} = w: swapping out the heaviest path edge gives another MST of weight {total}, not a heavier tree. Use b = {b}: {total} + {w} − {b} = {cand}.',
		noStrict: 'a = {a} = w and every path edge weighs {a}: this edge gives no strictly heavier tree. Skip it.',
		answer: 'Strict second-best weight = {best}. Taking the plain maximum everywhere would answer {naive}.',
		answerSame: 'Strict second-best weight = {best} (here no tie occurs, so the plain maximum gives the same).',
		answerNone: 'No spanning tree is strictly heavier than the MST (every swap keeps the weight {total}).',
		disconnected: 'The graph is not connected: there is no spanning tree at all.',
	},
	vi: {
		tree: 'Kruskal dựng một cây khung nhỏ nhất T (xanh lá) có trọng số {total}. Mỗi cạnh còn lại tạo đúng một chu trình với một đường đi trên cây.',
		loop: 'Cạnh {u}-{v} là khuyên: không cây khung nào chứa nó. Bỏ qua.',
		path: 'Cạnh ngoài cây {u}-{v} (w = {w}) tạo chu trình với đường đi trên cây {path}: trọng số lớn nhất a = {a}, lớn nhất mà nhỏ hơn ngặt a là b = {b}.',
		less: 'a = {a} < w = {w}: bỏ cạnh trọng số {a} trên đường đi. Cây ứng viên: {total} + {w} − {a} = {cand}.',
		tie: 'a = {a} = w: bỏ cạnh nặng nhất chỉ cho một cây khung nhỏ nhất khác, cùng trọng số {total}, không nặng hơn. Dùng b = {b}: {total} + {w} − {b} = {cand}.',
		noStrict: 'a = {a} = w và mọi cạnh trên đường đi đều nặng {a}: cạnh này không cho cây nào nặng hơn ngặt. Bỏ qua.',
		answer: 'Trọng số cây khung nhỏ thứ hai (ngặt) = {best}. Nếu luôn dùng cạnh lớn nhất, kết quả sẽ là {naive}.',
		answerSame: 'Trọng số cây khung nhỏ thứ hai (ngặt) = {best} (ở đây không có cạnh bằng nhau, nên dùng cạnh lớn nhất cũng ra cùng kết quả).',
		answerNone: 'Không có cây khung nào nặng hơn ngặt cây khung nhỏ nhất (mọi phép đổi đều giữ trọng số {total}).',
		disconnected: 'Đồ thị không liên thông: không có cây khung nào.',
	},
};

const L1 = (v: number) => v + 1;
const fmt = (x: number | null) => (x === null ? '−' : String(x));

export interface SecondBestResult {
	connected: boolean;
	total: number;
	/** strict second best, null when none */
	best: number | null;
	/** min over non-tree edges of total + w − (plain path maximum) */
	naive: number | null;
	/** per non-tree, non-loop edge (input index): a, b and its candidate (null = no strictly heavier tree) */
	cands: { id: number; a: number; b: number | null; cand: number | null }[];
	tree: number[];
}

export function* secondBestSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const m = g.edges.length;
	const order = g.edges.map((_, i) => i).sort((a, b) => g.edges[a].w - g.edges[b].w || a - b);
	const parent = Array.from({ length: n }, (_, i) => i);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	const inTree: boolean[] = Array(m).fill(false);
	let total = 0;
	let taken = 0;
	for (const i of order) {
		const a = find(g.edges[i].u);
		const b = find(g.edges[i].v);
		if (a === b) continue;
		parent[a] = b;
		inTree[i] = true;
		total += g.edges[i].w;
		taken += 1;
	}
	const c = new Canvas(g);
	const tree = [...Array(m).keys()].filter((i) => inTree[i]);
	const emptyResult = { connected: false, total, best: null, naive: null, cands: [], tree } satisfies SecondBestResult;
	if (taken !== n - 1) {
		yield c.step('disconnected', { line: L.ret, result: emptyResult as unknown as Record<string, unknown> });
		return;
	}
	tree.forEach((i) => (c.edgeMark[i] = 'done'));
	// tree adjacency, then the path between two vertices as a list of edge ids (BFS from one end)
	const adj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
	for (const i of tree) {
		adj[g.edges[i].u].push({ to: g.edges[i].v, id: i });
		adj[g.edges[i].v].push({ to: g.edges[i].u, id: i });
	}
	const pathOf = (s: number, t: number): { ids: number[]; verts: number[] } => {
		const pe = Array(n).fill(-1);
		const pv = Array(n).fill(-1);
		const seen = Array(n).fill(false);
		const q = [s];
		seen[s] = true;
		for (let h = 0; h < q.length; h += 1)
			for (const { to, id } of adj[q[h]])
				if (!seen[to]) (seen[to] = true), (pe[to] = id), (pv[to] = q[h]), q.push(to);
		const ids: number[] = [];
		const verts = [t];
		for (let x = t; x !== s; x = pv[x]) ids.push(pe[x]), verts.push(pv[x]);
		return { ids: ids.reverse(), verts: verts.reverse() };
	};
	const cands: SecondBestResult['cands'] = [];
	const rows = (): Panel[] =>
		cands.length === 0
			? []
			: [
					{
						kind: 'table',
						title: { en: 'Non-tree edges', vi: 'Cạnh ngoài cây' },
						rowHeaders: cands.map((x) => `${L1(g.edges[x.id].u)}-${L1(g.edges[x.id].v)}`),
						colHeaders: ['w', 'a', 'b', "w(T')"],
						rows: cands.map((x) => [g.edges[x.id].w, x.a, fmt(x.b), fmt(x.cand)]),
					},
				];
	yield c.step('tree', { line: L.skip, args: { total }, vars: { total } });
	let best: number | null = null;
	let naive: number | null = null;
	for (let i = 0; i < m; i += 1) {
		if (inTree[i]) continue;
		const { u, v, w } = g.edges[i];
		if (u === v) {
			yield c.step('loop', { line: L.skip, args: { u: L1(u), v: L1(v) }, edgeMarks: { [i]: 'muted' }, panels: rows() });
			continue;
		}
		const { ids, verts } = pathOf(u, v);
		const ws = ids.map((id) => g.edges[id].w);
		const a = Math.max(...ws);
		const below = ws.filter((x) => x < a);
		const b = below.length ? Math.max(...below) : null;
		const out = a < w ? a : b;
		const cand = out === null ? null : total + w - out;
		cands.push({ id: i, a, b, cand });
		naive = naive === null ? total + w - a : Math.min(naive, total + w - a);
		if (cand !== null) best = best === null ? cand : Math.min(best, cand);
		const marks: Record<number, Mark> = { [i]: 'active' };
		ids.forEach((id) => (marks[id] = 'visited'));
		const args = { u: L1(u), v: L1(v), w, a, b: fmt(b), path: verts.map(L1).join('-'), total, cand: fmt(cand) };
		yield c.step('path', { line: L.path, args, vars: { a, b: fmt(b) }, edgeMarks: marks, panels: rows() });
		if (out !== null) ids.forEach((id) => g.edges[id].w === out && (marks[id] = 'bad'));
		const msg = a < w ? 'less' : out === null ? 'noStrict' : 'tie';
		yield c.step(msg, { line: out === null ? L.none : L.cand, args, vars: { out: fmt(out), cand: fmt(cand) }, edgeMarks: marks, panels: rows() });
	}
	const result: SecondBestResult = { connected: true, total, best, naive, cands, tree };
	const msg = best === null ? 'answerNone' : naive !== best ? 'answer' : 'answerSame';
	yield c.step(msg, { line: L.ret, args: { best: fmt(best), naive: fmt(naive), total }, panels: rows(), result: result as unknown as Record<string, unknown> });
}

export const secondBestDef: GraphAlgoDef = {
	key: 'mst2',
	code: secondBestCode,
	messages: secondBestMessages,
	directed: false,
	weighted: true,
	base: 1,
	weightRange: [0, 30],
	example: secondBestExample,
	positions: secondBestPositions,
	legend: [
		{ mark: 'done', label: { en: 'MST edge', vi: 'cạnh của cây khung nhỏ nhất' } },
		{ mark: 'active', label: { en: 'non-tree edge being tried', vi: 'cạnh ngoài cây đang thử' } },
		{ mark: 'visited', label: { en: 'its tree path (the cycle)', vi: 'đường đi trên cây của nó (chu trình)' } },
		{ mark: 'bad', label: { en: 'tree edge swapped out', vi: 'cạnh cây bị đổi ra' } },
	],
	run: secondBestSteps,
};
