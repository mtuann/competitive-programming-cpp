import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { BM_CODE, BM_EXAMPLE, MOD, bal, berlekampMassey, bmSteps, md, messages as bmMessages } from './bm';
import { KIT_CODE, KIT_EXAMPLE, dpTerms, fText, kitamasaSteps, kitamasaTrace, kthTerm, messages as kitMessages } from './kitamasa';
import { bmExampleSteps, bmGuesses, kitExampleSteps, overview, reduction, scaleNumbers, stepIndex } from './figures';

/** Does c (c[0] unused) generate a? */
const generates = (a: bigint[], c: bigint[]) => {
	const d = c.length - 1;
	for (let i = d; i < a.length; i++) {
		let s = 0n;
		for (let j = 1; j <= d; j++) s = (s + c[j] * a[i - j]) % MOD;
		if (s !== a[i]) return false;
	}
	return true;
};

/** Minimal length: the first d whose linear system for c_1..c_d is consistent (Gaussian elimination modulo MOD). */
function minLength(a: bigint[]): number {
	const n = a.length;
	const inv = (x: bigint) => {
		let r = 1n;
		let b = md(x);
		for (let e = MOD - 2n; e > 0n; e >>= 1n, b = (b * b) % MOD) if (e & 1n) r = (r * b) % MOD;
		return r;
	};
	for (let d = 0; ; d++) {
		const rows: bigint[][] = [];
		for (let i = d; i < n; i++) rows.push([...Array.from({ length: d }, (_, j) => a[i - j - 1]), a[i]]);
		let rank = 0;
		for (let col = 0; col < d && rank < rows.length; col++) {
			const p = rows.findIndex((r, idx) => idx >= rank && r[col] !== 0n);
			if (p < 0) continue;
			[rows[rank], rows[p]] = [rows[p], rows[rank]];
			const iv = inv(rows[rank][col]);
			rows[rank] = rows[rank].map((x) => (x * iv) % MOD);
			for (let r = 0; r < rows.length; r++) {
				if (r === rank || rows[r][col] === 0n) continue;
				const f = rows[r][col];
				rows[r] = rows[r].map((x, k) => md(x - f * rows[rank][k]));
			}
			rank++;
		}
		if (rows.slice(rank).every((r) => r[d] === 0n)) return d;
	}
}

describe('Berlekamp-Massey model', () => {
	it('finds a shortest recurrence on random short sequences', () => {
		const rng = seeded(7);
		for (let round = 0; round < 400; round++) {
			const n = randInt(rng, 1, 9);
			const range = round % 2 ? 3 : 1000;
			const a = Array.from({ length: n }, () => randInt(rng, 0, range - 1));
			const { c, L } = berlekampMassey(a);
			const A = a.map((x) => md(BigInt(x)));
			expect(generates(A, c)).toBe(true);
			expect(L).toBe(minLength(A));
			const steps = collect(bmSteps(a));
			expect(missingMessages(steps, bmMessages)).toEqual([]);
			expect(steps.every((s) => (s.line ?? 0) > 0)).toBe(true);
			expect(steps.length).toBeLessThanOrEqual(2 * n + 2);
		}
	});
	it('worked example: 0 1 1 1 2 3 4 6 gives a(i) = a(i-1) + a(i-3)', () => {
		const { c, L } = berlekampMassey(BM_EXAMPLE);
		expect(L).toBe(3);
		expect(c.map(bal)).toEqual([0, 1, 0, 1]);
		expect(bmGuesses().map((g) => [g.kind, g.d, g.L, g.rec])).toEqual([
			['ok', 0, 0, 'a(i) = 0'],
			['grow', 1, 2, 'a(i) = a(i−2)'],
			['fix', 1, 2, 'a(i) = a(i−1) + a(i−2)'],
			['fix', -1, 2, 'a(i) = a(i−1)'],
			['grow', 1, 3, 'a(i) = a(i−1) + a(i−3)'],
			['ok', 0, 3, 'a(i) = a(i−1) + a(i−3)'],
			['ok', 0, 3, 'a(i) = a(i−1) + a(i−3)'],
			['ok', 0, 3, 'a(i) = a(i−1) + a(i−3)'],
		]);
		expect(bmExampleSteps().length).toBe(14);
		expect(BM_CODE).toContain('berlekamp_massey');
		// Library Checker sample 1 and 2
		expect(berlekampMassey([3, 4, 6, 10, 18, 34]).c.map(bal)).toEqual([0, 3, -2]);
		expect(berlekampMassey([3, 4, 6, 10, 18, 36]).L).toBe(4);
	});
});

