/**
 * k shortest walks by Eppstein's method, exactly as templates/graphs/k-shortest-walks-eppstein.cpp runs it:
 * reverse Dijkstra from t (ties by the smaller vertex, as the template's pair heap), the sidetrack costs
 * delta(e) = w + d[v] - d[u], the persistent leftist heaps H[v] = merge(H0[v], H[next(v)]) built in settle order with
 * the same node pool (so the same node numbers and the same ties), then the best-first search over heap states.
 * Vertices 1..n as on the page; the drawing uses 0-based ids with base 1.
 */
import template from '../../../../../templates/graphs/k-shortest-walks-eppstein.cpp?raw';
import { Canvas, type GraphInput, type LegendItem, type Mark, type Panel } from '../engines/graph-algo/types';
import type { EngineDemo, ParseResult } from '../kit/stepper/demo';
import { dedent, extractBlock, lineTable } from '../kit/stepper/code';
import type { Lang, Step } from '../kit/types';
import { frameOf, ring, type GraphFrame } from '../flow-lower-bounds/graph-frame';

export interface KspEdge {
	u: number; // 1-based
	v: number;
	w: number;
}
export interface KspInput {
	n: number;
	s: number;
	t: number;
	k: number;
	edges: KspEdge[];
}

export const kspCode = dedent(extractBlock(template, 'vector<long long> solve(int s, int t, int k) {', 'return ans;'));
export const kspLines = lineTable(kspCode, {
	settle: 'order.push_back(v);',
	side: 'side[e.u].push_back(',
	merge: 'H[v] = merge(chain,',
	first: 'vector<long long> ans{d[s]};',
	pop: 'ans.push_back(len);',
	append: 'if (int h = H[nx.head])',
});
const L = kspLines;

/** The page's worked example: s = 1, t = 5; the tree path 1→2→3→4→5 has length 5. */
export const kspExample: KspInput = {
	n: 5,
	s: 1,
	t: 5,
	k: 8,
	edges: [
		{ u: 1, v: 2, w: 1 },
		{ u: 1, v: 3, w: 3 },
		{ u: 2, v: 3, w: 1 },
		{ u: 2, v: 4, w: 3 },
		{ u: 3, v: 4, w: 1 },
		{ u: 3, v: 5, w: 5 },
		{ u: 4, v: 5, w: 2 },
		{ u: 4, v: 2, w: 1 },
	],
};

/** Library Checker's sample, shifted to 1-based: three walks 2, 2, 3; the sidetrack 1→3 costs 0 (the counterexample). */
export const kspSample: KspInput = {
	n: 4,
	s: 1,
	t: 4,
	k: 5,
	edges: [
		{ u: 1, v: 2, w: 1 },
		{ u: 2, v: 3, w: 1 },
		{ u: 3, v: 4, w: 1 },
		{ u: 1, v: 3, w: 1 },
		{ u: 2, v: 4, w: 1 },
	],
};

/** Index of the step that shows the sidetracks of an input. */
export const kspSideStep = (inp: KspInput) => [...kspSteps(inp)].findIndex((x) => x.msg === 'side');

/** 1 left, 2 top, 3 bottom, 4 top right, 5 right. */
const examplePos = [
	{ x: 0.04, y: 0.5 },
	{ x: 0.36, y: 0.08 },
	{ x: 0.36, y: 0.92 },
	{ x: 0.7, y: 0.08 },
	{ x: 0.96, y: 0.62 },
];

