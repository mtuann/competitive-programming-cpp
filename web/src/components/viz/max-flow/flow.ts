/**
 * Maximum flow on the graph-algo engine: Dinic exactly as templates/graphs/dinic.cpp runs it (adjacency lists in
 * add_edge order, a reverse arc after every forward arc, BFS levels, DFS with the `ptr` current-edge pointers), then
 * the residual BFS of `min_cut_side`. Vertices are 1..n as on the page (`base: 1`; `run` gets 0-based ids and prints
 * id + 1): s = 1, t = n. Edge labels show flow/capacity.
 *
 * Also the static residual-graph figures of the page (overview and counterexample): the residual arcs after the
 * first phase of the worked example, with or without the reverse arcs.
 */
import template from '../../../../../templates/graphs/dinic.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

/** Code panel: dfs, max_flow and min_cut_side of struct Dinic (bfs is one line in the messages). */
export const flowCode = extractBlock(template, 'long long dfs(int u, int t, long long pushed) {', '};');
export const flowLines = lineTable(flowCode, {
	push: 'e.cap -= tr;',
	reverse: 'g[e.to][e.rev].cap += tr;',
	phase: 'while (bfs(s, t)) {',
	add: 'flow += pushed;',
	ret: 'return flow;',
	side: 'if (e.cap > 0 && !side[e.to]) side[e.to] = true, q.push(e.to);',
});
const L = flowLines;

/**
 * The worked example (and the template's demo main): vertices 1..6, s = 1, t = 6, edges in add_edge order.
 * Dinic: phase 1 pushes 2 along 1→2→4→6; phase 2 pushes 1 along 1→5→4→2→3→6, using the reverse arc 4→2;
 * max flow 3, min cut S = {1, 5}, cut edges 1→2 and 5→4.
 */
export const flowExample: GraphInput = {
	n: 6,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 2 }, // 1→2
		{ u: 0, v: 4, w: 3 }, // 1→5
		{ u: 1, v: 3, w: 2 }, // 2→4
		{ u: 1, v: 2, w: 1 }, // 2→3
		{ u: 2, v: 5, w: 3 }, // 3→6
		{ u: 3, v: 5, w: 2 }, // 4→6
		{ u: 4, v: 3, w: 1 }, // 5→4
	],
};
/** 1 left, 6 right; 2 and 3 on top, 5 and 4 at the bottom. */
export const flowPositions = [
	{ x: 0, y: 0.5 }, // 1
	{ x: 0.33, y: 0.08 }, // 2
	{ x: 0.67, y: 0.08 }, // 3
	{ x: 0.67, y: 0.92 }, // 4
	{ x: 0.33, y: 0.92 }, // 5
	{ x: 1, y: 0.5 }, // 6
];

export const flowMessages = {
	en: {
		start: 'The network: s = 1, t = {t}. Every edge shows flow/capacity; all flows are 0. add_edge also stored a reverse arc of capacity 0 next to every edge (not drawn).',
		levels: 'Phase {k}: BFS from s over arcs with capacity left sets the levels (L=…); t is at level {lt}. The DFS only follows arcs that go exactly one level deeper.',
		push: 'Augmenting path {path}, bottleneck {b}: every arc on it loses {b}, its reverse arc gains {b}. Total flow = {flow}.',
		pushRev: 'Augmenting path {path}, bottleneck {b}. The step {rev} runs against the edge {fwd}: it cancels {b} unit(s) of flow there. Total flow = {flow}.',
		blocked: 'The DFS finds no more path in this level graph (a blocking flow): phase {k} ends with flow {flow}.',
		maxflow: 'A new BFS cannot reach t: no augmenting path is left, so the flow {flow} is maximum.',
		cut: 'min_cut_side(s): the residual BFS from s reaches {S}. The red edges leave S; each is full, and their capacities sum to {cut} = the flow, so this cut is minimum.',
	},
	vi: {
		start: 'Mạng: s = 1, t = {t}. Mỗi cạnh ghi luồng/sức chứa; mọi luồng bằng 0. add_edge cũng lưu một cung ngược sức chứa 0 cạnh mỗi cạnh (không vẽ).',
		levels: 'Pha {k}: BFS từ s qua các cung còn sức chứa gán mức (L=…); t ở mức {lt}. DFS chỉ đi theo các cung xuống đúng một mức.',
		push: 'Đường tăng luồng {path}, nút cổ chai {b}: mỗi cung trên đường mất {b}, cung ngược của nó được thêm {b}. Tổng luồng = {flow}.',
		pushRev: 'Đường tăng luồng {path}, nút cổ chai {b}. Bước {rev} đi ngược cạnh {fwd}: nó hủy {b} đơn vị luồng trên cạnh đó. Tổng luồng = {flow}.',
		blocked: 'DFS không tìm thêm được đường nào trong đồ thị mức này (một luồng chặn): pha {k} kết thúc với luồng {flow}.',
		maxflow: 'BFS mới không tới được t: không còn đường tăng luồng, nên luồng {flow} là cực đại.',
		cut: 'min_cut_side(s): BFS trên đồ thị thặng dư từ s tới được {S}. Các cạnh đỏ đi ra khỏi S; cạnh nào cũng đầy, và tổng sức chứa của chúng là {cut} = luồng, nên lát cắt này nhỏ nhất.',
	},
};

