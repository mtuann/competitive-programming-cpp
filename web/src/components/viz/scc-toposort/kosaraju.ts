/**
 * Kosaraju's SCC algorithm on the graph-algo engine, running the lines of templates/graphs/scc-kosaraju.cpp
 * (explicit stacks, vertices 1..n). The engine works on ids 0..n-1; every vertex this file prints is id + 1
 * (`base: 1`), so messages, panels and the drawing match the template.
 */
import template from '../../../../../templates/graphs/scc-kosaraju.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const code = extractBlock(template, 'SCC kosaraju(const');
export const kosarajuLines = lineTable(code, {
	rev: 'radj[v].push_back(u);',
	start1: ['// Pass 1', 'st.push_back(s);'],
	push: ['if (!seen[v]) {', 'st.push_back(v);'],
	finish: 'order.push_back(u);',
	start2: 'r.comp[s] = ++r.count;',
	scan: ['// Pass 2', 'for (int v : radj[u]) {'],
	assign: 'r.comp[v] = r.count;',
	ret: 'return r;',
});
const L = kosarajuLines;

export const messages = {
	en: {
		rev: 'Build the reversed graph radj: every edge u → v is stored as v → u. Pass 2 will follow the arrows backwards.',
		start1: 'Pass 1 starts a DFS at {s}, the smallest vertex not seen yet.',
		push: 'Edge {u} → {v}: {v} is new, mark it seen and push it. The stack is the current DFS path.',
		finish: '{u} has no unexplored edge left: it finishes and goes to position {k} of order. Everything reachable from {u} finished before it.',
		start2: 'Pass 2: the unlabelled vertex with the latest finish is {s}. It starts component {c}.',
		assign: 'Reversed edge {u} ← {v} (original {v} → {u}): {v} reaches {u} and is not labelled, so {v} joins component {c}.',
		blocked: 'Original edge {v} → {u} also points into {u}, but {v} already belongs to component {d}: the search stops there. Earlier components cannot be entered.',
		done: 'Every vertex is labelled: {c} components. Every edge u → v has comp[u] ≤ comp[v], so the ids are a topological order of the condensation.',
	},
	vi: {
		rev: 'Dựng đồ thị ngược radj: mỗi cạnh u → v được lưu thành v → u. Lượt 2 sẽ đi ngược chiều mũi tên.',
		start1: 'Lượt 1 bắt đầu DFS tại {s}, đỉnh nhỏ nhất chưa thăm.',
		push: 'Cạnh {u} → {v}: {v} chưa thăm, đánh dấu và đẩy vào ngăn xếp. Ngăn xếp chính là đường DFS hiện tại.',
		finish: '{u} không còn cạnh nào chưa xét: {u} kết thúc và vào vị trí {k} của order. Mọi đỉnh đi tới được từ {u} đều kết thúc trước nó.',
		start2: 'Lượt 2: đỉnh chưa gán nhãn có thời điểm kết thúc muộn nhất là {s}. Nó mở thành phần {c}.',
		assign: 'Cạnh ngược {u} ← {v} (cạnh gốc {v} → {u}): {v} đi tới được {u} và chưa có nhãn, nên {v} vào thành phần {c}.',
		blocked: 'Cạnh gốc {v} → {u} cũng đi vào {u}, nhưng {v} đã thuộc thành phần {d}: việc tìm kiếm dừng ở đó. Không thể đi vào các thành phần trước.',
		done: 'Mọi đỉnh đã có nhãn: {c} thành phần. Mọi cạnh u → v có comp[u] ≤ comp[v], nên các nhãn là một thứ tự tô-pô của đồ thị co.',
	},
};

export interface KosarajuResult {
	/** comp[v] in 1..count, engine ids 0..n-1 */
	comp: number[];
	count: number;
	/** finish order of pass 1, engine ids */
	order: number[];
}

/** The template's algorithm, steps labelled 1..n. */
export function* kosarajuSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
	const radj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
	g.edges.forEach((e, id) => {
		adj[e.u].push({ to: e.v, id });
	});
	for (let u = 0; u < n; u += 1) for (const a of adj[u]) radj[a.to].push({ to: u, id: a.id });
	const c = new Canvas(g);
	const seen = Array(n).fill(false);
	const it = Array(n).fill(0);
	const order: number[] = [];
	const comp = Array(n).fill(0);
	let count = 0;
	let st: number[] = [];
	const lab = (v: number) => v + 1;
	const panels = (pass: 1 | 2): Panel[] => [
		pass === 1
			? { kind: 'stack', title: { en: 'Stack st (DFS path)', vi: 'Ngăn xếp st (đường DFS)' }, items: st.map(lab), marks: st.map((_, i) => (i === st.length - 1 ? 'active' : 'candidate')) }
			: { kind: 'stack', title: { en: 'Stack st (pass 2)', vi: 'Ngăn xếp st (lượt 2)' }, items: st.map(lab), marks: st.map(() => 'active') },
		{ kind: 'array', title: { en: 'order (by finish time)', vi: 'order (theo thời điểm kết thúc)' }, values: order.map(lab), indexBase: 1 },
		{
			kind: 'table',
			title: { en: 'comp[v]', vi: 'comp[v]' },
			rows: [comp.map((x) => (x ? x : ''))],
			rowHeaders: ['comp'],
			colHeaders: Array.from({ length: n }, (_, v) => v + 1),
		},
	];

	yield c.step('rev', { line: L.rev, panels: panels(1) });
	// Pass 1
	for (let s = 0; s < n; s += 1) {
		if (seen[s]) continue;
		seen[s] = true;
		st.push(s);
		c.mark[s] = 'candidate';
		yield c.step('start1', { line: L.start1, vars: { s: lab(s) }, args: { s: lab(s) }, nodeMarks: { [s]: 'active' }, panels: panels(1) });
		while (st.length) {
			const u = st[st.length - 1];
			if (it[u] < adj[u].length) {
				const { to: v, id } = adj[u][it[u]++];
				if (!seen[v]) {
					seen[v] = true;
					st.push(v);
					c.mark[v] = 'candidate';
					c.edgeMark[id] = 'visited';
					yield c.step('push', { line: L.push, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v) }, nodeMarks: { [v]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panels(1) });
				}
			} else {
				order.push(u);
				st.pop();
				c.mark[u] = 'visited';
				c.sub[u] = `f=${order.length}`;
				yield c.step('finish', { line: L.finish, vars: { u: lab(u) }, args: { u: lab(u), k: order.length }, nodeMarks: { [u]: 'active' }, panels: panels(1) });
			}
		}
	}
	// Pass 2
	for (let e = 0; e < g.edges.length; e += 1) c.edgeMark[e] = undefined;
	for (let v = 0; v < n; v += 1) c.mark[v] = 'muted';
	st = [];
	for (let i = n - 1; i >= 0; i -= 1) {
		const s = order[i];
		if (comp[s]) continue;
		comp[s] = ++count;
		const members = [s];
		c.mark[s] = 'active';
		c.sub[s] = `c=${count}`;
		st.push(s);
		yield c.step('start2', { line: L.start2, vars: { s: lab(s), c: count }, args: { s: lab(s), c: count }, panels: panels(2) });
		while (st.length) {
			const u = st.pop()!;
			for (const { to: v, id } of radj[u]) {
				if (!comp[v]) {
					comp[v] = count;
					st.push(v);
					members.push(v);
					c.mark[v] = 'active';
					c.sub[v] = `c=${count}`;
					c.edgeMark[id] = 'active';
					yield c.step('assign', { line: L.assign, vars: { u: lab(u), v: lab(v), c: count }, args: { u: lab(u), v: lab(v), c: count }, edgeMarks: { [id]: 'active' }, panels: panels(2) });
				} else if (comp[v] !== count) {
					yield c.step('blocked', { line: L.scan, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v), d: comp[v] }, nodeMarks: { [v]: 'bad' }, edgeMarks: { [id]: 'bad' }, panels: panels(2) });
				}
			}
		}
		for (const v of members) c.mark[v] = 'done';
		g.edges.forEach((e, id) => {
			if (comp[e.u] === count && comp[e.v] === count) c.edgeMark[id] = 'done';
			else if (c.edgeMark[id] === 'active') c.edgeMark[id] = undefined;
		});
	}
	const result: KosarajuResult = { comp: [...comp], count, order: [...order] };
	yield c.step('done', { line: L.ret, args: { c: count }, panels: panels(2), result: result as unknown as Record<string, unknown> });
}

