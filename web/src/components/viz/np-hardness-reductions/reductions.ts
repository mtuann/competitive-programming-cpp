/**
 * Figures and the visualizer of the NP-Hardness And Reductions page (graph-algo engine).
 *  - chainDef: the overview, the classic reduction chain as a DAG (one step).
 *  - satIsDef: the 3-SAT -> independent set reduction of the template's demo formula (three steps).
 *  - misDef: the branching maximum independent set of templates/advanced/max-independent-set.cpp, step by step.
 * figures.test.ts checks every number the page prints and compares misDef with a brute force.
 */
import template from '../../../../../templates/advanced/max-independent-set.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u, v, w: 1 })) });

/* ------------------------------------------------------------------ F1: the reduction chain */

export const CHAIN_NAMES = ['SAT', '3-SAT', 'IS', 'Clique', 'VC', 'HamCycle', 'TSP', '3-COL', 'SubsetSum', 'Partition'];
const chainGraph: GraphInput = {
	n: 10,
	directed: true,
	weighted: false,
	edges: (
		[
			[0, 1],
			[1, 2],
			[2, 3],
			[2, 4],
			[4, 5],
			[5, 6],
			[1, 7],
			[1, 8],
			[8, 9],
		] as [number, number][]
	).map(([u, v]) => ({ u, v, w: 1 })),
};

export const chainDef: GraphAlgoDef = {
	key: 'np-chain',
	code: '',
	directed: true,
	weighted: false,
	example: chainGraph,
	positions: [
		{ x: 0.08, y: 0.5 },
		{ x: 0.28, y: 0.5 },
		{ x: 0.5, y: 0.25 },
		{ x: 0.72, y: 0.1 },
		{ x: 0.72, y: 0.4 },
		{ x: 0.9, y: 0.4 },
		{ x: 0.9, y: 0.1 },
		{ x: 0.5, y: 0.55 },
		{ x: 0.5, y: 0.85 },
		{ x: 0.75, y: 0.85 },
	],
	legend: [
		{ mark: 'active', label: { en: 'Cook–Levin: every NP problem reduces to SAT', vi: 'Cook–Levin: mọi bài NP quy về SAT' } },
		{ mark: 'visited', label: { en: 'an arrow A → B: a polynomial reduction from A to B', vi: 'mũi tên A → B: một phép quy dẫn đa thức từ A sang B' } },
	],
	messages: {
		en: { chain: 'Each arrow A → B turns any instance of A into an instance of B with the same yes/no answer, in polynomial time. SAT is NP-complete (Cook–Levin), so every problem reachable from it is NP-hard; all of them are in NP, so all are NP-complete.' },
		vi: { chain: 'Mỗi mũi tên A → B biến mọi thể hiện của A thành một thể hiện của B có cùng đáp án có/không, trong thời gian đa thức. SAT là NP-đầy đủ (Cook–Levin), nên mọi bài đi tới được từ nó đều NP-khó; tất cả đều thuộc NP, nên đều NP-đầy đủ.' },
	},
	*run(g) {
		const c = new Canvas(g);
		CHAIN_NAMES.forEach((name, v) => (c.sub[v] = name));
		c.mark[0] = 'active';
		g.edges.forEach((_, i) => (c.edgeMark[i] = 'visited'));
		yield c.step('chain');
	},
};

/* ------------------------------------------------------------------ 3-SAT -> independent set */

/** The template's demo formula (x1 ∨ x2 ∨ ¬x3) ∧ (¬x1 ∨ x2 ∨ x3) ∧ (x1 ∨ ¬x2 ∨ ¬x3); literal +i / -i. */
export const FORMULA: [number, number, number][] = [
	[1, 2, -3],
	[-1, 2, 3],
	[1, -2, -3],
];
export const litName = (l: number) => (l > 0 ? `x${l}` : `¬x${-l}`);

