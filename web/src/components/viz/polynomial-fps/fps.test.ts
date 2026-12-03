import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { bostanMoriRounds, CODE, EXAMPLE, inverseSteps, messages, MOD, mulTrunc, naiveInverse, newtonTrace, norm, signed } from './fps';
import { bostanFigure, counterexample, example, overview, scale, stepIndex, figSteps } from './figures';

describe('fps model', () => {
	it('newtonTrace equals the coefficient recurrence on random inputs', () => {
		let seed = 7;
		const rnd = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let it = 0; it < 200; it++) {
			const len = 1 + rnd(8);
			const a = Array.from({ length: len }, () => rnd(7) - 3);
			if (a[0] === 0) a[0] = 1 + rnd(5);
			const n = 1 + rnd(12);
			expect(newtonTrace(a, n).result).toEqual(naiveInverse(a.map(norm), n));
		}
	});
	it('each step keeps the old prefix and makes the error start at x^(2m)', () => {
		const { steps } = newtonTrace(EXAMPLE.a, EXAMPLE.n);
		for (const d of steps) {
			expect(d.ab.slice(0, d.m)).toEqual([1, ...Array(d.m - 1).fill(0)]);
			expect(d.bNew.slice(0, d.m)).toEqual(d.bOld.slice(0, d.m));
			const check = mulTrunc(d.f, d.bNew, 2 * d.m);
			expect(check).toEqual([1, ...Array(2 * d.m - 1).fill(0)]);
		}
	});
	it('the worked example is the Fibonacci series', () => {
		expect(example().result).toEqual([1, 1, 2, 3, 5, 8, 13, 21]);
	});
	it('step count, lines and messages', () => {
		const S = collect(inverseSteps(EXAMPLE.a, EXAMPLE.n));
		expect(S.length).toBe(14);
		expect(missingMessages(S, messages)).toEqual([]);
		for (const s of S) expect(s.line).toBeGreaterThan(0);
		expect(CODE).toContain('static vector<int> fps_inv');
		expect(collect(inverseSteps([1], 1)).length).toBe(2);
		const vi = collect(inverseSteps([-1, 2, 3], 5, 'vi'));
		expect(missingMessages(vi, messages)).toEqual([]);
		expect(vi.at(-1)!.state.cells[1].slice(0, 5)).toEqual(naiveInverse([-1, 2, 3].map(norm), 5).map(signed));
	});
	it('signed residues', () => {
		expect(signed(MOD - 1)).toBe(-1);
		expect(signed(5)).toBe(5);
	});
});

describe('figures', () => {
	it('the numbers the page prints', () => {
		const e = example();
		expect(e.steps.map((d) => d.ab)).toEqual([
			[1, -1],
			[1, 0, -2, -1],
			[1, 0, 0, 0, -5, -3, 0, 0],
		]);
		expect(e.steps.map((d) => d.e)).toEqual([
			[1, 1],
			[1, 0, 2, 1],
			[1, 0, 0, 0, 5, 3, 0, 0],
		]);
		expect(e.steps.map((d) => d.bNew)).toEqual([
			[1, 1],
			[1, 1, 2, 3],
			[1, 1, 2, 3, 5, 8, 13, 21],
		]);
		expect(counterexample('en').cells).toEqual([
			[1, 1, 2, 3],
			[1, 1, 1, 1],
		]);
		const idx = stepIndex();
		expect(Object.values(idx).every((i) => i >= 0)).toBe(true);
		expect(figSteps('vi').length).toBe(14);
		expect(overview('en').state.cells.length).toBe(4);
	});
	it('Bostan-Mori table', () => {
		const b = bostanFigure('en');
		expect(b.answer).toBe(89);
		expect(b.rounds.map((r) => r.k)).toEqual([10, 5, 2, 1, 0]);
		expect(b.rounds.map((r) => r.q.map(signed))).toEqual([
			[1, -1, -1],
			[1, -3, 1],
			[1, -7, 1],
			[1, -47, 1],
			[1, -2207, 1],
		]);
		expect(b.rounds.map((r) => r.p.map(signed))).toEqual([[1], [1, -1], [2, -1], [2, -5], [89, -5]]);
		const direct = bostanMoriRounds([1], [1, -1, -1], 10).answer;
		expect(direct).toBe(89);
	});
	it('scale numbers', () => {
		const s = scale();
		expect(s.steps).toBe(19);
		expect(s.maxLen).toBe(1 << 20);
		expect(s.brute).toBe(124999750000);
		expect(s.butterflies).toBe(119537664);
		expect(s.lastStep).toBe(62914560);
		expect(s.bytes).toBe(25165824);
	});
});
