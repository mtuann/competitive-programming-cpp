/**
 * Figures of the 2-SAT page (EN and VI import the same functions). Every frame is one step of the 2-SAT run on the
 * worked example, picked by what happens in it; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { GAStep, GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { implicationGraph, litName, twoRowPositions, twoSatDef, type Clause, type TwoSatResult } from './twosat';

const P = (x: number): [number, boolean] => [Math.abs(x), x > 0];
const clauses = (list: [number, number][]): Clause[] => list.map(([a, b]) => [P(a), P(b)] as Clause);

/** Worked example: 4 toppings, 5 family members ("+ 1 + 2", "- 1 + 3", "- 3 - 1", "- 2 + 4", "- 4 + 2"). */
export const WORKED_LIST: [number, number][] = [
	[1, 2],
	[-1, 3],
	[-3, -1],
	[-2, 4],
	[-4, 2],
];
export const WORKED: GraphInput = implicationGraph(4, clauses(WORKED_LIST));

/** The page's player and figures open on the worked example (4 variables, vertices 1..8). */
export const workedDef: GraphAlgoDef = { ...twoSatDef, key: 'twosat', example: WORKED, positions: twoRowPositions(4) };

export const run = (g: GraphInput = WORKED): GAStep[] => collect(twoSatDef.run(g, {}), 2000);

export function answer(g: GraphInput = WORKED) {
	const st = run(g);
	const r = st[st.length - 1].state.result as unknown as TwoSatResult;
	return { comp: [0, ...r.comp], count: r.count, order: r.order.map((v) => v + 1), value: r.value };
}

/** Step indices of the worked example, in page order. */
export function frames(g: GraphInput = WORKED) {
	const st = run(g);
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	const starts = idx('start2');
	const decides = idx('decide');
	return {
		pass1Done: idx('finish').at(-1)!,
		firstComp: starts[1] - 1,
		firstBlocked: idx('blocked')[0],
		pass2Done: decides[0] - 1,
		firstDecide: decides[0],
		last: st.length - 1,
		count: st.length,
		starts2: starts.length,
		blocked: idx('blocked').length,
	};
}

/** The formula as edge-list text for the editor (vertices 1..2N). */
export const edgeText = (g: GraphInput) => g.edges.map((e) => `${e.u + 1}-${e.v + 1}`).join(' ');

/** Formula with one clause added or removed (guided exercise). */
export function withClauses(add: [number, number][] = [], drop: [number, number][] = []): GraphInput {
	const key = ([a, b]: [number, number]) => `${a},${b}`;
	const list = [...WORKED_LIST.filter((c) => !drop.some((d) => key(d) === key(c))), ...add];
	return implicationGraph(4, clauses(list));
}

/* ------------------------------------------------------------------ counterexample: one edge per clause */

/** The smallest contradiction: all four clauses on x1, x2. */
export const CONTRA_LIST: [number, number][] = [
	[1, 2],
	[-1, 2],
	[1, -2],
	[-1, -2],
];

/** Kosaraju comp ids (index = engine id) of a graph, without the 2-SAT reading. */
function comps(g: GraphInput): number[] {
	const r = collect(twoSatDef.run(g, {}), 2000).at(-1)!.state.result as unknown as TwoSatResult;
	return r.comp;
}

/** Implication graph with only the first edge of every clause (not p -> q). */
export function oneEdgeGraph(N: number, list: [number, number][]): GraphInput {
	const full = implicationGraph(N, clauses(list));
	return { ...full, edges: full.edges.filter((_, i) => i % 2 === 0) };
}

/** Reads values from comp like the template (no contradiction check): x_i = comp[x_i] > comp[¬x_i]. */
function readValues(comp: number[], N: number) {
	return Array.from({ length: N }, (_, i) => (comp[i] > comp[i + N] ? 1 : 0));
}

export function counterexample() {
	const N = 2;
	const both = comps(implicationGraph(N, clauses(CONTRA_LIST)));
	const one = comps(oneEdgeGraph(N, CONTRA_LIST));
	const sameBoth = Array.from({ length: N }, (_, i) => both[i] === both[i + N]);
	const sameOne = Array.from({ length: N }, (_, i) => one[i] === one[i + N]);
	const values = readValues(one, N);
	const broken = CONTRA_LIST.filter(([a, b]) => !((a > 0) === !!values[Math.abs(a) - 1] || (b > 0) === !!values[Math.abs(b) - 1]));
	return { both, one, sameBoth, sameOne, values, broken };
}

const T = {
	en: { cap: 'comp[v] for (x1 ∨ x2), (¬x1 ∨ x2), (x1 ∨ ¬x2), (¬x1 ∨ ¬x2): both edges vs only the first edge of each clause (red = a literal shares no component with its negation, so the contradiction is missed)', both: 'both edges', one: 'first edge only' },
	vi: { cap: 'comp[v] cho (x1 ∨ x2), (¬x1 ∨ x2), (x1 ∨ ¬x2), (¬x1 ∨ ¬x2): đủ hai cạnh và chỉ cạnh đầu của mỗi mệnh đề (đỏ = literal không cùng thành phần với phủ định của nó, nên bỏ sót mâu thuẫn)', both: 'đủ hai cạnh', one: 'chỉ cạnh đầu' },
};
export function counterexampleMatrix(lang: Lang) {
	const c = counterexample();
	const marks: Record<string, Mark> = {};
	c.one.forEach((_, v) => {
		marks[`1,${v}`] = 'bad';
	});
	return {
		rows: [c.both, c.one],
		rowHeaders: [T[lang].both, T[lang].one],
		colHeaders: Array.from({ length: 4 }, (_, v) => litName(v, 2)),
		marks,
		caption: T[lang].cap,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Bytes of TwoSat at n variables and m clauses (int = 4 bytes, vector header = 24 bytes, char = 1):
 * adj and radj hold 2m ints each with 2n + 1 headers; comp, it, order, st are int arrays of 2n + 1; seen 2n + 1 chars;
 * value n + 1 chars.
 */
export function memoryBytes(n = 100000, m = 100000) {
	const lists = 2 * (2 * m * 4 + (2 * n + 1) * 24);
	const ints = 4 * (2 * n + 1) * 4;
	const chars = 2 * n + 1 + n + 1;
	return { lists, ints, chars, total: lists + ints + chars };
}