/** The reduction, in the same order as sat3_to_graph: triangles first, then conflict edges (a < b). */
export function satToGraph(f: [number, number, number][]) {
	const m = f.length;
	const tri: [number, number][] = [];
	for (let j = 0; j < m; j++) tri.push([3 * j, 3 * j + 1], [3 * j + 1, 3 * j + 2], [3 * j, 3 * j + 2]);
	const conflict: [number, number][] = [];
	for (let a = 0; a < 3 * m; a++) for (let b = a + 1; b < 3 * m; b++) if (f[Math.floor(a / 3)][a % 3] === -f[Math.floor(b / 3)][b % 3]) conflict.push([a, b]);
	return { n: 3 * m, tri, conflict };
}

const SG = satToGraph(FORMULA);
/** Satisfying assignment x1 = T, x2 = T, x3 = F; one true literal per clause: x1 (0), x2 (4), ¬x3 (8). */
export const PICK = [0, 4, 8];

export const satIsDef: GraphAlgoDef = {
	key: 'sat-is',
	code: '',
	directed: false,
	weighted: false,
	example: und(SG.n, [...SG.tri, ...SG.conflict]),
	positions: [0, 1, 2].flatMap((j) => [
		{ x: 0.12 + 0.36 * j, y: 0.2 },
		{ x: 0.04 + 0.36 * j, y: 0.75 },
		{ x: 0.22 + 0.36 * j, y: 0.75 },
	]),
	legend: [
		{ mark: 'visited', label: { en: 'clause triangle: at most one literal per clause', vi: 'tam giác của mệnh đề: tối đa một literal mỗi mệnh đề' } },
		{ mark: 'bad', label: { en: 'conflict edge: x and ¬x', vi: 'cạnh xung đột: x và ¬x' } },
		{ mark: 'done', label: { en: 'independent set = the literals made true', vi: 'tập độc lập = các literal được làm đúng' } },
	],
	messages: {
		en: {
			tri: 'One triangle per clause, one vertex per literal occurrence: an independent set takes at most one literal from each clause.',
			conflict: 'Join every x with every ¬x: an independent set never takes both, so its literals can all be made true at once.',
			pick: 'x1 = true, x2 = true, x3 = false satisfies the formula; one true literal per clause (x1, x2, ¬x3) is an independent set of size m = 3. Conversely, an independent set of size 3 picks one literal per clause without conflicts: set them true.',
		},
		vi: {
			tri: 'Mỗi mệnh đề một tam giác, mỗi lần xuất hiện literal một đỉnh: một tập độc lập lấy tối đa một literal từ mỗi mệnh đề.',
			conflict: 'Nối mọi x với mọi ¬x: tập độc lập không bao giờ lấy cả hai, nên mọi literal của nó có thể cùng được làm đúng.',
			pick: 'x1 = đúng, x2 = đúng, x3 = sai thỏa công thức; mỗi mệnh đề một literal đúng (x1, x2, ¬x3) là một tập độc lập cỡ m = 3. Ngược lại, một tập độc lập cỡ 3 chọn mỗi mệnh đề một literal không xung đột: gán chúng là đúng.',
		},
	},
	*run(g) {
		const c = new Canvas(g);
		for (let v = 0; v < SG.n; v++) c.sub[v] = litName(FORMULA[Math.floor(v / 3)][v % 3]);
		const nt = SG.tri.length;
		g.edges.forEach((_, i) => (c.edgeMark[i] = i < nt ? 'visited' : 'muted'));
		const hide: Record<number, 'muted'> = {};
		for (let i = nt; i < g.edges.length; i++) hide[i] = 'muted';
		yield c.step('tri', { edgeMarks: hide });
		for (let i = nt; i < g.edges.length; i++) c.edgeMark[i] = 'bad';
		yield c.step('conflict');
		for (const v of PICK) c.mark[v] = 'done';
		yield c.step('pick', { result: { size: PICK.length } });
	},
};

/* ------------------------------------------------------------------ branching MIS, step by step */

export const MIS_CODE = extractBlock(template, 'void rec(u64 cand, u64 chosen)');
export const misLines = lineTable(MIS_CODE, {
	rule: 'chosen |= 1ULL << v;',
	prune: '<= __builtin_popcountll(best)) return;',
	leaf: 'best = chosen;',
	branch: 'if (d > deg) v = u, deg = d;',
	take: 'rec(cand & ~(adj[v] | 1ULL << v), chosen | 1ULL << v);',
	skip: 'rec(cand & ~(1ULL << v), chosen);',
});

