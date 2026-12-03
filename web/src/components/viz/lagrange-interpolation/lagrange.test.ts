import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, L, brute, evaluate, lagrangeDemo, lagrangeSteps } from './lagrange';
import { MB, bytes, cells, figureSteps, overview, pageNumbers } from './figures';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed);

describe('lagrange model', () => {
	it('code lines come from the real template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(CODE).toContain('long long lagrange_consecutive(');
	});

	it('demo contract', () => {
		checkDemoContract(expect, lagrangeDemo, { minSteps: 3, maxSteps: 60 });
		expect(collect(lagrangeSteps(EXAMPLE, 'en')).length).toBeGreaterThanOrEqual(8);
	});

	it('matches the O(d^2) formula and the stored values', () => {
		const r = rng(11);
		for (let it = 0; it < 500; it++) {
			const d = r() % 7;
			const c = Array.from({ length: d + 1 }, () => (r() % 7) - 3);
			const f = (x: number) => c.reduce((s, ck, k) => s + ck * x ** k, 0);
			const y = Array.from({ length: d + 1 }, (_, i) => f(i));
			const x = r() % 31;
			expect(evaluate({ y, x }).value).toBe(f(x));
			expect(brute({ y, x })).toBe(f(x));
			const steps = collect(lagrangeSteps({ y, x }, 'en'));
			expect(steps.at(-1)!.state.stats!.find((s) => s.label === 'res')!.value).toBe(f(x));
		}
	});

	it('numbers printed on the page', () => {
		const m = pageNumbers();
		expect(m.pre).toEqual([1, 6, 30, 120, 360]);
		expect(m.suf).toEqual([360, 60, 12, 3, 1]);
		expect(m.den).toEqual([6, 2, 2, 6]);
		expect(m.terms).toEqual([0, 36, -225, 280]);
		expect(m.value).toBe(91);
		expect(m.ovNum).toBe(90);
		expect(m.ovDen).toBe(-2);
		expect((5 * m.ovNum) / m.ovDen).toBe(-225);
		// all terms added with + (sign forgotten)
		expect(m.terms.reduce((s, t) => s + Math.abs(t), 0)).toBe(541);
		// sum of squares by the closed form, sum of cubes
		const S2 = (n: number) => (n * (n + 1) * (2 * n + 1)) / 6;
		expect(S2(6)).toBe(91);
		expect([1, 2, 3, 4].reduce((s, i) => s + i ** 3, 0)).toBe(100);
		expect(((4 * 5) / 2) ** 2).toBe(100);
		// too few points: the quadratic through (0,0), (1,1), (2,5) gives 51 at x = 6
		expect(evaluate({ y: [0, 1, 5], x: 6 }).value).toBe(51);
		// guided exercise: AtCoder ARC 033 D sample 1, a line given with 4 points, a stored point
		expect(evaluate({ y: [1, 3, 7], x: 3 }).value).toBe(13);
		expect(evaluate({ y: [0, 1, 2, 3], x: 10 }).value).toBe(10);
		expect(evaluate({ y: [0, 1, 2, 3], x: 10 }).terms).toEqual([0, 280, -630, 360]);
		expect(evaluate({ y: [0, 1, 5, 14], x: 2 }).value).toBe(5);
		// 10^18 mod (10^9 + 7) = 49: ABC 208 F sample 3 lands on a stored point
		expect(10n ** 18n % 1000000007n).toBe(49n);
		// Newton forward differences of the example: 0 + 1 C(6,1) + 3 C(6,2) + 2 C(6,3) = 6 + 45 + 40
		expect(1 * 6 + 3 * 15 + 2 * 20).toBe(91);
	});

	it('memory numbers', () => {
		expect(cells(1_000_001)).toBe(4_000_010);
		expect(bytes(1_000_001)).toBe(32_000_080);
		expect(bytes(2_500_030)).toBe(80_001_008);
		expect(bytes(10_000_000)).toBe(320_000_048);
		expect(MB(bytes(10_000_000))).toBeGreaterThan(256);
		// lean version at d = 1e7: y, pre and ifact as 4-byte ints, no suf array -> 3 arrays of d + 1 ints
		expect(3 * 10_000_001 * 4).toBe(120_000_012);
	});

	it('figures', () => {
		const f = figureSteps();
		expect(f.count).toBe(16);
		expect(f.pre).toBeLessThan(f.suf);
		expect(f.term2).toBeLessThan(f.end);
		const ov = overview('en');
		expect(ov.rows[0].values).toEqual([6, 5, 4, 3]);
		expect(ov.rows[0].brackets!.map((b) => b.label)).toEqual(['pre[2] = 30', 'suf[3] = 3']);
		expect(overview('vi').rows[1].values).toEqual([2, 1, '·', -1]);
	});
});
