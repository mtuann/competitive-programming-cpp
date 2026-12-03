import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, L, build, buildDemo, buildSteps, bruteExists, extrema, feasible } from './build-permutation';
import { figureSteps, limits, wrongTail } from './figures';

describe('build the permutation model', () => {
	it('code lines come from the real solution', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(L.tailBack).toBeGreaterThan(L.tailFront);
		expect(CODE).toContain('build_high_core(int left, int right)');
	});

	it('demo contract', () => {
		checkDemoContract(expect, buildDemo, { minSteps: 8, maxSteps: 30 });
	});

	it('the -1 condition is exact and the construction is valid (all n <= 8)', () => {
		for (let n = 2; n <= 8; n++)
			for (let a = 0; a <= n; a++)
				for (let b = 0; b <= n; b++) {
					const input = { n, a, b };
					expect(feasible(input), JSON.stringify(input)).toBe(bruteExists(input));
					const p = build(input);
					if (!p) continue;
					expect([...p].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
					const e = extrema(p);
					expect([e.peaks.length, e.valleys.length]).toEqual([a, b]);
					const last = collect(buildSteps(input, 'en')).at(-1)!;
					expect([last.vars!.maxima, last.vars!.minima]).toEqual([a, b]);
				}
	});

	it('the construction is valid for larger n too', () => {
		for (let n = 9; n <= 60; n++)
			for (let a = 0; a <= n; a++)
				for (let b = Math.max(0, a - 1); b <= a + 1; b++) {
					const p = build({ n, a, b });
					if (!p) {
						expect(a + b > n - 2).toBe(true);
						continue;
					}
					const e = extrema(p);
					expect([e.peaks.length, e.valleys.length]).toEqual([a, b]);
				}
	});

	it('numbers printed on the page', () => {
		expect(build(EXAMPLE)).toEqual([1, 2, 3, 5, 4, 7, 6]);
		expect(build({ n: 4, a: 1, b: 1 })).toEqual([1, 3, 2, 4]);
		expect(build({ n: 6, a: 1, b: 2 })).toEqual([2, 1, 4, 3, 5, 6]);
		expect(build({ n: 6, a: 4, b: 0 })).toBeNull();
		expect(build({ n: 8, a: 1, b: 2 })).toEqual([2, 1, 4, 3, 5, 6, 7, 8]);
		expect(build({ n: 8, a: 3, b: 3 })).toEqual([1, 3, 2, 5, 4, 7, 6, 8]);
		expect(build({ n: 6, a: 3, b: 2 })).toBeNull();
		expect(build({ n: 5, a: 0, b: 0 })).toEqual([1, 2, 3, 4, 5]);
		expect(build({ n: 8, a: 2, b: 0 })).toBeNull();
		const lim = limits();
		expect([lim.f8, lim.f10, lim.f12, lim.ansBytes]).toEqual([40_320, 3_628_800, 479_001_600, 400_000]);
		expect(lim.f15).toBe(1_307_674_368_000);
		const w = wrongTail('en');
		expect(w.values).toEqual([3, 5, 4, 7, 6, 1, 2]);
		expect([w.peaks, w.valleys]).toEqual([2, 2]);
		const f = figureSteps();
		expect(f.count).toBe(8);
		expect([f.check, f.tail, f.peak1, f.valley, f.peak2, f.end]).toEqual([0, 1, 4, 5, 6, 7]);
	});
});
