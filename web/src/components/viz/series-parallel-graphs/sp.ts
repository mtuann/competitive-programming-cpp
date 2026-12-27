/**
 * Series-parallel recognition as in templates/graphs/series-parallel.cpp (SPDecomp::build): the reduced graph, the
 * queue of vertices with two neighbors, and the decomposition tree that grows from the leaves up.
 * Steps: the start, one per popped vertex (a series reduction, or a stale entry), one per parallel merge, the verdict.
 * Vertices are 1..n like the template.
 */
import template from '../../../../../templates/graphs/series-parallel.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Mark } from '../kit/marks';
import { circleLayout } from '../kit/layout';
import type { Lang, Messages, Step } from '../kit/types';

export const SP_CODE = extractBlock(template, 'bool build(int n, const vector<pair<int, int>> &edges, int s, int t) {');
export const SP_LINES = lineTable(SP_CODE, {
	merge: "nodes.push_back({'P', x, y, it->second, id, 0});",
	start: 'if (v != s && v != t && adj[v].size() == 2) q.push(v);',
	stale: 'if (adj[v].size() != 2) continue;',
	series: "nodes.push_back({'S', x, y, e1, e2, v});",
	bad: 'if (alive != 2 || adj[s].size() != 1 || !adj[s].count(t)) return false;',
	good: 'root = adj[s][t];',
});
const L = SP_LINES;

export interface SpInput {
	n: number;
	edges: [number, number][];
	s: number;
	t: number;
}

export interface SpNode {
	type: 'E' | 'S' | 'P';
	a: number;
	b: number;
	l: number;
	r: number;
	mid: number;
	name: string;
}

export interface SpFrame {
	nodes: { v: number; x: number; y: number; mark?: Mark; sub?: string }[];
	edges: { u: number; v: number; label?: string; mark?: Mark; bend?: number }[];
	tree: { id: number; parent: number | null; label: string; mark?: Mark }[];
	queue: number[];
	verdict?: 'yes' | 'no';
	/** Final decomposition tree and root (last step only; for tests and figures). */
	result?: { nodes: SpNode[]; root: number };
}

/** Worked example of the page: terminals 1 and 7, n = 7, m = 8. */
export const EXAMPLE: SpInput = {
	n: 7,
	edges: [
		[1, 2],
		[2, 3],
		[3, 5],
		[2, 4],
		[4, 5],
		[5, 6],
		[6, 7],
		[1, 7],
	],
	s: 1,
	t: 7,
};
export const EXAMPLE_POS = [
	{ x: 0, y: 1 },
	{ x: 0.22, y: 0.3 },
	{ x: 0.42, y: 0 },
	{ x: 0.42, y: 0.6 },
	{ x: 0.62, y: 0.3 },
	{ x: 0.82, y: 0.3 },
	{ x: 1, y: 1 },
];
/** The Wheatstone bridge: two terminals 1, 4 and the bridge edge 2-3. Not series-parallel from 1 to 4. */
export const BRIDGE: SpInput = { n: 4, edges: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 4]], s: 1, t: 4 };
export const BRIDGE_POS = [
	{ x: 0, y: 0.5 },
	{ x: 0.5, y: 0 },
	{ x: 0.5, y: 1 },
	{ x: 1, y: 0.5 },
];

const sameGraph = (a: SpInput, b: SpInput) => a.n === b.n && JSON.stringify(a.edges) === JSON.stringify(b.edges);

