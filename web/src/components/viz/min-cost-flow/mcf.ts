/**
 * Min-cost flow on the graph-algo engine: successive shortest paths exactly as templates/graphs/min-cost-flow.cpp
 * runs them (arcs in add_edge order, a reverse arc of cost -c after every forward arc, Dijkstra with a binary heap of
 * (reduced distance, vertex) pairs and lazy deletion, potentials += dist for reached vertices, augment the bottleneck).
 * In the player every edge has capacity 1 and the number typed is its cost (the engine reads one number per edge);
 * it runs min-cost max-flow (need = as much as possible). Vertices 1..n (`base: 1`), s = 1, t = n.
 * Edge labels show flow/1 and the cost after "$".
 */
import template from '../../../../../templates/graphs/min-cost-flow.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const mcfCode = extractBlock(template, 'pair<long long, long long> min_cost_flow(int s, int t, long long need) {');
export const mcfLines = lineTable(mcfCode, {
	relax: 'long long nd = cd + e.cost + pot[u] - pot[e.to];',
	stop: 'if (dist[t] == INF) break;',
	pot: 'if (dist[i] < INF) pot[i] += dist[i];',
	push: 'cost += add * e.cost;',
	ret: 'return {flow, cost};',
});
const L = mcfLines;

/**
 * Worked example: vertices 1..4, s = 1, t = 4, capacity 1 everywhere, edges in add_edge order with costs
 * 1→2 $1, 1→3 $3, 2→3 $1, 2→4 $3, 3→4 $1. Path 1: 1→2→3→4 (cost 3). Path 2: 1→3→2→4 (3 − 1 + 3 = 5) through the
 * reverse arc 3→2 of cost −1. Total 8 for 2 units = the optimum (1→2→4 and 1→3→4, 4 each).
 */
export const mcfExample: GraphInput = {
	n: 4,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 0, v: 2, w: 3 },
		{ u: 1, v: 2, w: 1 },
		{ u: 1, v: 3, w: 3 },
		{ u: 2, v: 3, w: 1 },
	],
};
export const mcfPositions = [
	{ x: 0, y: 0.5 }, // 1
	{ x: 0.5, y: 0.05 }, // 2
	{ x: 0.5, y: 0.95 }, // 3
	{ x: 1, y: 0.5 }, // 4
];

export const mcfMessages = {
	en: {
		start: 'The network: s = 1, t = {t}, every capacity 1; edge labels are flow/capacity and $cost. Every edge also has a reverse arc with capacity 0 and cost −cost (not drawn). Potentials π start at 0.',
		dijkstra: 'Round {k}: Dijkstra from s over arcs with capacity left, with reduced costs cost + π(u) − π(v) (all ≥ 0). d = reduced distance; t is at d = {dt}, so the cheapest path costs {real} in real costs.',
		push: 'Push {add} along {path} (real cost {pc} per unit). Potentials π += d. Total: flow {flow}, cost {cost}.',
		pushRev: 'Push {add} along {path}: the step {rev} goes back along {fwd} and earns back its cost, so the path costs {pc}. Potentials π += d. Total: flow {flow}, cost {cost}.',
		done: 'Dijkstra cannot reach t: no more flow fits. Result: flow {flow}, cost {cost}; green edges carry flow.',
	},
	vi: {
		start: 'Mạng: s = 1, t = {t}, mọi sức chứa bằng 1; nhãn cạnh là luồng/sức chứa và $chi phí. Mỗi cạnh còn có một cung ngược sức chứa 0 và chi phí −chi phí (không vẽ). Thế π bắt đầu bằng 0.',
		dijkstra: 'Vòng {k}: Dijkstra từ s trên các cung còn sức chứa, với chi phí rút gọn cost + π(u) − π(v) (đều ≥ 0). d = khoảng cách rút gọn; t có d = {dt}, nên đường rẻ nhất tốn {real} theo chi phí thật.',
		push: 'Đẩy {add} theo {path} (chi phí thật {pc} mỗi đơn vị). Cập nhật thế π += d. Tổng: luồng {flow}, chi phí {cost}.',
		pushRev: 'Đẩy {add} theo {path}: bước {rev} đi ngược cạnh {fwd} và lấy lại chi phí của nó, nên đường tốn {pc}. Cập nhật thế π += d. Tổng: luồng {flow}, chi phí {cost}.',
		done: 'Dijkstra không tới được t: không đẩy thêm được nữa. Kết quả: luồng {flow}, chi phí {cost}; cạnh xanh lá là cạnh có luồng.',
	},
};