/** Library Checker example_01: three triangles in a chain; maximum independent set 3. */
export const MIS_EXAMPLE = und(7, [
	[0, 1],
	[1, 2],
	[2, 0],
	[2, 3],
	[3, 4],
	[4, 2],
	[4, 5],
	[5, 6],
	[6, 4],
]);

const bits = (x: number) => {
	const out: number[] = [];
	for (let v = 0; x; v++, x = Math.floor(x / 2)) if (x % 2) out.push(v);
	return out;
};
const pop = (x: number) => bits(x).length;
const fmt = (x: number) => `{${bits(x).join(', ')}}`;

export function* misSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj = Array(n).fill(0);
	for (const e of g.edges) {
		adj[e.u] |= 1 << e.v;
		adj[e.v] |= 1 << e.u;
	}
	const L = misLines;
	let best = 0;
	let calls = 0;
	const c = new Canvas(g);
	const draw = (cand: number, chosen: number, depth: number, active?: number) => {
		for (let v = 0; v < n; v++) c.mark[v] = chosen >> v & 1 ? 'done' : cand >> v & 1 ? undefined : 'muted';
		if (active !== undefined) c.mark[active] = 'active';
		return [
			{ kind: 'text' as const, title: { en: 'search', vi: 'tìm kiếm' }, text: { en: `depth ${depth}, chosen ${fmt(chosen)}, best size ${pop(best)}`, vi: `độ sâu ${depth}, đã chọn ${fmt(chosen)}, cỡ tốt nhất ${pop(best)}` } },
		];
	};
	function* rec(cand: number, chosen: number, depth: number): Generator<GAStep> {
		calls++;
		for (let changed = true; changed; ) {
			changed = false;
			for (const v of bits(cand)) {
				const d = pop(adj[v] & cand);
				if (d <= 1) {
					const nb = bits(adj[v] & cand);
					chosen |= 1 << v;
					cand &= ~(adj[v] | (1 << v));
					yield c.step(d === 0 ? 'rule0' : 'rule1', { line: L.rule, args: { v, u: nb[0] ?? -1 }, panels: draw(cand, chosen, depth, v), vars: { depth } });
					changed = true;
					break;
				}
			}
		}
		if (pop(chosen) + pop(cand) <= pop(best)) {
			yield c.step('prune', { line: L.prune, args: { a: pop(chosen), b: pop(cand), best: pop(best) }, panels: draw(cand, chosen, depth), vars: { depth } });
			return;
		}
		if (!cand) {
			best = chosen;
			yield c.step('leaf', { line: L.leaf, args: { set: fmt(chosen), k: pop(chosen) }, panels: draw(cand, chosen, depth), vars: { depth, best: pop(best) } });
			return;
		}
		let v = -1;
		let deg = -1;
		for (const u of bits(cand)) {
			const d = pop(adj[u] & cand);
			if (d > deg) {
				v = u;
				deg = d;
			}
		}
		yield c.step('branch', { line: L.branch, args: { v, d: deg }, panels: draw(cand, chosen, depth, v), vars: { depth } });
		yield c.step('take', { line: L.take, args: { v, nb: fmt(adj[v] & cand) }, panels: draw(cand & ~(adj[v] | (1 << v)), chosen | (1 << v), depth + 1, v), vars: { depth: depth + 1 } });
		yield* rec(cand & ~(adj[v] | (1 << v)), chosen | (1 << v), depth + 1);
		yield c.step('skip', { line: L.skip, args: { v }, panels: draw(cand & ~(1 << v), chosen, depth + 1), vars: { depth: depth + 1 } });
		yield* rec(cand & ~(1 << v), chosen, depth + 1);
	}
	yield c.step('init', { line: 1, args: { n, m: g.edges.length }, panels: draw((1 << n) - 1, 0, 0), vars: { depth: 0 } });
	yield* rec((1 << n) - 1, 0, 0);
	for (let v = 0; v < n; v++) c.mark[v] = best >> v & 1 ? 'done' : undefined;
	yield c.step('done', { args: { k: pop(best), set: fmt(best), calls }, panels: [], result: { size: pop(best), set: bits(best), calls } });
}

