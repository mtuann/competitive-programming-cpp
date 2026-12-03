/**
 * Min-cut modeling on the graph-algo engine: Dinic exactly as templates/graphs/max-weight-closure.cpp runs it
 * (adjacency lists in add_edge order, a reverse arc after every forward arc, BFS levels, DFS with the `ptr`
 * iterators), then the residual BFS of `min_cut_side` and the closure read-off `chosen[i] = side[i]`.
 * Vertices are 0..n-1 as in the template (`base: 0`): s = 0, t = n - 1. Edge labels show flow/capacity.
 * Code panel = the template's `max_weight_closure` function.
 */
import template from '../../../../../templates/graphs/max-weight-closure.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const closureCode = extractBlock(template, 'pair<long long, vector<bool>> max_weight_closure(');
export const closureLines = lineTable(closureCode, {
	build: 'for (auto [i, j] : needs) d.add_edge(i, j, INF);',
	flow: 'long long cut = d.max_flow(s, t);',
	side: 'vector<bool> side = d.min_cut_side(s)',
	ret: 'return {positive - cut, chosen};',
});
const L = closureLines;

/**
 * The worked example: gems 1..6 with a = [-4, 3, -2, 5, 1, 1], "keeping i needs keeping every divisor of i".
 * Edges in the order max_weight_closure adds them: s -> i (profit) or i -> t (cost) for i = 1..6, then the rule
 * edges i -> d (capacity INF = 3 + 5 + 1 + 1 + 1 = 11) for i = 2..6, d = 1..i-1.
 */
export const closureWeights = [-4, 3, -2, 5, 1, 1];
export const closureExample: GraphInput = (() => {
	const n = closureWeights.length;
	const t = n + 1;
	const positive = closureWeights.filter((x) => x > 0).reduce((a, b) => a + b, 0);
	const edges: { u: number; v: number; w: number }[] = [];
	closureWeights.forEach((w, k) => {
		if (w > 0) edges.push({ u: 0, v: k + 1, w });
		if (w < 0) edges.push({ u: k + 1, v: t, w: -w });
	});
	for (let i = 2; i <= n; i += 1) for (let d = 1; d < i; d += 1) if (i % d === 0) edges.push({ u: i, v: d, w: positive + 1 });
	return { n: n + 2, directed: true, weighted: true, edges };
})();
/** s on the left, t on the right; profit gems 4, 6, 5 in the first column, 2 and 3 in the middle, 1 last. */
export const closurePositions = [
	{ x: 0, y: 0.5 }, // s = 0
	{ x: 0.8, y: 0.5 }, // 1
	{ x: 0.47, y: 0.06 }, // 2
	{ x: 0.55, y: 0.94 }, // 3
	{ x: 0.22, y: 0.1 }, // 4
	{ x: 0.27, y: 0.86 }, // 5
	{ x: 0.27, y: 0.5 }, // 6
	{ x: 1, y: 0.5 }, // t = 7
];

export const closureMessages = {
	en: {
		start: 'The network: s = 0, t = {t}. Every edge shows flow/capacity, all flows 0. Cutting s→i gives up a profit, cutting i→t pays a cost; the rule edges (capacity {inf}) are too expensive to cut. Profits sum to {positive}.',
		levels: 'Phase {k}: BFS in the residual graph sets the levels (L=…); t is at level {lt}. This phase only pushes along edges that go exactly one level deeper.',
		push: 'Augmenting path {path}, bottleneck {b}: push {b}. Total flow = {flow}.',
		blocked: 'No path is left inside this level graph: phase {k} ends with flow {flow}.',
		maxflow: 'A new BFS cannot reach t: the flow {flow} is maximum, so the minimum cut is {flow} too.',
		cut: 'min_cut_side: the residual BFS from s reaches {S}. That is the source side S. The red edges leave S; all are saturated and their capacities sum to {cut}.',
		done: 'Closure: profits {positive} − min cut {cut} = {best}. The chosen items are S without s: {kept}. No rule edge leaves S, so every rule holds.',
	},
	vi: {
		start: 'Mạng: s = 0, t = {t}. Mỗi cạnh ghi luồng/sức chứa, mọi luồng bằng 0. Cắt s→i là bỏ một khoản lãi, cắt i→t là trả một chi phí; các cạnh luật (sức chứa {inf}) quá đắt để cắt. Tổng lãi là {positive}.',
		levels: 'Pha {k}: BFS trên đồ thị thặng dư gán mức (L=…); t ở mức {lt}. Pha này chỉ đẩy luồng theo các cạnh đi xuống đúng một mức.',
		push: 'Đường tăng luồng {path}, nút cổ chai {b}: đẩy {b}. Tổng luồng = {flow}.',
		blocked: 'Trong đồ thị mức này không còn đường nào: pha {k} kết thúc với luồng {flow}.',
		maxflow: 'BFS mới không tới được t: luồng {flow} là cực đại, nên lát cắt nhỏ nhất cũng bằng {flow}.',
		cut: 'min_cut_side: BFS trên đồ thị thặng dư từ s tới được {S}. Đó là phía nguồn S. Các cạnh đỏ đi ra khỏi S; tất cả đều đầy và tổng sức chứa của chúng là {cut}.',
		done: 'Bao đóng: tổng lãi {positive} − lát cắt nhỏ nhất {cut} = {best}. Các phần tử được chọn là S bỏ s: {kept}. Không cạnh luật nào đi ra khỏi S, nên mọi luật đều thỏa.',
	},
};

interface Arc {
	to: number;
	rev: number;
	cap: number;
	/** input edge index for a forward arc, -1 for a reverse arc */
	id: number;
}

export function* closureSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const s = 0;
	const t = n - 1;
	const adj: Arc[][] = Array.from({ length: n }, () => []);
	const fwd: [number, number][] = []; // input edge -> (u, index in adj[u])
	g.edges.forEach((e, id) => {
		adj[e.u].push({ to: e.v, rev: adj[e.v].length + (e.u === e.v ? 1 : 0), cap: e.w, id });
		adj[e.v].push({ to: e.u, rev: adj[e.u].length - 1, cap: 0, id: -1 });
		fwd.push([e.u, adj[e.u].length - 1]);
	});
	const flowOf = (id: number) => g.edges[id].w - adj[fwd[id][0]][fwd[id][1]].cap;
	const c = new Canvas(g);
	const positive = g.edges.filter((e) => e.u === s).reduce((a, e) => a + e.w, 0);
	const weightSub = (v: number) => {
		if (v === s) return 's';
		if (v === t) return 't';
		const plus = g.edges.filter((e) => e.u === s && e.v === v).reduce((a, e) => a + e.w, 0);
		const minus = g.edges.filter((e) => e.u === v && e.v === t).reduce((a, e) => a + e.w, 0);
		const w = plus - minus;
		return w > 0 ? `+${w}` : w < 0 ? `−${-w}` : '0';
	};
	const refresh = () => {
		g.edges.forEach((e, id) => {
			const f = flowOf(id);
			c.edgeLabel[id] = `${f}/${e.w}`;
			c.edgeMark[id] = f === 0 ? undefined : f === e.w ? 'muted' : 'visited';
		});
	};
	const paths: { text: string; sub: string }[] = [];
	const level: number[] = Array(n).fill(-1);
	const panels = (k = -1): Panel[] => [
		{ kind: 'array', title: { en: 'level (BFS)', vi: 'level (BFS)' }, values: level.map((x) => (x < 0 ? '−' : x)) },
		{
			kind: 'chips',
			title: { en: 'Augmenting paths', vi: 'Các đường tăng luồng' },
			items: paths.map((p, i) => ({ ...p, mark: (i === k ? 'active' : 'done') as Mark })),
		},
	];
	for (let v = 0; v < n; v += 1) c.sub[v] = weightSub(v);
	const inf = Math.max(0, ...g.edges.filter((e) => e.u !== s && e.v !== t).map((e) => e.w));
	refresh();
	yield c.step('start', { line: L.build, args: { t, inf: inf || '∞', positive }, panels: panels() });

	const bfs = () => {
		level.fill(-1);
		level[s] = 0;
		const q = [s];
		for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && level[a.to] < 0) (level[a.to] = level[q[h]] + 1), q.push(a.to);
		return level[t] >= 0;
	};
	const ptr: number[] = Array(n).fill(0);
	const dfs = (u: number, pushed: number, path: Arc[]): number => {
		if (u === t || pushed === 0) return pushed;
		for (; ptr[u] < adj[u].length; ptr[u] += 1) {
			const a = adj[u][ptr[u]];
			if (a.cap === 0 || level[a.to] !== level[u] + 1) continue;
			path.push(a);
			const tr = dfs(a.to, Math.min(pushed, a.cap), path);
			if (tr === 0) {
				path.pop();
				continue;
			}
			a.cap -= tr;
			adj[a.to][a.rev].cap += tr;
			return tr;
		}
		return 0;
	};
	const name = (v: number) => (v === s ? 's' : v === t ? 't' : String(v));
	let flow = 0;
	let phase = 0;
	while (bfs()) {
		phase += 1;
		ptr.fill(0);
		for (let v = 0; v < n; v += 1) c.sub[v] = `${v === s ? 's ' : v === t ? 't ' : ''}L=${level[v] < 0 ? '−' : level[v]}`;
		const lv: Record<number, Mark> = {};
		for (let v = 0; v < n; v += 1) if (level[v] >= 0) lv[v] = 'candidate';
		yield c.step('levels', { line: L.flow, args: { k: phase, lt: level[t] }, vars: { flow }, nodeMarks: lv, panels: panels() });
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
			// a reverse arc cancels flow on the input edge it belongs to
			for (const a of path) em[a.id >= 0 ? a.id : adj[a.to][a.rev].id] = 'active';
			const nm: Record<number, Mark> = {};
			for (const v of nodes) nm[v] = 'active';
			yield c.step('push', { line: L.flow, args: { path: text, b: pushed, flow }, vars: { flow }, nodeMarks: nm, edgeMarks: em, panels: panels(paths.length - 1) });
		}
		yield c.step('blocked', { line: L.flow, args: { k: phase, flow }, vars: { flow }, panels: panels() });
	}
	yield c.step('maxflow', { line: L.flow, args: { flow }, vars: { flow }, panels: panels() });

	// min_cut_side: residual BFS from s
	const side: boolean[] = Array(n).fill(false);
	side[s] = true;
	const q = [s];
	for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && !side[a.to]) (side[a.to] = true), q.push(a.to);
	for (let v = 0; v < n; v += 1) {
		c.sub[v] = weightSub(v);
		c.mark[v] = side[v] ? 'done' : undefined;
	}
	const cutEdges = g.edges.map((e, id) => (side[e.u] && !side[e.v] ? id : -1)).filter((id) => id >= 0);
	for (const id of cutEdges) c.edgeMark[id] = 'bad';
	const cut = cutEdges.reduce((a, id) => a + g.edges[id].w, 0);
	const S = [...Array(n).keys()].filter((v) => side[v]);
	yield c.step('cut', { line: L.side, args: { S: `{${S.map(name).join(', ')}}`, cut }, vars: { cut }, panels: panels() });
	const kept = S.filter((v) => v !== s);
	const best = positive - cut;
	yield c.step('done', {
		line: L.ret,
		args: { positive, cut, best, kept: kept.length ? `{${kept.join(', ')}}` : '∅' },
		vars: { cut, best },
		panels: panels(),
		result: { flow, cut, best, side, kept, cutEdges, phases: phase, paths: paths.map((p) => `${p.text} ${p.sub}`) },
	});
}

