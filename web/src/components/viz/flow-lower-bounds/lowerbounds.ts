/**
 * Feasible circulation with lower bounds, exactly as templates/graphs/flow-lower-bounds.cpp runs it: pre-send every
 * lower bound (balances), build the auxiliary network with SS = n + 1 and TT = n + 2, run Dinic from SS to TT (same
 * arc order as the template, so the same augmenting paths), then either read f = lo + extra on every edge or, when
 * an SS edge stays unsaturated, show the vertex set A reachable from SS in the residual graph: the lower bounds into
 * A exceed the capacities out of A (Hoffman's condition fails). Vertices 1..n as on the page.
 */
import template from '../../../../../templates/graphs/flow-lower-bounds.cpp?raw';
import { Canvas, type GraphInput, type LegendItem, type Mark, type Panel } from '../engines/graph-algo/types';
import type { EngineDemo, ParseResult } from '../kit/stepper/demo';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Lang, Step } from '../kit/types';
import { frameOf, ring, type GraphFrame } from './graph-frame';

export interface LbEdge {
	u: number; // 1-based
	v: number;
	l: number;
	c: number;
}
export interface LbInput {
	n: number;
	edges: LbEdge[];
}

export const lbCode = extractBlock(template, 'int add_edge(int u, int v, long long l, long long h) {', '// the edges t -> s and s -> t');
export const lbLines = lineTable(lbCode, {
	add: 'idx.push_back(d.add_edge(u, v, h - l));',
	balu: 'bal[u] -= l;',
	flow: 'return lo[id] + d.g[e.to][e.rev].cap;',
	ss: 'if (bal[v] > 0) d.add_edge(SS, v, bal[v]), need += bal[v];',
	run: 'return d.max_flow(SS, TT) == need;',
});
const L = lbLines;

/** Reactor Cooling's second sample: every pipe [1, 3]. With capacity 2 (the first sample) it is infeasible. */
export const lbExample: LbInput = {
	n: 4,
	edges: [
		{ u: 1, v: 2, l: 1, c: 3 },
		{ u: 2, v: 3, l: 1, c: 3 },
		{ u: 3, v: 4, l: 1, c: 3 },
		{ u: 4, v: 1, l: 1, c: 3 },
		{ u: 1, v: 3, l: 1, c: 3 },
		{ u: 4, v: 2, l: 1, c: 3 },
	],
};
export const lbInfeasible: LbInput = { n: 4, edges: lbExample.edges.map((e) => ({ ...e, c: 2 })) };

/** 1 top left, 2 top right, 3 bottom right, 4 bottom left; SS = 5 on the right, TT = 6 on the left. */
const squarePos = [
	{ x: 0.2, y: 0.08 },
	{ x: 0.8, y: 0.08 },
	{ x: 0.62, y: 0.92 },
	{ x: 0.38, y: 0.92 },
];
function positions(n: number, square: boolean) {
	const base = square && n === 4 ? squarePos : ring(n, 0.5, 0.5, 0.36);
	return { orig: base, aux: [...base, { x: 1, y: 0.5 }, { x: 0, y: 0.5 }] };
}

