import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { BSGS_CODE, bruteLog, bsgsSteps, discreteLog, messages, powMod, trace } from './bsgs';
import { counterexample, exampleSteps, numbers, overview, reduceIndex, reduceSteps, stepIndex } from './figures';

describe('bsgs model', () => {
	it('discrete_log equals the brute force for every (a, b) with m <= 70', () => {
		for (let m = 1; m <= 70; m++)
			for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) expect(discreteLog(a, b, m)).toBe(bruteLog(a, b, m));
	});
	it('worked example 2^x = 10 (mod 29) and reduction example 8^x = 6 (mod 10)', () => {
		const n = numbers();
		expect(n.n29).toBe(6);
		expect(n.baby29).toEqual([1, 2, 4, 8, 16, 3, 6]);
		expect(n.inv2).toBe(15);
		expect(n.factor29).toBe(5);
		expect(n.giant29).toEqual([10, 21, 18, 3, 15, 17, 27]);
		expect(n.matches29).toEqual([{ p: 3, q: 5, x: 23 }]);
		expect(n.answer29).toBe(23);
		expect(powMod(2, 23, 29)).toBe(10);
		expect(n.reduce).toEqual([{ g: 2, b: 3, m: 5, add: 1, k: 4 }]);
		expect([n.reduceMod, n.reduceTarget, n.reduceRest, n.reduceAnswer]).toEqual([5, 2, 3, 4]);
		expect(n.n1e9).toBe(31623);
		expect(trace(2, 2, 8)).toMatchObject({ kind: 'hit', answer: 1 });
		expect(trace(2, 0, 8)).toMatchObject({ kind: 'modone', answer: 3 });
		expect(trace(4, 7, 10)).toMatchObject({ kind: 'nosol', answer: -1 });
		expect(trace(3, 3, 13).matches!.map((x) => x.x)).toContain(1);
	});
	it('steps: messages, indices, figures', () => {
		const s = exampleSteps();
		expect(missingMessages(s, messages)).toEqual([]);
		const ix = stepIndex();
		expect(s[ix.match].vars).toMatchObject({ p: 3, q: 5, y: 23 });
		expect(s[ix.giant0].vars).toMatchObject({ p: 0, v: 10 });
		expect(s[ix.done].vars).toMatchObject({ x: 23 });
		expect(ix.total).toBe(17);
		const r = reduceSteps();
		expect(missingMessages(r, messages)).toEqual([]);
		expect(r[reduceIndex().done].vars).toMatchObject({ x: 4 });
		for (const [a, b, m] of [[0, 0, 1], [0, 0, 7], [2, 2, 8], [2, 0, 8], [4, 7, 10], [3, 3, 13], [5, 2, 11], [5, 1, 7]])
			expect(missingMessages(collect(bsgsSteps(a, b, m)), messages)).toEqual([]);
		expect(BSGS_CODE).toContain('baby[cur] = q;');
		const ce = counterexample('en');
		expect(ce.cells).toEqual([[6, 4, 0, 0], [1, 0, 0, 0]]);
		expect(overview('en').marks?.['3,5']).toBe('done');
	});
});
