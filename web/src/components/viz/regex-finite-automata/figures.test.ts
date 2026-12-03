import { describe, expect, test } from 'vitest';
import { counterexample, cuts, dfaTable, exampleSteps, overview, scale, stepFigure, traceTable, worked, WORKED_TEXT } from './figures';
import { matches } from './regex';

describe('Regular Expressions / Finite Automata page: numbers printed on the page', () => {
	test('overview: 8 states (at most m + 1 = 10), start 3, accept 7', () => {
		const nfa = worked();
		expect(nfa.states.length).toBe(8);
		expect(nfa.start).toBe(3);
		expect(nfa.accept).toBe(7);
		expect(nfa.states.filter((s) => s.type === 'SPLIT').map((s) => s.id)).toEqual([2, 3]);
		const ov = overview('en');
		expect(ov.graph.nodes).toHaveLength(8);
		expect(overview('vi').title).not.toBe(ov.title);
	});

	test('worked example: 22 steps, the build order and the trace', () => {
		const steps = exampleSteps();
		expect(steps).toHaveLength(22);
		expect(steps.filter((s) => s.state.phase === 'build').length).toBe(12); // start + 10 symbols + accept
		const alt = stepFigure('alt', 'en');
		expect(alt.graph.nodes.map((n) => n.id)).toEqual([0, 1, 2]);
		const star = stepFigure('star', 'en');
		expect(star.graph.nodes).toHaveLength(4);
		const tr = traceTable('en');
		expect(tr.rows.map((r) => r[1])).toEqual(['{0, 1, 4}', '{0, 1, 4, 5}', '{0, 1, 4, 5}', '{0, 1, 4, 6}', '{0, 1, 4, 7}']);
		expect(tr.rows.at(-1)![2]).toBe('yes');
		expect(matches(worked(), WORKED_TEXT)).toBe(true);
		const c0 = stepFigure('closure0', 'en');
		expect(c0.graph.nodes.filter((n) => n.mark === 'candidate').map((n) => n.id)).toEqual([0, 1, 4]);
		const c2 = stepFigure('closure2', 'en');
		expect(c2.graph.nodes.filter((n) => n.mark === 'candidate').map((n) => n.id)).toEqual([0, 1, 4, 5]);
		const m = stepFigure('match', 'vi');
		expect(m.graph.nodes.find((n) => n.id === 7)!.mark).toBe('done');
	});

	test('every figure is well formed in both languages', () => {
		for (const lang of ['en', 'vi'] as const)
			for (const key of ['alt', 'star', 'accept', 'closure0', 'closure2', 'match'] as const) {
				const fig = stepFigure(key, lang);
				const ids = new Set(fig.graph.nodes.map((n) => n.id));
				for (const e of fig.graph.edges) {
					expect(ids.has(e.from), key).toBe(true);
					expect(ids.has(e.to), key).toBe(true);
				}
				for (const n of fig.graph.nodes) {
					expect(n.x).toBeGreaterThanOrEqual(0);
					expect(n.x).toBeLessThanOrEqual(1);
					expect(n.y).toBeGreaterThanOrEqual(0);
					expect(n.y).toBeLessThanOrEqual(1);
				}
				expect(fig.legend.length).toBeGreaterThan(0);
			}
	});

	test('counterexample: without the closure the set dies after "aa"', () => {
		const ce = counterexample('en');
		expect(ce.rows.map((r) => r[2])).toEqual(['{0, 1, 4}', '{3, 5}', '∅', '∅', '∅']);
		expect(Object.keys(ce.marks)).toEqual(['1,2', '2,2', '3,2', '4,2']);
	});

	test('subset construction: 4 DFA states, D accepting', () => {
		const d = dfaTable('en');
		expect(d.rows).toEqual([
			['A', '{0, 1, 4}', 'B', 'A', 'no'],
			['B', '{0, 1, 4, 5}', 'B', 'C', 'no'],
			['C', '{0, 1, 4, 6}', 'B', 'D', 'no'],
			['D', '{0, 1, 4, 7}', 'B', 'A', 'yes'],
		]);
	});

	test('How Far It Scales numbers and the backtracking count', () => {
		const s = scale();
		expect(s.states).toBe(1001);
		expect(s.perQuery).toBe(1e7);
		expect(s.total).toBe(1e8);
		expect(s.nfaKB).toBeCloseTo(15.6, 1);
		expect(s.cuts40).toBe(165580141);
		expect(cuts(1)).toBe(1);
		expect(cuts(2)).toBe(2);
		expect(cuts(3)).toBe(3);
		// brute: count the ways to cut a^n into a and aa
		const ways = (n: number): number => (n <= 1 ? 1 : ways(n - 1) + ways(n - 2));
		expect(cuts(20)).toBe(ways(20));
	});
});
