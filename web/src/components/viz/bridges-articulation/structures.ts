/**
 * Static figures of the Going Deeper sections "Strong Orientation" and "Building The Block-Cut Tree".
 * Both run the same iterative DFS as the C++ (stronglyconnectededges.cpp and templates/graphs/block-cut-tree.cpp:
 * adjacency in input order, the parent skipped by edge id), so the pictures show exactly what the code builds.
 * Vertices are printed 1..n (`base: 1`); the functions work on 0..n-1. structures.test.ts checks every claim.
 */
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput } from '../engines/graph-algo/types';

const und = (n: number, pairs: number[][]): GraphInput => ({
	n,
	directed: false,
	weighted: false,
	edges: pairs.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
});

/* ------------------------------------------------------------------ strong orientation */

/** Bridgeless example: triangles 1-2-3 and 3-4-5 joined again by 5 - 6 - 1. */
export const orientExample = und(6, [
	[1, 2],
	[2, 3],
	[3, 1],
	[3, 4],
	[4, 5],
	[5, 3],
	[5, 6],
	[6, 1],
]);

export interface Orientation {
	/** dir[i] = [from, to] (0-based) for input edge i, or null when impossible. */
	dir: ([number, number] | null)[];
	tree: boolean[];
	tin: number[];
	ok: boolean;
}

/** The DFS orientation of stronglyconnectededges.cpp: tree edges down, back edges up; ok = connected and no bridge. */
export function orient(g: GraphInput): Orientation {
	const adj = adjacency(g);
	const tin = Array(g.n).fill(-1);
	const low = Array(g.n).fill(0);
	const pe = Array(g.n).fill(-1);
	const it = Array(g.n).fill(0);
	const dir: ([number, number] | null)[] = g.edges.map(() => null);
	const tree = g.edges.map(() => false);
	let ok = true;
	let timer = 0;
	tin[0] = low[0] = timer++;
	const st = [0];
	while (st.length) {
		const v = st[st.length - 1];
		if (it[v] < adj[v].length) {
			const { to, id } = adj[v][it[v]++];
			if (id === pe[v]) continue;
			if (tin[to] === -1) {
				pe[to] = id;
				dir[id] = [v, to];
				tree[id] = true;
				tin[to] = low[to] = timer++;
				st.push(to);
			} else if (tin[to] < tin[v]) {
				dir[id] = [v, to];
				low[v] = Math.min(low[v], tin[to]);
			}
			continue;
		}
		st.pop();
		if (!st.length) continue;
		const p = st[st.length - 1];
		low[p] = Math.min(low[p], low[v]);
		if (low[v] > tin[p]) ok = false;
	}
	if (tin.some((t) => t === -1)) ok = false;
	return { dir, tree, tin, ok };
}

/** The oriented example as a directed graph (same edge order), for the figure. */
export function orientedExample(): GraphInput {
	const o = orient(orientExample);
	return { ...orientExample, directed: true, edges: o.dir.map((d) => ({ u: d![0], v: d![1], w: 1 })) };
}

const orientMessages = {
	en: {
		done: 'DFS from 1, neighbors in input order: tree edges point down the DFS tree (1 → 2 → 3 → 4 → 5 → 6), each back edge points up to an ancestor (3 → 1, 5 → 3, 6 → 1). Every vertex is reached from 1 down the tree and climbs back to 1 through back edges, so the result is strongly connected.',
	},
	vi: {
		done: 'DFS từ 1, duyệt kề theo thứ tự nhập: cạnh cây hướng xuống theo cây DFS (1 → 2 → 3 → 4 → 5 → 6), mỗi cạnh ngược hướng lên một tổ tiên (3 → 1, 5 → 3, 6 → 1). Từ 1 đi xuống theo cây tới mọi đỉnh, và mọi đỉnh leo về 1 qua các cạnh ngược, nên đồ thị thu được liên thông mạnh.',
	},
};

function* orientRun(g: GraphInput): Generator<GAStep> {
	const o = orient({ ...g, directed: false });
	const c = new Canvas(g);
	g.edges.forEach((_, i) => (c.edgeMark[i] = o.tree[i] ? 'visited' : 'done'));
	for (let v = 0; v < g.n; v += 1) c.sub[v] = `tin=${o.tin[v]}`;
	yield c.step('done', { result: { ok: o.ok } });
}

