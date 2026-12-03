import { describe, expect, it } from 'vitest';
import { mulModCount, overview, stepFigures } from './figures';
import { bruteSolutions, powMod } from './gaussian';

describe('gaussian elimination page figures and numbers', () => {
	it('step figures show the states the page describes', () => {
		const F = stepFigures('en');
		expect(F.length).toBe(6);
		expect(F[0].rows).toEqual([[2, 1, 4, 3], [0, 3, 6, 5], [4, 5, 0, 4]]); // after the swap
		expect(F[1].rows[0]).toEqual([1, 4, 2, 5]); // R1 times inv(2) = 4
		expect(F[1].caption).toContain('inv = 2^(5) mod 7 = 4');
		expect(F[2].rows[2]).toEqual([0, 3, 6, 5]); // R3 − 4·R1
		expect(F[3].rows[0]).toEqual([1, 0, 1, 3]); // R1 − 4·R2 after R2 was scaled by inv(3) = 5
		expect(F[3].rows[1]).toEqual([0, 1, 2, 4]);
		expect(F[4].rows[2]).toEqual([0, 0, 0, 0]);
		expect(F[5].caption).toContain('x = 3, y = 4, z = 0');
		for (const f of stepFigures('vi')) expect(f.caption.length).toBeGreaterThan(10);
	});
	it('overview and the worked numbers', () => {
		const o = overview('en');
		expect(o.before.rows).toEqual([[0, 3, 6, 5], [2, 1, 4, 3], [4, 5, 0, 4]]);
		expect(o.after.rows).toEqual([[1, 0, 1, 3], [0, 1, 2, 4], [0, 0, 0, 0]]);
		expect(powMod(2, 5, 7)).toBe(4);
		expect(powMod(3, 5, 7)).toBe(5);
		// x = 3 − z, y = 4 − 2z: all 7 solutions
		const sols = bruteSolutions([[0, 3, 6, 5], [2, 1, 4, 3], [4, 5, 0, 4]], 7);
		expect(sols.length).toBe(7);
		for (const [x, y, z] of sols) {
			expect(x).toBe((((3 - z) % 7) + 7) % 7);
			expect(y).toBe((((4 - 2 * z) % 7) + 14) % 7);
		}
		// changing b3 to 5 leaves R3 = 0 0 0 | 1: no solution
		expect(bruteSolutions([[0, 3, 6, 5], [2, 1, 4, 3], [4, 5, 0, 5]], 7).length).toBe(0);
	});
	it('How Far It Scales and the counterexample', () => {
		expect(mulModCount(500, 500)).toBe(62_875_000);
		expect([5, 20, 2000].map((n) => mulModCount(n, n))).toEqual([100, 4600, 4_006_000_000]);
		expect(7 ** 5).toBe(16807);
		// the worked example's coefficients: integer determinant 84 = 7 · 12 (singular mod 7, not mod 5)
		const d = (A: number[][]) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
		expect(d([[0, 3, 6], [2, 1, 4], [4, 5, 0]])).toBe(84);
		expect(bruteSolutions([[0, 3, 6, 5], [2, 1, 4, 3], [4, 5, 0, 4]], 5)).toEqual([[1, 4, 3]]);
		expect(bruteSolutions([[0, 1, 5], [0, 2, 3]], 7).length).toBe(7);
		expect(bruteSolutions([[0, 1, 5], [0, 2, 3]], 5).length).toBe(0);
		expect(bruteSolutions([[1, 1, 3], [2, 1, 4]], 7)).toEqual([[1, 2]]);
		expect(500 * 501 * 8).toBe(2_004_000); // bytes of the augmented matrix as long long
		// modulo 4: 2x = 1 has no solution, 2x = 2 has two, and the Fermat "inverse" 2^(4-2) mod 4 is 0
		const sol = (b: number) => [0, 1, 2, 3].filter((x) => (2 * x) % 4 === b);
		expect(sol(1)).toEqual([]);
		expect(sol(2)).toEqual([1, 3]);
		expect(powMod(2, 2, 4)).toBe(0);
	});
});
