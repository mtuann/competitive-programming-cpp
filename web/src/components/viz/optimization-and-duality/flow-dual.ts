/**
 * Max flow and its LP dual on the graph-algo engine (Optimization And Duality page).
 * The flow part is Dinic exactly as templates/graphs/dinic.cpp runs it (adjacency lists in add_edge order, a
 * reverse arc after every forward arc, BFS levels, DFS with the `ptr` iterators; one step per augmenting path).
 * Then the dual solution is read from the residual BFS of `min_cut_side`: z_v = 1 on the source side S, 0
 * elsewhere; d_e = 1 on the edges leaving S. The steps check dual feasibility, complementary slackness and
 * equal values. Vertices 0..n-1 as in the template (`base: 0`): s = 0, t = n - 1. Edge labels show flow/capacity.
 */
import template from '../../../../../templates/graphs/dinic.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

/** Code panel: max_flow and min_cut_side of the template. */
export const flowDualCode = extractBlock(template, 'long long max_flow(int s, int t) {', '};');
export const flowDualLines = lineTable(flowDualCode, {
	flow: 'flow += pushed;',
	done: 'return flow;',
	side: 'vector<bool> min_cut_side(int s) {',
	bfs: 'if (e.cap > 0 && !side[e.to])',
});
const L = flowDualLines;

/**
 * The worked example: s = 0, a = 1, b = 2, c = 3, t = 4. The minimum cut {s, a} | {b, c, t} is unique (capacity 5);
 * the edge c -> a goes from T back to S and must carry no flow; s -> a, b -> c and c -> t keep some slack.
 */
export const NET: GraphInput = {
	n: 5,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 4 },
		{ u: 0, v: 2, w: 2 },
		{ u: 1, v: 2, w: 2 },
		{ u: 1, v: 4, w: 1 },
		{ u: 2, v: 3, w: 5 },
		{ u: 3, v: 4, w: 5 },
		{ u: 3, v: 1, w: 1 },
	],
};
export const NET_POSITIONS = [
	{ x: 0, y: 0.5 },
	{ x: 0.35, y: 0.08 },
	{ x: 0.35, y: 0.92 },
	{ x: 0.7, y: 0.92 },
	{ x: 1, y: 0.5 },
];

export const flowDualMessages = {
	en: {
		start: 'The network: s = 0, t = {t}. Primal LP: one variable f_e per edge ({m} variables), a capacity row f_e ≤ c_e per edge and a conservation row (flow in = flow out) per inner vertex ({k} rows). Maximize the flow out of s. Labels show flow/capacity.',
		push: 'Augmenting path {path}: push {b}. Flow value = {flow}.',
		maxflow: 'No augmenting path is left. The flow {flow} is primal feasible: no edge is over capacity and every inner vertex has flow in = flow out.',
		dual: 'A dual solution from the residual BFS: z_v = 1 on S = {S} (reachable from s), z_v = 0 on the rest; d_e = 1 on the red edges, which leave S, and d_e = 0 elsewhere. Dual value Σ c_e d_e = {cut}.',
		feasible: 'Dual feasibility: z_s − z_t = 1, and each edge u → v needs d_e ≥ z_u − z_v. Only an edge from S to T has z_u − z_v = 1, and exactly those have d_e = 1. The table checks all {m} edges (slack = d_e − z_u + z_v ≥ 0).',
		slackBack: 'Complementary slackness: d_e > 0 forces f_e = c_e, and the red edges are full. A dual row with slack forces f_e = 0: the edge {back} goes from T back into S and carries 0.',
		slackNone: 'Complementary slackness: d_e > 0 forces f_e = c_e, and the red edges are full. A dual row with slack would force f_e = 0; here no edge goes from T back into S.',
		equal: 'Primal value {flow} = dual value {cut}. By weak duality no flow exceeds {cut} and no cut is below {flow}: both are optimal.',
	},
	vi: {
		start: 'Mạng: s = 0, t = {t}. Bài toán gốc (primal): mỗi cạnh một biến f_e ({m} biến), mỗi cạnh một ràng buộc sức chứa f_e ≤ c_e và mỗi đỉnh trong một ràng buộc bảo toàn (luồng vào = luồng ra) ({k} hàng). Cực đại luồng ra khỏi s. Nhãn ghi luồng/sức chứa.',
		push: 'Đường tăng luồng {path}: đẩy {b}. Giá trị luồng = {flow}.',
		maxflow: 'Không còn đường tăng luồng. Luồng {flow} khả thi cho bài toán gốc: không cạnh nào vượt sức chứa và mỗi đỉnh trong có luồng vào = luồng ra.',
		dual: 'Một nghiệm đối ngẫu lấy từ BFS thặng dư: z_v = 1 trên S = {S} (tới được từ s), z_v = 0 ở phần còn lại; d_e = 1 trên các cạnh đỏ, đi ra khỏi S, và d_e = 0 ở các cạnh khác. Giá trị đối ngẫu Σ c_e d_e = {cut}.',
		feasible: 'Tính khả thi đối ngẫu: z_s − z_t = 1, và mỗi cạnh u → v cần d_e ≥ z_u − z_v. Chỉ cạnh từ S sang T có z_u − z_v = 1, và đúng các cạnh đó có d_e = 1. Bảng kiểm tra cả {m} cạnh (độ dư = d_e − z_u + z_v ≥ 0).',
		slackBack: 'Độ lệch bù: d_e > 0 buộc f_e = c_e, và các cạnh đỏ đều đầy. Một hàng đối ngẫu còn dư buộc f_e = 0: cạnh {back} đi từ T ngược về S và mang luồng 0.',
		slackNone: 'Độ lệch bù: d_e > 0 buộc f_e = c_e, và các cạnh đỏ đều đầy. Một hàng đối ngẫu còn dư sẽ buộc f_e = 0; ở đây không có cạnh nào đi từ T ngược về S.',
		equal: 'Giá trị gốc {flow} = giá trị đối ngẫu {cut}. Theo đối ngẫu yếu, không luồng nào vượt {cut} và không lát cắt nào nhỏ hơn {flow}: cả hai đều tối ưu.',
	},
};

