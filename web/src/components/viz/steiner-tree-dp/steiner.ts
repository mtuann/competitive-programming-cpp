/**
 * Minimum Steiner tree (templates/dp/steiner-tree.cpp, SteinerTree::solve and tree_edges) on the graph-algo engine:
 * for every terminal mask S, in increasing order, the merge step (two trees meet at v) and the move step (Dijkstra
 * from every vertex at once), then the walk back that recovers the tree. The table panel is dp[S][v]; the subs under
 * the vertices show the row of the current mask. Three terminals are chosen with node pickers (k = 3).
 * Vertices are printed 1..n, as in the template.
 */
import template from '../../../../../templates/dp/steiner-tree.cpp?raw';
import { dedent, extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem } from '../engines/graph-algo/types';

/** solve() and tree_edges(), without the closing brace of the struct. */
export const ST_CODE = dedent(
	extractBlock(template, 'long long solve(', 'int main()')
		.replace(/\n\};\s*$/, '')
		.trimEnd(),
);
export const stLines = lineTable(ST_CODE, {
	base: 'dp[1 << i][term[i]] = 0;',
	merge: 'if (a[v] + b[v] < d[v])',
	move: 'if (dv + c < d[w])',
	answer: 'return dp[full][root];',
	walk: 'walk((1 << k) - 1, root);',
});

const wund = (n: number, e: [number, number, number][]): GraphInput => ({ n, directed: false, weighted: true, edges: e.map(([u, v, w]) => ({ u: u - 1, v: v - 1, w })) });

/** The worked example (vertices 1..6), terminals 1, 2, 3: the optimum 12 is a star at the non-terminal 4. */
export const ST_EXAMPLE = wund(6, [
	[1, 5, 2],
	[5, 4, 2],
	[1, 4, 5],
	[2, 4, 4],
	[3, 4, 4],
	[1, 2, 7],
	[2, 3, 7],
	[3, 6, 2],
	[1, 6, 9],
]);
/** 0-based terminals of the example. */
export const ST_TERMS = [0, 1, 2];
const positions = [
	{ x: 0.08, y: 0.15 },
	{ x: 0.92, y: 0.15 },
	{ x: 0.5, y: 0.95 },
	{ x: 0.5, y: 0.45 },
	{ x: 0.3, y: 0.3 },
	{ x: 0.12, y: 0.85 },
];

const legend: LegendItem[] = [
	{ mark: 'candidate', label: { en: 'terminal', vi: 'đỉnh cuối (terminal)' } },
	{ mark: 'active', label: { en: 'cell improved by a merge', vi: 'ô vừa giảm nhờ bước ghép' } },
	{ mark: 'visited', label: { en: 'cell improved by a move (Dijkstra)', vi: 'ô vừa giảm nhờ bước dời (Dijkstra)' } },
	{ mark: 'done', label: { en: 'the optimal tree', vi: 'cây tối ưu' } },
];

export const stMessages = {
	en: {
		base: 'Terminals {terms}. A mask is a set of terminals. Base: dp[{t}][t] = 0 for each terminal t (a tree with one vertex); every other cell is ∞.',
		single: 'Mask {S}: a single terminal, nothing to merge. Move: Dijkstra from {t} fills the row with shortest distances. The edges of the shortest-path tree are highlighted.',
		merge: 'Mask {S}, merge: at every vertex v try dp[T][v] + dp[S\\T][v] over the splits of {S} into two nonempty parts. {cnt} cell(s) improved; the subs show the row.',
		move: 'Mask {S}, move: Dijkstra started from all vertices at once with the merged values; dp[S][w] = dp[S][v] + w(v, w). {cnt} cell(s) improved.',
		answer: 'Full mask {S}: the answer is the minimum of its row, {ans}, at vertex {v}.',
		tree: 'Walk back from vertex {v}: follow "came from u" along edges and "split T" into both parts. Edges {edges}: total {ans}.',
		none: 'The terminals are not in one component: the full row stays ∞.',
	},
	vi: {
		base: 'Các đỉnh cuối {terms}. Một mặt nạ là một tập đỉnh cuối. Khởi tạo: dp[{t}][t] = 0 cho mỗi đỉnh cuối t (cây một đỉnh); mọi ô khác là ∞.',
		single: 'Mặt nạ {S}: chỉ một đỉnh cuối, không có gì để ghép. Dời: Dijkstra từ {t} điền hàng bằng khoảng cách ngắn nhất. Các cạnh của cây đường đi ngắn nhất được tô.',
		merge: 'Mặt nạ {S}, ghép: tại mỗi đỉnh v thử dp[T][v] + dp[S\\T][v] với mọi cách chia {S} thành hai phần khác rỗng. {cnt} ô giảm; chữ dưới đỉnh là hàng hiện tại.',
		move: 'Mặt nạ {S}, dời: Dijkstra xuất phát đồng thời từ mọi đỉnh với giá trị sau bước ghép; dp[S][w] = dp[S][v] + w(v, w). {cnt} ô giảm.',
		answer: 'Mặt nạ đầy đủ {S}: đáp án là giá trị nhỏ nhất của hàng, {ans}, tại đỉnh {v}.',
		tree: 'Lần ngược từ đỉnh {v}: theo "đến từ u" dọc cạnh và theo "chia T" vào cả hai phần. Các cạnh {edges}: tổng {ans}.',
		none: 'Các đỉnh cuối không cùng một thành phần liên thông: hàng đầy đủ vẫn là ∞.',
	},
};

