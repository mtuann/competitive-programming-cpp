/**
 * Triangle enumeration by degree orientation (graph-algo engine). Runs orient_by_degree and for_each_triangle of
 * templates/graphs/triangle-enumeration.cpp line by line: vertices 1..n as in the template (base: 1; the engine
 * gives 0-based ids, so every printed vertex is id + 1).
 */
import template from '../../../../../templates/graphs/triangle-enumeration.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const CODE = `${extractBlock(template, 'vector<vector<int>> orient_by_degree(')}\n\n${extractBlock(template, 'void for_each_triangle(')}`;
export const L = lineTable(CODE, {
	orient: 'if (before(u, v)) out[u].push_back(v);',
	markOn: 'mark[c] = 1;',
	forB: 'for (int b : out[a])',
	check: 'if (mark[c]) f(a, b, c);',
	markOff: 'mark[c] = 0;',
});

/** The worked example of the page: 6 vertices, 9 edges, 4 triangles. Vertices 1..6. */
export const EXAMPLE_EDGES: [number, number][] = [
	[1, 2],
	[1, 3],
	[2, 3],
	[2, 4],
	[3, 4],
	[3, 5],
	[4, 5],
	[3, 6],
	[5, 6],
];
export const EXAMPLE: GraphInput = {
	n: 6,
	directed: false,
	weighted: false,
	edges: EXAMPLE_EDGES.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};
export const POSITIONS = [
	{ x: 0.05, y: 0.5 },
	{ x: 0.3, y: 0.05 },
	{ x: 0.45, y: 0.6 },
	{ x: 0.65, y: 0.05 },
	{ x: 0.85, y: 0.6 },
	{ x: 0.6, y: 1.0 },
];

export const messages = {
	en: {
		orient:
			'Degrees {degs}. Every edge points from the endpoint with the smaller (degree, id) to the other one. Vertex {top} (largest degree) comes last, so its out-list is empty. The largest out-degree is {maxOut} ≤ √(2m) = {bound}.',
		mark: 'a = {a}: mark its out-neighbors {outs}. Every triangle whose lowest vertex is {a} uses two of them.',
		markNone: 'a = {a}: out(a) is empty, so no triangle has {a} as its lowest vertex.',
		scanB: 'b = {b} (edge {a}→{b}): scan out({b}) = {outb} for a marked vertex.',
		scanBNone: 'b = {b} (edge {a}→{b}): out({b}) is empty, nothing to check.',
		hit: '{c} is marked: {a}→{b}, {b}→{c} and {a}→{c} are all edges. Triangle {a}-{b}-{c} (number {k}).',
		miss: '{c} is not marked: {a} and {c} are not joined, no triangle here.',
		unmark: 'Unmark out({a}) before the next a.',
		done: 'Done: {k} triangles, {checks} checks of the form "is c marked?" (one per edge b→c behind an edge a→b).',
	},
	vi: {
		orient:
			'Bậc {degs}. Mỗi cạnh hướng từ đầu mút có (bậc, chỉ số) nhỏ hơn sang đầu kia. Đỉnh {top} (bậc lớn nhất) đứng cuối, nên danh sách ra của nó rỗng. Bậc ra lớn nhất là {maxOut} ≤ √(2m) = {bound}.',
		mark: 'a = {a}: đánh dấu các đỉnh ra {outs}. Mọi tam giác có đỉnh thấp nhất là {a} dùng hai trong số chúng.',
		markNone: 'a = {a}: out(a) rỗng, nên không tam giác nào có {a} là đỉnh thấp nhất.',
		scanB: 'b = {b} (cạnh {a}→{b}): duyệt out({b}) = {outb} để tìm đỉnh đã đánh dấu.',
		scanBNone: 'b = {b} (cạnh {a}→{b}): out({b}) rỗng, không có gì để kiểm tra.',
		hit: '{c} đã được đánh dấu: {a}→{b}, {b}→{c} và {a}→{c} đều là cạnh. Tam giác {a}-{b}-{c} (thứ {k}).',
		miss: '{c} chưa được đánh dấu: {a} và {c} không nối nhau, không có tam giác ở đây.',
		unmark: 'Bỏ đánh dấu out({a}) trước khi sang a tiếp theo.',
		done: 'Xong: {k} tam giác, {checks} lần kiểm tra "c đã đánh dấu chưa?" (mỗi cạnh b→c đứng sau một cạnh a→b một lần).',
	},
};

export interface Oriented {
	n: number;
	deg: number[];
	/** out[v] for v = 1..n (index 0 unused), in input order, as in the template */
	out: number[][];
	/** input edge index of the oriented edge u -> v, key `${u}>${v}` (1-based) */
	edgeId: Map<string, number>;
}

/** orient_by_degree of the template, 1-based. */
export function orient(g: GraphInput): Oriented {
	const n = g.n;
	const deg = Array(n + 1).fill(0);
	for (const e of g.edges) (deg[e.u + 1]++, deg[e.v + 1]++);
	const before = (u: number, v: number) => deg[u] < deg[v] || (deg[u] === deg[v] && u < v);
	const out: number[][] = Array.from({ length: n + 1 }, () => []);
	const edgeId = new Map<string, number>();
	g.edges.forEach((e, i) => {
		const u = e.u + 1;
		const v = e.v + 1;
		const [a, b] = before(u, v) ? [u, v] : [v, u];
		out[a].push(b);
		edgeId.set(`${a}>${b}`, i);
	});
	return { n, deg, out, edgeId };
}

/** Plain list of triangles in the order the template reports them, plus the number of mark checks. */
export function enumerate(g: GraphInput) {
	const o = orient(g);
	const tri: [number, number, number][] = [];
	let checks = 0;
	const mark = Array(o.n + 1).fill(false);
	for (let a = 1; a <= o.n; a += 1) {
		for (const c of o.out[a]) mark[c] = true;
		for (const b of o.out[a])
			for (const c of o.out[b]) {
				checks += 1;
				if (mark[c]) tri.push([a, b, c]);
			}
		for (const c of o.out[a]) mark[c] = false;
	}
	return { tri, checks, maxOut: Math.max(0, ...o.out.map((x) => x.length)), m: g.edges.length };
}

const list = (xs: number[]) => (xs.length ? `{${xs.join(', ')}}` : '∅');

export function* triangleSteps(g: GraphInput): Generator<GAStep> {
	const o = orient(g);
	const c0 = new Canvas(g);
	const n = o.n;
	const mark = Array(n + 1).fill(false);
	const found: string[] = [];
	let checks = 0;
	const maxOut = Math.max(0, ...o.out.map((x) => x.length));
	const bound = Math.sqrt(2 * g.edges.length).toFixed(1);
	for (let v = 1; v <= n; v += 1) c0.sub[v - 1] = `d=${o.deg[v]}`;
	const eid = (a: number, b: number) => o.edgeId.get(`${a}>${b}`)!;
	const panels = (): Panel[] => [
		{
			kind: 'table',
			title: { en: 'out(v): edges leave v toward a higher (degree, id)', vi: 'out(v): cạnh đi từ v sang (bậc, chỉ số) cao hơn' },
			rowHeaders: ['out', 'mark'],
			colHeaders: Array.from({ length: n }, (_, i) => i + 1),
			rows: [
				Array.from({ length: n }, (_, i) => (o.out[i + 1].length ? o.out[i + 1].join(',') : '–')),
				Array.from({ length: n }, (_, i) => (mark[i + 1] ? '✓' : '')),
			],
			marks: Object.fromEntries(Array.from({ length: n }, (_, i) => [`1,${i}`, mark[i + 1] ? ('candidate' as Mark) : undefined])),
		},
		{
			kind: 'chips',
			title: { en: 'triangles found', vi: 'tam giác đã tìm thấy' },
			items: found.map((t) => ({ text: t, mark: 'done' as Mark })),
		},
	];
	const degs = Array.from({ length: n }, (_, i) => `${i + 1}:${o.deg[i + 1]}`).join(' ');
	let top = 1;
	for (let v = 2; v <= n; v += 1) if (o.deg[v] > o.deg[top] || (o.deg[v] === o.deg[top] && v > top)) top = v;
	yield c0.step('orient', { line: L.orient, args: { degs, maxOut, bound, top }, panels: panels() });
	const c = c0;
	for (let a = 1; a <= n; a += 1) {
		const nodeA: Record<number, Mark> = { [a - 1]: 'active' };
		if (!o.out[a].length) {
			yield c.step('markNone', { line: L.markOn, vars: { a }, args: { a }, nodeMarks: nodeA, panels: panels() });
			continue;
		}
		for (const x of o.out[a]) mark[x] = true;
		const markedNodes = () => {
			const r: Record<number, Mark> = {};
			for (let v = 1; v <= n; v += 1) if (mark[v]) r[v - 1] = 'candidate';
			r[a - 1] = 'active';
			return r;
		};
		const outEdges = Object.fromEntries(o.out[a].map((x) => [eid(a, x), 'candidate' as Mark]));
		yield c.step('mark', { line: L.markOn, vars: { a }, args: { a, outs: list(o.out[a]) }, nodeMarks: markedNodes(), edgeMarks: outEdges, panels: panels() });
		for (const b of o.out[a]) {
			const nb = { ...markedNodes(), [b - 1]: 'visited' as Mark };
			const eab = { ...outEdges, [eid(a, b)]: 'active' as Mark };
			if (!o.out[b].length) {
				yield c.step('scanBNone', { line: L.forB, vars: { a, b }, args: { a, b }, nodeMarks: nb, edgeMarks: eab, panels: panels() });
				continue;
			}
			yield c.step('scanB', { line: L.forB, vars: { a, b }, args: { a, b, outb: list(o.out[b]) }, nodeMarks: nb, edgeMarks: eab, panels: panels() });
			for (const x of o.out[b]) {
				checks += 1;
				const ebc = eid(b, x);
				if (mark[x]) {
					found.push(`${a}-${b}-${x}`);
					for (const id of [eid(a, b), ebc, eid(a, x)]) c.edgeMark[id] = 'done';
					yield c.step('hit', {
						line: L.check,
						vars: { a, b, c: x },
						args: { a, b, c: x, k: found.length },
						nodeMarks: { ...nb, [x - 1]: 'done', [a - 1]: 'done', [b - 1]: 'done' },
						edgeMarks: { [eid(a, b)]: 'done', [ebc]: 'done', [eid(a, x)]: 'done' },
						panels: panels(),
					});
				} else {
					yield c.step('miss', {
						line: L.check,
						vars: { a, b, c: x },
						args: { a, b, c: x },
						nodeMarks: { ...nb, [x - 1]: 'bad' },
						edgeMarks: { ...eab, [ebc]: 'bad' },
						panels: panels(),
					});
				}
			}
		}
		for (const x of o.out[a]) mark[x] = false;
	}
	yield c.step('done', { line: L.markOff, args: { k: found.length, checks }, panels: panels(), result: { triangles: found.length, checks, found: [...found] } });
}

export const triangleDef: GraphAlgoDef = {
	key: 'tri',
	code: CODE,
	messages,
	directed: false,
	weighted: false,
	base: 1,
	example: EXAMPLE,
	positions: POSITIONS,
	layout: 'circle',
	legend: [
		{ mark: 'active', label: { en: 'a (lowest vertex) / edge a→b', vi: 'a (đỉnh thấp nhất) / cạnh a→b' } },
		{ mark: 'candidate', label: { en: 'marked: out(a)', vi: 'đã đánh dấu: out(a)' } },
		{ mark: 'visited', label: { en: 'b', vi: 'b' } },
		{ mark: 'done', label: { en: 'triangle found', vi: 'tam giác tìm thấy' } },
		{ mark: 'bad', label: { en: 'c not marked', vi: 'c chưa đánh dấu' } },
	],
	run: (g: GraphInput) => triangleSteps(g),
};