interface Arc {
	to: number;
	rev: number;
	cap: number;
	cost: number;
	/** input edge index for a forward arc, -1 for a reverse arc */
	id: number;
}

export interface McfResult {
	flow: number;
	cost: number;
	/** "1→2→3→4 $3", 1-based */
	paths: string[];
	flows: number[];
	/** potentials after each round, 0-based vertex order */
	potentials: number[][];
	/** reduced distances of each round (Infinity = not reached) */
	dists: number[][];
}

/** The template's min_cost_flow on g (capacity = cap(e), cost = e.w); need = Infinity by default. */
export function* mcfSteps(g: GraphInput, need = Number.POSITIVE_INFINITY, cap: (i: number) => number = () => 1, wrongReverse = false): Generator<GAStep> {
	const n = g.n;
	const s = 0;
	const t = n - 1;
	const adj: Arc[][] = Array.from({ length: n }, () => []);
	const fwd: [number, number][] = [];
	const caps = g.edges.map((_, i) => cap(i));
	g.edges.forEach((e, id) => {
		adj[e.u].push({ to: e.v, rev: adj[e.v].length, cap: caps[id], cost: e.w, id });
		adj[e.v].push({ to: e.u, rev: adj[e.u].length - 1, cap: 0, cost: wrongReverse ? e.w : -e.w, id: -1 });
		fwd.push([e.u, adj[e.u].length - 1]);
	});
	const flowOf = (id: number) => caps[id] - adj[fwd[id][0]][fwd[id][1]].cap;
	const name = (v: number) => String(v + 1);
	const c = new Canvas(g);
	const pot: number[] = Array(n).fill(0);
	let dist: number[] = Array(n).fill(Infinity);
	const fmt = (x: number) => (Number.isFinite(x) ? String(x) : '∞');
	const tag = (v: number) => (v === s ? 's ' : v === t ? 't ' : '');
	const refresh = () =>
		g.edges.forEach((e, id) => {
			const f = flowOf(id);
			c.edgeLabel[id] = `${f}/${caps[id]} $${e.w}`;
			c.edgeMark[id] = f === 0 ? undefined : 'done';
		});
	const paths: { text: string; sub: string }[] = [];
	const result: McfResult = { flow: 0, cost: 0, paths: [], flows: [], potentials: [], dists: [] };
	const panels = (k = -1): Panel[] => [
		{ kind: 'array', title: { en: 'd (reduced)', vi: 'd (rút gọn)' }, values: dist.map(fmt), indexBase: 1 },
		{ kind: 'array', title: { en: 'π (potential)', vi: 'π (thế)' }, values: pot.map(String), indexBase: 1 },
		{ kind: 'chips', title: { en: 'Augmenting paths', vi: 'Các đường tăng luồng' }, items: paths.map((p, i) => ({ ...p, mark: (i === k ? 'active' : 'done') as Mark })) },
	];
	const subs = () => {
		for (let v = 0; v < n; v += 1) c.sub[v] = `${tag(v)}π=${pot[v]}`;
	};
	subs();
	refresh();
	yield c.step('start', { line: L.relax, args: { t: name(t) }, vars: { flow: 0, cost: 0 }, panels: panels() });

	let flow = 0;
	let cost = 0;
	let round = 0;
	while (flow < need) {
		dist = Array(n).fill(Infinity);
		const pv: number[] = Array(n).fill(-1);
		const pe: number[] = Array(n).fill(-1);
		// std::priority_queue<pair<long long,int>, ..., greater<>>: always pops the smallest (d, v)
		const pq: [number, number][] = [[0, s]];
		dist[s] = 0;
		while (pq.length) {
			let bi = 0;
			for (let i = 1; i < pq.length; i += 1) if (pq[i][0] < pq[bi][0] || (pq[i][0] === pq[bi][0] && pq[i][1] < pq[bi][1])) bi = i;
			const [cd, u] = pq.splice(bi, 1)[0];
			if (cd !== dist[u]) continue;
			adj[u].forEach((e, i) => {
				if (e.cap === 0) return;
				const nd = cd + e.cost + pot[u] - pot[e.to];
				if (nd < dist[e.to]) {
					dist[e.to] = nd;
					pv[e.to] = u;
					pe[e.to] = i;
					pq.push([nd, e.to]);
				}
			});
		}
		result.dists.push([...dist]);
		if (!Number.isFinite(dist[t])) break;
		round += 1;
		// the path before the potential update, for the message
		const nodes: number[] = [];
		for (let v = t; v !== s; v = pv[v]) nodes.push(v);
		nodes.push(s);
		nodes.reverse();
		const real = dist[t] - pot[s] + pot[t];
		for (let v = 0; v < n; v += 1) c.sub[v] = `${tag(v)}d=${fmt(dist[v])}`;
		const reached: Record<number, Mark> = {};
		for (let v = 0; v < n; v += 1) if (Number.isFinite(dist[v])) reached[v] = 'candidate';
		yield c.step('dijkstra', { line: L.stop, args: { k: round, dt: dist[t], real }, vars: { flow, cost }, nodeMarks: reached, panels: panels() });

		for (let i = 0; i < n; i += 1) if (Number.isFinite(dist[i])) pot[i] += dist[i];
		let add = need - flow;
		for (let v = t; v !== s; v = pv[v]) add = Math.min(add, adj[pv[v]][pe[v]].cap);
		let pc = 0;
		const em: Record<number, Mark> = {};
		let rev = '';
		let fwdName = '';
		for (let v = t; v !== s; v = pv[v]) {
			const e = adj[pv[v]][pe[v]];
			e.cap -= add;
			adj[e.to][e.rev].cap += add;
			cost += add * e.cost;
			pc += e.cost;
			const id = e.id >= 0 ? e.id : adj[e.to][e.rev].id;
			em[id] = e.id >= 0 ? 'active' : 'bad';
			if (e.id < 0) {
				rev = `${name(pv[v])}→${name(v)}`;
				fwdName = `${name(v)}→${name(pv[v])}`;
			}
		}
		flow += add;
		refresh();
		subs();
		const text = nodes.map(name).join('→');
		paths.push({ text, sub: `+${add} $${pc}` });
		result.potentials.push([...pot]);
		const nm: Record<number, Mark> = {};
		for (const v of nodes) nm[v] = 'active';
		yield c.step(rev ? 'pushRev' : 'push', {
			line: L.push,
			args: { add, path: text, pc, flow, cost, rev, fwd: fwdName },
			vars: { flow, cost },
			nodeMarks: nm,
			edgeMarks: em,
			panels: panels(paths.length - 1),
		});
	}
	subs();
	result.flow = flow;
	result.cost = cost;
	result.paths = paths.map((p) => `${p.text} ${p.sub}`);
	result.flows = g.edges.map((_, id) => flowOf(id));
	yield c.step('done', { line: L.ret, args: { flow, cost }, vars: { flow, cost }, panels: panels(), result: { ...result } });
}