export const lbMessages = {
	en: {
		start: 'The network: every edge u→v must carry between l and c units ([l,c]), and every vertex must send out exactly what it receives.',
		lower: 'Pre-send the lower bound {l} on {u}→{v}: bal[{u}] −= {l}, bal[{v}] += {l}. Only c − l = {free} unit(s) stay free on this edge.',
		aux: 'Auxiliary network: SS = {ss} sends bal[v] to every v with bal[v] > 0, every v with bal[v] < 0 sends −bal[v] to TT = {tt}. need = {need}: the circulation exists iff the max flow from SS to TT is {need}.',
		noNeed: 'Every balance is 0: the lower bounds already form a circulation. need = 0, nothing has to be routed.',
		push: 'Dinic: augmenting path {path}, bottleneck {b}. Flow from SS = {flow} of {need}.',
		pushRev: 'Dinic: augmenting path {path}, bottleneck {b}; the step {rev} cancels flow on {fwd}. Flow from SS = {flow} of {need}.',
		recover: 'Max flow = need = {need}: every SS edge is full. Each edge carries f = l + extra (labels); every vertex is balanced. Answer: YES.',
		infeasible: 'Max flow = {flow} < need = {need}: no circulation. The set A = {A} reachable from SS is the reason: the lower bounds into A sum to {lin}, the capacities out of A only to {cout}. Answer: NO.',
	},
	vi: {
		start: 'Mạng: mỗi cạnh u→v phải mang từ l đến c đơn vị ([l,c]), và mỗi đỉnh phải gửi đi đúng bằng lượng nó nhận vào.',
		lower: 'Gửi trước chặn dưới {l} trên {u}→{v}: bal[{u}] −= {l}, bal[{v}] += {l}. Cạnh này chỉ còn c − l = {free} đơn vị tự do.',
		aux: 'Mạng phụ: SS = {ss} gửi bal[v] tới mỗi v có bal[v] > 0, mỗi v có bal[v] < 0 gửi −bal[v] tới TT = {tt}. need = {need}: lưu thông tồn tại khi và chỉ khi luồng cực đại từ SS tới TT bằng {need}.',
		noNeed: 'Mọi bal đều bằng 0: các chặn dưới đã tự tạo thành một lưu thông. need = 0, không cần đẩy gì.',
		push: 'Dinic: đường tăng luồng {path}, nút cổ chai {b}. Luồng ra khỏi SS = {flow} trên {need}.',
		pushRev: 'Dinic: đường tăng luồng {path}, nút cổ chai {b}; bước {rev} hủy luồng trên {fwd}. Luồng ra khỏi SS = {flow} trên {need}.',
		recover: 'Luồng cực đại = need = {need}: mọi cạnh ra từ SS đều đầy. Mỗi cạnh mang f = l + phần thêm (nhãn); mọi đỉnh đều cân bằng. Đáp án: YES.',
		infeasible: 'Luồng cực đại = {flow} < need = {need}: không có lưu thông. Tập A = {A} đi tới được từ SS là lý do: tổng chặn dưới đi vào A là {lin}, tổng sức chứa đi ra khỏi A chỉ là {cout}. Đáp án: NO.',
	},
};

const legendOrig: LegendItem[] = [
	{ mark: 'active', label: { en: 'edge being processed', vi: 'cạnh đang xét' } },
	{ mark: 'visited', label: { en: 'lower bound pre-sent', vi: 'đã gửi trước chặn dưới' } },
	{ mark: 'done', label: { en: 'final flow (YES)', vi: 'luồng cuối cùng (YES)' } },
];
const legendAux: LegendItem[] = [
	{ mark: 'candidate', label: { en: 'SS / TT edge', vi: 'cạnh của SS / TT' } },
	{ mark: 'active', label: { en: 'augmenting path', vi: 'đường tăng luồng' } },
	{ mark: 'visited', label: { en: 'carries extra flow', vi: 'có luồng thêm' } },
	{ mark: 'muted', label: { en: 'full', vi: 'đã đầy' } },
	{ mark: 'bad', label: { en: 'set A / unsaturated SS edge', vi: 'tập A / cạnh SS chưa đầy' } },
];

export interface LbResult {
	feasible: boolean;
	need: number;
	flow: number;
	bal: number[]; // 1-based, bal[0] unused
	paths: string[];
	flows: number[]; // per input edge, when feasible
	A: number[]; // 1-based, when infeasible
	lin: number;
	cout: number;
}

interface Arc {
	to: number;
	rev: number;
	cap: number;
	id: number; // aux edge index for a forward arc, -1 for a reverse arc
}

const T = (lang: Lang) => ({
	orig: lang === 'vi' ? 'Mạng ban đầu' : 'The network',
	aux: lang === 'vi' ? 'Mạng phụ (SS, TT)' : 'Auxiliary network (SS, TT)',
	bal: 'bal',
	paths: { en: 'Augmenting paths', vi: 'Các đường tăng luồng' },
});