interface Arc {
	to: number;
	rev: number;
	cap: number;
	/** input edge index for a forward arc, -1 for a reverse arc */
	id: number;
}

export interface FlowResult {
	flow: number;
	phases: number;
	/** "1→2→4→6 +2", 1-based */
	paths: string[];
	/** source side per vertex (0-based ids) */
	side: boolean[];
	/** input edge indices of the cut edges */
	cutEdges: number[];
	cut: number;
	/** flow per input edge */
	flows: number[];
}

/** Dinic as in the template; s = vertex 0 (printed 1), t = n - 1 (printed n). */
export function* flowSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const s = 0;
	const t = n - 1;
	const adj: Arc[][] = Array.from({ length: n }, () => []);
	const fwd: [number, number][] = [];
	g.edges.forEach((e, id) => {
		adj[e.u].push({ to: e.v, rev: adj[e.v].length + (e.u === e.v ? 1 : 0), cap: e.w, id });
		adj[e.v].push({ to: e.u, rev: adj[e.u].length - 1, cap: 0, id: -1 });
		fwd.push([e.u, adj[e.u].length - 1]);
	});
	const flowOf = (id: number) => g.edges[id].w - adj[fwd[id][0]][fwd[id][1]].cap;
	const name = (v: number) => String(v + 1);
	const c = new Canvas(g);
	const refresh = () => {
		g.edges.forEach((e, id) => {
			const f = flowOf(id);
			c.edgeLabel[id] = `${f}/${e.w}`;
			c.edgeMark[id] = f === 0 ? undefined : f === e.w ? 'muted' : 'visited';
		});
	};
	const tag = (v: number) => (v === s ? 's' : v === t ? 't' : '');
	const paths: { text: string; sub: string }[] = [];
	const level: number[] = Array(n).fill(-1);
	const panels = (k = -1): Panel[] => [
		{ kind: 'array', title: { en: 'level (BFS)', vi: 'level (BFS)' }, values: level.map((x) => (x < 0 ? '−' : x)), indexBase: 1 },
		{
			kind: 'chips',
			title: { en: 'Augmenting paths', vi: 'Các đường tăng luồng' },
			items: paths.map((p, i) => ({ ...p, mark: (i === k ? 'active' : 'done') as Mark })),
		},
	];
	for (let v = 0; v < n; v += 1) c.sub[v] = tag(v) || undefined;
	refresh();
	yield c.step('start', { line: L.phase, args: { t: name(t) }, vars: { flow: 0 }, panels: panels() });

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
	let flow = 0;
	let phase = 0;
	while (bfs()) {
		phase += 1;
		ptr.fill(0);
		for (let v = 0; v < n; v += 1) c.sub[v] = `${tag(v) ? tag(v) + ' ' : ''}L=${level[v] < 0 ? '−' : level[v]}`;
		const lv: Record<number, Mark> = {};
		for (let v = 0; v < n; v += 1) if (level[v] >= 0) lv[v] = 'candidate';
		yield c.step('levels', { line: L.phase, args: { k: phase, lt: level[t] }, vars: { flow }, nodeMarks: lv, panels: panels() });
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
				if (a.id < 0 && !rev) {
					rev = `${name(nodes[i])}→${name(a.to)}`;
					fwdName = `${name(a.to)}→${name(nodes[i])}`;
				}
			});
			const nm: Record<number, Mark> = {};
			for (const v of nodes) nm[v] = 'active';
			yield c.step(rev ? 'pushRev' : 'push', {
				line: rev ? L.reverse : L.push,
				args: { path: text, b: pushed, flow, rev, fwd: fwdName },
				vars: { flow },
				nodeMarks: nm,
				edgeMarks: em,
				panels: panels(paths.length - 1),
			});
		}
		yield c.step('blocked', { line: L.add, args: { k: phase, flow }, vars: { flow }, panels: panels() });
	}
	for (let v = 0; v < n; v += 1) c.sub[v] = tag(v) || undefined;
	yield c.step('maxflow', { line: L.ret, args: { flow }, vars: { flow }, panels: panels() });

	const side: boolean[] = Array(n).fill(false);
	side[s] = true;
	const q = [s];
	for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && !side[a.to]) (side[a.to] = true), q.push(a.to);
	for (let v = 0; v < n; v += 1) c.mark[v] = side[v] ? 'done' : undefined;
	const cutEdges = g.edges.map((e, id) => (side[e.u] && !side[e.v] ? id : -1)).filter((id) => id >= 0);
	for (const id of cutEdges) c.edgeMark[id] = 'bad';
	const cut = cutEdges.reduce((a, id) => a + g.edges[id].w, 0);
	const S = [...Array(n).keys()].filter((v) => side[v]);
	const result: FlowResult = {
		flow,
		phases: phase,
		paths: paths.map((p) => `${p.text} ${p.sub}`),
		side,
		cutEdges,
		cut,
		flows: g.edges.map((_, id) => flowOf(id)),
	};
	yield c.step('cut', { line: L.side, args: { S: `{${S.map(name).join(', ')}}`, cut }, vars: { flow, cut }, panels: panels(), result: { ...result } });
}