export const mcfDef: GraphAlgoDef = {
	key: 'mcf',
	code: mcfCode,
	messages: mcfMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [0, 20],
	example: mcfExample,
	positions: mcfPositions,
	check: (g) => (g.n < 2 ? { en: 'Need at least 2 vertices: s = 1 and t = n.', vi: 'Cần ít nhất 2 đỉnh: s = 1 và t = n.' } : null),
	random: (rand) => {
		const n = 4 + Math.floor(rand() * 3);
		const r = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
		const seen = new Set<string>();
		const edges: { u: number; v: number; w: number }[] = [];
		const add = (u: number, v: number) => {
			if (u === v || seen.has(`${u}-${v}`) || seen.has(`${v}-${u}`)) return;
			seen.add(`${u}-${v}`);
			edges.push({ u, v, w: r(0, 9) });
		};
		for (let v = 1; v < n; v += 1) add(r(0, v - 1), v);
		const extra = r(3, 6);
		for (let k = 0; k < extra; k += 1) add(r(0, n - 2), r(1, n - 1));
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'candidate', label: { en: 'reached by Dijkstra', vi: 'Dijkstra tới được' } },
		{ mark: 'active', label: { en: 'cheapest augmenting path', vi: 'đường tăng luồng rẻ nhất' } },
		{ mark: 'bad', label: { en: 'flow cancelled (reverse arc, cost −c)', vi: 'luồng bị hủy (cung ngược, chi phí −c)' } },
		{ mark: 'done', label: { en: 'edge carrying flow', vi: 'cạnh có luồng' } },
	],
	run: (g) => mcfSteps(g),
};

/** Step indices of the worked example (mcf.test.ts checks the order). */
export function mcfFrames() {
	const st = [...mcfSteps(mcfExample)];
	const at = (msg: string, k = 0) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { start: at('start'), dij1: at('dijkstra', 0), push1: at('push', 0), dij2: at('dijkstra', 1), push2: at('pushRev', 0), done: at('done') };
}

/* ------------------------------------------------------------------ counterexample: reverse arcs with +c */

