/**
 * Kruskal reconstruction tree on the graph-algo engine (templates/graphs/kruskal-reconstruction-tree.cpp).
 * The edges are taken in Kruskal order; each edge that joins two components creates a new node whose children are
 * the two component roots and whose value is the edge weight. The forest panel is the KRT. The last steps answer
 * bottleneck(u, v) = val[lca(u, v)] and show climb(u, x) for x just below it. Vertices 1..n (base 1), KRT internal
 * nodes n+1..; `run` gets 0-based ids and prints id + 1.
 */
import template from '../../../../../templates/graphs/kruskal-reconstruction-tree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const KRT_CODE = [
	extractBlock(template, 'stable_sort(edges.begin()', '// children have smaller ids'),
	'// ... (depths, leaf intervals, binary lifting)',
	extractBlock(template, 'long long bottleneck(int u, int v) const'),
	extractBlock(template, 'int climb(int v, long long x) const'),
].join('\n');
export const KRT_LINES = lineTable(KRT_CODE, {
	sort: 'stable_sort(edges.begin()',
	find: 'int a = find((int)e[0])',
	skip: 'if (a == b) continue;',
	create: 'int w = ++cnt;',
	link: 'par[a] = par[b] = w;',
	lca: 'int w = lca(u, v);',
	ret: 'return w == 0 ? -1 : val[w];',
	climb: 'if (val[up[k][v]] <= x) v = up[k][v];',
});
const L = KRT_LINES;

export interface KrtResult {
	cnt: number;
	par: number[]; // 1-based KRT parent, 0 = root (index 0 unused)
	val: number[];
	bottleneck: number | null; // null: disconnected
	lca: number;
	climb: number | null; // node returned by climb(u, bottleneck - 1)
	reach: number[]; // leaves under climb
}

/** Plain KRT build (1-based), the same order as the template (stable sort by weight). */
export function buildKrt(n: number, edges: { u: number; v: number; w: number }[]) {
	const par = new Array(2 * n).fill(0);
	const val = new Array(2 * n).fill(0);
	const dsu = Array.from({ length: 2 * n }, (_, i) => i);
	const find = (x: number): number => (dsu[x] === x ? x : (dsu[x] = find(dsu[x])));
	const order = edges.map((_, i) => i).sort((a, b) => edges[a].w - edges[b].w || a - b);
	let cnt = n;
	const created: { edge: number; node: number }[] = [];
	for (const i of order) {
		const a = find(edges[i].u), b = find(edges[i].v);
		if (a === b) continue;
		cnt += 1;
		val[cnt] = edges[i].w;
		par[a] = par[b] = cnt;
		dsu[a] = dsu[b] = cnt;
		created.push({ edge: i, node: cnt });
	}
	const anc = (v: number) => {
		const out = [v];
		while (par[out[out.length - 1]]) out.push(par[out[out.length - 1]]);
		return out;
	};
	const lca = (u: number, v: number) => {
		const au = new Set(anc(u));
		return anc(v).find((x) => au.has(x)) ?? 0;
	};
	const leavesOf = (w: number) => Array.from({ length: n }, (_, i) => i + 1).filter((x) => anc(x).includes(w));
	const climb = (v: number, x: number) => {
		let cur = v;
		while (par[cur] && val[par[cur]] <= x) cur = par[cur];
		return cur;
	};
	return { cnt, par, val, order, created, lca, leavesOf, climb, anc };
}

/** Brute force: smallest weight x such that u and v are connected by edges of weight <= x (null if never). */
export function bruteBottleneck(_n: number, edges: { u: number; v: number; w: number }[], u: number, v: number): number | null {
	if (u === v) return 0;
	const ws = [...new Set(edges.map((e) => e.w))].sort((a, b) => a - b);
	for (const x of ws) {
		const seen = new Set([u]);
		const st = [u];
		while (st.length) {
			const a = st.pop()!;
			for (const e of edges)
				if (e.w <= x) for (const [p, q] of [[e.u, e.v], [e.v, e.u]]) if (p === a && !seen.has(q)) (seen.add(q), st.push(q));
		}
		if (seen.has(v)) return x;
	}
	return null;
}

