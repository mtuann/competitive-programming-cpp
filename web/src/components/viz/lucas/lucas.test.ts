import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { LUCAS_CODE, binomExact, lucas, lucasSteps, messages, pascalMod } from './lucas';
import { counterexample, exampleSteps, numbers, overview, pyramid, stepIndex, zeroSteps } from './figures';

describe('lucas model', () => {
	it('matches exact binomials for n < 120 and several primes', () => {
		for (const p of [2, 3, 5, 7, 11, 13, 97])
			for (let n = 0; n < 120; n++) for (let k = 0; k <= n + 1; k++) expect(lucas(n, k, p).answer).toBe(Number(binomExact(n, k) % BigInt(p)));
	});
	it('worked example C(1000, 456) mod 7 and the zero example', () => {
		const nb = numbers();
		expect(nb.nd).toEqual([6, 2, 6, 2]);
		expect(nb.kd).toEqual([1, 2, 2, 1]);
		expect(nb.terms).toEqual([6, 1, 1, 2]);
		expect(nb.partial).toEqual([6, 6, 6, 5]);
		expect(nb.answer).toBe(5);
		expect(nb.exact).toBe(5n);
		expect(nb.zeroAt).toBe(1);
		expect(nb.zeroKd).toEqual([4, 3]);
	});
	it('figures and steps', () => {
		const s = exampleSteps();
		expect(missingMessages(s, messages)).toEqual([]);
		expect(missingMessages(zeroSteps(), messages)).toEqual([]);
		expect(missingMessages(collect(lucasSteps(3, 5, 7)), messages)).toEqual([]);
		const ix = stepIndex();
		expect(ix.total).toBe(6);
		expect(s[ix.d3].vars).toMatchObject({ ni: 2, ki: 1, c: 2, r: 5 });
		expect(zeroSteps()[ix.zero].msg).toBe('zero');
		expect(LUCAS_CODE).toContain('return result;');
		expect(pascalMod(9, 3)[8]).toEqual([1, 2, 1, 2, 1, 2, 1, 2, 1]);
		expect(pascalMod(9, 3)[3]).toEqual([1, 0, 0, 1, null, null, null, null, null]);
		expect(overview('en').marks?.['4,2']).toBe('muted');
		expect(counterexample('en').cells[0]).toEqual([0, 0, 0, 0, 2]);
		const py = pyramid('en');
		expect(py.cells.map((r) => r.filter((x) => x !== null).join(''))).toEqual(['BWRW', 'RBB', 'WB', 'R', '1001']);
	});
});
