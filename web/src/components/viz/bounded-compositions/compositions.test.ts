import { describe, expect, it } from 'vitest';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, binom, boundedSteps, brute, messages, parseInput, pieTerms, pieText, table } from './compositions';
import { exampleSteps, gfCoefficient, overview, pageNumbers, stepIndex } from './figures';

describe('bounded compositions model', () => {
	it('table, PIE and brute force agree on every small input', () => {
		for (let n = 1; n <= 5; n++)
			for (let lo = 0; lo <= 2; lo++)
				for (let hi = lo; hi <= 6; hi++)
					for (let S = 0; S <= 12; S++) {
						const input = { n, lo, hi, S };
						const want = brute(input);
						expect(table(input)[n][S]).toBe(want);
						expect(pieTerms(input).total).toBe(want);
						expect(gfCoefficient(n, lo, hi, S)).toBe(want);
					}
	});
	it('steps use known messages, stay small and end with the answer', () => {
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const input of [EXAMPLE, { n: 5, lo: 0, hi: 6, S: 12 }, { n: 1, lo: 2, hi: 2, S: 1 }, { n: 2, lo: 3, hi: 5, S: 0 }]) {
			const steps = collect(boundedSteps(input));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBeLessThanOrEqual(80);
			expect(steps.at(-1)!.msg).toBe('done');
		}
		for (const needle of ['ways[0] = 1;', 'ways[s] = b < a ? 0']) expect(lineOf(CODE, needle)).toBeGreaterThan(0);
		expect(parseInput('3 1 4 7')).toEqual(EXAMPLE);
		expect(parseInput('6 1 4 7')).toBeNull();
		expect(parseInput('3 4 1 7')).toBeNull();
	});
	it('numbers printed on the page', () => {
		const ix = stepIndex();
		expect(ix.count).toBe(26);
		const steps = exampleSteps();
		expect(steps[ix.last].vars!['dp[3][7]']).toBe(12);
		expect(steps[ix.mid].vars!['dp[2][5]']).toBe(4);
		expect(steps[ix.cap].vars!['dp[2][7]']).toBe(2);
		expect(steps[ix.row1].vars!['dp[1][4]']).toBe(1);
		expect(pieText(EXAMPLE)).toBe('C(6, 2) − 3·C(2, 2) = 15 − 3 = 12');
		const ov = overview('en');
		expect([ov.all, ov.bad, ov.valid]).toEqual([15, 3, 12]);
		const p = pageNumbers();
		expect([p.sample1, p.sample2, p.example, p.bruteExample, p.gf]).toEqual([1, 6, 12, 12, 12]);
		expect(p.row2).toEqual([0, 0, 1, 2, 3, 4, 3, 2]);
		expect(p.lastRow).toEqual([0, 0, 0, 1, 3, 6, 10, 12]);
		expect([p.positive10, p.capped7, p.capped10]).toEqual([36, 6, 6]);
		expect([p.anyParts4, p.noRun, p.nonAdjacent]).toEqual([5, 44, 6]);
		expect(p.devu).toEqual([2, 1, 3]);
		expect(binom(9, 2) - 3 * binom(5, 2)).toBe(6);
		expect(pieTerms({ n: 3, lo: 0, hi: 3, S: 7 }).rows.map((r) => r.term)).toEqual([36, -30]);
	});
});