const messages = {
	en: {
		sorted: 'Sort the edges by weight. Every vertex is a leaf of the KRT and the root of its own component.',
		consider: 'Next edge {u}-{v} (w = {w}). The roots of their components in the KRT: {ra} and {rb}.',
		skip: 'Same component: a lighter path already connects {u} and {v}. No new node.',
		create: 'New node {k} with value {w}: its children are {ra} and {rb}. Every pair of vertices split between the two subtrees first becomes connected by this edge.',
		built: 'The KRT has {cnt} nodes. Values grow from the leaves to the root.',
		lca: 'Query ({u}, {v}): their LCA in the KRT is node {k}, so the best path from {u} to {v} has maximum edge {w}.',
		disc: 'Query ({u}, {v}): no common ancestor, the vertices are in different components.',
		same: 'Query ({u}, {u}): the LCA is the leaf itself; no edge is needed (value 0).',
		climb: 'climb({u}, {x}): the highest ancestor of {u} with value ≤ {x} is node {k}. Its leaves {leaves} are exactly the vertices reachable from {u} with edges ≤ {x}; {v} is not among them.',
	},
	vi: {
		sorted: 'Sắp xếp các cạnh theo trọng số. Mỗi đỉnh là một lá của KRT và là gốc của thành phần riêng của nó.',
		consider: 'Cạnh tiếp theo {u}-{v} (w = {w}). Gốc các thành phần của chúng trong KRT: {ra} và {rb}.',
		skip: 'Cùng thành phần: một đường đi nhẹ hơn đã nối {u} và {v}. Không tạo nút mới.',
		create: 'Nút mới {k} với giá trị {w}: hai con là {ra} và {rb}. Mọi cặp đỉnh nằm ở hai cây con khác nhau lần đầu được nối bởi cạnh này.',
		built: 'KRT có {cnt} nút. Giá trị tăng dần từ lá lên gốc.',
		lca: 'Truy vấn ({u}, {v}): LCA của chúng trong KRT là nút {k}, nên đường đi tốt nhất từ {u} đến {v} có cạnh lớn nhất bằng {w}.',
		disc: 'Truy vấn ({u}, {v}): không có tổ tiên chung, hai đỉnh nằm ở hai thành phần khác nhau.',
		same: 'Truy vấn ({u}, {u}): LCA chính là lá đó; không cần cạnh nào (giá trị 0).',
		climb: 'climb({u}, {x}): tổ tiên cao nhất của {u} có giá trị ≤ {x} là nút {k}. Các lá {leaves} của nó đúng là các đỉnh đi tới được từ {u} bằng cạnh ≤ {x}; {v} không nằm trong đó.',
	},
};

function* krtSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const n = g.n;
	const edges = g.edges.map((e) => ({ u: e.u + 1, v: e.v + 1, w: e.w }));
	const order = edges.map((_, i) => i).sort((a, b) => edges[a].w - edges[b].w || a - b);
	const par = new Array(2 * n).fill(0);
	const val = new Array(2 * n).fill(0);
	const dsu = Array.from({ length: 2 * n }, (_, i) => i);
	const find = (x: number): number => (dsu[x] === x ? x : (dsu[x] = find(dsu[x])));
	const status: ('take' | 'skip' | undefined)[] = edges.map(() => undefined);
	let cnt = n;
	const c = new Canvas(g);

	const forest = (marks: Record<number, Mark> = {}, edgeMarks: Record<number, Mark> = {}): Panel => ({
		kind: 'forest',
		title: { en: 'Kruskal reconstruction tree', vi: 'Cây tái dựng Kruskal' },
		nodes: Array.from({ length: cnt }, (_, i) => i + 1).map((x) => ({
			id: x,
			parent: par[x] ? par[x] : null,
			label: x,
			sub: x > n ? `w=${val[x]}` : undefined,
			mark: marks[x] ?? (x > n ? 'visited' : undefined),
			edgeMark: edgeMarks[x],
		})),
	});
	const sorted = (cur = -1): Panel => ({
		kind: 'array',
		title: { en: 'Edges sorted by weight', vi: 'Cạnh đã sắp theo trọng số' },
		values: order.map((i) => `${edges[i].u}-${edges[i].v}`),
		subs: order.map((i) => `w=${edges[i].w}`),
		marks: Object.fromEntries(order.map((i, k) => [k, k === cur ? 'active' : status[i] === 'take' ? 'done' : status[i] === 'skip' ? 'bad' : undefined])),
		indexBase: null,
	});

	yield c.step('sorted', { line: L.sort, panels: [sorted(), forest()] });
	for (let k = 0; k < order.length; k += 1) {
		const i = order[k];
		const { u, v, w } = edges[i];
		const ra = find(u), rb = find(v);
		yield c.step('consider', {
			line: L.find,
			vars: { u, v, w, a: ra, b: rb },
			args: { u, v, w, ra, rb },
			edgeMarks: { [i]: 'active' },
			nodeMarks: { [u - 1]: 'active', [v - 1]: 'active' },
			panels: [sorted(k), forest({ [ra]: 'candidate', [rb]: 'candidate' })],
		});
		if (ra === rb) {
			status[i] = 'skip';
			c.edgeMark[i] = 'muted';
			yield c.step('skip', { line: L.skip, vars: { u, v, w }, args: { u, v }, edgeMarks: { [i]: 'bad' }, panels: [sorted(k), forest({ [ra]: 'bad' })] });
			continue;
		}
		cnt += 1;
		val[cnt] = w;
		par[ra] = par[rb] = cnt;
		dsu[ra] = dsu[rb] = cnt;
		status[i] = 'take';
		c.edgeMark[i] = 'done';
		yield c.step('create', {
			line: L.link,
			vars: { w: cnt, 'val[w]': w },
			args: { k: cnt, w, ra, rb },
			panels: [sorted(k), forest({ [cnt]: 'active' }, { [ra]: 'active', [rb]: 'active' })],
		});
	}
	yield c.step('built', { line: L.link, vars: { cnt }, args: { cnt }, panels: [sorted(), forest()] });

	const u = (sel.u ?? 0) + 1, v = (sel.v ?? n - 1) + 1;
	const anc = (x: number) => {
		const out = [x];
		while (par[out[out.length - 1]]) out.push(par[out[out.length - 1]]);
		return out;
	};
	const au = anc(u), av = anc(v);
	const lca = av.find((x) => au.includes(x)) ?? 0;
	const result: Record<string, unknown> = { cnt, par: [...par], val: [...val], lca, bottleneck: lca ? (lca <= n ? 0 : val[lca]) : null };
	if (u === v) {
		yield c.step('same', { line: L.ret, args: { u }, nodeMarks: { [u - 1]: 'done' }, panels: [sorted(), forest({ [u]: 'done' })], result });
		return;
	}
	if (!lca) {
		yield c.step('disc', { line: L.ret, args: { u, v }, nodeMarks: { [u - 1]: 'bad', [v - 1]: 'bad' }, panels: [sorted(), forest({ [u]: 'bad', [v]: 'bad' })], result });
		return;
	}
	const path: Record<number, Mark> = {};
	const pathEdges: Record<number, Mark> = {};
	for (const x of [...au.slice(0, au.indexOf(lca)), ...av.slice(0, av.indexOf(lca))]) ((path[x] = 'candidate'), (pathEdges[x] = 'candidate'));
	path[lca] = 'done';
	yield c.step('lca', {
		line: L.lca,
		vars: { u, v, w: lca, 'val[w]': val[lca] },
		args: { u, v, k: lca, w: val[lca] },
		nodeMarks: { [u - 1]: 'active', [v - 1]: 'active' },
		panels: [sorted(), forest(path, pathEdges)],
		result,
	});
	const x = val[lca] - 1;
	let top = u;
	while (par[top] && val[par[top]] <= x) top = par[top];
	const leaves = Array.from({ length: n }, (_, i) => i + 1).filter((y) => anc(y).includes(top));
	const sub: Record<number, Mark> = {};
	const nm: Record<number, Mark> = {};
	for (let y = 1; y <= cnt; y += 1) if (anc(y).includes(top)) sub[y] = 'range';
	sub[top] = 'done';
	for (const y of leaves) nm[y - 1] = 'range';
	nm[v - 1] = 'bad';
	yield c.step('climb', {
		line: L.climb,
		vars: { v: u, x, result: top },
		args: { u, v, x, k: top, leaves: `{${leaves.join(', ')}}` },
		nodeMarks: nm,
		panels: [sorted(), forest(sub)],
		result: { ...result, climb: top, reach: leaves },
	});
}