export const kspMessages = {
	en: {
		start: 'Find the {k} shortest walks from s = {s} to t = {t}. A walk may repeat vertices and edges.',
		settle: 'Reverse Dijkstra from t settles {v}: d[{v}] = {d}, the shortest distance from {v} to t{via}.',
		unreach: 'Vertex {v} cannot reach t: d[{v}] stays unknown, and no edge at {v} is ever used.',
		side: 'Every edge u→v off the tree (dashed) is a sidetrack. Its label is delta = w + d[v] − d[u] ≥ 0: how much longer a walk gets when it takes this edge instead of following the tree.',
		heap: 'H[{v}] = the sidetracks leaving {v} merged with H[{next}] (persistent: H[{next}] is not changed): {items}.',
		heapT: 'H[{v}] = the sidetracks leaving {v}: {items}.',
		first: 'Walk 1: follow the tree from s, length d[s] = {len}. The queue gets the root of H[{s}]: length {len} + {key}.',
		firstNone: 'Walk 1: follow the tree from s, length d[s] = {len}. H[{s}] is empty: no other walk exists.',
		pop: 'Walk {j}: length {len}, sidetracks {seq}. Pushed: the heap children of this node (another last sidetrack) and the root of H[{head}] (one more sidetrack).',
		noT: 's = {s} cannot reach t = {t}: every answer is −1.',
		end: 'Done: {count} walk(s) found{more}.',
	},
	vi: {
		start: 'Tìm {k} đường đi (walk) ngắn nhất từ s = {s} tới t = {t}. Một walk được lặp lại đỉnh và cạnh.',
		settle: 'Dijkstra ngược từ t chốt đỉnh {v}: d[{v}] = {d}, khoảng cách ngắn nhất từ {v} tới t{via}.',
		unreach: 'Đỉnh {v} không tới được t: d[{v}] không xác định, và không cạnh nào ở {v} được dùng.',
		side: 'Mỗi cạnh u→v nằm ngoài cây (nét đứt) là một cạnh rẽ nhánh. Nhãn của nó là delta = w + d[v] − d[u] ≥ 0: walk dài thêm bao nhiêu khi đi cạnh này thay vì đi theo cây.',
		heap: 'H[{v}] = các cạnh rẽ nhánh rời {v} trộn với H[{next}] (bền vững: H[{next}] không đổi): {items}.',
		heapT: 'H[{v}] = các cạnh rẽ nhánh rời {v}: {items}.',
		first: 'Walk 1: đi theo cây từ s, độ dài d[s] = {len}. Hàng đợi nhận gốc của H[{s}]: độ dài {len} + {key}.',
		firstNone: 'Walk 1: đi theo cây từ s, độ dài d[s] = {len}. H[{s}] rỗng: không còn walk nào khác.',
		pop: 'Walk {j}: độ dài {len}, các cạnh rẽ nhánh {seq}. Đẩy vào: các con trong heap của nút này (đổi cạnh rẽ nhánh cuối) và gốc của H[{head}] (thêm một cạnh rẽ nhánh).',
		noT: 's = {s} không tới được t = {t}: mọi đáp án là −1.',
		end: 'Xong: tìm được {count} walk{more}.',
	},
};

const legendTree: LegendItem[] = [
	{ mark: 'active', label: { en: 'just settled / current', vi: 'vừa chốt / đang xét' } },
	{ mark: 'visited', label: { en: 'shortest-path tree to t', vi: 'cây đường đi ngắn nhất tới t' } },
	{ mark: 'candidate', label: { en: 'sidetrack (dashed)', vi: 'cạnh rẽ nhánh (nét đứt)' } },
	{ mark: 'done', label: { en: 'the target t', vi: 'đích t' } },
];
const legendSearch: LegendItem[] = [
	{ mark: 'active', label: { en: 'sidetracks of this walk', vi: 'cạnh rẽ nhánh của walk này' } },
	{ mark: 'visited', label: { en: 'tree edges of this walk', vi: 'cạnh cây của walk này' } },
	{ mark: 'candidate', label: { en: 'in the queue / heap child', vi: 'trong hàng đợi / con trong heap' } },
	{ mark: 'done', label: { en: 'walks found', vi: 'các walk đã tìm' } },
];

interface HNode {
	key: number;
	edge: number; // input edge id (the template stores its head)
	l: number;
	r: number;
	rk: number;
}

export interface KspResult {
	d: (number | null)[]; // 1-based, d[0] unused; null = cannot reach t
	next: number[]; // 1-based, 0 = none
	delta: (number | null)[]; // per input edge; null for tree edges and unusable edges
	heaps: Record<number, number[]>; // the keys of H[v] in pop order
	lengths: number[];
	walks: string[]; // vertex sequences "1→2→3"
	pushes: number;
}

const T = (lang: Lang) => ({
	tree: lang === 'vi' ? 'Cây đường đi ngắn nhất tới t' : 'Shortest-path tree to t',
	search: lang === 'vi' ? 'Tìm kiếm tốt nhất trước' : 'Best-first search',
	dist: 'd, next',
	heap: (v: number) => ({ en: `H[${v}]`, vi: `H[${v}]` }),
	queue: { en: 'Queue (length, sidetracks)', vi: 'Hàng đợi (độ dài, cạnh rẽ nhánh)' },
	found: { en: 'Walks found', vi: 'Các walk đã tìm' },
});

