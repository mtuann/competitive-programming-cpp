import type { Messages, Step } from '../kit/types';

/** The graph from the article (topics/graphs/bridges-articulation): vertices 1..7. */
export const EXAMPLE_EDGES: [number, number][] = [
	[1, 2],
	[2, 3],
	[2, 4],
	[4, 5],
	[5, 6],
	[4, 7],
	[3, 1],
	[6, 4],
];

export const MAX_VERTICES = 10;
export const MAX_EDGES = 16;

export type EdgeKind = 'none' | 'tree' | 'back';

export interface LowlinkState {
	/** tin per vertex index (-1 = not visited yet). */
	tin: number[];
	low: number[];
	/** Vertices currently on the DFS stack `st`, bottom first. */
	stack: number[];
	/** Vertices whose DFS call has finished (low is final). */
	finished: boolean[];
	kind: EdgeKind[];
	bridge: boolean[];
	cut: boolean[];
	/** Vertex being processed in this step (-1 = none). */
	cur: number;
	/** Edge looked at in this step (-1 = none). */
	edge: number;
	/** Cells of the tin/low table that changed in this step. */
	changedTin: number;
	changedLow: number;
}

export interface Graph {
	/** Display label per vertex index. */
	labels: number[];
	/** Edges as vertex indices. */
	edges: [number, number][];
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts the block that starts at the line containing `header` and ends at the brace closing it (same indent). */
export function extractBlock(source: string, header: string): string {
	const lines = source.split('\n');
	const start = lines.findIndex((l) => l.includes(header));
	if (start < 0) return source;
	const indent = lines[start].match(/^\s*/)![0];
	let end = start + 1;
	while (end < lines.length && !(lines[end].startsWith(`${indent}}`) && lines[end].trim().startsWith('}'))) end += 1;
	return lines
		.slice(start, end + 1)
		.map((l) => (l.startsWith(indent) ? l.slice(indent.length) : l))
		.join('\n');
}

/** The part of the template shown in the code panel: LowlinkUndirected::build(). */
export function extractCode(template: string): string {
	return extractBlock(template, 'void build()');
}

/** Builds a graph from labelled edges: vertices are the distinct labels, sorted. */
export function makeGraph(edges: [number, number][]): Graph {
	const labels = [...new Set(edges.flat())].sort((a, b) => a - b);
	const index = new Map(labels.map((l, i) => [l, i]));
	return { labels, edges: edges.map(([u, v]) => [index.get(u)!, index.get(v)!]) };
}

/** Parses "1-2, 2-3 ..." into labelled edges, or null when invalid. */
export function parseEdges(text: string): [number, number][] | null {
	const parts = text.split(/[\s,;]+/).filter(Boolean);
	if (parts.length === 0 || parts.length > MAX_EDGES) return null;
	const out: [number, number][] = [];
	const seen = new Set<string>();
	for (const p of parts) {
		const m = p.match(/^(\d{1,2})-(\d{1,2})$/);
		if (!m) return null;
		const u = Number(m[1]);
		const v = Number(m[2]);
		const key = u < v ? `${u}-${v}` : `${v}-${u}`;
		if (u === v || seen.has(key)) return null;
		seen.add(key);
		out.push([u, v]);
	}
	if (new Set(out.flat()).size > MAX_VERTICES) return null;
	return out;
}

/** A random connected-ish graph: a random tree plus a few extra edges, so there are bridges and cycles. */
export function randomEdges(rand: () => number = Math.random): [number, number][] {
	const n = 6 + Math.floor(rand() * 4);
	const edges: [number, number][] = [];
	const seen = new Set<string>();
	const add = (u: number, v: number) => {
		const key = u < v ? `${u}-${v}` : `${v}-${u}`;
		if (u === v || seen.has(key)) return;
		seen.add(key);
		edges.push([u, v]);
	};
	for (let v = 2; v <= n; v++) add(1 + Math.floor(rand() * (v - 1)), v);
	const extra = 1 + Math.floor(rand() * 3);
	for (let k = 0; k < extra; k++) add(1 + Math.floor(rand() * n), 1 + Math.floor(rand() * n));
	return edges;
}

/** Final DFS-tree parent of every vertex (same order as the template), used for the drawing layout. */
export function dfsParents(g: Graph): number[] {
	const steps = [...lowlink(g, '')];
	const last = steps.at(-1)!.state;
	const parent = Array<number>(g.labels.length).fill(-1);
	g.edges.forEach(([u, v], id) => {
		if (last.kind[id] !== 'tree') return;
		if (last.tin[u] < last.tin[v]) parent[v] = u;
		else parent[u] = v;
	});
	return parent;
}

export function* lowlink(g: Graph, code: string): Generator<Step<LowlinkState>> {
	const n = g.labels.length;
	const L = g.labels;
	const adj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
	g.edges.forEach(([u, v], id) => {
		adj[u].push({ to: v, id });
		adj[v].push({ to: u, id });
	});
	const lines = {
		root: lineOf(code, 'st.push_back(start)'),
		enter: lineOf(code, 'tin[v] = low[v] = timer++'),
		tree: lineOf(code, 'st.push_back(to)'),
		back: lineOf(code, 'low[v] = min(low[v], tin[to])'),
		finish: lineOf(code, 'low[p] = min(low[p], low[v])'),
		cutTest: lineOf(code, 'if (low[v] >= tin[p])'),
		bridge: lineOf(code, 'if (low[v] > tin[p])'),
		rootTest: lineOf(code, 'if (child_count[v] > 1)'),
	};

	const tin = Array<number>(n).fill(-1);
	const low = Array<number>(n).fill(-1);
	const parent = Array<number>(n).fill(-1);
	const parentEdge = Array<number>(n).fill(-1);
	const iter = Array<number>(n).fill(0);
	const childCount = Array<number>(n).fill(0);
	const finished = Array<boolean>(n).fill(false);
	const kind = Array<EdgeKind>(g.edges.length).fill('none');
	const bridge = Array<boolean>(g.edges.length).fill(false);
	const cut = Array<boolean>(n).fill(false);
	const st: number[] = [];
	let timer = 0;

	const snap = (cur = -1, edge = -1, changedTin = -1, changedLow = -1): LowlinkState => ({
		tin: [...tin],
		low: [...low],
		stack: [...st],
		finished: [...finished],
		kind: [...kind],
		bridge: [...bridge],
		cut: [...cut],
		cur,
		edge,
		changedTin,
		changedLow,
	});

	yield { state: snap(), msg: 'start', args: { n, m: g.edges.length } };

	for (let start = 0; start < n; start++) {
		if (tin[start] !== -1) continue;
		st.push(start);
		yield { state: snap(start), line: lines.root, msg: start === 0 ? 'root' : 'rootNext', vars: { start: L[start] } };
		while (st.length) {
			const v = st[st.length - 1];
			if (tin[v] === -1) {
				tin[v] = low[v] = timer++;
				yield {
					state: snap(v, parentEdge[v], v, v),
					line: lines.enter,
					msg: 'enter',
					vars: { v: L[v], [`tin[${L[v]}]`]: tin[v], [`low[${L[v]}]`]: low[v] },
					args: { tinv: tin[v] },
				};
			}
			if (iter[v] < adj[v].length) {
				const { to, id } = adj[v][iter[v]++];
				if (id === parentEdge[v]) continue;
				if (tin[to] === -1) {
					parent[to] = v;
					parentEdge[to] = id;
					childCount[v] += 1;
					kind[id] = 'tree';
					st.push(to);
					yield { state: snap(v, id), line: lines.tree, msg: 'tree', vars: { v: L[v], to: L[to] } };
				} else if (tin[to] < tin[v]) {
					kind[id] = 'back';
					const before = low[v];
					low[v] = Math.min(low[v], tin[to]);
					yield {
						state: snap(v, id, -1, v),
						line: lines.back,
						msg: low[v] < before ? 'back' : 'backSame',
						vars: { v: L[v], to: L[to], [`tin[${L[to]}]`]: tin[to], [`low[${L[v]}]`]: low[v] },
						args: { tinto: tin[to] },
					};
				}
				continue;
			}

			st.pop();
			finished[v] = true;
			const p = parent[v];
			if (p === -1) {
				if (childCount[v] > 1) cut[v] = true;
				yield {
					state: snap(v),
					line: lines.rootTest,
					msg: childCount[v] > 1 ? 'rootCut' : 'rootNotCut',
					vars: { v: L[v], [`child_count[${L[v]}]`]: childCount[v] },
					args: { children: childCount[v] },
				};
				continue;
			}
			const lowpBefore = low[p];
			low[p] = Math.min(low[p], low[v]);
			yield {
				state: snap(v, parentEdge[v], -1, low[p] !== lowpBefore ? p : -1),
				line: lines.finish,
				msg: low[p] !== lowpBefore ? 'finishLower' : 'finish',
				vars: { v: L[v], p: L[p], [`low[${L[v]}]`]: low[v], [`low[${L[p]}]`]: low[p] },
				args: { lowv: low[v], lowp: low[p] },
			};

			const isRoot = parent[p] === -1;
			let msg: string;
			if (low[v] >= tin[p] && (!isRoot || childCount[p] > 1)) cut[p] = true;
			if (low[v] > tin[p]) bridge[parentEdge[v]] = true;
			if (isRoot) msg = low[v] > tin[p] ? 'testRootBridge' : 'testRoot';
			else if (low[v] > tin[p]) msg = 'testBoth';
			else if (low[v] === tin[p]) msg = 'testCut';
			else msg = 'testNone';
			yield {
				state: snap(v, parentEdge[v]),
				line: low[v] > tin[p] ? lines.bridge : lines.cutTest,
				msg,
				vars: { v: L[v], p: L[p], [`low[${L[v]}]`]: low[v], [`tin[${L[p]}]`]: tin[p] },
				args: { lowv: low[v], tinp: tin[p] },
			};
		}
	}

	const bridgeList = g.edges.filter((_, id) => bridge[id]).map(([u, v]) => `${L[u]}–${L[v]}`);
	const cutList = L.filter((_, i) => cut[i]);
	yield {
		state: snap(),
		msg: 'done',
		vars: { bridges: bridgeList.join(', ') || '∅', cutpoints: cutList.join(', ') || '∅' },
	};
}

export const messages: Messages = {
	en: {
		start: 'A graph with {n} vertices and {m} edges. DFS will give each vertex a discovery time tin and a low value low.',
		root: 'Start the DFS at vertex {start}: it becomes the root of the DFS tree.',
		rootNext: 'Vertex {start} was not reached yet: start a new DFS tree from it.',
		enter: 'Enter {v}: tin[{v}] = low[{v}] = {tinv}, the next free timestamp. For now it only reaches itself.',
		tree: '{to} is unvisited, so {v}–{to} is a tree edge. Push {to} on the stack and go down.',
		back: '{to} is an ancestor already on the stack, so {v}–{to} is a back edge. It lets {v} climb up: low[{v}] = tin[{to}] = {tinto}.',
		backSame: '{v}–{to} is a back edge to an ancestor, but low[{v}] is already ≤ tin[{to}], so low stays the same.',
		finish: 'All neighbours of {v} are done, so low[{v}] = {lowv} is final. Pass it up to the parent: low[{p}] does not change.',
		finishLower: 'All neighbours of {v} are done, so low[{v}] = {lowv} is final. Pass it up: the parent {p} can climb as high, low[{p}] = {lowp}.',
		testBoth: 'low[{v}] = {lowv} > tin[{p}] = {tinp}: nothing in the subtree of {v} reaches {p} or above. Edge {p}–{v} is a bridge, and {p} is an articulation point.',
		testCut: 'low[{v}] = tin[{p}] = {tinp}: the subtree of {v} climbs back only to {p} itself. Edge {p}–{v} is not a bridge, but removing {p} cuts the subtree off, so {p} is an articulation point.',
		testNone: 'low[{v}] = {lowv} < tin[{p}] = {tinp}: a back edge from the subtree of {v} jumps above {p}. Neither {p}–{v} is a bridge nor {p} is a cut vertex because of this child.',
		testRoot: '{p} is the DFS root, so the ≥ test does not apply; the root rule (more than one child) decides later. low[{v}] = tin[{p}] = {tinp}, so {p}–{v} is not a bridge.',
		testRootBridge: 'low[{v}] = {lowv} > tin[{p}] = {tinp}: edge {p}–{v} is a bridge. {p} is the root, so whether it is a cut vertex is decided by the root rule.',
		rootCut: 'Root {v} finished with {children} DFS children. They are only connected through {v}, so the root is an articulation point.',
		rootNotCut: 'Root {v} finished with only {children} DFS child, so removing it keeps the rest connected: not an articulation point.',
		done: 'Done. Bridges: {bridges}. Articulation points: {cutpoints}.',
	},
	vi: {
		start: 'Đồ thị có {n} đỉnh và {m} cạnh. DFS gán cho mỗi đỉnh thời điểm thăm tin và giá trị low.',
		root: 'Bắt đầu DFS từ đỉnh {start}: đỉnh này là gốc của cây DFS.',
		rootNext: 'Đỉnh {start} chưa được thăm: bắt đầu một cây DFS mới từ đó.',
		enter: 'Vào đỉnh {v}: tin[{v}] = low[{v}] = {tinv}, mốc thời gian kế tiếp. Lúc này nó mới chỉ "với tới" chính nó.',
		tree: '{to} chưa được thăm nên {v}–{to} là cạnh cây. Đẩy {to} vào ngăn xếp và đi xuống.',
		back: '{to} là tổ tiên đang nằm trên ngăn xếp nên {v}–{to} là cạnh ngược. Nhờ nó {v} leo lên được: low[{v}] = tin[{to}] = {tinto}.',
		backSame: '{v}–{to} là cạnh ngược lên tổ tiên, nhưng low[{v}] đã ≤ tin[{to}] nên low không đổi.',
		finish: 'Đã duyệt hết đỉnh kề của {v}, low[{v}] đã chốt bằng {lowv}. Truyền lên cha: low[{p}] không đổi.',
		finishLower: 'Đã duyệt hết đỉnh kề của {v}, low[{v}] đã chốt bằng {lowv}. Truyền lên cha: {p} cũng leo cao được như vậy, low[{p}] giảm còn {lowp}.',
		testBoth: 'low[{v}] = {lowv} > tin[{p}] = {tinp}: không đỉnh nào trong cây con của {v} với tới {p} hay cao hơn. Cạnh {p}–{v} là cầu, và {p} là khớp.',
		testCut: 'low[{v}] = tin[{p}] = {tinp}: cây con của {v} chỉ quay lại được đúng {p}. Cạnh {p}–{v} không phải cầu, nhưng bỏ {p} thì cây con bị tách ra, nên {p} là khớp.',
		testNone: 'low[{v}] = {lowv} < tin[{p}] = {tinp}: có cạnh ngược từ cây con của {v} nhảy lên cao hơn {p}. Vì con này, {p}–{v} không phải cầu và {p} không phải khớp.',
		testRoot: '{p} là gốc DFS nên phép thử ≥ không áp dụng; quy tắc gốc (nhiều hơn một con) sẽ quyết định sau. low[{v}] = tin[{p}] = {tinp} nên {p}–{v} không phải cầu.',
		testRootBridge: 'low[{v}] = {lowv} > tin[{p}] = {tinp}: cạnh {p}–{v} là cầu. {p} là gốc nên việc nó có là khớp hay không do quy tắc gốc quyết định.',
		rootCut: 'Gốc {v} kết thúc với {children} con trong cây DFS. Các con chỉ nối với nhau qua {v}, nên gốc là khớp.',
		rootNotCut: 'Gốc {v} chỉ có {children} con trong cây DFS, bỏ nó đi phần còn lại vẫn liên thông: không phải khớp.',
		done: 'Xong. Cầu: {bridges}. Khớp: {cutpoints}.',
	},
};
