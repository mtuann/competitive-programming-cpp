import { describe, expect, it } from 'vitest';
import { missingMessages, lineOf } from '../kit/stepper/code';
import { BAD, COMB_CODE, EXAMPLE, binomExact, binomTable, combSteps, isPrime, messages, tables } from './comb';
import { barPlacements, badNumbers, exampleNumbers, exampleSteps, overview, scaleNumbers, starsBars, stepIndex, toSolution } from './figures';
import { collect } from '../kit/types';

describe('counting basics model', () => {
	it('tables match exact binomials for every prime p and n < p', () => {
		for (const p of [2, 3, 5, 7, 11, 13, 29, 97])
			for (let N = 1; N < Math.min(p, 12); N++)
				for (let n = 0; n <= N; n++) for (let k = 0; k <= n; k++) expect(binomTable(N, p, n, k)).toBe(Number(binomExact(n, k) % BigInt(p)));
	});
	it('steps end with the right query value and use only known messages', () => {
		for (const input of [EXAMPLE, BAD, { maxN: 8, mod: 97, n: 8, k: 3 }, { maxN: 3, mod: 2, n: 3, k: 1 }, { maxN: 4, mod: 7, n: 9, k: 2 }]) {
			const steps = collect(combSteps(input));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBeGreaterThanOrEqual(4);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const needle of ['fact[0] = 1;', 'inv_fact[max_n] = mod_pow(', 'inv_fact[i - 1] = inv_fact[i] * i % mod;']) expect(lineOf(COMB_CODE, needle)).toBeGreaterThan(0);
		expect(isPrime(11) && !isPrime(9)).toBe(true);
	});
	it('worked example numbers printed on the page', () => {
		const e = exampleNumbers();
		expect(e.fact).toEqual([1, 1, 2, 6, 2, 10, 5]);
		expect(e.inv).toEqual([1, 1, 6, 2, 6, 10, 9]);
		expect(e.exact).toBe(15);
		expect(e.value).toBe(4);
		expect(e.check).toBe(1);
		const ix = stepIndex();
		expect(ix.total).toBe(15);
		const steps = exampleSteps();
		expect(steps[ix.query].msg).toBe('query');
		expect(steps[ix.factDone].msg).toBe('fact');
		const b = badNumbers();
		expect(b.fact).toEqual([1, 1, 2, 1, 4, 0, 0]);
		expect(b.exact).toBe(6);
		expect(b.want).toBe(1);
		expect(collect(combSteps(BAD)).at(-1)!.msg).toBe('queryBad');
	});
	it('stars and bars overview is a bijection', () => {
		const pl = barPlacements(2, 2);
		expect(pl.length).toBe(6);
		const sols = pl.map((b) => toSolution(b, 4).join(','));
		expect(new Set(sols).size).toBe(6);
		expect(sols).toEqual(['0,0,2', '0,1,1', '0,2,0', '1,0,1', '1,1,0', '2,0,0']);
		expect(overview('en').rows.length).toBe(6);
		expect(Number(starsBars(3, 4))).toBe(15);
		// brute force: count solutions of x1 + x2 + x3 + x4 = 7
		let c = 0;
		for (let a = 0; a <= 7; a++) for (let b = 0; a + b <= 7; b++) for (let d = 0; a + b + d <= 7; d++) c++;
		expect(Number(starsBars(4, 7))).toBe(c);
	});
	it('scale numbers', () => {
		const s = scaleNumbers();
		expect(s.maxIndex).toBe(1999999);
		expect(s.tableBytes).toBe(32000000);
		expect(s.tableBytes1e6).toBe(16000016);
		expect(s.bruteOps).toBe(1e12);
		expect(s.fitsSigned).toBe(66);
		expect(s.fitsUnsigned).toBe(67);
		expect(s.c6633).toBe('7219428434016265740');
		expect(s.c6733).toBe('14226520737620288370');
		expect(s.c6834).toBe('28453041475240576740');
		expect([s.ovN, s.ovK]).toEqual([62, 28]);
		expect(s.pascal5000Jagged).toBe(50030004);
		expect(s.pascal5000Square).toBe(200080008);
		expect(s.pascalMaxSquareLL).toBe(5791);
		expect(s.sample).toBe(6);
		expect(s.positive3_10).toBe(36);
	});
});
