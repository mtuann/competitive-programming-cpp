import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { EXAMPLE, PR_CODE, isPrime, messages, order, powMod, prSteps, primeDivisors, search } from './primitive-root';
import { calcRows, counterexample, exampleSteps, numbers, overview, powers, stepIndex } from './figures';
import { collect } from '../kit/types';

describe('primitive root model', () => {
	it('search returns the smallest element of order p - 1 for every prime < 1500', () => {
		for (let p = 2; p < 1500; p++) {
			if (!isPrime(p)) continue;
			const { root } = search(p);
			expect(p === 2 ? root === 1 : order(root, p) === p - 1).toBe(true);
			for (let g = 2; g < root; g++) expect(order(g, p)).toBeLessThan(p - 1);
		}
	});
	it('worked example p = 41', () => {
		expect(primeDivisors(40)).toEqual([2, 5]);
		expect(calcRows()).toEqual([
			{ g: 2, e20: 1, e8: 10, ord: 20 },
			{ g: 3, e20: 40, e8: 1, ord: 8 },
			{ g: 4, e20: 1, e8: 18, ord: 10 },
			{ g: 5, e20: 1, e8: 18, ord: 20 },
			{ g: 6, e20: 40, e8: 10, ord: 40 },
		]);
		const r = search(EXAMPLE);
		expect(r.root).toBe(6);
		expect(r.trials.map((t) => t.values)).toEqual([[1], [40, 1], [1], [1], [40, 10]]);
		const n = numbers();
		expect(n).toMatchObject({ root41: 6, trials41: 5, count41: 16, order3mod41: 8, smallRoots: [1, 2, 2, 3, 2, 2, 3, 2] });
		expect(powers(2, 11)).toEqual([2, 4, 8, 5, 10, 9, 7, 3, 6, 1]);
		expect(powers(3, 11).slice(0, 5)).toEqual([3, 9, 5, 4, 1]);
		expect([2, 3, 4, 5, 6, 7, 8, 9, 10].filter((g) => order(g, 11) === 10)).toEqual(n.roots11);
		expect(powMod(3, 20, 41)).toBe(40);
	});
	it('steps: messages, indices, figures', () => {
		const s = exampleSteps();
		expect(missingMessages(s, messages)).toEqual([]);
		const ix = stepIndex();
		expect(ix.total).toBe(9);
		expect(s[ix.reject3].vars).toMatchObject({ g: 3, q: 5 });
		expect(s[ix.found].vars).toMatchObject({ g: 6 });
		expect(PR_CODE).toContain('return g;');
		expect(collect(prSteps(2))).toHaveLength(1);
		expect(counterexample('en').cells[0]).toEqual([3, 9, 27, 40, 38, 32, 14, 1]);
		expect(overview('vi').cells).toHaveLength(2);
	});
});