export const flowDef: GraphAlgoDef = {
	key: 'flow',
	code: flowCode,
	messages: flowMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [0, 99],
	example: flowExample,
	positions: flowPositions,
	check: (g) => (g.n < 2 ? { en: 'Need at least 2 vertices: s = 1 and t = n.', vi: 'Cần ít nhất 2 đỉnh: s = 1 và t = n.' } : null),
	random: (rand) => {
		const n = 5 + Math.floor(rand() * 3);
		const r = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
		const seen = new Set<string>();
		const edges: { u: number; v: number; w: number }[] = [];
		const add = (u: number, v: number) => {
			if (u === v || seen.has(`${u}-${v}`) || seen.has(`${v}-${u}`)) return;
			seen.add(`${u}-${v}`);
			edges.push({ u, v, w: r(1, 5) });
		};
		for (let v = 1; v < n; v += 1) add(r(0, v - 1), v); // every vertex reachable from s
		const extra = r(2, 5);
		for (let k = 0; k < extra; k += 1) add(r(0, n - 2), r(1, n - 1));
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'candidate', label: { en: 'reached by the phase BFS', vi: 'BFS của pha tới được' } },
		{ mark: 'active', label: { en: 'augmenting path', vi: 'đường tăng luồng' } },
		{ mark: 'bad', label: { en: 'flow cancelled (reverse arc) / cut edge', vi: 'luồng bị hủy (cung ngược) / cạnh bị cắt' } },
		{ mark: 'visited', label: { en: 'edge with some flow', vi: 'cạnh có luồng' } },
		{ mark: 'muted', label: { en: 'full edge', vi: 'cạnh đã đầy' } },
		{ mark: 'done', label: { en: 'source side S', vi: 'phía nguồn S' } },
	],
	run: flowSteps,
};

/** Step indices of the worked example, found by what happens in them (flow.test.ts checks the order). */
export function flowFrames() {
	const st = [...flowSteps(flowExample)];
	const at = (msg: string, k = 0) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { start: at('start'), levels1: at('levels', 0), push1: at('push', 0), levels2: at('levels', 1), push2: at('pushRev', 0), cut: at('cut') };
}

/* ------------------------------------------------------------------ residual-graph figures */

