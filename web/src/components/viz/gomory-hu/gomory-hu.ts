/**
 * Gusfield's Gomory-Hu algorithm on the graph-algo engine (templates/graphs/gomory-hu-tree.cpp, vertices 1..n).
 * The drawing is the original graph: each round shows the minimum s-t cut found by one max flow (s's side X and the
 * cut edges), then how the tree (forest panel) changes: vertices of X that hang on t move under s, and if t's parent
 * lies in X, s takes t's place.
 *
 * `ghLaterOnlyDef` reparents only the vertices numbered after s and never swaps (the short "flow-equivalent tree"
 * loop): its tree gives the right values but not the cuts. The page uses it for the counterexample.
 */
import template from '../../../../../templates/graphs/gomory-hu-tree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem, type Mark, type Panel } from '../engines/graph-algo/types';

export const ghCode = extractBlock(template, 'void build() {');
export const ghLines = lineTable(ghCode, {
	flow: 'long long f = max_flow(s, t);',
	reparent: 'if (i != s && level[i] != -1 && parent[i] == t) parent[i] = s;',
	swap: 'if (parent[t] != 0 && level[parent[t]] != -1)',
	end: 'weight[t] = f;',
});
const L = ghLines;

export const ghMessages = {
	en: {
		flow: 'Round s = {s}: its current parent is t = {t}. Max flow from {s} to {t} = {f}. The vertices reachable from {s} in the residual graph are X = {X}: the highlighted edges are a minimum {s}-{t} cut of weight {f}.',
		moved: 'Vertices of X that hung on t = {t} now hang on s = {s}: {moved}. Tree edge {s} - {t} gets weight {f}.',
		none: 'No vertex of X hangs on t = {t}, so nothing moves. Tree edge {s} - {t} gets weight {f}.',
		swap: 'The parent of t, {pt}, lies in X: s = {s} takes the place of t. Now {s} hangs on {pt} with the old weight {wt}, and {t} hangs on {s} with weight {f}.',
		done: 'Done after {k} max flows. The minimum cut of any two vertices is the smallest weight on their tree path; e.g. min cut(1, {n}) = {ex}.',
		doneLater: 'The short loop is done: same values on every tree path, but the tree edge {v} - {p} (weight {w}) splits off {side}, whose cut in the graph weighs {real}, not {w}.',
	},
	vi: {
		flow: 'Vòng s = {s}: cha hiện tại của nó là t = {t}. Luồng cực đại từ {s} tới {t} = {f}. Các đỉnh tới được từ {s} trong đồ thị thặng dư là X = {X}: các cạnh được tô là một lát cắt {s}-{t} nhỏ nhất, trọng số {f}.',
		moved: 'Các đỉnh của X đang treo dưới t = {t} chuyển sang treo dưới s = {s}: {moved}. Cạnh cây {s} - {t} có trọng số {f}.',
		none: 'Không đỉnh nào của X treo dưới t = {t}, nên không có gì thay đổi. Cạnh cây {s} - {t} có trọng số {f}.',
		swap: 'Cha của t, {pt}, nằm trong X: s = {s} thế chỗ t. Giờ {s} treo dưới {pt} với trọng số cũ {wt}, và {t} treo dưới {s} với trọng số {f}.',
		done: 'Xong sau {k} lần luồng cực đại. Lát cắt nhỏ nhất của hai đỉnh bất kỳ là trọng số nhỏ nhất trên đường đi giữa chúng trên cây; ví dụ min cut(1, {n}) = {ex}.',
		doneLater: 'Vòng lặp ngắn đã xong: giá trị trên mọi đường đi của cây vẫn đúng, nhưng cạnh cây {v} - {p} (trọng số {w}) tách ra {side}, mà lát cắt đó trong đồ thị nặng {real}, không phải {w}.',
	},
};

export const ghLegend: LegendItem[] = [
	{ mark: 'active', label: { en: 's (this round)', vi: 's (vòng này)' } },
	{ mark: 'bad', label: { en: 't = parent of s', vi: 't = cha của s' } },
	{ mark: 'candidate', label: { en: "s's side X / cut edges", vi: 'phía X của s / cạnh bị cắt' } },
	{ mark: 'done', label: { en: 'tree edge', vi: 'cạnh của cây' } },
];

const setText = (xs: number[]) => `{ ${xs.join(', ')} }`;