/** The page's worked example (vertices 1..8 in the text; ids 0..7 here). */
export const EXAMPLE: GraphInput = {
	n: 8,
	directed: true,
	weighted: false,
	edges: [
		[1, 2],
		[2, 3],
		[3, 1],
		[3, 4],
		[4, 5],
		[5, 4],
		[2, 6],
		[6, 7],
		[7, 8],
		[8, 7],
		[5, 7],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};
/** Coins of the worked example, k[1..8] (index 0 unused). */
export const COINS = [0, 2, 1, 3, 4, 1, 9, 2, 3];

/** Hand positions: component {1,2,3} left, {4,5} and {6} in the middle, {7,8} right. */
export const POSITIONS = [
	{ x: 0.06, y: 0.5 },
	{ x: 0.26, y: 0.12 },
	{ x: 0.26, y: 0.88 },
	{ x: 0.5, y: 0.88 },
	{ x: 0.72, y: 0.88 },
	{ x: 0.5, y: 0.12 },
	{ x: 0.94, y: 0.5 },
	{ x: 0.72, y: 0.12 },
];

/** Random directed graph with cycles: 5..8 vertices, a random DAG backbone plus 2..3 back edges. */
export function randomCyclic(rand: () => number): GraphInput {
	const n = 5 + Math.floor(rand() * 4);
	const r = (k: number) => Math.floor(rand() * k);
	const perm = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
	const set = new Set<string>();
	const edges: { u: number; v: number; w: number }[] = [];
	const add = (a: number, b: number) => {
		if (a === b || set.has(`${a}-${b}`) || set.has(`${b}-${a}`)) return;
		set.add(`${a}-${b}`);
		edges.push({ u: a, v: b, w: 1 });
	};
	for (let i = 1; i < n; i += 1) add(perm[Math.max(0, i - 1 - r(2))], perm[i]);
	for (let k = 0; k < 2; k += 1) add(perm[r(n)], perm[r(n)]);
	for (let k = 0, back = 2 + r(2); k < back; k += 1) {
		const i = r(n);
		const j = r(n);
		if (i > j) add(perm[i], perm[j]);
	}
	return { n, directed: true, weighted: false, edges };
}

const legend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'active', label: { en: 'current vertex / edge', vi: 'đỉnh / cạnh đang xét' } },
	{ mark: 'candidate', label: { en: 'on the pass-1 stack', vi: 'trên ngăn xếp lượt 1' } },
	{ mark: 'visited', label: { en: 'finished in pass 1 (f = finish position)', vi: 'đã kết thúc ở lượt 1 (f = vị trí kết thúc)' } },
	{ mark: 'done', label: { en: 'component labelled (c = id)', vi: 'thành phần đã gán nhãn (c = nhãn)' } },
	{ mark: 'bad', label: { en: 'edge into an earlier component', vi: 'cạnh đi vào thành phần trước' } },
];

export const kosarajuDef: GraphAlgoDef = {
	key: 'kosaraju',
	code,
	messages,
	directed: true,
	weighted: false,
	example: EXAMPLE,
	positions: POSITIONS,
	layout: 'circle',
	base: 1,
	random: randomCyclic,
	legend,
	run: kosarajuSteps,
};