export function* lbSteps(inp: LbInput, lang: Lang = 'en'): Generator<Step<GraphFrame>> {
	const n = inp.n;
	const SS = n + 1;
	const TT = n + 2;
	const pos = positions(n, inp === lbExample || inp === lbInfeasible || sameAsExample(inp));
	const t = T(lang);
	const og: GraphInput = { n, directed: true, weighted: true, edges: inp.edges.map((e) => ({ u: e.u - 1, v: e.v - 1, w: e.c })) };
	const bal = Array(n + 3).fill(0);
	const balPanel = (mark?: number): Panel => ({
		kind: 'array',
		title: t.bal,
		values: bal.slice(1, n + 1),
		indexBase: 1,
		marks: mark === undefined ? undefined : { [mark - 1]: 'active' as Mark },
	});
	const c = new Canvas(og);
	inp.edges.forEach((e, i) => (c.edgeLabel[i] = `[${e.l},${e.c}]`));
	const fo = { pos: pos.orig, legend: legendOrig, title: t.orig };
	yield frameOf(c.step('start', { line: L.add, panels: [balPanel()] }), og, fo);

	for (const [i, e] of inp.edges.entries()) {
		bal[e.u] -= e.l;
		bal[e.v] += e.l;
		c.edgeMark[i] = 'visited';
		c.edgeLabel[i] = `${e.l}+[0,${e.c - e.l}]`;
		yield frameOf(
			c.step('lower', { line: L.balu, args: { u: e.u, v: e.v, l: e.l, free: e.c - e.l }, edgeMarks: { [i]: 'active' }, panels: [balPanel()] }),
			og,
			fo,
		);
	}

	// auxiliary network: reduced edges, then SS / TT edges in the template's order (v = 1..n)
	const auxEdges: { u: number; v: number; w: number }[] = inp.edges.map((e) => ({ u: e.u - 1, v: e.v - 1, w: e.c - e.l }));
	let need = 0;
	for (let v = 1; v <= n; v += 1) {
		if (bal[v] > 0) auxEdges.push({ u: SS - 1, v: v - 1, w: bal[v] }), (need += bal[v]);
		if (bal[v] < 0) auxEdges.push({ u: v - 1, v: TT - 1, w: -bal[v] });
	}
	const ag: GraphInput = { n: n + 2, directed: true, weighted: true, edges: auxEdges };
	const fa = { pos: pos.aux, legend: legendAux, title: t.aux };
	const ac = new Canvas(ag);
	const m = inp.edges.length;
	ac.sub[SS - 1] = 'SS';
	ac.sub[TT - 1] = 'TT';
	const adj: Arc[][] = Array.from({ length: n + 2 }, () => []);
	const fwd: [number, number][] = [];
	auxEdges.forEach((e, id) => {
		const i = adj[e.u].length;
		const j = adj[e.v].length + (e.u === e.v ? 1 : 0);
		adj[e.u].push({ to: e.v, rev: j, cap: e.w, id });
		adj[e.v].push({ to: e.u, rev: i, cap: 0, id: -1 });
		fwd.push([e.u, i]);
	});
	const flowOf = (id: number) => auxEdges[id].w - adj[fwd[id][0]][fwd[id][1]].cap;
	const refresh = () =>
		auxEdges.forEach((e, id) => {
			const f = flowOf(id);
			ac.edgeLabel[id] = `${f}/${e.w}`;
			ac.edgeMark[id] = id >= m ? (f === e.w ? 'muted' : 'candidate') : f === 0 ? undefined : f === e.w ? 'muted' : 'visited';
		});
	refresh();
	const paths: { text: string; sub: string }[] = [];
	const auxPanels = (k = -1): Panel[] => [
		balPanel(),
		{ kind: 'chips', title: t.paths, items: paths.map((p, i) => ({ ...p, mark: (i === k ? 'active' : 'done') as Mark })) },
	];
	yield frameOf(ac.step(need ? 'aux' : 'noNeed', { line: L.ss, args: { ss: SS, tt: TT, need }, vars: { need }, panels: auxPanels() }), ag, fa);

	// Dinic exactly as the template: BFS levels, DFS with current-edge pointers
	const s = SS - 1;
	const tt = TT - 1;
	const N = n + 2;
	const level = Array(N).fill(-1);
	const ptr = Array(N).fill(0);
	const bfs = () => {
		level.fill(-1);
		level[s] = 0;
		const q = [s];
		for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && level[a.to] < 0) (level[a.to] = level[q[h]] + 1), q.push(a.to);
		return level[tt] >= 0;
	};
	const dfs = (u: number, pushed: number, path: Arc[]): number => {
		if (u === tt || pushed === 0) return pushed;
		for (; ptr[u] < adj[u].length; ptr[u] += 1) {
			const a = adj[u][ptr[u]];
			if (a.cap === 0 || level[a.to] !== level[u] + 1) continue;
			path.push(a);
			const got = dfs(a.to, Math.min(pushed, a.cap), path);
			if (got === 0) {
				path.pop();
				continue;
			}
			a.cap -= got;
			adj[a.to][a.rev].cap += got;
			return got;
		}
		return 0;
	};
	const name = (v: number) => (v === s ? 'SS' : v === tt ? 'TT' : String(v + 1));
	let flow = 0;
	while (need > 0 && bfs()) {
		ptr.fill(0);
		for (;;) {
			const path: Arc[] = [];
			const pushed = dfs(s, Number.MAX_SAFE_INTEGER, path);
			if (pushed === 0) break;
			flow += pushed;
			refresh();
			const nodes = [s, ...path.map((a) => a.to)];
			const text = nodes.map(name).join('→');
			paths.push({ text, sub: `+${pushed}` });
			const em: Record<number, Mark> = {};
			let rev = '';
			let fwdName = '';
			path.forEach((a, i) => {
				const id = a.id >= 0 ? a.id : adj[a.to][a.rev].id;
				em[id] = a.id >= 0 ? 'active' : 'bad';
				if (a.id < 0 && !rev) (rev = `${name(nodes[i])}→${name(a.to)}`), (fwdName = `${name(a.to)}→${name(nodes[i])}`);
			});
			const nm: Record<number, Mark> = {};
			for (const v of nodes) nm[v] = 'active';
			yield frameOf(
				ac.step(rev ? 'pushRev' : 'push', {
					line: L.run,
					args: { path: text, b: pushed, flow, need, rev, fwd: fwdName },
					vars: { need, flow },
					nodeMarks: nm,
					edgeMarks: em,
					panels: auxPanels(paths.length - 1),
				}),
				ag,
				fa,
			);
		}
	}

	const result: LbResult = { feasible: flow === need, need, flow, bal: bal.slice(0, n + 1), paths: paths.map((p) => `${p.text} ${p.sub}`), flows: [], A: [], lin: 0, cout: 0 };
	if (flow === need) {
		result.flows = inp.edges.map((e, id) => e.l + flowOf(id));
		inp.edges.forEach((_, i) => {
			c.edgeLabel[i] = String(result.flows[i]);
			c.edgeMark[i] = 'done';
		});
		for (let v = 0; v < n; v += 1) c.mark[v] = 'done';
		yield frameOf(c.step('recover', { line: L.flow, args: { need }, vars: { need, flow }, panels: [balPanel()], result: { ...result } }), og, fo);
		return;
	}
	// infeasible: residual BFS from SS
	const seen = Array(N).fill(false);
	seen[s] = true;
	const q = [s];
	for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && !seen[a.to]) (seen[a.to] = true), q.push(a.to);
	const A = [...Array(n).keys()].filter((v) => seen[v]);
	const inA = (v: number) => seen[v] && v < n;
	result.A = A.map((v) => v + 1);
	for (const e of inp.edges) {
		if (!inA(e.u - 1) && inA(e.v - 1)) result.lin += e.l;
		if (inA(e.u - 1) && !inA(e.v - 1)) result.cout += e.c;
	}
	for (const v of A) ac.mark[v] = 'bad';
	auxEdges.forEach((e, id) => {
		if (id >= m && e.u === s && flowOf(id) < e.w) ac.edgeMark[id] = 'bad';
	});
	yield frameOf(
		ac.step('infeasible', {
			line: L.run,
			args: { flow, need, A: `{ ${result.A.join(', ')} }`, lin: result.lin, cout: result.cout },
			vars: { need, flow },
			panels: auxPanels(),
			result: { ...result },
		}),
		ag,
		fa,
	);
}