export function* kspSteps(inp: KspInput, lang: Lang = 'en'): Generator<Step<GraphFrame>> {
	const { n, s, t, k, edges } = inp;
	const tx = T(lang);
	const g: GraphInput = { n, directed: true, weighted: true, edges: edges.map((e) => ({ u: e.u - 1, v: e.v - 1, w: e.w })) };
	const pos = sameAsExample(inp) ? examplePos : ring(n, 0.5, 0.5, 0.38);
	const c = new Canvas(g);
	const ft = { pos, legend: legendTree, title: tx.tree };
	const fs = { pos, legend: legendSearch, title: tx.search };
	edges.forEach((e, i) => (c.edgeLabel[i] = String(e.w)));
	c.sub[s - 1] = 's';
	c.sub[t - 1] = 't';
	if (s === t) c.sub[s - 1] = 's = t';
	c.mark[t - 1] = 'done';

	// ---- 1. reverse Dijkstra from t, as the template: heap of (d, v), lazy, ties by smaller v
	const d: (number | null)[] = Array(n + 1).fill(null);
	const tree: number[] = Array(n + 1).fill(-1);
	const done: boolean[] = Array(n + 1).fill(false);
	const order: number[] = [];
	const inEdges: number[][] = Array.from({ length: n + 1 }, () => []);
	edges.forEach((e, id) => inEdges[e.v].push(id));
	let pq: [number, number][] = [[0, t]];
	d[t] = 0;
	const distPanel = (hi?: number): Panel => ({
		kind: 'table',
		title: tx.dist,
		rowHeaders: ['d', 'next'],
		colHeaders: Array.from({ length: n }, (_, i) => i + 1),
		rows: [
			Array.from({ length: n }, (_, i) => (d[i + 1] === null ? '?' : String(d[i + 1]))),
			Array.from({ length: n }, (_, i) => (tree[i + 1] < 0 ? '–' : String(edges[tree[i + 1]].v))),
		],
		colMarks: hi === undefined ? undefined : { [hi - 1]: 'active' as Mark },
	});
	yield frameOf(c.step('start', { line: L.settle, args: { s, t, k }, panels: [distPanel()] }), g, ft);
	while (pq.length) {
		pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
		const [dv, v] = pq.shift()!;
		if (done[v]) continue;
		done[v] = true;
		order.push(v);
		for (const id of inEdges[v]) {
			const u = edges[id].u;
			const nd = dv + edges[id].w;
			if (!done[u] && (d[u] === null || nd < d[u]!)) (d[u] = nd), (tree[u] = id), pq.push([nd, u]);
		}
		if (tree[v] >= 0) c.edgeMark[tree[v]] = 'visited';
		c.sub[v - 1] = `${v === s ? 's ' : v === t ? 't ' : ''}d=${dv}`;
		const via = tree[v] >= 0 ? (lang === 'vi' ? `, đi trước tiên cạnh cây ${v}→${edges[tree[v]].v}` : `, first along the tree edge ${v}→${edges[tree[v]].v}`) : '';
		yield frameOf(
			c.step('settle', { line: L.settle, args: { v, d: dv, via }, nodeMarks: { [v - 1]: 'active' }, edgeMarks: tree[v] >= 0 ? { [tree[v]]: 'active' } : {}, panels: [distPanel(v)] }),
			g,
			ft,
		);
	}
	pq = [];
	const result: KspResult = { d: [...d], next: tree.map((id) => (id < 0 ? 0 : edges[id].v)), delta: edges.map(() => null), heaps: {}, lengths: [], walks: [], pushes: 0 };
	if (d[s] === null) {
		yield frameOf(c.step('noT', { line: L.first, args: { s, t }, panels: [distPanel()], result: { ...result } }), g, ft);
		return;
	}
	for (let v = 1; v <= n; v += 1) if (d[v] === null) c.mark[v - 1] = 'muted';

	// ---- 2. sidetracks
	const side: [number, number, number][][] = Array.from({ length: n + 1 }, () => []); // [key, head, edge id]
	const dashed = new Set<number>();
	edges.forEach((e, id) => {
		if (d[e.u] === null || d[e.v] === null || id === tree[e.u]) {
			if (d[e.u] === null || d[e.v] === null) c.edgeMark[id] = 'muted';
			return;
		}
		const key = e.w + d[e.v]! - d[e.u]!;
		side[e.u].push([key, e.v, id]);
		result.delta[id] = key;
		c.edgeLabel[id] = `+${key}`;
		c.edgeMark[id] = 'candidate';
		dashed.add(id);
	});
	const withDash = (st: Step<GraphFrame>) => {
		st.state.state.edges.forEach((e, i) => (e.dashed = dashed.has(i)));
		return st;
	};
	yield withDash(frameOf(c.step('side', { line: L.side, panels: [distPanel()] }), g, ft));

	// ---- 3. persistent leftist heaps, the template's pool and merge
	const pool: HNode[] = [{ key: 0, edge: -1, l: 0, r: 0, rk: 0 }];
	const merge = (a: number, b: number): number => {
		if (!a || !b) return a ^ b;
		if (pool[b].key < pool[a].key) [a, b] = [b, a];
		pool.push({ ...pool[a] });
		const cc = pool.length - 1;
		const r = merge(pool[cc].r, b);
		pool[cc].r = r;
		if (pool[pool[cc].l].rk < pool[r].rk) [pool[cc].l, pool[cc].r] = [pool[cc].r, pool[cc].l];
		pool[cc].rk = pool[pool[cc].r].rk + 1;
		return cc;
	};
	const H: number[] = Array(n + 1).fill(0);
	const eName = (id: number) => `${edges[id].u}→${edges[id].v}`;
	const heapPanel = (owner: number, root: number, marks: Record<number, Mark> = {}): Panel => {
		const nodes: { id: number; parent: number | null; label: string | number; sub?: string; mark?: Mark }[] = [];
		const walk = (x: number, p: number | null) => {
			if (!x) return;
			nodes.push({ id: x, parent: p, label: pool[x].key, sub: eName(pool[x].edge), mark: marks[x] });
			walk(pool[x].l, x);
			walk(pool[x].r, x);
		};
		walk(root, null);
		return { kind: 'forest', title: tx.heap(owner), nodes, directed: 'down' };
	};
	const keysInOrder = (root: number) => {
		const keys: number[] = [];
		const stack = [root];
		while (stack.length) {
			const x = stack.pop()!;
			if (x) keys.push(pool[x].key), stack.push(pool[x].l, pool[x].r);
		}
		return keys.sort((a, b) => a - b);
	};
	for (const v of order) {
		const sv = side[v].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
		let chain = 0;
		for (const [key, , id] of sv) {
			pool.push({ key, edge: id, l: chain, r: 0, rk: 1 });
			chain = pool.length - 1;
		}
		const next = tree[v] < 0 ? 0 : edges[tree[v]].v;
		H[v] = merge(chain, next ? H[next] : 0);
		result.heaps[v] = keysInOrder(H[v]);
		const items = result.heaps[v].length ? `{ ${result.heaps[v].join(', ')} }` : '{ }';
		const em: Record<number, Mark> = {};
		for (const [, , id] of sv) em[id] = 'active';
		yield withDash(
			frameOf(
				c.step(next ? 'heap' : 'heapT', { line: L.merge, args: { v, next, items }, nodeMarks: { [v - 1]: 'active' }, edgeMarks: em, panels: [heapPanel(v, H[v])] }),
				g,
				ft,
			),
		);
	}

	// ---- 4. best-first search; an entry carries its sidetrack sequence (for the drawing only)
	interface Entry {
		len: number;
		x: number;
		seq: number[];
		owner: number;
	}
	const walkOf = (seq: number[]) => {
		const vs = [s];
		const treeIds: number[] = [];
		let cur = s;
		const follow = (to: number) => {
			while (cur !== to) {
				const id = tree[cur];
				treeIds.push(id);
				cur = edges[id].v;
				vs.push(cur);
			}
		};
		for (const id of seq) {
			follow(edges[id].u);
			cur = edges[id].v;
			vs.push(cur);
		}
		follow(t);
		return { vs, treeIds };
	};
	const q: Entry[] = [];
	const found: { text: string; sub: string }[] = [];
	const seqText = (seq: number[]) => (seq.length ? seq.map(eName).join(', ') : '–');
	const queuePanel = (): Panel => ({
		kind: 'pq',
		title: tx.queue,
		items: [...q].sort((a, b) => a.len - b.len || a.x - b.x).map((e) => ({ key: e.len, value: seqText(e.seq), mark: 'candidate' as Mark })),
	});
	const foundPanel = (): Panel => ({ kind: 'chips', title: tx.found, items: found.map((f, i) => ({ ...f, mark: (i === found.length - 1 ? 'active' : 'done') as Mark })) });
	const sc = new Canvas(g);
	edges.forEach((e, i) => (sc.edgeLabel[i] = dashed.has(i) ? `+${result.delta[i]}` : String(e.w)));
	for (let v = 1; v <= n; v += 1) {
		sc.sub[v - 1] = c.sub[v - 1];
		if (d[v] === null) sc.mark[v - 1] = 'muted';
	}
	const showWalk = (seq: number[]) => {
		const { vs, treeIds } = walkOf(seq);
		const em: Record<number, Mark> = {};
		for (const id of treeIds) em[id] = 'visited';
		for (const id of seq) em[id] = 'active';
		const nm: Record<number, Mark> = {};
		for (const v of vs) nm[v - 1] = 'visited';
		return { em, nm, text: vs.join('→') };
	};
	const first = showWalk([]);
	result.lengths.push(d[s]!);
	result.walks.push(first.text);
	found.push({ text: String(d[s]), sub: first.text });
	if (H[s]) q.push({ len: d[s]! + pool[H[s]].key, x: H[s], seq: [pool[H[s]].edge], owner: s }), (result.pushes += 1);
	yield withDash(
		frameOf(
			sc.step(H[s] ? 'first' : 'firstNone', {
				line: L.first,
				args: { len: d[s]!, s, key: H[s] ? pool[H[s]].key : 0 },
				nodeMarks: first.nm,
				edgeMarks: first.em,
				panels: [queuePanel(), foundPanel()],
				legend: legendSearch,
			}),
			g,
			fs,
		),
	);
	while (result.lengths.length < k && q.length) {
		q.sort((a, b) => a.len - b.len || a.x - b.x);
		const cur = q.shift()!;
		const nx = pool[cur.x];
		const w = showWalk(cur.seq);
		result.lengths.push(cur.len);
		result.walks.push(w.text);
		found.push({ text: String(cur.len), sub: w.text });
		const marks: Record<number, Mark> = { [cur.x]: 'active' };
		const base = cur.seq.slice(0, -1);
		for (const ch of [nx.l, nx.r])
			if (ch) {
				q.push({ len: cur.len - nx.key + pool[ch].key, x: ch, seq: [...base, pool[ch].edge], owner: cur.owner }); // a heap child stays in the same version H[owner]
				marks[ch] = 'candidate';
				result.pushes += 1;
			}
		const head = edges[nx.edge].v;
		if (H[head]) q.push({ len: cur.len + pool[H[head]].key, x: H[head], seq: [...cur.seq, pool[H[head]].edge], owner: head }), (result.pushes += 1);
		yield withDash(
			frameOf(
				sc.step('pop', {
					line: L.pop,
					args: { j: result.lengths.length, len: cur.len, seq: seqText(cur.seq), head },
					nodeMarks: w.nm,
					edgeMarks: w.em,
					panels: [heapPanel(cur.owner, H[cur.owner], marks), queuePanel(), foundPanel()],
					legend: legendSearch,
				}),
				g,
				fs,
			),
		);
	}
	const more = result.lengths.length < k ? (lang === 'vi' ? `; ít hơn k = ${k} walk tồn tại, các đáp án còn lại là −1` : `; fewer than k = ${k} walks exist, the remaining answers are −1`) : '';
	yield withDash(
		frameOf(sc.step('end', { line: L.append, args: { count: result.lengths.length, more }, panels: [queuePanel(), foundPanel()], legend: legendSearch, result: { ...result } }), g, fs),
	);
}