export const KRT_EXAMPLE: GraphInput = {
	n: 6,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 4 },
		{ u: 1, v: 2, w: 2 },
		{ u: 0, v: 2, w: 5 },
		{ u: 2, v: 3, w: 7 },
		{ u: 3, v: 4, w: 1 },
		{ u: 4, v: 5, w: 3 },
		{ u: 3, v: 5, w: 6 },
		{ u: 1, v: 4, w: 8 },
	],
};

export const krtDef: GraphAlgoDef = {
	key: 'krt',
	code: KRT_CODE,
	messages,
	directed: false,
	weighted: true,
	base: 1,
	example: KRT_EXAMPLE,
	positions: [
		{ x: 0, y: 0 },
		{ x: 0.5, y: 0 },
		{ x: 0.25, y: 0.5 },
		{ x: 0.6, y: 0.6 },
		{ x: 1, y: 0.3 },
		{ x: 0.95, y: 1 },
	],
	selectors: [
		{ id: 'u', label: { en: 'Query u', vi: 'Truy vấn u' }, default: 0 },
		{ id: 'v', label: { en: 'Query v', vi: 'Truy vấn v' }, default: 5 },
	],
	legend: [
		{ mark: 'active', label: { en: 'edge / node now', vi: 'cạnh / nút đang xét' } },
		{ mark: 'candidate', label: { en: 'component roots, LCA path', vi: 'gốc thành phần, đường tới LCA' } },
		{ mark: 'visited', label: { en: 'internal KRT node', vi: 'nút trong của KRT' } },
		{ mark: 'done', label: { en: 'MST edge, answer node', vi: 'cạnh cây khung, nút đáp án' } },
		{ mark: 'bad', label: { en: 'skipped edge', vi: 'cạnh bị bỏ qua' } },
		{ mark: 'range', label: { en: 'subtree of climb', vi: 'cây con của climb' } },
	],
	run: krtSteps,
};
