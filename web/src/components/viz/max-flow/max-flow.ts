import type { Messages, Step } from '../kit/types';

export interface FlowEdge {
	u: number;
	v: number;
	cap: number;
}

export interface Network {
	names: string[];
	s: number;
	t: number;
	edges: FlowEdge[];
}

export type Phase = 'start' | 'bfs' | 'dfs' | 'cut';

export interface FlowState {
	phase: Phase;
	/** Flow on every original edge. */
	flow: number[];
	/** BFS level per vertex (-1 = not reached). */
	level: number[];
	/** BFS queue (front first). */
	queue: number[];
	/** Vertex being processed (-1 = none). */
	cur: number;
	/** Current DFS path: vertices from s, and the residual arcs between them. */
	pathNodes: number[];
	pathArcs: { edge: number; forward: boolean }[];
	/** Original edges with an arc still usable in the current level graph (DFS phase only). */
	usable: boolean[];
	/** Original edges whose arc was just used to label a vertex (BFS) or is the path bottleneck (DFS). */
	hot: number[];
	total: number;
	/** Min cut (last step only): side S per vertex and the cut edges. */
	sideS: boolean[] | null;
	cutEdges: boolean[] | null;
	/** Augmenting paths pushed so far. */
	log: { phase: number; path: string; pushed: number }[];
}

/** Article example (topics/graphs/flow): the second augmenting path has to reroute. */
export const EXAMPLE = 's-a:1, s-b:1, a-c:1, b-c:1, c-t:1, a-t:1';
/** The network in the template's main() (the article's worked example): 1 = s, 2..5 = a..d, 6 = t. */
export const TEMPLATE_EXAMPLE = 's-a:2, s-d:3, a-c:2, a-b:1, b-t:3, c-t:2, d-c:1';

export const MAX_NODES = 8;
export const MAX_EDGES = 14;

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** The part of the template shown in the code panel: bfs(), dfs() and max_flow() of struct Dinic. */
export function extractCode(template: string): string {
	const start = template.indexOf('    bool bfs(');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template
		.slice(start, end)
		.split('\n')
		.map((l) => (l.startsWith('    ') ? l.slice(4) : l))
		.join('\n');
}

/** Parses "s-a:3, a-t:2" (directed edges with capacities). Needs vertices named s and t. */
export function parseNetwork(text: string): Network | null {
	const parts = text.split(/[\s,;]+/).filter(Boolean);
	if (parts.length === 0 || parts.length > MAX_EDGES) return null;
	const names: string[] = [];
	const id = (name: string) => {
		let k = names.indexOf(name);
		if (k < 0) {
			names.push(name);
			k = names.length - 1;
		}
		return k;
	};
	const raw: [string, string, number][] = [];
	const seen = new Set<string>();
	for (const p of parts) {
		const m = p.match(/^([A-Za-z0-9]{1,3})(?:->|-|>)([A-Za-z0-9]{1,3}):(\d{1,2})$/);
		if (!m) return null;
		const cap = Number(m[3]);
		if (m[1] === m[2] || cap < 1 || seen.has(`${m[1]}>${m[2]}`)) return null;
		seen.add(`${m[1]}>${m[2]}`);
		raw.push([m[1], m[2], cap]);
	}
	id('s');
	for (const [a, b] of raw) {
		if (a !== 't') id(a);
		if (b !== 't') id(b);
	}
	id('t');
	if (names.length > MAX_NODES) return null;
	if (!raw.some(([a]) => a === 's') || !raw.some(([, b]) => b === 't')) return null;
	return { names, s: 0, t: names.length - 1, edges: raw.map(([a, b, cap]) => ({ u: id(a), v: id(b), cap })) };
}

export function formatNetwork(net: Network): string {
	return net.edges.map((e) => `${net.names[e.u]}-${net.names[e.v]}:${e.cap}`).join(', ');
}