export const messages: Messages = {
	en: {
		start: 'Terminals {s} and {t}. Every input edge is a leaf of the tree. Vertices with exactly two neighbors, terminals excepted, wait in the queue: {q}.',
		series: 'Pop {v}: it has exactly two edges, to {x} and {y}. Series reduction: delete {v}; the new edge {x}-{y} is the tree node {name} with children {l} and {r}.',
		merge: 'There are two edges {x}-{y}: {l} and {r}. Parallel reduction: they become one edge, the tree node {name}. {pushed}',
		stale: 'Pop {v}: it now has {k} neighbor(s), not two. Skip it.',
		good: 'Only {s} and {t} are left, joined by one edge: the graph is series-parallel. The tree has {k} nodes: 2 · {m} − 1.',
		bad: 'The queue is empty and more than the single edge {s}-{t} is left ({left}): the graph is not series-parallel for these terminals.',
	},
	vi: {
		start: 'Hai đầu mút {s} và {t}. Mỗi cạnh của dữ liệu vào là một lá của cây. Các đỉnh có đúng hai đỉnh kề, trừ đầu mút, chờ trong hàng đợi: {q}.',
		series: 'Lấy {v}: đỉnh này có đúng hai cạnh, tới {x} và {y}. Rút gọn nối tiếp: xóa {v}; cạnh mới {x}-{y} là nút {name} của cây với hai con {l} và {r}.',
		merge: 'Có hai cạnh {x}-{y}: {l} và {r}. Rút gọn song song: chúng thành một cạnh, là nút {name} của cây. {pushed}',
		stale: 'Lấy {v}: giờ đỉnh này có {k} đỉnh kề, không phải hai. Bỏ qua.',
		good: 'Chỉ còn {s} và {t}, nối bởi một cạnh: đồ thị là nối tiếp-song song. Cây có {k} nút: 2 · {m} − 1.',
		bad: 'Hàng đợi rỗng mà vẫn còn nhiều hơn một cạnh {s}-{t} ({left}): đồ thị không phải nối tiếp-song song với hai đầu mút này.',
	},
};

const T = {
	en: {
		none: 'none',
		pushed: (v: number[]) => (v.length ? `Now ${v.join(' and ')} ${v.length > 1 ? 'have' : 'has'} two neighbors and join${v.length > 1 ? '' : 's'} the queue.` : 'No new vertex reaches two neighbors.'),
		left: (v: number[], e: number) => `${v.length} vertices, ${e} edges`,
	},
	vi: {
		none: 'không có',
		pushed: (v: number[]) => (v.length ? `Giờ ${v.join(' và ')} còn hai đỉnh kề và vào hàng đợi.` : 'Không có đỉnh nào vừa còn đúng hai đỉnh kề.'),
		left: (v: number[], e: number) => `${v.length} đỉnh, ${e} cạnh`,
	},
};