/** Edmonds-Karp on the undirected graph (capacity w both ways); returns the flow and the residual-reachable set. */
export function minCutSide(g: GraphInput, s: number, t: number): { flow: number; side: boolean[] } {
	const n = g.n;
	const cap = Array.from({ length: n }, () => Array(n).fill(0) as number[]);
	for (const e of g.edges) if (e.u !== e.v) (cap[e.u][e.v] += e.w), (cap[e.v][e.u] += e.w);
	let flow = 0;
	for (;;) {
		const prev = Array(n).fill(-1) as number[];
		prev[s] = s;
		const q = [s];
		for (let h = 0; h < q.length; h += 1) {
			const u = q[h];
			for (let v = 0; v < n; v += 1) if (prev[v] === -1 && cap[u][v] > 0) (prev[v] = u), q.push(v);
		}
		if (prev[t] === -1) return { flow, side: prev.map((p) => p !== -1) };
		let d = Infinity;
		for (let v = t; v !== s; v = prev[v]) d = Math.min(d, cap[prev[v]][v]);
		for (let v = t; v !== s; v = prev[v]) (cap[prev[v]][v] -= d), (cap[v][prev[v]] += d);
		flow += d;
	}
}

export interface GhResult {
	/** 1-based parent of every vertex (index 0 unused, parent[1] = 0). */
	parent: number[];
	weight: number[];
	/** Rounds: s, t, flow, side X (1-based). */
	rounds: { s: number; t: number; f: number; X: number[] }[];
}

/** Path minimum on a parent/weight tree (1-based). */
export function treeMinCut(parent: number[], weight: number[], u: number, v: number): number {
	const anc = new Map<number, number>();
	for (let x = u, m = Infinity; x !== 0; m = Math.min(m, weight[x]), x = parent[x]) anc.set(x, m);
	let m = Infinity;
	for (let x = v; ; m = Math.min(m, weight[x]), x = parent[x]) if (anc.has(x)) return Math.min(m, anc.get(x)!);
}

function* ghRun(g: GraphInput, laterOnly: boolean): Generator<GAStep> {
	const n = g.n;
	const parent = Array(n + 1).fill(1) as number[];
	const weight = Array(n + 1).fill(0) as number[];
	parent[0] = 0;
	if (n >= 1) parent[1] = 0;
	const rounds: GhResult['rounds'] = [];
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{
			kind: 'forest',
			directed: 'up',
			title: { en: 'tree so far (arrow up = parent, w = weight)', vi: 'cây hiện tại (đi lên = cha, w = trọng số)' },
			nodes: [...Array(n).keys()].map((x) => ({ id: x, parent: parent[x + 1] === 0 ? null : parent[x + 1] - 1, label: x + 1, sub: parent[x + 1] === 0 ? 'root' : `w=${weight[x + 1]}` })),
		},
	];
	const cutEdges = (side: boolean[]) => {
		const m: Record<number, Mark> = {};
		g.edges.forEach((e, i) => {
			if (side[e.u] !== side[e.v]) m[i] = 'candidate';
		});
		return m;
	};
	for (let s = 2; s <= n; s += 1) {
		const t = parent[s];
		const { flow: f, side } = minCutSide(g, s - 1, t - 1);
		const X = [...Array(n).keys()].filter((v) => side[v]).map((v) => v + 1);
		rounds.push({ s, t, f, X });
		weight[s] = f;
		const nodeMarks: Record<number, Mark> = {};
		for (const x of X) nodeMarks[x - 1] = 'candidate';
		nodeMarks[s - 1] = 'active';
		nodeMarks[t - 1] = 'bad';
		yield c.step('flow', { line: L.flow, vars: { s, t, f }, args: { s, t, f, X: setText(X) }, nodeMarks, edgeMarks: cutEdges(side), panels: panels() });
		const moved: number[] = [];
		for (let i = laterOnly ? s + 1 : 1; i <= n; i += 1)
			if (i !== s && side[i - 1] && parent[i] === t) (parent[i] = s), moved.push(i);
		for (const x of moved) nodeMarks[x - 1] = 'active';
		yield c.step(moved.length ? 'moved' : 'none', { line: L.reparent, vars: { s, t }, args: { s, t, f, moved: setText(moved) }, nodeMarks, panels: panels() });
		if (!laterOnly && parent[t] !== 0 && side[parent[t] - 1]) {
			const pt = parent[t];
			const wt = weight[t];
			parent[s] = pt;
			parent[t] = s;
			weight[s] = wt;
			weight[t] = f;
			yield c.step('swap', { line: L.swap, vars: { s, t, 'parent[t]': pt }, args: { s, t, pt, wt, f }, nodeMarks, panels: panels() });
		}
	}
	// Final: the tree edges drawn on the graph where they coincide with graph edges (marked done).
	const treeEdge = new Set<string>();
	for (let v = 2; v <= n; v += 1) treeEdge.add(`${Math.min(v, parent[v])}-${Math.max(v, parent[v])}`);
	g.edges.forEach((e, i) => (c.edgeMark[i] = treeEdge.has(`${Math.min(e.u, e.v) + 1}-${Math.max(e.u, e.v) + 1}`) ? 'done' : 'muted'));
	const result: GhResult = { parent: [...parent], weight: [...weight], rounds };
	if (!laterOnly || n < 2) {
		const ex = n >= 2 ? treeMinCut(parent, weight, 1, n) : 0;
		yield c.step('done', { line: L.end, args: { k: Math.max(0, n - 1), n, ex }, panels: panels(), result: { ...result } });
		return;
	}
	// laterOnly: report the first tree edge whose split is not a minimum cut.
	let info = { v: 2, p: parent[2], w: weight[2], side: '', real: weight[2] };
	for (let v = 2; v <= n; v += 1) {
		const sub = [...Array(n).keys()].map((x) => x + 1).filter((x) => {
			let y = x;
			while (y !== 0 && y !== v) y = parent[y];
			return y === v;
		});
		const inSub = new Set(sub);
		const real = g.edges.reduce((a, e) => a + (inSub.has(e.u + 1) !== inSub.has(e.v + 1) ? e.w : 0), 0);
		if (real !== weight[v]) {
			info = { v, p: parent[v], w: weight[v], side: setText(sub), real };
			break;
		}
	}
	const nodeMarks: Record<number, Mark> = {};
	for (const x of info.side ? info.side.slice(2, -2).split(', ').map(Number) : []) nodeMarks[x - 1] = 'bad';
	yield c.step('doneLater', { line: L.end, args: { ...info }, nodeMarks, panels: panels(), result: { ...result, bad: info } });
}

