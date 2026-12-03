import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { EXAMPLE, POW_CODE, companion, dpTerms, matPowSteps, matPowTrace, messages, mulVec, powSlow, type Mat } from './matpow';
import { nonHomogeneous, walkCount, diceTerms, exampleBands, exampleSteps, fibPow, overview, productsFor, scaleNumbers, stepIndex } from './figures';

describe('matrix exponentiation model', () => {
	it('mat_pow equals repeated multiplication and the DP', () => {
		const rng = seeded(11);
		for (let round = 0; round < 200; round++) {
			const r = { c1: randInt(rng, 0, 5), c2: randInt(rng, 0, 5), f0: randInt(rng, 0, 9), f1: randInt(rng, 0, 9), n: randInt(rng, 1, 40) };
			const T = companion(r.c1, r.c2);
			const { result } = matPowTrace(T, r.n - 1);
			expect(result).toEqual(powSlow(T, r.n - 1));
			const S = mulVec(result, [BigInt(r.f1), BigInt(r.f0)]);
			expect(S[0]).toBe(dpTerms(r)[r.n]);
			const steps = collect(matPowSteps(r));
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.at(-1)!.args!.fn).toBe(Number(dpTerms(r)[r.n]));
		}
	});
	it('worked example: Fibonacci, e = 9 = 1001 in binary', () => {
		const bands = exampleBands();
		expect(bands.map((b) => [b.e, b.bit, b.rPow, b.bPow])).toEqual([
			[9, 1, 1, 2],
			[4, 0, 1, 4],
			[2, 0, 1, 8],
			[1, 1, 9, 16],
		]);
		expect(bands[3].R).toEqual([
			[55, 34],
			[34, 21],
		]);
		expect(bands[3].B).toEqual([
			[1597, 987],
			[987, 610],
		]);
		expect(bands[2].B).toEqual([
			[34, 21],
			[21, 13],
		]);
		expect(fibPow(16)).toEqual(bands[3].B.map((r) => r.map(BigInt)) as Mat);
		const steps = exampleSteps();
		expect(steps.length).toBe(10);
		expect(steps.at(-1)!.args).toMatchObject({ fn: 55, fn1: 34 });
		const ix = stepIndex();
		expect([ix.firstMul, ix.firstSquare, ix.skip, ix.lastMul, ix.waste, ix.vec]).toEqual([1, 2, 3, 7, 8, 9]);
		expect(steps.every((s) => (s.line ?? 0) > 0)).toBe(true);
		expect(POW_CODE).toContain('mat_pow');
		expect(EXAMPLE.n).toBe(10);
	});
	it('Throwing Dice numbers', () => {
		expect(diceTerms(8)).toEqual([1, 1, 2, 4, 8, 16, 32, 63, 125]);
		const ov = overview('en');
		expect(ov.S5).toEqual([16, 8, 4, 2, 1, 1]);
		expect(ov.S6).toEqual([32, 16, 8, 4, 2, 1]);
	});
	it('variants', () => {
		const nh = nonHomogeneous(7);
		expect(nh.dp).toEqual([1, 1, 3, 5, 9, 15, 25, 41]);
		expect(nh.byMatrix).toEqual(nh.dp);
		expect(walkCount(3)).toEqual({ closed: 1, brute: 1 });
		expect(walkCount(6).closed).toBe(walkCount(6).brute);
	});
	it('scale numbers', () => {
		const s = scaleNumbers();
		expect(s.bits).toBe(60);
		expect(productsFor(9n)).toBe(6);
		expect(s.products).toBe(s.bits + s.ones);
		expect(s.rows.map((r) => r.fits)).toEqual([true, true, true, true, false]);
		expect(s.rows.map((r) => r.opsText)).toEqual(['800', '21600', '1.3·10^7', '1.0·10^8', '8.0·10^8']);
		expect(s.rows.map((r) => r.matBytes)).toEqual([80, 432, 21200, 82400, 324800]);
		expect([s.ones, s.products]).toEqual([40, 100]);
	});
});
