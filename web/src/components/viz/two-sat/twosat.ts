/**
 * 2-SAT on the graph-algo engine: Kosaraju on the implication graph, then the assignment, running the lines of
 * TwoSat::solve() in templates/graphs/two-sat.cpp. Variables are 1..N; literal "x_i" is vertex i and "¬x_i" is
 * vertex i + N (the template's encoding), so the drawing (base 1) shows the template's vertex numbers and every
 * node carries its literal name as a subtitle. The engine works on ids 0..2N-1 inside.
 */
import template from '../../../../../templates/graphs/two-sat.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const code = extractBlock(template, 'bool solve() {');
export const twoSatLines = lineTable(code, {
	rev: 'radj[v].push_back(u);',
	start1: ['// Pass 1', 'st.push_back(s);'],
	push: ['if (!seen[v]) {', 'st.push_back(v);'],
	finish: 'order.push_back(u);',
	start2: 'comp[s] = ++count;',
	scan: ['// Pass 2', 'for (int v : radj[u]) {'],
	assign: 'comp[v] = count;',
	conflict: 'if (comp[i] == comp[i + n]) return false;',
	decide: 'value[i] = comp[i] > comp[i + n];',
	ret: 'return true;',
});
const L = twoSatLines;

export const messages = {
	en: {
		rev: 'The implication graph has {m} edges, two per clause. Build the reversed graph radj for pass 2.',
		start1: 'Pass 1 starts a DFS at vertex {s} ({ls}), the smallest vertex not seen yet.',
		push: 'Edge {u} → {v} ({lu} ⇒ {lv}): {v} is new, mark it seen and push it.',
		finish: '{u} ({lu}) has no unexplored edge left: it finishes at position {k} of order.',
		start2: 'Pass 2: the unlabelled vertex with the latest finish is {s} ({ls}). It starts component {c}.',
		assign: 'Reversed edge: {v} ({lv}) implies {u} ({lu}) and is not labelled, so it joins component {c}.',
		blocked: 'Edge {v} → {u} ({lv} ⇒ {lu}) comes from component {d}, which is already finished: the search stops there.',
		decide: 'x{i}: comp[{t}] = {ct}, comp[{f}] = {cf}. The literal with the larger id comes later in the order, so x{i} = {val}.',
		conflict: 'x{i}: comp[{t}] = comp[{f}] = {ct}. x{i} and ¬x{i} imply each other: no assignment exists.',
		done: 'Every variable is set: {vals}. Every clause has a true literal.',
		impossible: 'solve() returns false: print IMPOSSIBLE.',
	},
	vi: {
		rev: 'Đồ thị kéo theo có {m} cạnh, hai cạnh cho mỗi mệnh đề. Dựng đồ thị ngược radj cho lượt 2.',
		start1: 'Lượt 1 bắt đầu DFS tại đỉnh {s} ({ls}), đỉnh nhỏ nhất chưa thăm.',
		push: 'Cạnh {u} → {v} ({lu} ⇒ {lv}): {v} chưa thăm, đánh dấu và đẩy vào ngăn xếp.',
		finish: '{u} ({lu}) không còn cạnh nào chưa xét: kết thúc ở vị trí {k} của order.',
		start2: 'Lượt 2: đỉnh chưa gán nhãn kết thúc muộn nhất là {s} ({ls}). Nó mở thành phần {c}.',
		assign: 'Cạnh ngược: {v} ({lv}) kéo theo {u} ({lu}) và chưa có nhãn, nên vào thành phần {c}.',
		blocked: 'Cạnh {v} → {u} ({lv} ⇒ {lu}) đi ra từ thành phần {d} đã xong: việc tìm kiếm dừng ở đó.',
		decide: 'x{i}: comp[{t}] = {ct}, comp[{f}] = {cf}. Literal có nhãn lớn hơn đứng sau trong thứ tự, nên x{i} = {val}.',
		conflict: 'x{i}: comp[{t}] = comp[{f}] = {ct}. x{i} và ¬x{i} kéo theo nhau: không có cách gán nào.',
		done: 'Mọi biến đã có giá trị: {vals}. Mọi mệnh đề đều có một literal đúng.',
		impossible: 'solve() trả về false: in IMPOSSIBLE.',
	},
};

/** Literal name of engine id v (0..2N-1) when there are N variables. */
export const litName = (v: number, N: number) => (v < N ? `x${v + 1}` : `¬x${v - N + 1}`);

export interface TwoSatResult {
	/** comp[v] for engine ids 0..2N-1, Kosaraju ids 1..count (topological order) */
	comp: number[];
	count: number;
	/** pass-1 finish order, engine ids */
	order: number[];
	/** value[1..N] as 0/1 (index 0 unused), or null when unsatisfiable */
	value: number[] | null;
}

/** TwoSat::solve() on an implication graph with 2N vertices (N = g.n / 2). */
export function* twoSatSteps(g: GraphInput): Generator<GAStep> {
	const n2 = g.n;
	const N = n2 / 2;
	const adj: { to: number; id: number }[][] = Array.from({ length: n2 }, () => []);
	const radj: { to: number; id: number }[][] = Array.from({ length: n2 }, () => []);
	g.edges.forEach((e, id) => adj[e.u].push({ to: e.v, id }));
	for (let u = 0; u < n2; u += 1) for (const a of adj[u]) radj[a.to].push({ to: u, id: a.id });
	const c = new Canvas(g);
	for (let v = 0; v < n2; v += 1) c.sub[v] = litName(v, N);
	const seen = Array(n2).fill(false);
	const it = Array(n2).fill(0);
	const order: number[] = [];
	const comp = Array(n2).fill(0);
	let count = 0;
	let st: number[] = [];
	const lab = (v: number) => v + 1;
	const lit = (v: number) => litName(v, N);
	const heads = Array.from({ length: n2 }, (_, v) => lit(v));
	const value: (number | undefined)[] = Array(N).fill(undefined);
	const panels = (pass: 1 | 2 | 3, compMarks: Record<string, Mark | undefined> = {}): Panel[] => {
		const out: Panel[] = [];
		if (pass === 1)
			out.push({ kind: 'stack', title: { en: 'Stack st (DFS path)', vi: 'Ngăn xếp st (đường DFS)' }, items: st.map(lab), marks: st.map((_, i) => (i === st.length - 1 ? 'active' : 'candidate')) });
		if (pass === 2) out.push({ kind: 'stack', title: { en: 'Stack st (pass 2)', vi: 'Ngăn xếp st (lượt 2)' }, items: st.map(lab), marks: st.map(() => 'active') });
		if (pass !== 3) out.push({ kind: 'array', title: { en: 'order (by finish time)', vi: 'order (theo thời điểm kết thúc)' }, values: order.map(lab), indexBase: 1 });
		out.push({
			kind: 'table',
			title: { en: 'comp[v] (v = vertex, literal below)', vi: 'comp[v] (v = đỉnh, literal ở dưới)' },
			rows: [heads, comp.map((x) => (x ? x : ''))],
			rowHeaders: ['lit', 'comp'],
			colHeaders: Array.from({ length: n2 }, (_, v) => v + 1),
			marks: compMarks,
		});
		if (pass === 3)
			out.push({
				kind: 'table',
				title: { en: 'value[i]', vi: 'value[i]' },
				rows: [value.map((x) => (x === undefined ? '' : x))],
				rowHeaders: ['value'],
				colHeaders: Array.from({ length: N }, (_, i) => `x${i + 1}`),
			});
		return out;
	};

	yield c.step('rev', { line: L.rev, args: { m: g.edges.length }, panels: panels(1) });
	for (let s = 0; s < n2; s += 1) {
		if (seen[s]) continue;
		seen[s] = true;
		st.push(s);
		c.mark[s] = 'candidate';
		yield c.step('start1', { line: L.start1, args: { s: lab(s), ls: lit(s) }, nodeMarks: { [s]: 'active' }, panels: panels(1) });
		while (st.length) {
			const u = st[st.length - 1];
			if (it[u] < adj[u].length) {
				const { to: v, id } = adj[u][it[u]++];
				if (!seen[v]) {
					seen[v] = true;
					st.push(v);
					c.mark[v] = 'candidate';
					c.edgeMark[id] = 'visited';
					yield c.step('push', { line: L.push, args: { u: lab(u), v: lab(v), lu: lit(u), lv: lit(v) }, nodeMarks: { [v]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panels(1) });
				}
			} else {
				order.push(u);
				st.pop();
				c.mark[u] = 'visited';
				yield c.step('finish', { line: L.finish, args: { u: lab(u), lu: lit(u), k: order.length }, nodeMarks: { [u]: 'active' }, panels: panels(1) });
			}
		}
	}
	for (let e = 0; e < g.edges.length; e += 1) c.edgeMark[e] = undefined;
	for (let v = 0; v < n2; v += 1) c.mark[v] = 'muted';
	st = [];
	for (let i = n2 - 1; i >= 0; i -= 1) {
		const s = order[i];
		if (comp[s]) continue;
		comp[s] = ++count;
		const members = [s];
		c.mark[s] = 'active';
		st.push(s);
		yield c.step('start2', { line: L.start2, args: { s: lab(s), ls: lit(s), c: count }, panels: panels(2) });
		while (st.length) {
			const u = st.pop()!;
			for (const { to: v, id } of radj[u]) {
				if (!comp[v]) {
					comp[v] = count;
					st.push(v);
					members.push(v);
					c.mark[v] = 'active';
					c.edgeMark[id] = 'active';
					yield c.step('assign', { line: L.assign, args: { u: lab(u), v: lab(v), lu: lit(u), lv: lit(v), c: count }, edgeMarks: { [id]: 'active' }, panels: panels(2) });
				} else if (comp[v] !== count) {
					yield c.step('blocked', { line: L.scan, args: { u: lab(u), v: lab(v), lu: lit(u), lv: lit(v), d: comp[v] }, nodeMarks: { [v]: 'bad' }, edgeMarks: { [id]: 'bad' }, panels: panels(2) });
				}
			}
		}
		for (const v of members) c.mark[v] = 'visited';
		g.edges.forEach((e, id) => {
			if (comp[e.u] === count && comp[e.v] === count) c.edgeMark[id] = 'visited';
			else if (c.edgeMark[id] === 'active') c.edgeMark[id] = undefined;
		});
	}
	// Read the assignment.
	for (let v = 0; v < n2; v += 1) c.mark[v] = undefined;
	for (let e = 0; e < g.edges.length; e += 1) c.edgeMark[e] = undefined;
	const base = { comp: [...comp], count, order: [...order] };
	for (let i = 0; i < N; i += 1) {
		const t = i;
		const f = i + N;
		const args = { i: i + 1, t: t + 1, f: f + 1, ct: comp[t], cf: comp[f] };
		const cm = { [`1,${t}`]: 'active', [`1,${f}`]: 'active' } as Record<string, Mark>;
		if (comp[t] === comp[f]) {
			c.mark[t] = 'bad';
			c.mark[f] = 'bad';
			yield c.step('conflict', { line: L.conflict, args, panels: panels(3, { [`1,${t}`]: 'bad', [`1,${f}`]: 'bad' }) });
			const result: TwoSatResult = { ...base, value: null };
			yield c.step('impossible', { line: L.conflict, panels: panels(3), result: result as unknown as Record<string, unknown> });
			return;
		}
		const val = comp[t] > comp[f] ? 1 : 0;
		value[i] = val;
		c.mark[val ? t : f] = 'done';
		c.mark[val ? f : t] = 'muted';
		yield c.step('decide', { line: L.decide, args: { ...args, val }, nodeMarks: {}, panels: panels(3, cm) });
	}
	const result: TwoSatResult = { ...base, value: [0, ...(value as number[])] };
	const vals = value.map((x, i) => `x${i + 1}=${x}`).join(', ');
	yield c.step('done', { line: L.ret, args: { vals }, panels: panels(3), result: result as unknown as Record<string, unknown> });
}

/* ------------------------------------------------------------------ inputs */

/** A clause as two literals, each [variable 1..N, value]. */
export type Clause = [[number, boolean], [number, boolean]];

/** The implication graph of a formula, edges in the template's order (not p -> q, then not q -> p). */
export function implicationGraph(N: number, clauses: Clause[]): GraphInput {
	const lit = ([x, val]: [number, boolean]) => (val ? x - 1 : x - 1 + N);
	const neg = (v: number) => (v < N ? v + N : v - N);
	const edges: { u: number; v: number; w: number }[] = [];
	for (const [a, b] of clauses) {
		const p = lit(a);
		const q = lit(b);
		edges.push({ u: neg(p), v: q, w: 1 });
		edges.push({ u: neg(q), v: p, w: 1 });
	}
	return { n: 2 * N, directed: true, weighted: false, edges };
}

/** The Giant Pizza sample: (x1 ∨ x2), (¬x1 ∨ x3), (x4 ∨ ¬x2), with 5 toppings. */
export const SAMPLE_CLAUSES: Clause[] = [
	[
		[1, true],
		[2, true],
	],
	[
		[1, false],
		[3, true],
	],
	[
		[4, true],
		[2, false],
	],
];
export const EXAMPLE: GraphInput = implicationGraph(5, SAMPLE_CLAUSES);

/** x_i on the top row, ¬x_i under it. */
export function twoRowPositions(N: number) {
	return Array.from({ length: 2 * N }, (_, v) => ({ x: 0.08 + (0.84 * (v % N)) / Math.max(1, N - 1), y: v < N ? 0.12 : 0.88 }));
}

/** Random formula: 3..5 variables, 3..7 distinct clauses (no tautologies), as its implication graph. */
export function randomFormula(rand: () => number): GraphInput {
	const N = 3 + Math.floor(rand() * 3);
	const k = 3 + Math.floor(rand() * 5);
	const seen = new Set<string>();
	const clauses: Clause[] = [];
	for (let tries = 0; clauses.length < k && tries < 200; tries += 1) {
		const a: [number, boolean] = [1 + Math.floor(rand() * N), rand() < 0.5];
		const b: [number, boolean] = [1 + Math.floor(rand() * N), rand() < 0.5];
		if (a[0] === b[0]) continue;
		const g = implicationGraph(N, [[a, b]]);
		const keys = g.edges.map((e) => `${e.u}>${e.v}`);
		if (keys.some((x) => seen.has(x))) continue;
		keys.forEach((x) => seen.add(x));
		clauses.push([a, b]);
	}
	return implicationGraph(N, clauses);
}

/** The editor graph must be an implication graph: 2N vertices and every edge u → v paired with ¬v → ¬u. */
export function checkImplication(g: GraphInput) {
	if (g.n % 2 !== 0)
		return {
			en: `An implication graph has an even number of vertices (x1..xN, then ¬x1..¬xN); this one has ${g.n}. Add n=${g.n + 1}.`,
			vi: `Đồ thị kéo theo có số đỉnh chẵn (x1..xN, rồi ¬x1..¬xN); đồ thị này có ${g.n}. Thêm n=${g.n + 1}.`,
		};
	const N = g.n / 2;
	const neg = (v: number) => (v < N ? v + N : v - N);
	const has = new Set(g.edges.map((e) => `${e.u}>${e.v}`));
	for (const e of g.edges) {
		const a = neg(e.v);
		const b = neg(e.u);
		if (!has.has(`${a}>${b}`))
			return {
				en: `Edge ${e.u + 1}-${e.v + 1} needs its partner ${a + 1}-${b + 1} (${litName(a, N)} ⇒ ${litName(b, N)}): every clause gives two edges.`,
				vi: `Cạnh ${e.u + 1}-${e.v + 1} cần cạnh cặp ${a + 1}-${b + 1} (${litName(a, N)} ⇒ ${litName(b, N)}): mỗi mệnh đề cho hai cạnh.`,
			};
	}
	return null;
}

const legend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'active', label: { en: 'current literal / edge', vi: 'literal / cạnh đang xét' } },
	{ mark: 'candidate', label: { en: 'on the pass-1 stack', vi: 'trên ngăn xếp lượt 1' } },
	{ mark: 'visited', label: { en: 'finished (pass 1) / labelled (pass 2)', vi: 'đã kết thúc (lượt 1) / đã gán nhãn (lượt 2)' } },
	{ mark: 'done', label: { en: 'true literal', vi: 'literal đúng' } },
	{ mark: 'bad', label: { en: 'contradiction / edge from a finished component', vi: 'mâu thuẫn / cạnh từ thành phần đã xong' } },
];

export const twoSatDef: GraphAlgoDef = {
	key: 'twosat',
	code,
	messages,
	directed: true,
	weighted: false,
	example: EXAMPLE,
	positions: twoRowPositions(5),
	layout: 'circle',
	base: 1,
	check: checkImplication,
	random: randomFormula,
	legend,
	run: twoSatSteps,
};