interface Arc {
	to: number;
	rev: number;
	cap: number;
	/** input edge index for a forward arc, -1 for a reverse arc */
	id: number;
}

export interface FlowDualResult {
	flow: number;
	cut: number;
	side: boolean[];
	f: number[];
	d: number[];
	z: number[];
	cutEdges: number[];
	backEdges: number[];
	paths: string[];
}

export function* flowDualSteps(g: GraphInput): Generator<GAStep> {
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
	const c = new Canvas(g);
	const name = (v: number) => (v === s ? 's' : v === t ? 't' : String(v));
	const refresh = () =>
		g.edges.forEach((e, id) => {
			const f = flowOf(id);
			c.edgeLabel[id] = `${f}/${e.w}`;
			c.edgeMark[id] = f === 0 ? undefined : f === e.w ? 'muted' : 'visited';
		});
	const paths: string[] = [];
	const pathPanel = (k = -1): Panel => ({
		kind: 'chips',
		title: { en: 'Augmenting paths', vi: 'Các đường tăng luồng' },
		items: paths.map((p, i) => ({ text: p.split(' ')[0], sub: p.split(' ')[1], mark: (i === k ? 'active' : 'done') as Mark })),
	});
	for (let v = 0; v < n; v += 1) c.sub[v] = v === s ? 's' : v === t ? 't' : undefined;
	refresh();
	yield c.step('start', { line: 1, args: { t, m: g.edges.length, k: Math.max(0, n - 2) }, panels: [] });

	const level: number[] = Array(n).fill(-1);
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
	let flow = 0;
	if (s !== t)
		while (bfs()) {
			ptr.fill(0);
			for (;;) {
				const path: Arc[] = [];
				const pushed = dfs(s, Number.MAX_SAFE_INTEGER, path);
				if (pushed === 0) break;
				flow += pushed;
				refresh();
				const nodes = [s, ...path.map((a) => a.to)];
				const text = nodes.map(name).join('→');
				paths.push(`${text} +${pushed}`);
				const em: Record<number, Mark> = {};
				for (const a of path) em[a.id >= 0 ? a.id : adj[a.to][a.rev].id] = 'active';
				const nm: Record<number, Mark> = {};
				for (const v of nodes) nm[v] = 'active';
				yield c.step('push', { line: L.flow, args: { path: text, b: pushed, flow }, vars: { flow }, nodeMarks: nm, edgeMarks: em, panels: [pathPanel(paths.length - 1)] });
			}
		}
	yield c.step('maxflow', { line: L.done, args: { flow }, vars: { flow }, panels: [pathPanel()] });

	// min_cut_side: residual BFS from s gives the dual solution
	const side: boolean[] = Array(n).fill(false);
	side[s] = true;
	const q = [s];
	for (let h = 0; h < q.length; h += 1) for (const a of adj[q[h]]) if (a.cap > 0 && !side[a.to]) (side[a.to] = true), q.push(a.to);
	const z = side.map((b) => (b ? 1 : 0));
	const d = g.edges.map((e) => (side[e.u] && !side[e.v] ? 1 : 0));
	const f = g.edges.map((_, id) => flowOf(id));
	const cutEdges = d.map((x, id) => (x ? id : -1)).filter((id) => id >= 0);
	const backEdges = g.edges.map((e, id) => (!side[e.u] && side[e.v] ? id : -1)).filter((id) => id >= 0);
	const cut = cutEdges.reduce((acc, id) => acc + g.edges[id].w, 0);
	for (let v = 0; v < n; v += 1) {
		c.sub[v] = `${v === s ? 's ' : v === t ? 't ' : ''}z=${z[v]}`;
		c.mark[v] = side[v] ? 'done' : undefined;
	}
	for (const id of cutEdges) c.edgeMark[id] = 'bad';
	const S = [...Array(n).keys()].filter((v) => side[v]);
	const edgeName = (id: number) => `${name(g.edges[id].u)}→${name(g.edges[id].v)}`;
	const table = (focus: 'dual' | 'slack' | 'none'): Panel => {
		const marks: Record<string, Mark | undefined> = {};
		g.edges.forEach((e, id) => {
			const slack = d[id] - z[e.u] + z[e.v];
			if (focus === 'dual') marks[`${id},2`] = slack === 0 ? 'done' : 'visited';
			if (focus === 'slack') {
				if (d[id] > 0) marks[`${id},0`] = f[id] === e.w ? 'done' : 'bad';
				if (slack > 0) marks[`${id},0`] = f[id] === 0 ? 'done' : 'bad';
			}
		});
		return {
			kind: 'table',
			title: { en: 'edge: flow, dual price, dual slack', vi: 'cạnh: luồng, giá đối ngẫu, độ dư đối ngẫu' },
			rowHeaders: g.edges.map((_, id) => edgeName(id)),
			colHeaders: ['f/c', 'd', 'slack'],
			rows: g.edges.map((e, id) => [`${f[id]}/${e.w}`, d[id], d[id] - z[e.u] + z[e.v]]),
			marks,
		};
	};
	yield c.step('dual', { line: L.side, args: { S: `{${S.map(name).join(', ')}}`, cut }, vars: { flow, cut }, panels: [table('none')] });
	yield c.step('feasible', { line: L.bfs, args: { m: g.edges.length }, vars: { flow, cut }, panels: [table('dual')] });
	const em: Record<number, Mark> = {};
	for (const id of backEdges) em[id] = 'candidate';
	yield c.step(backEdges.length ? 'slackBack' : 'slackNone', {
		line: L.bfs,
		args: { back: backEdges.map(edgeName).join(', ') },
		vars: { flow, cut },
		edgeMarks: em,
		panels: [table('slack')],
	});
	const result: FlowDualResult = { flow, cut, side, f, d, z, cutEdges, backEdges, paths };
	yield c.step('equal', { line: L.side, args: { flow, cut }, vars: { flow, cut }, panels: [table('none')], result: result as unknown as Record<string, unknown> });
}