export const misDef: GraphAlgoDef = {
	key: 'mis',
	code: MIS_CODE,
	directed: false,
	weighted: false,
	example: MIS_EXAMPLE,
	positions: [
		{ x: 0.05, y: 0.15 },
		{ x: 0.05, y: 0.85 },
		{ x: 0.3, y: 0.5 },
		{ x: 0.5, y: 0.1 },
		{ x: 0.7, y: 0.5 },
		{ x: 0.95, y: 0.15 },
		{ x: 0.95, y: 0.85 },
	],
	legend: [
		{ mark: 'done', label: { en: 'chosen', vi: 'đã chọn' } },
		{ mark: 'active', label: { en: 'vertex being decided', vi: 'đỉnh đang xét' } },
		{ mark: 'muted', label: { en: 'removed (chosen neighbour or skipped)', vi: 'đã loại (kề đỉnh đã chọn hoặc bị bỏ)' } },
	],
	messages: {
		en: {
			init: '{n} vertices, {m} edges. cand = every vertex, chosen = ∅. Each call first applies the safe rule, then prunes, then branches.',
			rule0: 'Vertex {v} has no neighbour left in cand: some maximum set contains it. Take it.',
			rule1: 'Vertex {v} has one neighbour {u} left: swapping {u} for {v} never hurts, so take {v} and remove {u}.',
			prune: 'Even taking all {b} remaining vertices gives {a} + {b}, not more than the best size {best}: stop this branch.',
			leaf: 'cand is empty: chosen = {set} has size {k}, the best so far.',
			branch: 'Every vertex left has degree ≥ 2. Branch on {v}, a vertex of maximum degree ({d}).',
			take: 'Branch 1: {v} is in the set, so its neighbours {nb} are not.',
			skip: 'Branch 2: {v} is not in the set: delete it and search the rest.',
			done: 'Maximum independent set {set}, size {k}, after {calls} calls of rec.',
		},
		vi: {
			init: '{n} đỉnh, {m} cạnh. cand = mọi đỉnh, chosen = ∅. Mỗi lời gọi áp quy tắc an toàn trước, rồi cắt nhánh, rồi rẽ nhánh.',
			rule0: 'Đỉnh {v} không còn hàng xóm nào trong cand: có một tập lớn nhất chứa nó. Lấy nó.',
			rule1: 'Đỉnh {v} còn đúng một hàng xóm {u}: đổi {u} lấy {v} không bao giờ thiệt, nên lấy {v} và bỏ {u}.',
			prune: 'Dù lấy hết {b} đỉnh còn lại cũng chỉ được {a} + {b}, không hơn cỡ tốt nhất {best}: dừng nhánh này.',
			leaf: 'cand rỗng: chosen = {set} có cỡ {k}, tốt nhất cho tới giờ.',
			branch: 'Mọi đỉnh còn lại có bậc ≥ 2. Rẽ nhánh theo {v}, một đỉnh bậc lớn nhất ({d}).',
			take: 'Nhánh 1: {v} thuộc tập, nên các hàng xóm {nb} của nó thì không.',
			skip: 'Nhánh 2: {v} không thuộc tập: xóa nó và tìm trên phần còn lại.',
			done: 'Tập độc lập lớn nhất {set}, cỡ {k}, sau {calls} lần gọi rec.',
		},
	},
	run: (g) => misSteps(g),
};

/** Brute force for tests: the largest independent set size. */
export function bruteMis(g: GraphInput): number {
	const adj = adjacency(g);
	let best = 0;
	for (let s = 0; s < 1 << g.n; s++) {
		let ok = true;
		for (let v = 0; v < g.n && ok; v++) if (s >> v & 1) for (const a of adj[v]) if (s >> a.to & 1) ok = false;
		if (ok) best = Math.max(best, pop(s));
	}
	return best;
}
