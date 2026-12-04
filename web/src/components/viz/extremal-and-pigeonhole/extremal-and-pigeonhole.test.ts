import { describe, expect, it } from 'vitest';
import {
	DP_SAMPLE,
	EXTREMAL,
	PIGEON,
	adjacentWitness,
	boxes,
	firstCollision,
	isGood,
	longestMonotone,
	maxIntersectionBrute,
	maxIntersectionExtremal,
	moduloSum,
	moduloSumBrute,
	moduloSumInPlace,
	prefixes,
	remainderRows,
	shortestGood,
	threeMax,
	threeMaxBrute,
	witnessSubset,
} from './model';
import { collisionStep, dpStep, extremalDiffs, extremalLong, inPlaceFigure, overview, prefixStep, scanStep } from './figures';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('Modulo Sum', () => {
	it('the four samples', () => {
		expect(moduloSum([1, 2, 3], 5)).toBe(true);
		expect(moduloSum([5], 6)).toBe(false);
		expect(moduloSum([3, 1, 1, 3], 6)).toBe(true);
		expect(moduloSum([5, 5, 5, 5, 5, 5], 6)).toBe(true);
	});

	it('agrees with every subset on random inputs', () => {
		const r = rng(7);
		for (let k = 0; k < 800; k++) {
			const n = 1 + r(12);
			const m = 2 + r(14);
			const a = Array.from({ length: n }, () => r(30));
			expect(moduloSum(a, m)).toBe(moduloSumBrute(a, m));
		}
	});

	it('pigeonhole: n >= m always has a block, found by the first collision with j <= m', () => {
		const r = rng(3);
		for (let k = 0; k < 500; k++) {
			const m = 2 + r(20);
			const n = m + r(5);
			const a = Array.from({ length: n }, () => r(1000));
			const c = firstCollision(a, m)!;
			expect(c).not.toBeNull();
			expect(c.j).toBeLessThanOrEqual(m);
			const { P } = prefixes(a, m);
			expect((P[c.j] - P[c.i]) % m).toBe(0);
		}
	});

	it('the bound is tight: m - 1 ones give NO', () => {
		for (let m = 2; m <= 12; m++) {
			expect(moduloSumBrute(new Array(m - 1).fill(1), m)).toBe(false);
			expect(moduloSum(new Array(m).fill(1), m)).toBe(true);
		}
	});

	it('the in-place DP is wrong on n = 1, m = 2, a = 1 and on n = 1, m = 6, a = 1', () => {
		expect(moduloSumInPlace([1], 2)).toBe(true);
		expect(moduloSumInPlace([1], 6)).toBe(true);
		expect(moduloSum([1], 6)).toBe(false);
	});

	it('kit edge cases 11 and 14 are NO', () => {
		expect(moduloSumBrute([3, 3, 3, 3, 3], 7)).toBe(false);
		expect(moduloSumBrute([1, 2, 4, 8, 16, 32], 1000)).toBe(false);
	});

	it('the empty subset would make every answer YES', () => {
		expect(moduloSum([5], 6)).toBe(false); // sample 2: only the empty subset has sum 0
	});
});

describe('worked example numbers', () => {
	it('part A: prefixes and first collision', () => {
		const { P, rem } = prefixes(PIGEON.a, PIGEON.m);
		expect(P).toEqual([0, 3, 7, 13, 15, 20]);
		expect(rem).toEqual([0, 3, 2, 3, 0, 0]);
		expect(firstCollision(PIGEON.a, PIGEON.m)).toEqual({ i: 1, j: 3, r: 3 });
		expect(collisionStep('en').sum).toBe(10);
		expect(boxes(PIGEON.a, PIGEON.m, 5).map((b) => b.length)).toEqual([3, 0, 1, 2, 0]);
		expect(boxes(PIGEON.a, PIGEON.m, 2).every((b) => b.length <= 1)).toBe(true);
	});

	it('part B: the DP rows of sample 3', () => {
		const rows = remainderRows(DP_SAMPLE.a, DP_SAMPLE.m).map((row) => row.flatMap((v, s) => (v ? [s] : [])));
		expect(rows).toEqual([[3], [1, 3, 4], [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5]]);
		const w = witnessSubset(DP_SAMPLE.a, DP_SAMPLE.m)!;
		expect(w.reduce((s, p) => s + DP_SAMPLE.a[p - 1], 0) % DP_SAMPLE.m).toBe(0);
		expect(w).toEqual([1, 4]);
	});

	it('part C: Interesting Subarray', () => {
		expect(isGood(EXTREMAL, 0, 3)).toBe(true);
		expect(shortestGood(EXTREMAL)).toEqual([2, 3]);
		expect(extremalDiffs('en').diffs).toEqual([1, 1, 2, -1, 2]);
		expect(adjacentWitness(EXTREMAL)).toEqual([2, 3]);
	});

	it('extremal lemma: a good subarray exists iff an adjacent pair differs by >= 2; shortest has length 2', () => {
		const r = rng(5);
		for (let k = 0; k < 1500; k++) {
			const n = 1 + r(8);
			const a = Array.from({ length: n }, () => r(7));
			const s = shortestGood(a);
			const w = adjacentWitness(a);
			expect(s === null).toBe(w === null);
			if (s) expect(s[1] - s[0]).toBe(1);
		}
	});
});