function sameAsExample(inp: LbInput) {
	return inp.n === 4 && inp.edges.length === 6 && inp.edges.every((e, i) => e.u === lbExample.edges[i].u && e.v === lbExample.edges[i].v);
}

/* ------------------------------------------------------------------ the demo (input editor) */

const MAXN = 6;
const MAXM = 10;
const MAXC = 9;

export function formatLb(inp: LbInput) {
	return { n: String(inp.n), edges: inp.edges.map((e) => `${e.u} ${e.v} ${e.l} ${e.c}`).join(', ') };
}

export function parseLb(raw: Record<string, string>): ParseResult<LbInput> {
	const n = Number((raw.n ?? '').trim());
	if (!Number.isInteger(n) || n < 1 || n > MAXN) return { ok: false, error: 'n' };
	const parts = (raw.edges ?? '').split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
	if (parts.length > MAXM) return { ok: false, error: 'many' };
	const edges: LbEdge[] = [];
	for (const p of parts) {
		const xs = p.split(/\s+/).map(Number);
		if (xs.length !== 4 || xs.some((x) => !Number.isInteger(x))) return { ok: false, error: 'edge' };
		const [u, v, l, c] = xs;
		if (u < 1 || u > n || v < 1 || v > n) return { ok: false, error: 'vertex' };
		if (l < 0 || l > c || c > MAXC) return { ok: false, error: 'bounds' };
		edges.push({ u, v, l, c });
	}
	return { ok: true, value: { n, edges } };
}