/** A random layered network s -> layer 1 -> layer 2 -> t, with a few extra edges. */
export function randomNetwork(rand: () => number = Math.random): string {
	const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
	const cap = () => 1 + Math.floor(rand() * 8);
	const mids = ['a', 'b', 'c', 'd', 'e'].slice(0, 3 + Math.floor(rand() * 3));
	const cut = Math.max(1, Math.min(mids.length - 1, Math.round(mids.length / 2)));
	const l1 = mids.slice(0, cut);
	const l2 = mids.slice(cut);
	const edges = new Map<string, number>();
	const add = (a: string, b: string) => {
		if (a !== b && !edges.has(`${a}-${b}`) && !edges.has(`${b}-${a}`)) edges.set(`${a}-${b}`, cap());
	};
	for (const a of l1) add('s', a);
	for (const b of l2) add(b, 't');
	for (const b of l2) add(pick(l1), b);
	for (const a of l1) add(a, pick(l2));
	const extra = Math.floor(rand() * 3);
	for (let k = 0; k < extra; k++) {
		const r = rand();
		if (r < 0.4) add(pick(l1), pick(l1));
		else if (r < 0.7) add(pick(l2), pick(l2));
		else add(pick(l1), 't');
	}
	return [...edges].map(([k, c]) => `${k}:${c}`).join(', ');
}

/** Max flow by plain Edmonds-Karp on a capacity matrix, used by the tests as a brute-force check. */
export function referenceMaxFlow(net: Network): number {
	const n = net.names.length;
	const cap = Array.from({ length: n }, () => Array<number>(n).fill(0));
	for (const e of net.edges) cap[e.u][e.v] += e.cap;
	let flow = 0;
	for (;;) {
		const prev = Array<number>(n).fill(-1);
		prev[net.s] = net.s;
		const q = [net.s];
		while (q.length && prev[net.t] < 0) {
			const u = q.shift()!;
			for (let v = 0; v < n; v++) if (prev[v] < 0 && cap[u][v] > 0) (prev[v] = u), q.push(v);
		}
		if (prev[net.t] < 0) return flow;
		let add = Infinity;
		for (let v = net.t; v !== net.s; v = prev[v]) add = Math.min(add, cap[prev[v]][v]);
		for (let v = net.t; v !== net.s; v = prev[v]) (cap[prev[v]][v] -= add), (cap[v][prev[v]] += add);
		flow += add;
	}
}

interface Arc {
	to: number;
	rev: number;
	cap: number;
	edge: number;
	forward: boolean;
}