export const closureDef: GraphAlgoDef = {
	key: 'closure',
	code: closureCode,
	messages: closureMessages,
	directed: true,
	weighted: true,
	base: 0,
	weightRange: [1, 99],
	example: closureExample,
	positions: closurePositions,
	check: (g) =>
		g.n < 2
			? { en: 'Need at least 2 vertices: s = 0 and t = n − 1.', vi: 'Cần ít nhất 2 đỉnh: s = 0 và t = n − 1.' }
			: null,
	random: (rand) => {
		const n = 5 + Math.floor(rand() * 4);
		const t = n - 1;
		const r = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
		const edges: { u: number; v: number; w: number }[] = [];
		for (let v = 1; v < t; v += 1) {
			if (rand() < 0.6) edges.push({ u: 0, v, w: r(1, 9) });
			else edges.push({ u: v, v: t, w: r(1, 9) });
		}
		const seen = new Set<string>();
		const extra = r(n - 2, Math.min(2 * n, 20 - edges.length));
		for (let k = 0; k < extra; k += 1) {
			const u = r(1, t - 1);
			const v = r(1, t - 1);
			if (u === v || seen.has(`${u}-${v}`)) continue;
			seen.add(`${u}-${v}`);
			edges.push({ u, v, w: 99 });
		}
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'candidate', label: { en: 'reached by the phase BFS', vi: 'BFS của pha tới được' } },
		{ mark: 'active', label: { en: 'augmenting path', vi: 'đường tăng luồng' } },
		{ mark: 'visited', label: { en: 'edge with some flow', vi: 'cạnh có luồng' } },
		{ mark: 'muted', label: { en: 'saturated edge', vi: 'cạnh đã đầy' } },
		{ mark: 'done', label: { en: 'source side S (chosen items)', vi: 'phía nguồn S (phần tử được chọn)' } },
		{ mark: 'bad', label: { en: 'cut edge (S → T)', vi: 'cạnh bị cắt (S → T)' } },
	],
	run: closureSteps,
};

/** Step indices of the worked example, found by what happens in them (closure.test.ts checks the order). */
export function closureFrames() {
	const st = [...closureSteps(closureExample)];
	const at = (msg: string, k = 0) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { start: at('start'), levels: at('levels'), push1: at('push', 0), push2: at('push', 1), push3: at('push', 2), cut: at('cut'), done: at('done') };
}