describe('Kitamasa model', () => {
	it('kth term equals the DP', () => {
		const rng = seeded(13);
		for (let round = 0; round < 300; round++) {
			const d = randInt(rng, 1, 5);
			const c = [0, ...Array.from({ length: d }, () => randInt(rng, -9, 9))];
			const a = Array.from({ length: d }, () => randInt(rng, -9, 9));
			const k = randInt(rng, 0, 200);
			expect(kthTerm(a, c, k)).toBe(dpTerms(a, c, k)[k]);
			const steps = collect(kitamasaSteps({ c, a, k }));
			expect(missingMessages(steps, kitMessages)).toEqual([]);
			expect(steps.every((s) => (s.line ?? 0) > 0)).toBe(true);
			expect(steps.at(-1)!.args!.ans).toBe(bal(dpTerms(a, c, k)[k]));
		}
	});
	it('worked example: x^12 mod x^3 - x^2 - 1 and a(12) = 41', () => {
		const { r, ops } = kitamasaTrace(KIT_EXAMPLE.c, 12);
		expect(r.map(Number)).toEqual([19, 13, 28]);
		expect(ops.map((o) => [o.op, o.e])).toEqual([
			['init', 0],
			['square', 0],
			['times', 1],
			['square', 2],
			['times', 3],
			['square', 6],
			['square', 12],
		]);
		expect(ops.find((o) => o.e === 6)!.r.map(Number)).toEqual([2, 1, 3]);
		expect(ops.find((o) => o.e === 3)!.r.map(Number)).toEqual([1, 0, 1]);
		expect(kthTerm(KIT_EXAMPLE.a, KIT_EXAMPLE.c, 12)).toBe(41n);
		expect(kthTerm(KIT_EXAMPLE.a, KIT_EXAMPLE.c, 20)).toBe(872n);
		expect(fText(KIT_EXAMPLE.c)).toBe('x³ = x² + 1');
		expect(kitExampleSteps().length).toBe(8);
		expect(KIT_CODE).toContain('kitamasa_xk');
	});
});

describe('figures', () => {
	it('overview, reduction and step indices', () => {
		const ov = overview('en');
		expect(ov.terms).toEqual([0, 1, 1, 1, 2, 3, 4, 6, 9, 13, 19, 28, 41]);
		expect(ov.p).toEqual([19, 13, 28]);
		const red = reduction('en');
		expect(red.raw).toEqual([1, 0, 2, 0, 1]);
		expect(red.after4).toEqual([1, 1, 2, 1]);
		expect(red.result).toEqual([2, 1, 3]);
		expect(stepIndex()).toEqual({ bmGrow1: 3, bmFix2: 5, bmFix3: 7, bmGrow4: 9, bmDone: 13, bmTotal: 14, kitX3: 4, kitX6: 5, kitX12: 6, kitDone: 7, kitTotal: 8 });
		expect(overview('vi').legend.length).toBe(4);
	});
	it('scale numbers', () => {
		const s = scaleNumbers();
		expect(s.rows.map((r) => [r.d, r.kitamasa, r.matrix, r.kitFits, r.matFits])).toEqual([
			[6, 4320, 19440, true, true],
			[100, 1.2e6, 9e7, true, true],
			[1000, 1.2e8, 9e10, true, false],
			[10000, 1.2e10, 9e13, false, false],
			[100000, 1.2e12, 9e16, false, false],
		]);
		expect(s.rows.map((r) => r.matMem)).toEqual([864, 240000, 24000000, 2400000000, 240000000000]);
		expect(s.bm).toEqual({ N: 10000, ops: 1e8, mem: 120012 });
	});
});