describe('Going Deeper checks', () => {
	it('Erdős–Szekeres: rs + 1 distinct values give inc > r or dec > s; rs values may not', () => {
		const r = rng(9);
		for (let k = 0; k < 400; k++) {
			const R = 1 + r(4);
			const S = 1 + r(4);
			const vals = Array.from({ length: R * S + 1 }, (_, i) => i);
			for (let i = vals.length - 1; i > 0; i--) {
				const j = r(i + 1);
				[vals[i], vals[j]] = [vals[j], vals[i]];
			}
			const { inc, dec, pairs } = longestMonotone(vals);
			expect(inc > R || dec > S).toBe(true);
			expect(new Set(pairs.map((p) => p.join(','))).size).toBe(pairs.length);
		}
		// tightness: 3 2 1 6 5 4 9 8 7 (r = s = 3)
		const t = longestMonotone([3, 2, 1, 6, 5, 4, 9, 8, 7]);
		expect([t.inc, t.dec]).toEqual([3, 3]);
	});

	it('Three Pairwise Maximums: the rule agrees with a brute force', () => {
		for (let x = 1; x <= 5; x++)
			for (let y = 1; y <= 5; y++)
				for (let z = 1; z <= 5; z++) {
					const t = threeMax(x, y, z);
					expect(t !== null).toBe(threeMaxBrute(x, y, z, 5));
					if (t) {
						const [a, b, c] = t;
						expect([Math.max(a, b), Math.max(a, c), Math.max(b, c)]).toEqual([x, y, z]);
					}
				}
	});

	it('Maximal Intersection: only two candidates to remove', () => {
		const r = rng(11);
		for (let k = 0; k < 600; k++) {
			const n = 2 + r(6);
			const seg = Array.from({ length: n }, () => {
				const l = r(20);
				return [l, l + r(10)] as [number, number];
			});
			expect(maxIntersectionExtremal(seg)).toBe(maxIntersectionBrute(seg));
		}
	});

	it('pigeonhole counts quoted on the page', () => {
		// Diverse Substrings: 10 digits, each at most 10 times
		expect(10 * 10).toBe(100);
		// Kuroni: n > m means two equal remainders; m <= 1000 leaves at most C(1000, 2) products
		expect((1000 * 999) / 2).toBe(499500);
	});
});

describe('figures build', () => {
	it('EN and VI figures have the same shapes', () => {
		for (const lang of ['en', 'vi'] as const) {
			const ov = overview(lang);
			expect(ov.boxes.values).toEqual(['P0 P4 P5', '', 'P2', 'P1 P3', '']);
			expect(prefixStep(lang).P.subs).toEqual(['≡ 0', '≡ 3', '≡ 2', '≡ 3', '≡ 0', '≡ 0']);
			expect(scanStep(lang, 3).values).toEqual(['P0', '', 'P2', 'P1 P3', '']);
			expect(dpStep(lang, 4).marks['3,0']).toBe('done');
			expect(dpStep(lang, 2).marks['1,1']).toBe('active');
			expect(extremalLong(lang).values).toEqual(EXTREMAL);
			expect(inPlaceFigure(lang).arcs).toHaveLength(5);
		}
		expect(dpStep('en', 4).title).toContain('1, 4');
	});
});