export const wrongMessages = {
	en: {
		...mcfMessages.en,
		pushRev: 'Bug: the reverse arc {rev} was built with cost +cost, so the path {path} is charged {pc} instead of 5. Total: flow {flow}, cost {cost}.',
		done: 'Flow {flow}, reported cost {cost}. The edges carrying flow are exactly the optimal ones (1→2→4 and 1→3→4, real cost 8): undoing a unit must refund its cost, not charge it again.',
	},
	vi: {
		...mcfMessages.vi,
		pushRev: 'Lỗi: cung ngược {rev} được tạo với chi phí +cost, nên đường {path} bị tính {pc} thay vì 5. Tổng: luồng {flow}, chi phí {cost}.',
		done: 'Luồng {flow}, chi phí in ra {cost}. Các cạnh có luồng chính là phương án tối ưu (1→2→4 và 1→3→4, chi phí thật 8): hủy một đơn vị phải hoàn lại chi phí, không phải tính thêm lần nữa.',
	},
};

export const wrongReverseDef: GraphAlgoDef = {
	...mcfDef,
	key: 'mcfwrong',
	messages: wrongMessages,
	run: (g) => mcfSteps(g, Number.POSITIVE_INFINITY, () => 1, true),
};

export function wrongFrames() {
	const st = [...mcfSteps(mcfExample, Number.POSITIVE_INFINITY, () => 1, true)];
	const r = st[st.length - 1].state.result as unknown as McfResult;
	return { push2: st.findIndex((s) => s.msg === 'pushRev'), done: st.length - 1, cost: r.cost, flows: r.flows };
}

/* ------------------------------------------------------------------ overview: the residual graph after round 1 */

export const residualMessages = {
	en: {
		res: 'Residual graph after one unit went along 1→2→3→4 (cost 3). Solid: arcs with capacity left, label = cost. Dashed: reverse arcs of the used edges, cost −c (sending a unit back refunds its cost). The next cheapest path 1→3→2→4 costs 3 − 1 + 3 = 5 and uses the reverse arc 3→2.',
	},
	vi: {
		res: 'Đồ thị thặng dư sau khi một đơn vị đi theo 1→2→3→4 (chi phí 3). Nét liền: cung còn sức chứa, nhãn = chi phí. Nét đứt: cung ngược của các cạnh đã dùng, chi phí −c (đẩy trả một đơn vị thì được hoàn chi phí). Đường rẻ nhất tiếp theo 1→3→2→4 tốn 3 − 1 + 3 = 5 và dùng cung ngược 3→2.',
	},
};

/** Residual arcs with capacity left after round 1 (0-based), and which of them are reverse arcs. */
export function residualAfterRound1() {
	const edges = [
		{ u: 0, v: 2, w: 3 }, // 1→3 unused
		{ u: 1, v: 3, w: 3 }, // 2→4 unused
		{ u: 1, v: 0, w: -1 }, // reverse of 1→2
		{ u: 2, v: 1, w: -1 }, // reverse of 2→3
		{ u: 3, v: 2, w: -1 }, // reverse of 3→4
	];
	return { input: { n: 4, directed: true, weighted: true, edges } as GraphInput, reverse: [false, false, true, true, true] };
}

const residualPath = ['1-3', '3-2', '2-4'];

export const residualFigureDef: GraphAlgoDef = {
	key: 'mcfres',
	code: '',
	messages: residualMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-20, 20],
	example: residualAfterRound1().input,
	positions: mcfPositions,
	legend: [
		{ mark: 'active', label: { en: 'next cheapest path', vi: 'đường rẻ nhất tiếp theo' } },
		{ mark: 'bad', label: { en: 'reverse arc on the path (cost −1)', vi: 'cung ngược trên đường (chi phí −1)' } },
	],
	*run(g) {
		const { reverse } = residualAfterRound1();
		const c = new Canvas(g);
		g.edges.forEach((e, i) => {
			c.edgeLabel[i] = `$${e.w}`;
			if (residualPath.includes(`${e.u + 1}-${e.v + 1}`)) c.edgeMark[i] = reverse[i] ? 'bad' : 'active';
		});
		for (const v of [0, 2, 1, 3]) c.mark[v] = 'active';
		c.sub[0] = 's';
		c.sub[3] = 't';
		const st = c.step('res', { result: { edges: g.edges.map((e) => `${e.u + 1}->${e.v + 1}:${e.w}`) } });
		st.state.edges.forEach((e, i) => (e.dashed = reverse[i] ?? false));
		yield st;
	},
};