/**
 * The residual graph of the worked example after phase 1 (2 units on 1→2→4→6): one drawn arc per residual arc with
 * capacity > 0. Forward arcs keep their direction; reverse arcs (dashed) point back along an edge that carries flow.
 * Without reverse arcs (the counterexample) s reaches only 5 and 4.
 */
export function residualAfterPhase1(withReverse: boolean) {
	const flow = [2, 0, 2, 0, 0, 2, 0]; // per input edge of flowExample after phase 1
	const edges: { u: number; v: number; w: number }[] = [];
	const reverse: boolean[] = [];
	flowExample.edges.forEach((e, i) => {
		if (e.w - flow[i] > 0) edges.push({ u: e.u, v: e.v, w: e.w - flow[i] }), reverse.push(false);
		if (withReverse && flow[i] > 0) edges.push({ u: e.v, v: e.u, w: flow[i] }), reverse.push(true);
	});
	return { input: { n: 6, directed: true, weighted: true, edges } as GraphInput, reverse };
}

const residualPath = ['1-5', '5-4', '4-2', '2-3', '3-6'];

export const residualMessages = {
	en: {
		res: 'Residual graph after 2 units went along 1→2→4→6. Solid: capacity left on an edge. Dashed: a reverse arc, as much as can be sent back. The path 1→5→4→2→3→6 uses the reverse arc 4→2.',
		noRev: 'The same state without reverse arcs: from 1 only 5 and 4 can be reached (1→2 and 4→6 are full). Nothing more can be pushed, and the flow stays at 2 although 3 is possible.',
	},
	vi: {
		res: 'Đồ thị thặng dư sau khi 2 đơn vị đi theo 1→2→4→6. Nét liền: sức chứa còn lại trên một cạnh. Nét đứt: cung ngược, lượng có thể đẩy trả lại. Đường 1→5→4→2→3→6 dùng cung ngược 4→2.',
		noRev: 'Cùng trạng thái đó nhưng không có cung ngược: từ 1 chỉ tới được 5 và 4 (1→2 và 4→6 đã đầy). Không đẩy thêm được gì, và luồng dừng ở 2 dù có thể đạt 3.',
	},
};

function residualDef(withReverse: boolean): GraphAlgoDef {
	const { input, reverse } = residualAfterPhase1(withReverse);
	return {
		key: withReverse ? 'res' : 'nores',
		code: '',
		messages: residualMessages,
		directed: true,
		weighted: true,
		base: 1,
		example: input,
		positions: flowPositions,
		legend: withReverse
			? [
					{ mark: 'active', label: { en: 'augmenting path', vi: 'đường tăng luồng' } },
					{ mark: 'bad', label: { en: 'reverse arc on the path', vi: 'cung ngược trên đường' } },
				]
			: [
					{ mark: 'visited', label: { en: 'reachable from s', vi: 'đi tới được từ s' } },
					{ mark: 'muted', label: { en: 'not reachable', vi: 'không tới được' } },
				],
		*run(g) {
			const c = new Canvas(g);
			g.edges.forEach((e, i) => {
				c.edgeLabel[i] = String(e.w);
				const key = `${e.u + 1}-${e.v + 1}`;
				if (withReverse && residualPath.includes(key)) c.edgeMark[i] = reverse[i] ? 'bad' : 'active';
			});
			const dashed = reverse;
			if (withReverse) {
				for (const v of [0, 4, 3, 1, 2, 5]) c.mark[v] = 'active';
			} else {
				const seen = [true, false, false, false, false, false];
				const q = [0];
				for (let h = 0; h < q.length; h += 1) for (const e of g.edges) if (e.u === q[h] && !seen[e.v]) (seen[e.v] = true), q.push(e.v);
				for (let v = 0; v < 6; v += 1) c.mark[v] = seen[v] ? 'visited' : 'muted';
			}
			c.sub[0] = 's';
			c.sub[5] = 't';
			const st = c.step(withReverse ? 'res' : 'noRev', { result: { edges: g.edges.map((e) => `${e.u + 1}->${e.v + 1}:${e.w}`) } });
			st.state.edges.forEach((e, i) => (e.dashed = dashed[i]));
			yield st;
		},
	};
}

export const residualFigureDef = residualDef(true);
export const noReverseFigureDef = residualDef(false);