export function* dinic(net: Network, code: string): Generator<Step<FlowState>> {
	const { names, s, t } = net;
	const n = names.length;
	const N = (v: number) => names[v];
	const lines = {
		bfsStart: lineOf(code, 'level[s] = 0'),
		bfsLabel: lineOf(code, 'level[e.to] = level[u] + 1'),
		bfsPop: lineOf(code, 'q.pop()'),
		bfsRet: lineOf(code, 'return level[t] != -1'),
		dfsBase: lineOf(code, 'if (u == t || pushed == 0) return pushed'),
		dfsRec: lineOf(code, 'long long tr = dfs('),
		dfsDead: lineOf(code, 'if (tr == 0) continue'),
		dfsPush: lineOf(code, 'e.cap -= tr'),
		dfsFail: lineOf(code, 'return 0;'),
		loop: lineOf(code, 'while (bfs(s, t))'),
		ret: lineOf(code, 'return flow;'),
	};

	const g: Arc[][] = Array.from({ length: n }, () => []);
	net.edges.forEach((e, id) => {
		g[e.u].push({ to: e.v, rev: g[e.v].length, cap: e.cap, edge: id, forward: true });
		g[e.v].push({ to: e.u, rev: g[e.u].length - 1, cap: 0, edge: id, forward: false });
	});
	const flowOf = () => net.edges.map((e, id) => e.cap - g[e.u].find((a) => a.edge === id && a.forward)!.cap);

	const level = Array<number>(n).fill(-1);
	const ptr = Array<number>(n).fill(0);
	let queue: number[] = [];
	let pathNodes: number[] = [];
	let pathArcs: { edge: number; forward: boolean }[] = [];
	let total = 0;
	let phaseNo = 0;
	const log: FlowState['log'] = [];

	const usable = () => {
		const out = Array<boolean>(net.edges.length).fill(false);
		for (let u = 0; u < n; u++)
			g[u].forEach((a, k) => {
				if (k >= ptr[u] && a.cap > 0 && level[u] >= 0 && level[a.to] === level[u] + 1) out[a.edge] = true;
			});
		return out;
	};
	const snap = (phase: Phase, extra: Partial<FlowState> = {}): FlowState => ({
		phase,
		flow: flowOf(),
		level: [...level],
		queue: [...queue],
		cur: -1,
		pathNodes: [...pathNodes],
		pathArcs: pathArcs.map((a) => ({ ...a })),
		usable: phase === 'dfs' ? usable() : Array<boolean>(net.edges.length).fill(true),
		hot: [],
		total,
		sideS: null,
		cutEdges: null,
		log: log.map((x) => ({ ...x })),
		...extra,
	});
	const pathText = () => pathNodes.map(N).join('→');

	yield { state: snap('start'), msg: 'start', args: { n, m: net.edges.length, s: N(s), t: N(t) } };

	function* bfs(): Generator<Step<FlowState>, boolean> {
		phaseNo += 1;
		level.fill(-1);
		level[s] = 0;
		queue = [s];
		yield { state: snap('bfs', { cur: s }), line: lines.bfsStart, msg: 'bfsStart', vars: { phase: phaseNo, total }, args: { s: N(s) } };
		while (queue.length) {
			const u = queue.shift()!;
			const found: string[] = [];
			const hot: number[] = [];
			for (const a of g[u]) {
				if (a.cap > 0 && level[a.to] === -1) {
					level[a.to] = level[u] + 1;
					queue.push(a.to);
					found.push(N(a.to));
					hot.push(a.edge);
				}
			}
			yield {
				state: snap('bfs', { cur: u, hot }),
				line: found.length ? lines.bfsLabel : lines.bfsPop,
				msg: found.length ? 'bfsPop' : 'bfsPopNone',
				vars: { u: N(u), [`level[${N(u)}]`]: level[u], queue: queue.map(N).join(' ') || '∅' },
				args: { found: found.join(', '), next: level[u] + 1 },
			};
		}
		const ok = level[t] !== -1;
		yield {
			state: snap(ok ? 'dfs' : 'bfs'),
			line: lines.bfsRet,
			msg: ok ? 'bfsOk' : 'bfsFail',
			vars: { [`level[${N(t)}]`]: ok ? level[t] : -1, total },
			args: { t: N(t), len: level[t] },
		};
		return ok;
	}

	function* dfs(u: number, pushed: number): Generator<Step<FlowState>, number> {
		if (u === t) {
			const bottleneck = pathArcs.filter((pa, k) => {
				const from = pathNodes[k];
				const arc = g[from].find((a) => a.edge === pa.edge && a.forward === pa.forward)!;
				return arc.cap === pushed;
			});
			yield {
				state: snap('dfs', { cur: t, hot: bottleneck.map((b) => b.edge) }),
				line: lines.dfsBase,
				msg: 'reach',
				vars: { path: pathText(), bottleneck: pushed },
				args: { t: N(t), edges: bottleneck.map((b) => `${N(net.edges[b.edge].u)}→${N(net.edges[b.edge].v)}`).join(', ') },
			};
			return pushed;
		}
		for (; ptr[u] < g[u].length; ptr[u]++) {
			const a = g[u][ptr[u]];
			if (a.cap === 0 || level[a.to] !== level[u] + 1) continue;
			const send = Math.min(pushed, a.cap);
			pathNodes.push(a.to);
			pathArcs.push({ edge: a.edge, forward: a.forward });
			yield {
				state: snap('dfs', { cur: a.to }),
				line: lines.dfsRec,
				msg: a.forward ? 'advance' : 'advanceRev',
				vars: { u: N(u), v: N(a.to), residual: a.cap, pushed: send },
				args: { path: pathText(), lu: level[u], lv: level[a.to] },
			};
			const tr = yield* dfs(a.to, send);
			if (tr === 0) {
				pathNodes.pop();
				pathArcs.pop();
				yield {
					state: snap('dfs', { cur: u }),
					line: lines.dfsDead,
					msg: 'dead',
					vars: { u: N(u), v: N(a.to), [`ptr[${N(u)}]`]: ptr[u] + 1 },
				};
				continue;
			}
			a.cap -= tr;
			g[a.to][a.rev].cap += tr;
			return tr;
		}
		return 0;
	}

	while (yield* bfs()) {
		ptr.fill(0);
		for (;;) {
			pathNodes = [s];
			pathArcs = [];
			const pushed = yield* dfs(s, Infinity);
			if (pushed === 0) {
				pathNodes = [];
				yield { state: snap('dfs'), line: lines.dfsFail, msg: 'blocked', vars: { phase: phaseNo, total } };
				break;
			}
			const arcs = [...pathArcs];
			const path = pathText();
			total += pushed;
			log.push({ phase: phaseNo, path, pushed });
			const rerouted = arcs.filter((a) => !a.forward).map((a) => `${N(net.edges[a.edge].u)}→${N(net.edges[a.edge].v)}`);
			yield {
				state: snap('dfs', { hot: arcs.filter((pa) => {
					const e = net.edges[pa.edge];
					const f = flowOf()[pa.edge];
					return pa.forward ? f === e.cap : f === 0;
				}).map((pa) => pa.edge) }),
				line: lines.dfsPush,
				msg: rerouted.length ? 'augmentRev' : 'augment',
				vars: { pushed, total },
				args: { path, rerouted: rerouted.join(', ') },
			};
		}
	}

	const sideS = level.map((l) => l !== -1);
	const cutEdges = net.edges.map((e) => sideS[e.u] && !sideS[e.v]);
	const cutCap = net.edges.reduce((acc, e, id) => acc + (cutEdges[id] ? e.cap : 0), 0);
	pathNodes = [];
	pathArcs = [];
	yield {
		state: snap('cut', { sideS, cutEdges }),
		line: lines.ret,
		msg: 'cut',
		vars: { flow: total, cut: cutCap },
		args: { side: names.filter((_, v) => sideS[v]).join(', ') },
	};
}

