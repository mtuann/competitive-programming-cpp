import { describe, expect, it } from 'vitest';
import {
	BEST_ONLY,
	KAD_E_EMPTY,
	MC_E,
	bestBrute,
	kadExample,
	kadIdentity,
	kadLeaf,
	kadLeafEmpty,
	kadMerge,
	kadOf,
	mcBrute,
	mcLeaf,
	mcMerge,
	mcQuery,
	mcTree,
	minCountFrame,
	type Kad,
	type MinCount,
} from './node-patterns';

let seed = 7;
const rnd = (m: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % m);
const arr = (len: number, lo: number, hi: number) => Array.from({ length: len }, () => lo + rnd(hi - lo + 1));

describe('(min, count) node (numbers printed on the page)', () => {
	it('tree and query [2, 5] on [2, 1, 3, 1, 1, 4, 2, 5]', () => {
		const t = mcTree();
		expect(t[1]).toEqual([1, 3]);
		expect(t[2]).toEqual([1, 2]); // [1, 4]: equal minimums, counts add
		expect(t[3]).toEqual([1, 1]); // [5, 8]: the left side wins
		expect(t[7]).toEqual([2, 1]);
		const q = mcQuery();
		expect(q.used).toEqual([9, 5, 12]);
		expect(q.answer).toEqual([1, 3]);
		const f = minCountFrame('en');
		expect(f.values[1]).toBe('1×3 ='); // text marks, not color only: '=' for a tie, '✓' for a used node
		expect(f.values[2]).toBe('1×2 =');
		expect(f.values[3]).toBe('1×1');
		expect(f.values[5]).toBe('1×1 ✓'); // [3, 4]: used by the query, the right side wins
		expect(f.values[9]).toBe('1×1 ✓');
		expect(f.marks?.[2]).toBe('active');
		expect(f.marks?.[3]).toBe('candidate');
		expect(f.marks?.[5]).toBe('done');
		expect(minCountFrame('vi').title).toBe('cây (nhỏ nhất, số lần)');
	});

	it('merge = summary of the concatenation, associative, identity (+∞, 0)', () => {
		for (let round = 0; round < 500; round++) {
			const A = arr(1 + rnd(4), 0, 3), B = arr(1 + rnd(4), 0, 3), C = arr(1 + rnd(4), 0, 3);
			const fa = mcBrute(A), fb = mcBrute(B), fc = mcBrute(C);
			expect(mcMerge(fa, fb)).toEqual(mcBrute([...A, ...B]));
			expect(mcMerge(mcMerge(fa, fb), fc)).toEqual(mcMerge(fa, mcMerge(fb, fc)));
			expect(mcMerge(MC_E, fa)).toEqual(fa);
			expect(mcMerge(fa, MC_E)).toEqual(fa);
		}
		// a wrong identity (0, 0) turns every minimum into 0
		const wrong: MinCount = [0, 0];
		expect(mcMerge(wrong, mcLeaf(3))).toEqual([0, 0]);
	});

	it('random trees answer every query like the brute force', () => {
		for (let round = 0; round < 100; round++) {
			const a = arr(1 + rnd(12), 1, 3);
			for (let l = 1; l <= a.length; l++)
				for (let r = l; r <= a.length; r++) expect(mcQuery(a, [l, r]).answer).toEqual(mcBrute(a.slice(l - 1, r)));
		}
	});
});

describe('maximum-subarray node', () => {
	it('CSES sample after the first set: [1, 6, -3] | [5, -1]', () => {
		const { left, right, root } = kadExample();
		expect(left).toEqual([4, 7, 4, 7]);
		expect(right).toEqual([4, 5, 4, 5]);
		expect(root).toEqual([8, 9, 8, 9]);
		expect(bestBrute([1, 6, -3, 5, -1], true)).toBe(9);
	});

	it('best alone is not a summary', () => {
		const { a1, a2, b } = BEST_ONLY;
		expect(bestBrute(a1, false)).toBe(bestBrute(a2, false)); // both 1
		expect(bestBrute([...a1, ...b], false)).toBe(5);
		expect(bestBrute([...a2, ...b], false)).toBe(6);
	});

	it('both versions: merge correct, associative, identities hold', () => {
		const NEG = -1e12; // far below every sum here (|sum| <= 4 * 12 * 50)
		for (let round = 0; round < 500; round++) {
			const A = arr(1 + rnd(4), -50, 50), B = arr(1 + rnd(4), -50, 50), C = arr(1 + rnd(4), -50, 50);
			for (const [leaf, empty, e] of [
				[kadLeafEmpty, true, KAD_E_EMPTY],
				[kadLeaf, false, kadIdentity(NEG)],
			] as [(x: number) => Kad, boolean, Kad][]) {
				const fa = kadOf(A, leaf), fb = kadOf(B, leaf), fc = kadOf(C, leaf);
				expect(kadMerge(fa, fb)).toEqual(kadOf([...A, ...B], leaf));
				expect(kadMerge(fa, fb)[3]).toBe(bestBrute([...A, ...B], empty));
				expect(kadMerge(kadMerge(fa, fb), fc)).toEqual(kadMerge(fa, kadMerge(fb, fc)));
				expect(kadMerge(e, fa)).toEqual(fa);
				expect(kadMerge(fa, e)).toEqual(fa);
			}
		}
		// the all-zero "identity" is wrong for non-empty subarrays: [-1] would get best 0
		expect(kadMerge(KAD_E_EMPTY, kadLeaf(-1))[3]).toBe(0);
	});
});