export const flowDualDef: GraphAlgoDef = {
	key: 'flowdual',
	code: flowDualCode,
	messages: flowDualMessages,
	directed: true,
	weighted: true,
	base: 0,
	weightRange: [1, 99],
	example: NET,
	positions: NET_POSITIONS,
	check: (g) => (g.n < 2 ? { en: 'Need at least 2 vertices: s = 0 and t = n − 1.', vi: 'Cần ít nhất 2 đỉnh: s = 0 và t = n − 1.' } : null),
	random: (rand) => {
		const n = 4 + Math.floor(rand() * 4);
		const r = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
		const seen = new Set<string>();
		const edges: { u: number; v: number; w: number }[] = [];
		const add = (u: number, v: number) => {
			if (u === v || v === 0 || u === n - 1 || seen.has(`${u}-${v}`)) return;
			seen.add(`${u}-${v}`);
			edges.push({ u, v, w: r(1, 9) });
		};
		for (let v = 1; v < n - 1; v += 1) (add(0, v), add(v, n - 1));
		for (let k = 0; k < n + 2 && edges.length < 18; k += 1) add(r(1, n - 2), r(1, n - 2));
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'active', label: { en: 'augmenting path', vi: 'đường tăng luồng' } },
		{ mark: 'visited', label: { en: 'edge with some flow', vi: 'cạnh có luồng' } },
		{ mark: 'muted', label: { en: 'full edge', vi: 'cạnh đã đầy' } },
		{ mark: 'done', label: { en: 'source side S (z = 1)', vi: 'phía nguồn S (z = 1)' } },
		{ mark: 'bad', label: { en: 'cut edge, d = 1', vi: 'cạnh bị cắt, d = 1' } },
		{ mark: 'candidate', label: { en: 'edge from T back to S: flow 0', vi: 'cạnh từ T về S: luồng 0' } },
	],
	run: flowDualSteps,
};

/** Step indices of the worked example, by what happens in them. */
export function flowDualFrames(g: GraphInput = NET) {
	const st = [...flowDualSteps(g)];
	const at = (msg: string, k = 0) => st.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { start: at('start'), maxflow: at('maxflow'), dual: at('dual'), feasible: at('feasible'), slack: Math.max(at('slackBack') ?? -1, at('slackNone') ?? -1), equal: at('equal'), total: st.length };
}