export const orientDef: GraphAlgoDef = {
	key: 'orient',
	code: '',
	messages: orientMessages,
	directed: true,
	weighted: false,
	base: 1,
	example: orientedExample(),
	positions: [
		{ x: 0.06, y: 0.5 },
		{ x: 0.28, y: 0.08 },
		{ x: 0.5, y: 0.5 },
		{ x: 0.72, y: 0.08 },
		{ x: 0.94, y: 0.5 },
		{ x: 0.5, y: 0.94 },
	],
	legend: [
		{ mark: 'visited', label: { en: 'tree edge, oriented parent → child', vi: 'cạnh cây, hướng cha → con' } },
		{ mark: 'done', label: { en: 'back edge, oriented descendant → ancestor', vi: 'cạnh ngược, hướng con cháu → tổ tiên' } },
	],
	run: (g) => orientRun(g),
};

/* ------------------------------------------------------------------ block-cut tree */

/** Bowtie 1-2-3 / 3-4-5 with the pendant edge 5 - 6: blocks {1,2,3}, {3,4,5}, {5,6}; cut vertices 3 and 5. */
export const bctExample = und(6, [
	[1, 2],
	[2, 3],
	[3, 1],
	[3, 4],
	[4, 5],
	[5, 3],
	[5, 6],
]);

export interface BlockCut {
	/** Vertex lists (0-based), in the order the template pops them. */
	blocks: number[][];
	isCut: boolean[];
	/** The vertex-block tree: nodes 0..n-1 vertices, n + b block b (printed n + 1 + b with base 1). */
	tree: GraphInput;
}

/** templates/graphs/block-cut-tree.cpp: iterative DFS with a vertex stack; the parent p is not popped. */
export function blockCut(g: GraphInput): BlockCut {
	const adj = adjacency(g);
	const tin = Array(g.n).fill(-1);
	const low = Array(g.n).fill(0);
	const pe = Array(g.n).fill(-1);
	const it = Array(g.n).fill(0);
	const children = Array(g.n).fill(0);
	const isCut = Array(g.n).fill(false);
	const blocks: number[][] = [];
	let timer = 0;
	for (let root = 0; root < g.n; root += 1) {
		if (tin[root] !== -1) continue;
		tin[root] = low[root] = timer++;
		const st = [root];
		const vst = [root];
		while (st.length) {
			const v = st[st.length - 1];
			if (it[v] < adj[v].length) {
				const { to, id } = adj[v][it[v]++];
				if (id === pe[v] || to === v) continue;
				if (tin[to] === -1) {
					pe[to] = id;
					children[v] += 1;
					tin[to] = low[to] = timer++;
					st.push(to);
					vst.push(to);
				} else low[v] = Math.min(low[v], tin[to]);
				continue;
			}
			st.pop();
			if (!st.length) {
				if (children[v] >= 2) isCut[v] = true;
				vst.pop();
				continue;
			}
			const p = st[st.length - 1];
			low[p] = Math.min(low[p], low[v]);
			if (low[v] >= tin[p]) {
				if (p !== root) isCut[p] = true;
				const block: number[] = [];
				for (;;) {
					const x = vst.pop()!;
					block.push(x);
					if (x === v) break;
				}
				block.push(p);
				blocks.push(block);
			}
		}
	}
	const edges = blocks.flatMap((b, i) => b.map((x) => ({ u: g.n + i, v: x, w: 1 })));
	return { blocks, isCut, tree: { n: g.n + blocks.length, directed: false, weighted: false, edges } };
}

/** Block index of every edge of g (the block containing both ends), for the edge colors. */
export function edgeBlocks(g: GraphInput, bc: BlockCut = blockCut(g)): number[] {
	return g.edges.map((e) => bc.blocks.findIndex((b) => b.includes(e.u) && b.includes(e.v)));
}

const BLOCK_MARKS = ['visited', 'done', 'candidate'] as const;

