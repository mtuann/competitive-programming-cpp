import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, MOD, formatInput, lazyAccumulate, matMulSteps, messages, parseInput, product } from './matmul';
import { overview, safeProducts, scale, stepIndex, steps } from './figures';

// mat_mul with a reduction every 32 products, m = 32, all entries MOD - 1: the sum wraps once around 2^64.
const WRONG32 = 66192475n;

const lastC = (S: ReturnType<typeof steps>, n: number, m: number, p: number) =>
	S[S.length - 1].state.cells.slice(m, m + n).map((r) => r.slice(m, m + p));

describe('matrix multiplication model', () => {
	it('both orders give the reference product on random inputs', () => {
		const r = seeded(11);
		for (let it = 0; it < 200; it++) {
			const n = randInt(r, 1, 4), m = randInt(r, 1, 20), p = randInt(r, 1, 4);
			const big = it % 2 === 1;
			const M = (a: number, b: number) => Array.from({ length: a }, () => Array.from({ length: b }, () => (big ? 998244353 - randInt(r, 1, 10) : randInt(r, 0, 99))));
			const A = M(n, m), B = M(m, p);
			for (const o of ['ikj', 'ijk'] as const) {
				const S = collect(matMulSteps(A, B, o));
				expect(lastC(S, n, m, p)).toEqual(product(A, B));
				expect(missingMessages(S, messages)).toEqual([]);
				for (const s of S) expect(s.line).toBeGreaterThan(0);
			}
		}
	});
	it('worked example and step figures', () => {
		expect(product(EXAMPLE.A, EXAMPLE.B)).toEqual([
			[58, 64],
			[139, 154],
		]);
		const S = steps('ikj');
		expect(S.length).toBe(17); // 2 rows x (1 + 6 + 1) + done
		const F = stepIndex(S, 'ikj');
		for (const v of Object.values(F)) expect(v).toBeGreaterThanOrEqual(0);
		// after k = 0 of row 0: acc = [1·7, 1·8] = [7, 8]
		expect(S[F.k0].state.cells[3].slice(3)).toEqual([7, 8]);
		// after k = 1: [7 + 18, 8 + 20] = [25, 28]; after k = 2: [25 + 33, 28 + 36] = [58, 64]
		expect(S[F.k2].state.cells[3].slice(3)).toEqual([58, 64]);
		expect([7 + 2 * 9, 8 + 2 * 10]).toEqual([25, 28]);
		expect([25 + 3 * 11, 28 + 3 * 12]).toEqual([58, 64]);
		expect(S[F.row0].args?.row).toBe('[58, 64]');
		const T = steps('ijk');
		expect(T.length).toBe(13);
		const G = stepIndex(T, 'ijk');
		expect(T[G.c11].vars?.['C[1][1]']).toBe(154);
		expect(4 * 8 + 5 * 10 + 6 * 12).toBe(154);
		expect(S.length).toBeGreaterThanOrEqual(8);
		expect(S.length).toBeLessThanOrEqual(80);
	});
	it('overview and parsing', () => {
		const o = overview('en');
		expect(o.state.cells[4][4]).toBe(154);
		expect(parseInput(formatInput(EXAMPLE.A, EXAMPLE.B))).toEqual(EXAMPLE);
		expect(parseInput('1 2 | 3 4')).toBeNull(); // 1 x 2 times 1 x 2: shapes do not fit
		expect(parseInput('1 2; 3 | 4; 5')).toBeNull(); // ragged
		expect(parseInput('100 | 1')).toBeNull();
		expect(CODE.ikj).toContain('acc[j] += x * b[j];');
		expect(CODE.ijk).toContain('% MOD;');
	});
	it('numbers of How Far It Scales and the counterexample', () => {
		const s = scale();
		expect(s.find((x) => x.n === 500)!.bytes3).toBe(6_000_000);
		expect(s.find((x) => x.n === 1000)!.bytes3).toBe(24_000_000);
		expect(s.find((x) => x.n === 1024)!.bytes3).toBe(25_165_824);
		expect(s.find((x) => x.n === 2000)!.bytes3).toBe(96_000_000);
		expect(s.find((x) => x.n === 1024)!.products).toBe(1_073_741_824);
		// 16 products of at most (MOD-1)^2 plus a residue fit for every MOD < 2^30; for 998244353 up to 18.
		const P30 = (1n << 30n) - 1n;
		expect(16n * P30 * P30 + P30 < 1n << 64n).toBe(true);
		expect(safeProducts(MOD)).toBe(18n);
		expect(Number((MOD - 1n) * (MOD - 1n))).toBeCloseTo(9.965e17, -15);
		// counterexample: 32 products of (MOD-1)^2 with a reduction every 32 wrap around 2^64
		const vals = Array<bigint>(32).fill((MOD - 1n) * (MOD - 1n));
		const right = (32n * (MOD - 1n) * (MOD - 1n)) % MOD;
		expect(right).toBe(32n);
		expect(lazyAccumulate(vals, 16)).toBe(32n);
		const wrong = lazyAccumulate(vals, 32);
		expect(wrong).not.toBe(32n);
		expect(wrong).toBe(WRONG32);
		expect(32n * (MOD - 1n) * (MOD - 1n) > 1n << 64n).toBe(true);
	});
	it('other numbers printed on the page', () => {
		expect(safeProducts(1000000007n)).toBe(18n);
		expect(safeProducts((1n << 31n) - 1n)).toBe(4n);
		expect(2 ** 30).toBe(1073741824);
		expect(500 ** 3).toBe(1.25e8);
		expect(2000 ** 3).toBe(8e9);
		expect(1024 ** 3 / 64).toBeCloseTo(16777216, 0);
		expect(4096 ** 3 / 64).toBe(1073741824);
		// Can you start: [[1,2],[3,4]] · [[5,6],[7,8]] = [[19,22],[43,50]]; 3 x 5 x 2 = 30
		expect(product([[1, 2], [3, 4]], [[5, 6], [7, 8]])).toEqual([[19, 22], [43, 50]]);
		// Guided exercise 3: [[1,1],[0,1]]·[[1,0],[1,1]] and the swapped product
		expect(product([[1, 1], [0, 1]], [[1, 0], [1, 1]])).toEqual([[2, 1], [1, 1]]);
		expect(product([[1, 0], [1, 1]], [[1, 1], [0, 1]])).toEqual([[1, 1], [1, 2]]);
		expect(product([[1, 2]], [[3], [4]])).toEqual([[11]]);
		expect(collect(matMulSteps([[1, 2]], [[3], [4]], 'ijk')).length).toBe(3);
		expect(collect(matMulSteps([[1, 2]], [[3], [4]], 'ikj')).length).toBe(5);
		// sample 3 and the sample by hand
		expect(product([[123456]], [[789012]])).toEqual([[578563231]]);
		expect(product([[1, 1], [1, 0]], [[5, 2], [3, 1]])).toEqual([[8, 3], [5, 2]]);
		// Strassen's seven products on [[1,2],[3,4]] · [[5,6],[7,8]]
		const M = [(1 + 4) * (5 + 8), (3 + 4) * 5, 1 * (6 - 8), 4 * (7 - 5), (1 + 2) * 8, (3 - 1) * (5 + 6), (2 - 4) * (7 + 8)];
		expect(M).toEqual([65, 35, -2, 8, 24, 22, -30]);
		expect([M[0] + M[3] - M[4] + M[6], M[2] + M[4], M[1] + M[3], M[0] - M[1] + M[2] + M[5]]).toEqual([19, 22, 43, 50]);
		expect(Math.log2(7)).toBeCloseTo(2.807, 3);
		// chain example: (AB)C vs A(BC) with m = n = 500, p = 1000, q = 2
		const w1 = 500 * 500 * 1000 + 500 * 1000 * 2, w2 = 500 * 1000 * 2 + 500 * 500 * 2;
		expect(w1).toBe(2.51e8);
		expect(w2).toBe(1.5e6);
		expect(Math.round(w1 / w2)).toBe(167);
		// Freivalds counterexample: D = AB - C = [[-1, 1], [0, 0]], D · (1, 1) = 0
		expect(product([[1, 0], [0, 1]], [[1, 2], [3, 4]])).toEqual([[1, 2], [3, 4]]);
		// modulo 10, 5 · r is 0 for every even r in [0, 10): probability 1/2
		expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((r) => (5 * r) % 10 === 0).length).toBe(5);
		// overflow: (MOD - 1)^2 ≈ 9.97e17; 2 (MOD - 1)^2 ≈ 2e18
		expect(Number(2n * (MOD - 1n) ** 2n)).toBeCloseTo(1.993e18, -15);
		expect(Number(32n * (MOD - 1n) ** 2n)).toBeCloseTo(3.19e19, -17);
		expect(Number(1n << 64n)).toBeCloseTo(1.845e19, -16);
	});
});