function sameAsExample(inp: KspInput) {
	return inp.n === 5 && inp.edges.length === kspExample.edges.length && inp.edges.every((e, i) => e.u === kspExample.edges[i].u && e.v === kspExample.edges[i].v);
}

/* ------------------------------------------------------------------ the demo (input editor) */

const MAXN = 6;
const MAXM = 10;
const MAXW = 9;
const MAXK = 12;

export function formatKsp(inp: KspInput) {
	return { n: String(inp.n), s: String(inp.s), t: String(inp.t), k: String(inp.k), edges: inp.edges.map((e) => `${e.u} ${e.v} ${e.w}`).join(', ') };
}

export function parseKsp(raw: Record<string, string>): ParseResult<KspInput> {
	const num = (x: string | undefined) => Number((x ?? '').trim());
	const n = num(raw.n);
	if (!Number.isInteger(n) || n < 1 || n > MAXN) return { ok: false, error: 'n' };
	const s = num(raw.s);
	const t = num(raw.t);
	if (![s, t].every((x) => Number.isInteger(x) && x >= 1 && x <= n)) return { ok: false, error: 'vertex' };
	const k = num(raw.k);
	if (!Number.isInteger(k) || k < 1 || k > MAXK) return { ok: false, error: 'k' };
	const parts = (raw.edges ?? '').split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean);
	if (parts.length > MAXM) return { ok: false, error: 'many' };
	const edges: KspEdge[] = [];
	for (const p of parts) {
		const xs = p.split(/\s+/).map(Number);
		if (xs.length !== 3 || xs.some((x) => !Number.isInteger(x))) return { ok: false, error: 'edge' };
		const [u, v, w] = xs;
		if (u < 1 || u > n || v < 1 || v > n) return { ok: false, error: 'vertex' };
		if (w < 0 || w > MAXW) return { ok: false, error: 'weight' };
		edges.push({ u, v, w });
	}
	return { ok: true, value: { n, s, t, k, edges } };
}

