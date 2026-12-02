import { describe, expect, it } from 'vitest';
import { popcount as popcountOf, appleDivision, factorial, greedy, submaskPairs, submasks, subsetSums, total } from './bit-tricks';
import { bestRows, counterFigure, limitsRows, lowbitFigure, maskArrayMiB, maskFigure, overview, sci, submaskFigure, vocabulary } from './figures';

/** Brute force of Apple Division by recursion (no masks), like appledivision.brute.cpp. */
function bruteApple(p: number[], i = 0, a = 0, b = 0): number {
	if (i === p.length) return Math.abs(a - b);
	return Math.min(bruteApple(p, i + 1, a + p[i], b), bruteApple(p, i + 1, a, b + p[i]));
}

describe('bit tricks model', () => {
	it('mask loop equals the recursive brute force on random inputs', () => {
		let s = 7;
		const rand = (m: number) => ((s = (s * 1103515245 + 12345) % 2 ** 31), s % m);
		for (let t = 0; t < 200; t++) {
			const p = Array.from({ length: 1 + rand(10) }, () => 1 + rand(50));
			expect(appleDivision(p)).toBe(bruteApple(p));
			const sums = subsetSums(p);
			sums.forEach((v, m) => expect(v).toBe(p.reduce((acc, x, i) => acc + ((m >> i) & 1 ? x : 0), 0)));
		}
	});

	it('submask loop: decreasing, every submask once, 3^n pairs', () => {
		for (let M = 0; M < 1 << 8; M++) {
			const list = submasks(M);
			const expected = Array.from({ length: M + 1 }, (_, x) => M - x).filter((x) => (x & M) === x);
			expect(list).toEqual(expected);
		}
		for (let n = 0; n <= 8; n++) expect(submaskPairs(n)).toBe(3 ** n);
		expect(submaskPairs(4)).toBe(81);
	});
});

