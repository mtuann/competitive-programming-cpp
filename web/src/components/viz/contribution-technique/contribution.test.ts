import { describe, expect, it } from 'vitest';
import {
	EXAMPLE,
	MOD,
	SAMPLE,
	SAMPLE2,
	bruteDistinctSum,
	brutePairAbsDiff,
	brutePairXor,
	bruteSubarraySums,
	bruteSubsetMaxSum,
	bruteSum,
	containsCountSum,
	contributionSum,
	diceMax,
	distinctSum,
	doubleCounted,
	owners,
	pairAbsDiff,
	pairXor,
	permutationAverages,
	stackBounds,
	subarrayCount,
	subsetMaxSum,
	treePairDistances,
	valleyTerm,
} from './contribution';
import { overview, step, strictBoth } from './figures';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('sum of subarray minimums by owners', () => {
	it('equals the brute force on random small arrays with many ties; stack bounds = definition', () => {
		for (let seed = 1; seed <= 500; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(8) }, () => 1 + r(4));
			expect(contributionSum(a)).toBe(bruteSum(a));
			const { L, R } = stackBounds(a);
			owners(a).forEach((o) => {
				expect(L[o.i]).toBe(o.L);
				expect(R[o.i]).toBe(o.R);
			});
			expect(owners(a).reduce((s, o) => s + o.count, 0)).toBe(subarrayCount(a.length));
		}
	});

	it('the LeetCode samples', () => {
		expect(contributionSum(SAMPLE)).toBe(17);
		expect(bruteSum(SAMPLE)).toBe(17);
		expect(owners(SAMPLE).map((o) => o.term)).toEqual([3, 6, 4, 4]);
		expect(contributionSum(SAMPLE2) % MOD).toBe(444);
	});

	it('worked example [2, 1, 3, 1, 2]: the numbers the text prints', () => {
		const os = owners(EXAMPLE);
		expect(os.map((o) => o.L)).toEqual([0, 0, 2, 0, 4]);
		expect(os.map((o) => o.R)).toEqual([2, 4, 4, 6, 6]);
		expect(os.map((o) => o.count)).toEqual([1, 4, 1, 8, 1]);
		expect(os.map((o) => o.term)).toEqual([2, 4, 3, 8, 2]);
		expect(os.map((o) => o.running)).toEqual([2, 6, 9, 17, 19]);
		expect(bruteSum(EXAMPLE)).toBe(19);
		expect(subarrayCount(5)).toBe(15);
		const ov = overview('en');
		expect(ov.total).toBe(15);
		expect(ov.table.caption).toBe('a4 owns a 4 × 2 block; a2 owns a 2 × 2 block');
		expect(step(4, 'en').caption).toBe('a4 = 1: L = 0, R = 6; l in [1, 4], r in [4, 5]; 1 × 4 × 2 = 8; total so far 17');
		expect(step(2, 'en').box).toMatchObject({ from: 0, to: 2 });
	});

	it('Wrong Reasoning 1: strict on both sides double-counts ties', () => {
		expect(contributionSum(EXAMPLE, 'strict-both')).toBe(23);
		expect(owners(EXAMPLE, 'strict-both').reduce((s, o) => s + o.count, 0)).toBe(19);
		expect(doubleCounted(EXAMPLE)).toEqual([
			[1, 4],
			[1, 5],
			[2, 4],
			[2, 5],
		]);
		expect(strictBoth('en').twice).toBe(4);
		expect(contributionSum([2, 2], 'strict-both')).toBe(8);
		expect(bruteSum([2, 2])).toBe(6);
		expect(contributionSum([1, 1, 1])).toBe(6);
		expect(owners([1, 1, 1]).map((o) => o.count)).toEqual([1, 2, 3]);
	});

	it('Wrong Reasoning 2 and 3', () => {
		expect(containsCountSum(SAMPLE)).toBe(46);
		expect(containsCountSum(SAMPLE)).toBe(bruteSubarraySums(SAMPLE));
		expect(valleyTerm()).toBe(29999 * 501 * 501);
		expect(valleyTerm()).toBeGreaterThan(2 ** 31 - 1);
		expect(30000 * 15000 * 15001).toBeLessThan(2 ** 63);
		expect(30000 * subarrayCount(30000)).toBe(13500450000000);
	});

	it('guided exercise', () => {
		expect(owners([3, 3, 1, 3, 3]).map((o) => o.count)).toEqual([1, 2, 9, 1, 2]);
		expect(contributionSum([3, 3, 1, 3, 3])).toBe(27);
		expect(bruteSum([3, 3, 1, 3, 3])).toBe(27);
		// leftmost rule on the example: strict on the right, smaller-or-equal on the left
		const flip = owners([...EXAMPLE].reverse()).map((o) => o.count).reverse();
		expect(flip).toEqual([1, 8, 1, 4, 1]);
	});
});

describe('variants', () => {
	it('pairs, bits, distinct values, subsets', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(7) }, () => r(9));
			expect(pairAbsDiff(a)).toBe(brutePairAbsDiff(a));
			expect(pairXor(a)).toBe(brutePairXor(a));
			expect(distinctSum(a)).toBe(bruteDistinctSum(a));
			expect(subsetMaxSum(a)).toBe(bruteSubsetMaxSum(a));
			expect(containsCountSum(a)).toBe(bruteSubarraySums(a));
		}
		expect(pairAbsDiff([5, 1, 2])).toBe(8);
		expect(pairAbsDiff([31, 41, 59, 26, 53])).toBe(176);
		expect(pairXor([1, 2, 3])).toBe(6);
		expect(pairXor([3, 1, 4, 1, 5, 9, 2, 6, 5, 3])).toBe(237);
		expect(distinctSum([1, 2, 1])).toBe(9);
		expect(subsetMaxSum([1, 2, 3])).toBe(17);
	});

	it('tree: sum of all pair distances by edges', () => {
		const t = treePairDistances(5, [
			[1, 2],
			[1, 3],
			[3, 4],
			[3, 5],
		]);
		expect(t.terms).toEqual([4, 6, 4, 4]);
		expect(t.byEdges).toBe(18);
		expect(t.brute).toBe(18);
	});

	it('linearity of expectation', () => {
		expect(permutationAverages(3).fixed).toBe(1);
		expect(permutationAverages(4).fixed).toBe(1);
		expect(permutationAverages(4).inversions).toBe(3);
		expect(diceMax().eMax).toBeCloseTo(161 / 36, 12);
	});
});
