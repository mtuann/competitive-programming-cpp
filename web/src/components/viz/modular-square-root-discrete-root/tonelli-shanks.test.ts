import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { EXAMPLE, TS_CODE, isPrime, messages, mulMod, parseInput, primitiveRoot, smallestNonResidue, split, tonelli, tsSteps } from './tonelli-shanks';
import { counterexample, discreteRootFigure, exampleSteps, kthRootJs, numbers, overview, stepIndex } from './figures';

describe('tonelli-shanks model', () => {
	it('matches brute force for every prime below 400 and every a', () => {
		for (let p = 2; p < 400; p++) {
			if (!isPrime(p)) continue;
			for (let a = 0; a < p; a++) {
				let best = -1;
				for (let x = p - 1; x >= 0; x--) if ((x * x) % p === a) best = x;
				expect(tonelli(a, p).result).toBe(best);
			}
		}
	});
	it('worked example a = 5, p = 41 (numbers printed on the page)', () => {
		const t = numbers().trace;
		expect(split(41)).toEqual({ q: 5, s: 3 });
		expect(smallestNonResidue(41)).toEqual({ z: 3, tried: [2] });
		expect(t.rows.map((r) => [r.m, r.c, r.t, r.r, r.i ?? null, r.b ?? null])).toEqual([
			[3, 38, 9, 2, null, null],
			[2, 9, 40, 35, 2, 38],
			[1, 40, 1, 28, 1, 9],
		]);
		expect(t.rows[1].squares).toEqual([9, 40, 1]);
		expect(t.rows[2].squares).toEqual([40, 1]);
		expect(t.result).toBe(13);
		expect(mulMod(13, 13, 41)).toBe(5);
		// the invariant r^2 = a t in every row
		for (const r of t.rows) expect(mulMod(r.r, r.r, 41)).toBe(mulMod(5, r.t, 41));
		expect(stepIndex()).toEqual({ crit: 1, z: 2, init: 3, round1: 5, round2: 7, done: 8, total: 9 });
	});
	it('overview, counterexample and discrete-root figure', () => {
		const nb = numbers();
		expect(nb.sq13).toEqual([1, 3, 4, 9, 10, 12]);
		expect(overview('en').cells[0]).toEqual(['0', '1, 12', '—', '4, 9', '2, 11', '—', '—', '—', '—', '3, 10', '6, 7', '—', '5, 8']);
		expect(overview('vi').cells[1]).toEqual([0, 1, 12, 1, 1, 12, 12, 12, 12, 1, 1, 12, 1]);
		expect(nb.root10).toBe(6);
		expect(counterexample('en').cells).toEqual([
			[3, 38, 38, 27, null, null],
			[3, 9, 14, 1, 3, 38],
			[3, 40, 27, 9, 3, 9],
			[3, 1, 27, 32, 3, 40],
			[3, 1, 27, 32, 3, 1],
		]);
		expect(nb.ce.capped).toBe(true);
		expect(tonelli(3, 41).result).toBe(-1);
		expect(discreteRootFigure('en').cells).toEqual([
			[1, 2, 4, 8, 3, 6, 12, 11, 9, 5, 10, 7],
			[1, 10, 9, 12, 3, 4, 1, 10, 9, 12, 3, 4],
		]);
		expect(nb.dr).toEqual({ g: 2, d: 2, m: 6, h: 4, u: 4, w: 3, x: 9, roots: [4, 9] });
		expect(primitiveRoot(41)).toBe(6);
	});
	it('kthRootJs (mirror of the discrete-root template) against brute force', () => {
		for (const p of [2, 3, 5, 7, 11, 13, 17, 31, 37, 41]) {
			for (let k = 0; k <= 2 * p; k++) {
				const hit = new Set<number>();
				for (let x = 0; x < p; x++) hit.add(k === 0 ? 1 : Number((BigInt(x) ** BigInt(k)) % BigInt(p)));
				for (let y = 0; y < p; y++) {
					const x = kthRootJs(y, k, p);
					if (!hit.has(y)) expect(x).toBe(-1);
					else expect(k === 0 ? 1 : Number((BigInt(x) ** BigInt(k)) % BigInt(p))).toBe(y);
				}
			}
		}
	});
	it('steps: messages, parsing', () => {
		expect(missingMessages(exampleSteps(), messages)).toEqual([]);
		for (const [a, p] of [
			[0, 7],
			[1, 2],
			[3, 7],
			[4, 7],
			[2, 17],
			[10, 13],
			[2, 97],
		])
			expect(missingMessages(collect(tsSteps(a, p)), messages)).toEqual([]);
		expect(missingMessages(collect(tsSteps(3, 41, true)), messages)).toEqual([]);
		expect(TS_CODE).toContain('return min(r, p - r);');
		expect(parseInput('5 41')).toEqual(EXAMPLE);
		expect(parseInput('5 40')).toBeNull();
		expect(parseInput('5')).toBeNull();
		expect(parseInput('-4 5')).toEqual({ a: -4, p: 5 });
		expect(tonelli(-4, 5).result).toBe(1);
	});
});