export interface StResult {
	cost: number;
	root: number;
	/** 1-based edges (u < v), sorted. */
	edges: [number, number][];
	/** dp[S][v], 0-based v (Infinity = unreachable). */
	dp: number[][];
	split: number[][];
	from: number[][];
}

/** "{1,2}" with the 1-based vertex ids of the terminals in S. */
export const maskName = (S: number, terms: number[]) =>
	'{' +
	terms
		.map((t, i) => ((S >> i) & 1 ? t + 1 : null))
		.filter((x) => x !== null)
		.join(',') +
	'}';
const fmt = (x: number) => (Number.isFinite(x) ? String(x) : '∞');

/** The template's solve + tree_edges on 0-based ids, with frames. The last step carries an StResult. */
export function* stRun(g: GraphInput, terms: number[]): Generator<GAStep> {
	const c = new Canvas(g);
	const n = g.n;
	const k = terms.length;
	const full = (1 << k) - 1;
	const adj = adjacency(g);
	const dp: number[][] = Array.from({ length: 1 << k }, () => Array(n).fill(Infinity));
	const split: number[][] = Array.from({ length: 1 << k }, () => Array(n).fill(0));
	const from: number[][] = Array.from({ length: 1 << k }, () => Array(n).fill(-1));
	const fromEdge: number[][] = Array.from({ length: 1 << k }, () => Array(n).fill(-1));
	const masks = [...Array(full).keys()].map((i) => i + 1);
	const table = (marks: Record<string, Mark> = {}) => ({
		kind: 'table' as const,
		title: { en: 'dp[S][v]', vi: 'dp[S][v]' },
		rowHeaders: masks.map((S) => maskName(S, terms)),
		colHeaders: [...Array(n).keys()].map((v) => v + 1),
		rows: masks.map((S) => dp[S].map(fmt)),
		marks,
	});
	const showRow = (S: number) => {
		for (let v = 0; v < n; v++) c.sub[v] = fmt(dp[S][v]);
	};
	for (const t of terms) c.mark[t] = 'candidate';
	const termsText = terms.map((t) => t + 1).join(', ');
	for (let i = 0; i < k; i++) dp[1 << i][terms[i]] = 0;
	yield c.step('base', { line: stLines.base, args: { terms: termsText }, panels: [table(Object.fromEntries(terms.map((t, i) => [`${(1 << i) - 1},${t}`, 'active' as Mark])))] });
	for (let S = 1; S <= full; S++) {
		const d = dp[S];
		const low = S & -S;
		const merged: Record<string, Mark> = {};
		for (let T = (S - 1) & S; T > 0; T = (T - 1) & S) {
			if (!(T & low)) continue;
			for (let v = 0; v < n; v++)
				if (dp[T][v] + dp[S ^ T][v] < d[v]) {
					d[v] = dp[T][v] + dp[S ^ T][v];
					split[S][v] = T;
					merged[`${S - 1},${v}`] = 'active';
				}
		}
		const single = (S & (S - 1)) === 0;
		if (!single) {
			showRow(S);
			yield c.step('merge', { line: stLines.merge, args: { S: maskName(S, terms), cnt: Object.keys(merged).length }, panels: [table(merged)] });
		}
		// Dijkstra from all vertices at once (a simple O(n^2) selection: same result as the heap)
		const done = Array(n).fill(false);
		const moved: Record<string, Mark> = {};
		for (;;) {
			let v = -1;
			for (let x = 0; x < n; x++) if (!done[x] && Number.isFinite(d[x]) && (v < 0 || d[x] < d[v])) v = x;
			if (v < 0) break;
			done[v] = true;
			for (const a of adj[v])
				if (d[v] + a.w < d[a.to]) {
					d[a.to] = d[v] + a.w;
					from[S][a.to] = v;
					fromEdge[S][a.to] = a.id;
					split[S][a.to] = 0;
					moved[`${S - 1},${a.to}`] = 'visited';
				}
		}
		showRow(S);
		const em: Record<number, Mark> = {};
		for (let v = 0; v < n; v++) if (fromEdge[S][v] >= 0) em[fromEdge[S][v]] = 'visited';
		yield c.step(single ? 'single' : 'move', {
			line: stLines.move,
			args: { S: maskName(S, terms), t: single ? terms[Math.log2(S)] + 1 : '', cnt: Object.keys(moved).length },
			edgeMarks: em,
			panels: [table(moved)],
		});
	}
	let root = 0;
	for (let v = 0; v < n; v++) if (dp[full][v] < dp[full][root]) root = v;
	const cost = k === 0 ? 0 : dp[full][root];
	const result: StResult = { cost, root: root + 1, edges: [], dp, split, from };
	if (!Number.isFinite(cost)) {
		yield c.step('none', { line: stLines.answer, panels: [table()], result: { ...result } });
		return;
	}
	const rowMarks: Record<string, Mark> = {};
	for (let v = 0; v < n; v++) if (dp[full][v] === cost) rowMarks[`${full - 1},${v}`] = 'done';
	yield c.step('answer', { line: stLines.answer, args: { S: maskName(full, terms), ans: cost, v: root + 1 }, nodeMarks: { [root]: 'active' }, panels: [table(rowMarks)] });
	const ids = new Set<number>();
	const verts = new Set<number>([root]);
	const walk = (S: number, v: number) => {
		verts.add(v);
		if (from[S][v] >= 0) ids.add(fromEdge[S][v]), walk(S, from[S][v]);
		else if (split[S][v]) walk(split[S][v], v), walk(S ^ split[S][v], v);
	};
	walk(full, root);
	const pairs = new Map<string, [number, number]>();
	for (const id of ids) {
		const e = g.edges[id];
		const p: [number, number] = [Math.min(e.u, e.v) + 1, Math.max(e.u, e.v) + 1];
		pairs.set(p.join('-'), p);
		c.edgeMark[id] = 'done';
	}
	for (const v of verts) c.mark[v] = 'done';
	result.edges = [...pairs.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	yield c.step('tree', {
		line: stLines.walk,
		args: { v: root + 1, ans: cost, edges: result.edges.map((e) => e.join('-')).join(', ') },
		panels: [table(rowMarks)],
		result: { ...result },
	});
}

/** Final result without the frames (tests). */
export function stResult(g: GraphInput, terms: number[]): StResult {
	let last: GAStep | undefined;
	for (const s of stRun(g, terms)) last = s;
	return last!.state.result as unknown as StResult;
}

export const stDef: GraphAlgoDef = {
	key: 'st',
	code: ST_CODE,
	directed: false,
	weighted: true,
	base: 1,
	example: ST_EXAMPLE,
	positions,
	selectors: [
		{ id: 't1', label: { en: 'Terminal 1', vi: 'Đỉnh cuối 1' }, default: 0 },
		{ id: 't2', label: { en: 'Terminal 2', vi: 'Đỉnh cuối 2' }, default: 1 },
		{ id: 't3', label: { en: 'Terminal 3', vi: 'Đỉnh cuối 3' }, default: 2 },
	],
	legend,
	messages: stMessages,
	run: (g, sel) => stRun(g, [sel.t1 ?? 0, sel.t2 ?? 1, sel.t3 ?? 2].map((t) => Math.min(t, g.n - 1))),
};