export function* spSteps(input: SpInput, lang: Lang): Generator<Step<SpFrame>> {
	const { n, edges, s, t } = input;
	const tx = T[lang];
	const pos = sameGraph(input, EXAMPLE) ? EXAMPLE_POS : sameGraph(input, BRIDGE) ? BRIDGE_POS : circleLayout(n);
	const nodes: SpNode[] = edges.map(([a, b]) => ({ type: 'E', a, b, l: -1, r: -1, mid: 0, name: `${a}-${b}` }));
	const parent: (number | null)[] = nodes.map(() => null);
	const adj: Map<number, number>[] = Array.from({ length: n + 1 }, () => new Map());
	const gone = new Set<number>();
	const q: number[] = [];
	let pCount = 0;
	const frame = (opt: { nodeMarks?: Record<number, Mark>; edgeMarks?: Record<number, Mark>; extra?: number; verdict?: 'yes' | 'no'; result?: SpFrame['result'] } = {}): SpFrame => {
		const waiting = new Set(q);
		const cur: { id: number; bend?: number }[] = [];
		for (let u = 1; u <= n; u += 1) for (const [v, id] of adj[u]) if (u < v) cur.push({ id });
		if (opt.extra !== undefined) {
			const e = nodes[opt.extra];
			const other = cur.find((c) => c.id === adj[e.a].get(e.b));
			if (other) other.bend = nodes[other.id].a === e.a ? 22 : -22;
			cur.push({ id: opt.extra, bend: -22 });
		}
		return {
			nodes: Array.from({ length: n }, (_, i) => i + 1).map((v) => ({
				v,
				...pos[v - 1],
				sub: v === s ? 's' : v === t ? 't' : undefined,
				mark: opt.nodeMarks?.[v] ?? (gone.has(v) ? 'muted' : v === s || v === t ? 'visited' : waiting.has(v) ? 'candidate' : undefined),
			})),
			edges: cur.map(({ id, bend }) => ({ u: nodes[id].a, v: nodes[id].b, label: nodes[id].type === 'E' ? undefined : nodes[id].name, mark: opt.edgeMarks?.[id], bend })),
			tree: nodes.map((nd, id) => ({ id, parent: parent[id], label: nd.name, mark: opt.edgeMarks?.[id] })),
			queue: [...q],
			verdict: opt.verdict,
			result: opt.result,
		};
	};
	const merge = function* (x: number, y: number, id: number, initial: boolean): Generator<Step<SpFrame>> {
		const old = adj[x].get(y);
		if (old === undefined) {
			adj[x].set(y, id);
			adj[y].set(x, id);
			return;
		}
		pCount += 1;
		const p = nodes.length;
		nodes.push({ type: 'P', a: x, b: y, l: old, r: id, mid: 0, name: `P${pCount}` });
		parent.push(null);
		parent[old] = p;
		parent[id] = p;
		adj[x].set(y, p);
		adj[y].set(x, p);
		const pushed: number[] = [];
		for (const z of [x, y])
			if (z !== s && z !== t && adj[z].size === 2) {
				q.push(z);
				pushed.push(z);
			}
		yield {
			state: frame({ edgeMarks: { [p]: 'active', [old]: 'done', [id]: 'done' } }),
			line: L.merge,
			msg: 'merge',
			args: { x, y, l: nodes[old].name, r: nodes[id].name, name: nodes[p].name, pushed: initial ? '' : tx.pushed(pushed) },
		};
	};
	for (let i = 0; i < edges.length; i += 1) yield* merge(edges[i][0], edges[i][1], i, true);
	for (let v = 1; v <= n; v += 1) if (v !== s && v !== t && adj[v].size === 2) q.push(v);
	yield { state: frame(), line: L.start, msg: 'start', args: { s, t, q: q.join(', ') || tx.none } };
	while (q.length) {
		const v = q.shift()!;
		if (adj[v].size !== 2) {
			if (!gone.has(v)) yield { state: frame({ nodeMarks: { [v]: 'active' } }), line: L.stale, msg: 'stale', args: { v, k: adj[v].size } };
			continue;
		}
		const [[x, e1], [y, e2]] = [...adj[v]].sort((p, r) => p[0] - r[0]);
		adj[v].clear();
		adj[x].delete(v);
		adj[y].delete(v);
		gone.add(v);
		const id = nodes.length;
		nodes.push({ type: 'S', a: x, b: y, l: e1, r: e2, mid: v, name: `S${v}` });
		parent.push(null);
		parent[e1] = id;
		parent[e2] = id;
		const exists = adj[x].has(y);
		if (!exists) {
			adj[x].set(y, id);
			adj[y].set(x, id);
		}
		yield {
			state: frame({ nodeMarks: { [v]: 'active' }, edgeMarks: { [id]: 'active', [e1]: 'done', [e2]: 'done' }, extra: exists ? id : undefined }),
			line: L.series,
			msg: 'series',
			args: { v, x, y, name: nodes[id].name, l: nodes[e1].name, r: nodes[e2].name },
		};
		if (exists) yield* merge(x, y, id, false);
	}
	const left = Array.from({ length: n }, (_, i) => i + 1).filter((v) => !gone.has(v));
	const eLeft = left.reduce((a, v) => a + adj[v].size, 0) / 2;
	if (left.length !== 2 || adj[s].size !== 1 || !adj[s].has(t)) {
		const nodeMarks = Object.fromEntries(left.filter((v) => v !== s && v !== t).map((v) => [v, 'bad' as Mark]));
		yield { state: frame({ nodeMarks, verdict: 'no' }), line: L.bad, msg: 'bad', args: { s, t, left: tx.left(left, eLeft) } };
		return;
	}
	const root = adj[s].get(t)!;
	yield {
		state: frame({ edgeMarks: { [root]: 'active' }, verdict: 'yes', result: { nodes: nodes.map((x) => ({ ...x })), root } }),
		line: L.good,
		msg: 'good',
		args: { s, t, k: nodes.length, m: edges.length },
	};
}

