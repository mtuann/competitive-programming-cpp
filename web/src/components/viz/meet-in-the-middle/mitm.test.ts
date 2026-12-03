import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, L, SAMPLE, brute, merge, mitmDemo, mitmSteps, subsetSums } from './mitm';
import { figureSteps, limits, overview, pageNumbers, scaleTable, wrongCounts } from './figures';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed);

describe('meet in the middle model', () => {
	it('code lines come from the real template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(CODE).toContain('ll count_pairs_with_sum(');
	});

	it('demo contract', () => {
		checkDemoContract(expect, mitmDemo, { minSteps: 8, maxSteps: 60 });
	});

	it('matches brute force', () => {
		const r = rng(7);
		for (let it = 0; it < 400; it++) {
			const n = 1 + (r() % 8);
			const a = Array.from({ length: n }, () => r() % 6);
			const x = r() % 15;
			const want = brute({ a, x });
			expect(merge({ a, x }).pairs).toBe(want);
			expect(collect(mitmSteps({ a, x }, 'en')).at(-1)!.vars!.pairs).toBe(want);
		}
	});

	it('numbers printed on the page', () => {
		expect(brute(SAMPLE)).toBe(3);
		const m = pageNumbers();
		expect(m.pairs).toBe(9);
		expect(m.L).toEqual([0, 1, 2, 3, 3, 4, 5, 6]);
		expect(m.R).toEqual([0, 2, 2, 3, 4, 5, 5, 7]);
		expect(m.runs).toEqual([
			{ left: 0, right: 5, p: 1, q: 2 },
			{ left: 1, right: 4, p: 1, q: 1 },
			{ left: 2, right: 3, p: 1, q: 1 },
			{ left: 3, right: 2, p: 2, q: 2 },
			{ left: 5, right: 0, p: 1, q: 1 },
		]);
		expect(brute(EXAMPLE)).toBe(9);
		expect(subsetSums([1, 2, 3])).toEqual([0, 1, 2, 3, 3, 4, 5, 6]);
		const ov = overview('en');
		expect([ov.leftMask, ov.rightMask, ov.leftSum, ov.rightSum, ov.total]).toEqual([0b001, 0b011, 1, 4, 5]);
		const f = figureSteps();
		expect(f.count).toBe(17);
		const lim = limits();
		expect(lim.subsets).toBe(1_099_511_627_776);
		expect(lim.half).toBe(1_048_576);
		expect(lim.bytesPerHalf).toBe(8_388_608);
		expect(lim.bytesBoth).toBe(16_777_216);
		expect(lim.answerMax).toBe(137_846_528_820);
		expect(limits(41).bytesBoth).toBe((2 ** 20 + 2 ** 21) * 8);
		expect(scaleTable().map((r) => [r.n, r.lists, r.bytes])).toEqual([
			[20, 2_048, 16_384],
			[30, 65_536, 524_288],
			[40, 2_097_152, 16_777_216],
			[44, 8_388_608, 67_108_864],
			[46, 16_777_216, 134_217_728],
			[50, 67_108_864, 536_870_912],
		]);
		expect(wrongCounts()).toEqual({ pairs: 9, perLeftEntry: 6, distinctPairs: 5 });
		expect(wrongCounts({ a: [1, 1, 1, 1], x: 1 })).toEqual({ pairs: 4, perLeftEntry: 3, distinctPairs: 2 });
		expect(brute({ a: [3, 1, 1, 3], x: 4 })).toBe(4);
		expect(brute({ a: [1, 1, 1, 1], x: 2 })).toBe(6);
		expect(brute({ a: [5, 1, 2], x: 3 })).toBe(1);
		expect(brute({ a: [4, 4, 4, 4], x: 6 })).toBe(0);
		expect(brute({ a: [3, 1, 5, 2, 8, 7, 6, 4], x: 11 })).toBeGreaterThan(0);
		const f2 = figureSteps();
		expect([f2.split, f2.leftDone, f2.sorted, f2.big, f2.runs1, f2.runs2, f2.small, f2.end]).toEqual([0, 3, 8, 9, 10, 13, 14, 16]);
	});
});
