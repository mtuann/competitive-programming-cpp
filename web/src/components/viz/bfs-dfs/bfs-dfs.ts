import type { Messages, Step } from '../kit/types';

/** Default example: the graph of the article's playground (A..H renamed to 0..7). */
export const EXAMPLE_EDGES: [number, number][] = [
	[0, 1],
	[0, 2],
	[1, 3],
	[1, 4],
	[2, 4],
	[2, 5],
	[4, 6],
	[5, 7],
];
/** Hand placement of the example (same picture as the article). */
export const EXAMPLE_POS: { x: number; y: number }[] = [
	{ x: 0.45, y: 0 },
	{ x: 0.1, y: 0.31 },
	{ x: 0.8, y: 0.31 },
	{ x: 0, y: 0.66 },
	{ x: 0.4, y: 0.66 },
	{ x: 0.9, y: 0.66 },
	{ x: 0.33, y: 1 },
	{ x: 1, y: 1 },
];
export const MAX_N = 10;
export const MAX_M = 16;

export type Mode = 'bfs' | 'dfs';

export interface TraversalState {
	mode: Mode;
	n: number;
	edges: [number, number][];
	/** BFS: dist[v] (-1 = not discovered). DFS: unused (all -1). */
	dist: number[];
	/** Tree edge that discovered each node (-1 = none). */
	parent: number[];
	/** BFS queue (front first) or DFS stack (top last). */
	frontier: number[];
	/** BFS: nodes already popped. DFS: visited nodes in visit order (= `order`). */
	processed: number[];
	/** Node being processed (-1 = none). */
	u: number;
	/** Neighbour being examined (-1 = none). */
	v: number;
	/** Neighbours pushed in this step (DFS). */
	pushed: number[];
	/** Outcome of the current check: 'found' (newly discovered), 'seen' (already known), 'skip' (stale stack entry). */
	outcome: 'found' | 'seen' | 'skip' | null;
}

export function lineOf(code: string, needle: string, after = 0): number {
	const lines = code.split('\n');
	for (let i = after; i < lines.length; i += 1) if (lines[i].includes(needle)) return i + 1;
	return 0;
}

/** The traversal part of the template's main(): from `int n =` up to (not including) the output, dedented. */
export function extractCore(template: string, endNeedle: string): string {
	const lines = template.split('\n');
	const start = lines.findIndex((l) => l.includes('int n = static_cast<int>(graph.size())'));
	const end = lines.findIndex((l, i) => i > start && l.includes(endNeedle));
	if (start < 0 || end < 0) return template;
	const body = lines.slice(start, end);
	while (body.length && body[body.length - 1].trim() === '') body.pop();
	return body.map((l) => l.replace(/^ {4}/, '')).join('\n');
}

/** Parses "0-1 0-2 1-3"; nodes are 0..max id. Null when invalid (self loops, duplicates, too big). */
export function parseEdges(text: string): [number, number][] | null {
	const tokens = text.split(/[\s,;]+/).filter(Boolean);
	if (tokens.length === 0 || tokens.length > MAX_M) return null;
	const seen = new Set<string>();
	const edges: [number, number][] = [];
	for (const t of tokens) {
		const m = /^(\d+)-(\d+)$/.exec(t);
		if (!m) return null;
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a === b || a >= MAX_N || b >= MAX_N) return null;
		const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
		if (seen.has(key)) return null;
		seen.add(key);
		edges.push([a, b]);
	}
	return edges;
}

export const formatEdges = (edges: [number, number][]) => edges.map(([a, b]) => `${a}-${b}`).join(', ');
export const nodeCount = (edges: [number, number][]) => 1 + Math.max(0, ...edges.flat());

/** Adjacency lists sorted ascending, so the order of neighbours is easy to predict. */
export function adjacency(n: number, edges: [number, number][]): number[][] {
	const g: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of edges) {
		g[a].push(b);
		g[b].push(a);
	}
	for (const list of g) list.sort((x, y) => x - y);
	return g;
}

/** Top-down layered placement by BFS layers from node 0 (unreached nodes go to a last row). */
export function layeredPositions(n: number, edges: [number, number][]): { x: number; y: number }[] {
	const g = adjacency(n, edges);
	const layer = Array<number>(n).fill(-1);
	layer[0] = 0;
	const q = [0];
	for (let h = 0; h < q.length; h += 1) for (const v of g[q[h]]) if (layer[v] < 0) ((layer[v] = layer[q[h]] + 1), q.push(v));
	const maxL = Math.max(...layer);
	for (let i = 0; i < n; i += 1) if (layer[i] < 0) layer[i] = maxL + 1;
	const depth = Math.max(...layer);
	const rows: number[][] = Array.from({ length: depth + 1 }, () => []);
	for (let i = 0; i < n; i += 1) rows[layer[i]].push(i);
	const pos = Array.from({ length: n }, () => ({ x: 0.5, y: 0.5 }));
	rows.forEach((row, k) =>
		row.forEach((id, j) => {
			pos[id] = { x: row.length === 1 ? 0.5 : j / (row.length - 1), y: depth === 0 ? 0.5 : k / depth };
		}),
	);
	return pos;
}