export const lbDemo: EngineDemo<LbInput, GraphFrame> = {
	id: 'lb',
	code: lbCode,
	messages: lbMessages,
	errors: {
		en: {
			n: `n must be an integer from 1 to ${MAXN}.`,
			many: `At most ${MAXM} edges.`,
			edge: 'Each edge is four integers "u v l c", edges separated by commas.',
			vertex: 'Vertices are numbered 1..n.',
			bounds: `Bounds must satisfy 0 ≤ l ≤ c ≤ ${MAXC}.`,
		},
		vi: {
			n: `n phải là số nguyên từ 1 đến ${MAXN}.`,
			many: `Tối đa ${MAXM} cạnh.`,
			edge: 'Mỗi cạnh là bốn số nguyên "u v l c", các cạnh cách nhau bởi dấu phẩy.',
			vertex: 'Các đỉnh đánh số 1..n.',
			bounds: `Cận phải thỏa 0 ≤ l ≤ c ≤ ${MAXC}.`,
		},
	},
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '1..6', vi: '1..6' }, size: 'narrow' },
		{ key: 'edges', label: { en: 'edges', vi: 'cạnh' }, hint: { en: '"u v l c", comma separated, at most 10', vi: '"u v l c", cách nhau bởi dấu phẩy, tối đa 10' } },
	],
	example: lbExample,
	random: (rnd) => {
		const n = 3 + Math.floor(rnd() * 3);
		const m = n + 1 + Math.floor(rnd() * 3);
		const seen = new Set<string>();
		const edges: LbEdge[] = [];
		// a random cycle through every vertex plus chords; bounds around a planted circulation on the cycle
		const perm = [...Array(n).keys()].map((v) => v + 1).sort(() => rnd() - 0.5);
		const x = 1 + Math.floor(rnd() * 3);
		for (let i = 0; i < n; i += 1) {
			const u = perm[i];
			const v = perm[(i + 1) % n];
			seen.add(`${u}-${v}`);
			const l = Math.max(0, x - Math.floor(rnd() * 2));
			edges.push({ u, v, l, c: Math.min(MAXC, x + Math.floor(rnd() * 3)) });
		}
		for (let k = 0; edges.length < m && k < 50; k += 1) {
			const u = 1 + Math.floor(rnd() * n);
			const v = 1 + Math.floor(rnd() * n);
			if (u === v || seen.has(`${u}-${v}`) || seen.has(`${v}-${u}`)) continue;
			seen.add(`${u}-${v}`);
			const l = Math.floor(rnd() * 3);
			edges.push({ u, v, l, c: l + Math.floor(rnd() * 3) });
		}
		return { n, edges };
	},
	format: formatLb,
	parse: parseLb,
	run: (inp, lang) => lbSteps(inp, lang),
};

/** Step indices of the worked example, found by what happens in them (the test checks the order). */
export function lbFrames() {
	const st = [...lbSteps(lbExample)];
	const at = (msg: string, k = 0) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	const lowers = st.map((s, i) => (s.msg === 'lower' ? i : -1)).filter((i) => i >= 0);
	return { start: at('start'), lower1: lowers[0], lowerLast: lowers[lowers.length - 1], aux: at('aux'), push1: at('push', 0), push2: st.findIndex((s, i) => i > at('push', 0) && (s.msg === 'push' || s.msg === 'pushRev')), recover: at('recover') };
}