export const MAX_N = 8;
export const MAX_M = 12;

export function parseEdges(text: string): [number, number][] | string {
	const out: [number, number][] = [];
	for (const tok of text.split(/[\s,;]+/).filter(Boolean)) {
		const m = /^(\d+)-(\d+)$/.exec(tok);
		if (!m) return 'edges';
		const [u, v] = [Number(m[1]), Number(m[2])];
		if (u < 1 || v < 1 || u > MAX_N || v > MAX_N) return 'range';
		if (u === v) return 'loop';
		out.push([u, v]);
	}
	if (out.length === 0) return 'edges';
	if (out.length > MAX_M) return 'many';
	return out;
}

export const spDemo: EngineDemo<SpInput, SpFrame> = {
	id: 'sp',
	code: SP_CODE,
	messages,
	errors: {
		en: {
			edges: 'Write edges as u-v, separated by spaces, for example 1-2 2-3.',
			range: `Vertices are 1..${MAX_N}.`,
			loop: 'No loops: the two ends of an edge must differ.',
			many: `At most ${MAX_M} edges.`,
			terminals: 'Terminals: two different vertices that appear in the graph, for example 1 7.',
		},
		vi: {
			edges: 'Viết cạnh dạng u-v, cách nhau bởi dấu cách, ví dụ 1-2 2-3.',
			range: `Đỉnh là 1..${MAX_N}.`,
			loop: 'Không có khuyên: hai đầu của một cạnh phải khác nhau.',
			many: `Tối đa ${MAX_M} cạnh.`,
			terminals: 'Đầu mút: hai đỉnh khác nhau có trong đồ thị, ví dụ 1 7.',
		},
	},
	fields: [
		{ key: 'e', label: { en: 'Edges', vi: 'Các cạnh' }, hint: { en: 'u-v, vertices 1..8, at most 12', vi: 'u-v, đỉnh 1..8, tối đa 12' } },
		{ key: 'st', label: { en: 'Terminals', vi: 'Đầu mút' }, hint: { en: 's t', vi: 's t' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random(rnd) {
		// grow a series-parallel graph; one time in three, add an edge that may break it
		const edges: [number, number][] = [[1, 2]];
		let n = 2;
		const target = randInt(rnd, 5, 7);
		while (n < target) {
			const k = randInt(rnd, 0, edges.length - 1);
			const [x, y] = edges[k];
			n += 1;
			if (rnd() < 0.5) edges[k] = [x, n];
			else edges.push([x, n]);
			edges.push([n, y]);
		}
		if (rnd() < 0.34) {
			const u = randInt(rnd, 1, n);
			const v = randInt(rnd, 1, n);
			if (u !== v && !edges.some(([a, b]) => (a === u && b === v) || (a === v && b === u))) edges.push([u, v]);
		}
		return { n, edges, s: 1, t: 2 };
	},
	format: (i) => ({ e: i.edges.map(([u, v]) => `${u}-${v}`).join(' '), st: `${i.s} ${i.t}` }),
	parse(raw): ParseResult<SpInput> {
		const edges = parseEdges(raw.e ?? '');
		if (typeof edges === 'string') return { ok: false, error: edges };
		const n = Math.max(...edges.flat());
		const st = (raw.st ?? '').split(/[\s,;]+/).filter(Boolean).map(Number);
		if (st.length !== 2 || st.some((v) => !Number.isInteger(v) || v < 1 || v > n) || st[0] === st[1]) return { ok: false, error: 'terminals' };
		return { ok: true, value: { n, edges, s: st[0], t: st[1] } };
	},
	run: (input, lang) => spSteps(input, lang),
};