function base(mode: Mode, n: number, edges: [number, number][]): TraversalState {
	return {
		mode,
		n,
		edges,
		dist: Array(n).fill(-1),
		parent: Array(n).fill(-1),
		frontier: [],
		processed: [],
		u: -1,
		v: -1,
		pushed: [],
		outcome: null,
	};
}

export function* bfs(edges: [number, number][], source: number, code: string): Generator<Step<TraversalState>> {
	const n = nodeCount(edges);
	const g = adjacency(n, edges);
	const dist = Array<number>(n).fill(-1);
	const parent = Array<number>(n).fill(-1);
	const q: number[] = [];
	const processed: number[] = [];
	const L = {
		init: lineOf(code, 'q.push(source);'),
		pop: lineOf(code, 'int u = q.front();'),
		seen: lineOf(code, 'if (dist[v] != -1)'),
		found: lineOf(code, 'dist[v] = dist[u] + 1;'),
	};
	const snap = (u: number, v = -1, outcome: TraversalState['outcome'] = null): TraversalState => ({
		...base('bfs', n, edges),
		dist: [...dist],
		parent: [...parent],
		frontier: [...q],
		processed: [...processed],
		u,
		v,
		outcome,
	});

	dist[source] = 0;
	q.push(source);
	yield { state: snap(-1), line: L.init, msg: 'bfs.start', vars: { source, [`dist[${source}]`]: 0 } };
	while (q.length) {
		const u = q.shift()!;
		yield {
			state: snap(u),
			line: L.pop,
			msg: 'bfs.pop',
			vars: { u, [`dist[${u}]`]: dist[u], queue: q.join(' ') || '∅' },
			args: { d: dist[u], neighbours: g[u].join(', ') || '∅' },
		};
		for (const v of g[u]) {
			if (dist[v] !== -1) {
				yield {
					state: snap(u, v, 'seen'),
					line: L.seen,
					msg: 'bfs.seen',
					vars: { u, v, [`dist[${v}]`]: dist[v] },
					args: { dv: dist[v] },
				};
				continue;
			}
			dist[v] = dist[u] + 1;
			parent[v] = u;
			q.push(v);
			yield {
				state: snap(u, v, 'found'),
				line: L.found,
				msg: 'bfs.found',
				vars: { u, v, [`dist[${v}]`]: dist[v], [`parent[${v}]`]: u, queue: q.join(' ') },
				args: { dv: dist[v], du: dist[u] },
			};
		}
		processed.push(u);
	}
	const unreached = dist.filter((d) => d < 0).length;
	yield {
		state: snap(-1),
		msg: unreached ? 'bfs.doneUnreached' : 'bfs.done',
		vars: { source },
		args: { layers: Math.max(...dist) + 1, unreached },
	};
}

export function* dfs(edges: [number, number][], source: number, code: string): Generator<Step<TraversalState>> {
	const n = nodeCount(edges);
	const g = adjacency(n, edges);
	const visited = Array<boolean>(n).fill(false);
	const parent = Array<number>(n).fill(-1);
	const order: number[] = [];
	/** Stack entries remember who pushed them, to draw the DFS tree (not needed by the template itself). */
	const st: { v: number; from: number }[] = [];
	const L = {
		init: lineOf(code, 'st.push(0);'),
		pop: lineOf(code, 'int u = st.top();'),
		skip: lineOf(code, 'if (visited[u])'),
		visit: lineOf(code, 'order.push_back(u);'),
		push: lineOf(code, 'st.push(v);'),
	};
	const snap = (u: number, extra: Partial<TraversalState> = {}): TraversalState => ({
		...base('dfs', n, edges),
		parent: [...parent],
		frontier: st.map((e) => e.v),
		processed: [...order],
		u,
		...extra,
	});

	st.push({ v: source, from: -1 });
	yield { state: snap(-1), line: L.init, msg: 'dfs.start', vars: { source, stack: String(source) } };
	while (st.length) {
		const { v: u, from } = st.pop()!;
		if (visited[u]) {
			yield {
				state: snap(u, { outcome: 'skip' }),
				line: L.skip,
				msg: 'dfs.skip',
				vars: { u, stack: st.map((e) => e.v).join(' ') || '∅' },
			};
			continue;
		}
		visited[u] = true;
		parent[u] = from;
		order.push(u);
		yield {
			state: snap(u),
			line: L.visit,
			msg: from < 0 ? 'dfs.visitRoot' : 'dfs.visit',
			vars: { u, order: order.join(' ') },
			args: { k: order.length, from },
		};
		const pushed: number[] = [];
		for (let i = g[u].length - 1; i >= 0; i -= 1) {
			const v = g[u][i];
			if (!visited[v]) {
				st.push({ v, from: u });
				pushed.push(v);
			}
		}
		if (pushed.length) {
			yield {
				state: snap(u, { pushed }),
				line: L.push,
				msg: 'dfs.push',
				vars: { u, stack: st.map((e) => e.v).join(' ') },
				args: { pushed: pushed.join(', '), top: pushed[pushed.length - 1] },
			};
		} else {
			yield {
				state: snap(u),
				line: L.push,
				msg: 'dfs.pushNone',
				vars: { u, stack: st.map((e) => e.v).join(' ') || '∅' },
			};
		}
	}
	const unreached = n - order.length;
	yield {
		state: snap(-1),
		msg: unreached ? 'dfs.doneUnreached' : 'dfs.done',
		vars: { order: order.join(' ') },
		args: { unreached },
	};
}

