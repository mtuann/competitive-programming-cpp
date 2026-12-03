import { describe, expect, test } from 'vitest';
import { counterexample, exampleSteps, finalState, intervalTable, overview, OVERVIEW_STRING, scale, stepFigure, WORKED_STRING } from './figures';

const bruteDistinct = (s: string) => {
	const seen = new Set<string>();
	for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) seen.add(s.slice(i, j));
	return seen.size;
};
const bruteOcc = (s: string, p: string) => {
	let c = 0;
	for (let i = 0; i + p.length <= s.length; i++) if (s.slice(i, i + p.length) === p) c++;
	return c;
};

describe('Suffix Automaton page: numbers printed on the page', () => {
	test('overview: the automaton of "abaa" has 5 states, no clone, 8 distinct substrings', () => {
		const st = finalState(OVERVIEW_STRING);
		expect(st.nodes.length).toBe(5);
		expect(st.nodes.filter((n) => n.isClone)).toHaveLength(0);
		let distinct = 0;
		for (let v = 1; v < st.nodes.length; v++) distinct += st.nodes[v].len - st.nodes[st.nodes[v].link].len;
		expect(distinct).toBe(8);
		expect(distinct).toBe(bruteDistinct(OVERVIEW_STRING));
		// the four terminal states are the suffix-link path from the last prefix state
		expect(st.terminal.length).toBe(3);
	});

	test('the interval table sums to the distinct count', () => {
		const tab = intervalTable('en');
		const last = tab.rows.at(-1)!;
		expect(last[5]).toBe(8);
		expect(tab.rows).toHaveLength(5); // 4 non-root states + the total row
		// every interval is (len[link], len] and the intervals tile 1..4 without overlap
		const covered: number[] = [];
		for (const r of tab.rows.slice(0, -1)) for (let L = Number(r[2]) + 1; L <= Number(r[3]); L++) covered.push(L);
		expect(covered.length).toBe(8);
		const vi = intervalTable('vi');
		expect(vi.rows.at(-1)![5]).toBe(8);
		expect(vi.colHeaders).toHaveLength(6);
	});

	test('worked example "abaabb": 8 states, exactly one clone, 16 distinct substrings', () => {
		const st = finalState(WORKED_STRING);
		expect(st.nodes.length).toBe(8);
		expect(st.nodes.filter((n) => n.isClone)).toHaveLength(1);
		let distinct = 0;
		for (let v = 1; v < st.nodes.length; v++) distinct += st.nodes[v].len - st.nodes[st.nodes[v].link].len;
		expect(distinct).toBe(16);
		expect(distinct).toBe(bruteDistinct(WORKED_STRING));
		const steps = exampleSteps();
		// the page says the single clone appears while the last b is appended
		expect(steps.clone.state.done).toBe(5);
		expect(steps.qConflict.state.q).toBe(2);
		expect(steps.qConflict.state.p).toBe(0); // the walk falls back to the root
		expect(steps.qConflict.vars!['len[p]']).toBe(0);
		expect(steps.qConflict.vars!['len[q]']).toBe(2);
		expect(st.nodes[steps.clone.state.clone!].longest).toBe('b');
		expect(st.nodes[2].longest).toBe('ab');
	});

	test('every step figure draws the states it marks, in both languages', () => {
		for (const lang of ['en', 'vi'] as const)
			for (const key of ['create', 'walk', 'conflict', 'clone', 'done'] as const) {
				const fig = stepFigure(key, lang);
				expect(fig.graph.nodes.length, key).toBeGreaterThan(1);
				expect(fig.title, key).toBeTruthy();
				const ids = new Set(fig.graph.nodes.map((n) => n.id));
				for (const e of fig.graph.edges) {
					expect(ids.has(e.from), `${key} ${e.from}`).toBe(true);
					expect(ids.has(e.to), `${key} ${e.to}`).toBe(true);
				}
				for (const n of fig.graph.nodes) {
					expect(n.x).toBeGreaterThanOrEqual(0);
					expect(n.x).toBeLessThanOrEqual(1);
					expect(n.y).toBeGreaterThanOrEqual(0);
					expect(n.y).toBeLessThanOrEqual(1);
				}
				expect(fig.legend.length, key).toBeGreaterThan(0);
			}
		const en = overview('en');
		const vi = overview('vi');
		expect(en.graph.nodes.length).toBe(vi.graph.nodes.length);
		expect(en.title).not.toBe(vi.title);
	});

	test('counterexample: a clone that starts with occ = 1 overcounts exactly the short classes', () => {
		const tab = counterexample('en');
		const rows = Object.fromEntries(tab.rows.map((r) => [String(r[0]), r]));
		for (const p of ['a', 'b', 'ab', 'ba', 'abb']) {
			expect(rows[p], p).toBeTruthy();
			expect(rows[p][2], p).toBe(bruteOcc(WORKED_STRING, p));
		}
		// "b" is the cloned class: it is the one the page prints as wrong
		expect(rows['b'][2]).toBe(3);
		expect(rows['b'][3]).toBe(4);
		expect(rows['a'][2]).toBe(rows['a'][3]);
		expect(Object.keys(tab.marks)).toContain('1,3');
	});

	test('How Far It Scales numbers', () => {
		const s = scale();
		expect(s.n).toBe(100000);
		expect(s.substrings).toBe(5000050000);
		expect(s.states).toBe(199999);
		expect(s.transitions).toBe(299996);
		expect(s.bytesPerState).toBe(120);
		expect(s.megabytes).toBeCloseTo(22.9, 1);
	});
});