export const messages: Messages = {
	en: {
		start: 'A network with {n} vertices and {m} edges; each edge shows flow/capacity. Dinic repeats two moves: BFS to build levels, then DFS to push flow along shortest paths from {s} to {t}.',
		bfsStart: 'New phase. BFS from {s} over residual edges (edges that can still carry more, or undo flow): level[{s}] = 0.',
		bfsPop: 'Take {u} from the queue. Its residual edges reach unlabelled {found}, so they get level {next}.',
		bfsPopNone: 'Take {u} from the queue. Every vertex it can still reach already has a level, nothing new.',
		bfsOk: '{t} got level {len}: a shortest residual path has {len} edges. In this phase only edges going exactly one level deeper are used; the rest are faded.',
		bfsFail: 'BFS cannot reach {t} any more: no residual path is left, so the flow is maximum.',
		advance: 'Go {u}→{v} (level {lu} → {lv}). It can take {residual} more; this path can carry {pushed} so far. Path: {path}.',
		advanceRev: 'Go {u}→{v} backwards along a used edge (level {lu} → {lv}): this cancels up to {residual} unit(s) of flow on {v}→{u} so it can be rerouted. Path: {path}.',
		dead: '{v} is a dead end: it cannot reach the sink in the level graph. ptr[{u}] moves past {u}→{v}, so this phase never tries it again.',
		reach: 'Reached {t}: augmenting path {path}. The bottleneck is {bottleneck}, set by {edges} (red).',
		augment: 'Push {pushed} along {path}: each forward edge gains {pushed}. The red edges are now full. Total flow = {total}.',
		augmentRev: 'Push {pushed} along {path}. On {rerouted} the flow goes down instead: the old flow is rerouted. Total flow = {total}.',
		blocked: 'No more path from s in this level graph: the blocking flow of phase {phase} is done. Rebuild the levels with a new BFS.',
		cut: 'Maximum flow = {flow}. The vertices BFS still reaches ({side}) form side S of a minimum cut; the red edges leave S, are all full, and their capacities sum to {cut}. Green edges carry the flow.',
	},
	vi: {
		start: 'Mạng có {n} đỉnh và {m} cạnh; mỗi cạnh ghi luồng/sức chứa. Dinic lặp lại hai việc: BFS để chia mức, rồi DFS đẩy luồng theo các đường ngắn nhất từ {s} đến {t}.',
		bfsStart: 'Pha mới. BFS từ {s} trên các cạnh thặng dư (cạnh còn chở thêm được, hoặc có thể hoàn luồng): level[{s}] = 0.',
		bfsPop: 'Lấy {u} khỏi hàng đợi. Các cạnh thặng dư của nó đi tới {found} chưa có mức, nên các đỉnh này nhận mức {next}.',
		bfsPopNone: 'Lấy {u} khỏi hàng đợi. Mọi đỉnh nó còn đi tới đều đã có mức, không có gì mới.',
		bfsOk: '{t} nhận mức {len}: đường thặng dư ngắn nhất có {len} cạnh. Trong pha này chỉ dùng các cạnh đi xuống đúng một mức; các cạnh khác bị làm mờ.',
		bfsFail: 'BFS không tới được {t} nữa: không còn đường tăng luồng, luồng đã cực đại.',
		advance: 'Đi {u}→{v} (mức {lu} → {lv}). Cạnh này còn chở thêm được {residual}; đường đi tới đây chở được {pushed}. Đường đi: {path}.',
		advanceRev: 'Đi {u}→{v} ngược chiều một cạnh đã có luồng (mức {lu} → {lv}): việc này hoàn lại tối đa {residual} đơn vị luồng trên {v}→{u} để chuyển hướng. Đường đi: {path}.',
		dead: '{v} là ngõ cụt: từ nó không tới được đích trong đồ thị phân mức. ptr[{u}] bỏ qua {u}→{v}, pha này không thử lại cạnh đó nữa.',
		reach: 'Tới {t}: đường tăng luồng {path}. Nút thắt cổ chai là {bottleneck}, do cạnh {edges} (màu đỏ) quyết định.',
		augment: 'Đẩy {pushed} theo {path}: mỗi cạnh xuôi tăng thêm {pushed}. Các cạnh đỏ giờ đã đầy. Tổng luồng = {total}.',
		augmentRev: 'Đẩy {pushed} theo {path}. Trên {rerouted} luồng lại giảm: luồng cũ được chuyển sang đường khác. Tổng luồng = {total}.',
		blocked: 'Trong đồ thị phân mức này không còn đường nào từ s: luồng chặn của pha {phase} đã xong. Chia mức lại bằng một lần BFS mới.',
		cut: 'Luồng cực đại = {flow}. Các đỉnh BFS còn tới được ({side}) tạo thành phía S của lát cắt hẹp nhất (min cut); các cạnh đỏ đi ra khỏi S, đều đã đầy, và tổng sức chứa của chúng là {cut}. Cạnh xanh lá là cạnh đang có luồng.',
	},
};