const bctMessages = {
	en: {
		graph: 'The graph has three blocks: B1 = {5, 6} (the bridge, popped first), B2 = {3, 4, 5} and B3 = {1, 2, 3}, in the order the DFS from 1 pops them. The cut vertices 3 and 5 (amber) belong to two blocks each.',
		tree: 'The block-cut tree: vertex nodes 1..6 and block nodes 7, 8, 9 (B1, B2, B3), an edge from each block to each of its vertices. Non-cut vertices are leaves. Every route from 1 to 6 passes 3 and 5: exactly the vertex nodes inside the tree path 1 – 9 – 3 – 8 – 5 – 7 – 6.',
	},
	vi: {
		graph: 'Đồ thị có ba khối: B1 = {5, 6} (chính là cầu, được lấy ra đầu tiên), B2 = {3, 4, 5} và B3 = {1, 2, 3}, theo thứ tự DFS từ 1 lấy chúng ra. Hai khớp 3 và 5 (màu hổ phách) mỗi đỉnh thuộc hai khối.',
		tree: 'Cây khối-khớp: nút đỉnh 1..6 và nút khối 7, 8, 9 (B1, B2, B3), mỗi khối nối với từng đỉnh của nó. Đỉnh không phải khớp là lá. Mọi đường từ 1 tới 6 đều đi qua 3 và 5: đúng các nút đỉnh nằm bên trong đường đi 1 – 9 – 3 – 8 – 5 – 7 – 6 trên cây.',
	},
};

const blockLegend = [
	{ mark: 'visited' as const, label: { en: 'block B1', vi: 'khối B1' } },
	{ mark: 'done' as const, label: { en: 'block B2', vi: 'khối B2' } },
	{ mark: 'candidate' as const, label: { en: 'block B3', vi: 'khối B3' } },
	{ mark: 'active' as const, label: { en: 'cut vertex', vi: 'khớp' } },
];

function* bctGraphRun(g: GraphInput): Generator<GAStep> {
	const bc = blockCut(g);
	const c = new Canvas(g);
	edgeBlocks(g, bc).forEach((b, i) => (c.edgeMark[i] = BLOCK_MARKS[b % 3]));
	bc.isCut.forEach((x, v) => (c.mark[v] = x ? 'active' : undefined));
	yield c.step('graph', { result: { blocks: bc.blocks.map((b) => b.map((x) => x + 1)) } });
}

function* bctTreeRun(g: GraphInput): Generator<GAStep> {
	const bc = blockCut(bctExample);
	const c = new Canvas(g);
	const n = bctExample.n;
	g.edges.forEach((e, i) => (c.edgeMark[i] = BLOCK_MARKS[(e.u - n) % 3]));
	for (let v = 0; v < n; v += 1) c.mark[v] = bc.isCut[v] ? 'active' : undefined;
	for (let b = 0; b < bc.blocks.length; b += 1) {
		c.mark[n + b] = BLOCK_MARKS[b % 3];
		c.sub[n + b] = `B${b + 1}`;
	}
	yield c.step('tree');
}

export const bctGraphDef: GraphAlgoDef = {
	key: 'bctg',
	code: '',
	messages: bctMessages,
	directed: false,
	weighted: false,
	base: 1,
	example: bctExample,
	positions: [
		{ x: 0.05, y: 0.15 },
		{ x: 0.05, y: 0.85 },
		{ x: 0.35, y: 0.5 },
		{ x: 0.65, y: 0.15 },
		{ x: 0.65, y: 0.85 },
		{ x: 0.95, y: 0.85 },
	],
	legend: blockLegend,
	run: (g) => bctGraphRun(g),
};

export const bctTreeDef: GraphAlgoDef = {
	key: 'bctt',
	code: '',
	messages: bctMessages,
	directed: false,
	weighted: false,
	base: 1,
	example: blockCut(bctExample).tree,
	// nodes 1..6 vertices, 7 = B1 {5, 6}, 8 = B2 {3, 4, 5}, 9 = B3 {1, 2, 3}: the path 1 - 9 - 3 - 8 - 5 - 7 - 6 left to right
	positions: [
		{ x: 0.04, y: 0.2 },
		{ x: 0.04, y: 0.8 },
		{ x: 0.36, y: 0.5 },
		{ x: 0.52, y: 0.92 },
		{ x: 0.68, y: 0.5 },
		{ x: 0.96, y: 0.5 },
		{ x: 0.82, y: 0.5 },
		{ x: 0.52, y: 0.5 },
		{ x: 0.2, y: 0.5 },
	],
	legend: [...blockLegend.slice(0, 3).map((x) => ({ ...x, label: { en: `${x.label.en} node and its edges`, vi: `nút ${x.label.vi} và các cạnh của nó` } })), blockLegend[3]],
	run: (g) => bctTreeRun(g),
};