/** The 6-vertex example of Wikipedia's "Gomory–Hu tree" article (0-based here; the page shows 1..6). Tree: 1-3 (8), 3-5 (6), 5-2 (7), 2-4 (6), 4-6 (8). */
export const ghExample: GraphInput = {
	n: 6,
	directed: false,
	weighted: true,
	edges: [
		[1, 2, 1], [1, 3, 7], [2, 3, 1], [2, 4, 3], [2, 5, 2], [3, 5, 4], [4, 5, 1], [4, 6, 6], [5, 6, 2],
	].map(([u, v, w]) => ({ u: u - 1, v: v - 1, w })),
};
const ghPositions = [
	{ x: 0.08, y: 0.5 },
	{ x: 0.36, y: 0.2 },
	{ x: 0.36, y: 0.8 },
	{ x: 0.64, y: 0.2 },
	{ x: 0.64, y: 0.8 },
	{ x: 0.92, y: 0.5 },
];

/** The star 1-4, 2-4, 3-4 (weight 1), where reparenting only later vertices keeps 2 and 3 under 1. */
export const ghStar: GraphInput = {
	n: 4,
	directed: false,
	weighted: true,
	edges: [
		{ u: 2, v: 3, w: 1 },
		{ u: 0, v: 3, w: 1 },
		{ u: 3, v: 1, w: 1 },
	],
};

export const ghDef: GraphAlgoDef = {
	key: 'gh',
	title: { en: 'Gomory–Hu (Gusfield)', vi: 'Gomory–Hu (Gusfield)' },
	code: ghCode,
	messages: ghMessages,
	directed: false,
	weighted: true,
	weightRange: [0, 20],
	base: 1,
	example: ghExample,
	positions: ghPositions,
	layout: 'circle',
	legend: ghLegend,
	run: (g) => ghRun(g, false),
};

export const ghLaterOnlyDef: GraphAlgoDef = {
	...ghDef,
	key: 'ghlater',
	title: { en: 'Only later vertices move (values only)', vi: 'Chỉ dời các đỉnh sau (chỉ đúng giá trị)' },
	example: ghStar,
	positions: [
		{ x: 0.2, y: 0.25 },
		{ x: 0.8, y: 0.25 },
		{ x: 0.5, y: 0.85 },
		{ x: 0.5, y: 0.5 },
	],
	run: (g) => ghRun(g, true),
};

export function ghSteps(g: GraphInput = ghExample, laterOnly = false): GAStep[] {
	return [...ghRun(g, laterOnly)];
}

export function ghAnswer(g: GraphInput, laterOnly = false): GhResult {
	const steps = ghSteps(g, laterOnly);
	return steps[steps.length - 1].state.result as unknown as GhResult;
}

/** Step indices used as figures: the first round's cut, the round with a swap, the last round, the end. */
export function ghFrames() {
	const steps = ghSteps();
	const flows = steps.map((s, i) => (s.msg === 'flow' ? i : -1)).filter((i) => i >= 0);
	return {
		flow1: flows[0],
		after1: flows[0] + 1,
		flow2: flows[1],
		swap: steps.findIndex((s) => s.msg === 'swap'),
		flows,
		last: steps.length - 1,
	};
}
