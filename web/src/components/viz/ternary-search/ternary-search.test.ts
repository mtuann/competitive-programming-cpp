import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/demo';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { devuBrute, devuCost, EXAMPLE_A, EXAMPLE_B, EXAMPLE_F, PLATEAU_F, slopeDemo, slopeRun, slopeSteps, ternaryDemo, ternaryRun, ternarySteps, worstCalls } from './ternary-search';

describe('ternary search model', () => {
	it('demo contracts', () => {
		checkDemoContract(expect, ternaryDemo, { minSteps: 8, maxSteps: 40 });
		checkDemoContract(expect, slopeDemo, { minSteps: 5, maxSteps: 40 });
	});

	it('messages exist in both languages', () => {
		for (const lang of ['en', 'vi'] as const) {
			expect(missingMessages(collect(ternarySteps(EXAMPLE_F, lang)), ternaryDemo.messages)).toEqual([]);
			expect(missingMessages(collect(slopeSteps(PLATEAU_F, lang)), slopeDemo.messages)).toEqual([]);
		}
	});

	it('ternary_min and slope_min find the minimum of random convex sequences (vs brute force)', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 3000; k++) {
			const n = randInt(rnd, 1, 25);
			const d = Array.from({ length: n - 1 }, () => randInt(rnd, -4, 4)).sort((x, y) => x - y);
			const f = [randInt(rnd, -20, 20)];
			for (const s of d) f.push(f[f.length - 1] + s);
			const min = Math.min(...f);
			expect(f[ternaryRun(1, n, (x) => f[x - 1]).best - 1]).toBe(min);
			expect(slopeRun(1, n, (x) => f[x - 1]).best).toBe(f.indexOf(min) + 1);
			const steps = collect(ternarySteps(f, 'en'));
			expect(steps[steps.length - 1].msg).toBe('done');
		}
	});

	it('Devu: the ternary search on f equals the brute force on random small inputs', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 2000; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 6) }, () => randInt(rnd, 1, 15));
			const b = Array.from({ length: randInt(rnd, 1, 6) }, () => randInt(rnd, 1, 15));
			const hi = Math.max(...a, ...b);
			const run = ternaryRun(1, hi, (x) => devuCost(a, b, x));
			expect(devuCost(a, b, run.best)).toBe(devuBrute(a, b));
			// greedy cross-check: a ascending against b descending
			const as = [...a].sort((x, y) => x - y);
			const bs = [...b].sort((x, y) => y - x);
			let g = 0;
			for (let i = 0; i < Math.min(as.length, bs.length); i++) g += Math.max(0, bs[i] - as[i]);
			expect(g).toBe(devuBrute(a, b));
		}
	});

	it('worked example and samples', () => {
		expect(EXAMPLE_F).toEqual([20, 17, 15, 13, 11, 10, 10, 10, 10, 11, 13, 15]);
		expect(devuBrute(EXAMPLE_A, EXAMPLE_B)).toBe(10);
		expect(devuBrute([2, 3], [3, 5])).toBe(3);
		expect(devuBrute([1, 2, 3], [3, 4])).toBe(4);
		expect(devuBrute([4, 5, 6], [1, 2])).toBe(0);
	});

	it('worst-case call counts', () => {
		expect(worstCalls(1000000000n)).toEqual({ ternaryIterations: 48, ternary: 98, slopeIterations: 30, slope: 60 });
	});
});