export const kspDemo: EngineDemo<KspInput, GraphFrame> = {
	id: 'ksp',
	code: kspCode,
	messages: kspMessages,
	errors: {
		en: {
			n: `n must be an integer from 1 to ${MAXN}.`,
			vertex: 'Vertices (s, t and the edge ends) are numbered 1..n.',
			k: `k must be an integer from 1 to ${MAXK}.`,
			many: `At most ${MAXM} edges.`,
			edge: 'Each edge is three integers "u v w", edges separated by commas.',
			weight: `Weights must be integers from 0 to ${MAXW}.`,
		},
		vi: {
			n: `n phải là số nguyên từ 1 đến ${MAXN}.`,
			vertex: 'Các đỉnh (s, t và hai đầu mỗi cạnh) đánh số 1..n.',
			k: `k phải là số nguyên từ 1 đến ${MAXK}.`,
			many: `Tối đa ${MAXM} cạnh.`,
			edge: 'Mỗi cạnh là ba số nguyên "u v w", các cạnh cách nhau bởi dấu phẩy.',
			weight: `Trọng số phải là số nguyên từ 0 đến ${MAXW}.`,
		},
	},
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '1..6', vi: '1..6' }, size: 'narrow' },
		{ key: 's', label: { en: 's', vi: 's' }, size: 'narrow' },
		{ key: 't', label: { en: 't', vi: 't' }, size: 'narrow' },
		{ key: 'k', label: { en: 'k', vi: 'k' }, hint: { en: '1..12', vi: '1..12' }, size: 'narrow' },
		{ key: 'edges', label: { en: 'edges', vi: 'cạnh' }, hint: { en: '"u v w", comma separated, at most 10', vi: '"u v w", cách nhau bởi dấu phẩy, tối đa 10' } },
	],
	example: kspExample,
	random: (rnd) => {
		const n = 3 + Math.floor(rnd() * 3);
		const edges: KspEdge[] = [];
		// a path 1 -> ... -> n so that t is reachable, plus random edges (some going back: cycles)
		for (let v = 1; v < n; v += 1) edges.push({ u: v, v: v + 1, w: 1 + Math.floor(rnd() * 4) });
		const m = n + 1 + Math.floor(rnd() * 3);
		while (edges.length < m) {
			const u = 1 + Math.floor(rnd() * n);
			const v = 1 + Math.floor(rnd() * n);
			if (u !== v) edges.push({ u, v, w: Math.floor(rnd() * 6) });
		}
		return { n, s: 1, t: n, k: 6, edges };
	},
	format: formatKsp,
	parse: parseKsp,
	run: (inp, lang) => kspSteps(inp, lang),
};

/** Step indices of the worked example, found by what happens in them (the test checks them). */
export function kspFrames() {
	const st = [...kspSteps(kspExample)];
	const all = (msg: string) => st.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0);
	const pops = all('pop');
	const heaps = [...all('heapT'), ...all('heap')].sort((a, b) => a - b);
	return { start: 0, settleLast: all('settle').at(-1)!, side: all('side')[0], heapLast: heaps.at(-1)!, first: all('first')[0], pop1: pops[0], pop2: pops[1], pop4: pops[3], end: all('end')[0], count: st.length };
}