describe('numbers printed on the page', () => {
	it('motivating problem and brute force', () => {
		expect(appleDivision()).toBe(1);
		expect(total()).toBe(17);
		expect(greedy([3, 3, 2, 2, 2])).toEqual({ a: 7, b: 5, diff: 2 });
		expect(appleDivision([3, 3, 2, 2, 2])).toBe(0);
		expect(sci(factorial(20))).toBe('2.4·10¹⁸');
		expect(2 ** 20).toBe(1048576);
		expect(sci(20 * 2 ** 20)).toBe('2.1·10⁷');
		expect(maskArrayMiB(20)).toBe(8);
		expect(maskArrayMiB(25)).toBe(256);
	});

	it('overview and vocabulary', () => {
		const ov = overview('en');
		expect(ov.count).toBe(8);
		expect(ov.matrix.rows[5]).toEqual([1, 0, 1, '{a, c}']);
		const v = vocabulary('en');
		expect([v.aBin, v.bBin]).toEqual(['1100₂', '1010₂']);
		expect(v.rows.map((r) => r.value)).toEqual([8, 14, 6, 4, 1, 13, 4, 8, 2, 2]);
		expect(v.subset).toBe(false);
		expect(v.and).toBe(8);
	});

	it('worked example steps', () => {
		const s1 = maskFigure(5);
		expect([s1.bin, s1.group, s1.a, s1.diff]).toEqual(['00101', [3, 7], 10, 3]);
		const s2 = maskFigure(6);
		expect([s2.bin, s2.group, s2.a, s2.diff]).toEqual(['00110', [2, 7], 9, 1]);
		const best = bestRows();
		expect(best.map((r) => r.mask)).toEqual([6, 11, 20, 25]);
		expect(best.map((r) => r.a)).toEqual([9, 9, 8, 8]);
		expect(6 + 25).toBe(31);
		expect(11 + 20).toBe(31);
		const s4 = lowbitFigure(22);
		expect([s4.bin, s4.low, s4.index, s4.rest, s4.restBin, s4.restGroup, s4.restSum, s4.wi, s4.sum]).toEqual(['10110', 2, 1, 20, '10100', [7, 1], 8, 2, 10]);
		const s5 = submaskFigure('en');
		expect(s5.list).toEqual([11, 10, 9, 8, 3, 2, 1, 0]);
		expect([s5.count, s5.popcount]).toEqual([8, 3]);
	});

	it('guided exercise and check yourself answers', () => {
		const m19 = maskFigure(19);
		expect([m19.bin, m19.group, m19.a, m19.diff]).toEqual(['10011', [3, 2, 1], 6, 5]);
		const l19 = lowbitFigure(19);
		expect([l19.low, l19.index, l19.rest, l19.restBin, l19.restGroup, l19.restSum, l19.sum]).toEqual([1, 0, 18, '10010', [2, 1], 3, 6]);
		expect(submasks(6)).toEqual([6, 4, 2, 0]);
		expect(submasks(22)).toEqual([22, 20, 18, 16, 6, 4, 2, 0]);
		expect(submasks(7).length).toBe(8);
		// subset_sums in decreasing order reads sum[20] before it is written: sum[22] = 0 + 2
		const w = [3, 2, 7, 4, 1];
		const down = Array<number>(32).fill(0);
		for (let m = 31; m >= 1; m--) down[m] = down[m ^ (m & -m)] + w[Math.log2(m & -m)];
		expect(down[22]).toBe(2);
		expect(subsetSums(w)[22]).toBe(10);
		// even-size subsets of n = 2 items: 2 (the bug starting at mask 1 counts 1)
		expect([0, 1, 2, 3].filter((m) => popcountOf(m) % 2 === 0).length).toBe(2);
		// complement of 19 within 5 bits: the same split with the groups swapped
		const c = maskFigure(19 ^ 31);
		expect([19 ^ 31, c.group, c.a, c.diff]).toEqual([12, [7, 4], 11, 5]);
		expect(12 & 11).toBe(8);
		expect(~5 & 7).toBe(2);
		expect(~5).toBe(-6);
	});

	it('counterexample: dropping & M', () => {
		const f = counterFigure('en');
		expect(f.list).toEqual([11, 10, 9, 8, 7]);
		expect([f.last, f.lastBin, f.extra]).toEqual([7, '0111', [2]]);
	});

	it('limits table', () => {
		expect(limitsRows()).toEqual([
			{ n: 10, two: '1024 ✓', ntwo: '10240 ✓', three: '59049 ✓' },
			{ n: 15, two: '32768 ✓', ntwo: '4.9·10⁵ ✓', three: '1.4·10⁷ ✓' },
			{ n: 20, two: '1.0·10⁶ ✓', ntwo: '2.1·10⁷ ✓', three: '3.5·10⁹ ✗' },
			{ n: 25, two: '3.4·10⁷ ✓', ntwo: '8.4·10⁸ ?', three: '8.5·10¹¹ ✗' },
			{ n: 30, two: '1.1·10⁹ ✗', ntwo: '3.2·10¹⁰ ✗', three: '2.1·10¹⁴ ✗' },
			{ n: 40, two: '1.1·10¹² ✗', ntwo: '4.4·10¹³ ✗', three: '1.2·10¹⁹ ✗' },
		]);
		expect(sci(3 ** 16)).toBe('4.3·10⁷');
		expect(sci(2 ** 23)).toBe('8.4·10⁶');
		expect(20 * 1e9).toBe(2e10);
		// the naive submask scan costs 4^n: about a hundred times 3^n at n = 16
		expect(sci(4 ** 16)).toBe('4.3·10⁹');
		expect(Math.round(4 ** 16 / 3 ** 16)).toBe(100);
		expect(2 ** 40).toBe(1099511627776);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	it('bytes printed on the page', () => {
		expect(8 * 2 ** 20).toBe(8 * 1024 * 1024); // long long per mask, n = 20: 8 MiB
		expect(8 * 2 ** 25).toBe(LIMIT); // n = 25: 256 MiB
		expect(20 * 8).toBe(160); // Apple Division weights as long long
	});
});