export const messages: Messages = {
	en: {
		'bfs.start': 'BFS from {source}: dist[{source}] = 0, every other dist is −1 (not found yet). Put {source} in the queue.',
		'bfs.pop': 'Take {u} from the front of the queue (distance {d}). Look at its neighbours: {neighbours}.',
		'bfs.seen': '{v} already has dist = {dv}: it was found earlier by a path that is at least as short. Skip.',
		'bfs.found': 'New node {v}: dist[{v}] = dist[{u}] + 1 = {dv}, parent[{v}] = {u}. It joins the back of the queue.',
		'bfs.done': 'Queue is empty. Nodes came out layer by layer ({layers} layers), so every dist is a shortest distance.',
		'bfs.doneUnreached': 'Queue is empty. {unreached} node(s) were never reached: no path from the source, dist stays −1.',
		'dfs.start': 'Iterative DFS from {source}: push {source} on the stack.',
		'dfs.skip': 'Pop {u}: it is already visited (it was pushed twice). Skip it.',
		'dfs.visitRoot': 'Pop {u}: not visited yet, so visit it. It is node #{k} in the DFS order.',
		'dfs.visit': 'Pop {u}: not visited yet, so visit it (#{k} in the order). It was pushed by {from}, so DFS went one level deeper along {from}–{u}.',
		'dfs.push': 'Push the unvisited neighbours of {u} in reverse order: {pushed}. The smallest one, {top}, is now on top and will be explored next.',
		'dfs.pushNone': 'Every neighbour of {u} is already visited: dead end. The next pop backtracks.',
		'dfs.done': 'Stack is empty. DFS order: {order}. Note that DFS order says nothing about shortest distances.',
		'dfs.doneUnreached': 'Stack is empty. DFS order: {order}. {unreached} node(s) are in another component and were not reached.',
	},
	vi: {
		'bfs.start': 'BFS từ {source}: dist[{source}] = 0, mọi dist khác là −1 (chưa tìm thấy). Đưa {source} vào hàng đợi.',
		'bfs.pop': 'Lấy {u} ở đầu hàng đợi (khoảng cách {d}). Xét các đỉnh kề: {neighbours}.',
		'bfs.seen': '{v} đã có dist = {dv}: nó đã được tìm thấy trước đó bằng một đường không dài hơn. Bỏ qua.',
		'bfs.found': 'Đỉnh mới {v}: dist[{v}] = dist[{u}] + 1 = {dv}, parent[{v}] = {u}. Đưa {v} vào cuối hàng đợi.',
		'bfs.done': 'Hàng đợi rỗng. Các đỉnh ra khỏi hàng đợi theo từng lớp ({layers} lớp), nên mọi dist đều là khoảng cách ngắn nhất.',
		'bfs.doneUnreached': 'Hàng đợi rỗng. Có {unreached} đỉnh không bao giờ tới được: không có đường đi từ đỉnh nguồn, dist giữ nguyên −1.',
		'dfs.start': 'DFS không đệ quy từ {source}: đẩy {source} vào ngăn xếp.',
		'dfs.skip': 'Lấy {u} ra: đỉnh này đã thăm rồi (nó bị đẩy vào hai lần). Bỏ qua.',
		'dfs.visitRoot': 'Lấy {u} ra: chưa thăm, nên thăm nó. Đây là đỉnh thứ {k} trong thứ tự DFS.',
		'dfs.visit': 'Lấy {u} ra: chưa thăm, nên thăm nó (thứ {k}). Nó được {from} đẩy vào, nên DFS đi sâu thêm một tầng theo cạnh {from}–{u}.',
		'dfs.push': 'Đẩy các đỉnh kề chưa thăm của {u} theo thứ tự ngược: {pushed}. Đỉnh nhỏ nhất, {top}, nằm trên đỉnh ngăn xếp và sẽ được đi tiếp.',
		'dfs.pushNone': 'Mọi đỉnh kề của {u} đều đã thăm: ngõ cụt. Lần lấy ra tiếp theo sẽ quay lui.',
		'dfs.done': 'Ngăn xếp rỗng. Thứ tự DFS: {order}. Lưu ý thứ tự DFS không cho biết khoảng cách ngắn nhất.',
		'dfs.doneUnreached': 'Ngăn xếp rỗng. Thứ tự DFS: {order}. Có {unreached} đỉnh thuộc thành phần liên thông khác nên không tới được.',
	},
};
