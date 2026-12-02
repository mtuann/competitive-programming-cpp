import { describe, expect, it } from 'vitest';
import { weirdLength, bruteDistinct, distinctCount, I128_MAX, INT_MAX, LL_MAX, SAMPLE, sci, sorted, unique, weirdPeak, wrap32 } from './cpp-language';
import { limitsTable, noSortStrip, overview, sortStrip, uniqueStrip } from './figures';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('C++ language page model', () => {
	it('sort + unique counts distinct values (random arrays), unique alone does not', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(10) }, () => 1 + r(5));
			expect(unique(sorted(a)).end).toBe(distinctCount(a));
			expect(bruteDistinct(a).count).toBe(distinctCount(a));
			expect(unique([...a].sort((x, y) => y - x)).end).toBe(distinctCount(a)); // decreasing order works too
		}
	});

	it('worked example numbers', () => {
		expect(sortStrip('en').values).toEqual([2, 2, 2, 3, 3]);
		expect(uniqueStrip('en').end).toBe(2);
		expect(uniqueStrip('en').values).toEqual([2, 3, '?', '?', '?']);
		expect(noSortStrip('en').values).toEqual([2, 3, 2, 3, '?']);
		expect(noSortStrip('en').end).toBe(4);
		expect(overview('en').blocks).toBe(2);
		expect(unique([5, 1, 5, 1]).end).toBe(4);
		expect(unique([2, 3, 2]).end).toBe(3);
		expect(unique([1, 1e9, 1, 1e9, 1, 1e9]).end).toBe(6);
		// board example
		expect(sorted([5, 1, 5, 1, 5])).toEqual([1, 1, 5, 5, 5]);
		expect(unique(sorted([5, 1, 5, 1, 5])).end).toBe(2);
		expect(SAMPLE.length).toBe(5);
	});

	it('integer limits and overflow numbers', () => {
		expect(INT_MAX).toBe(2147483647);
		expect(Number(LL_MAX)).toBeCloseTo(9.22e18, -16);
		expect(Number(I128_MAX)).toBeCloseTo(1.7e38, -37);
		const n = 200000;
		expect((n * (n + 1)) / 2).toBe(20000100000);
		expect((n * (n - 1)) / 2).toBe(19999900000);
		expect(bruteDistinct(Array.from({ length: 2000 }, (_, i) => i)).comparisons).toBe((2000 * 1999) / 2);
		expect(weirdPeak(704511)).toBe(56991483520);
		expect(weirdPeak(704511)).toBeGreaterThan(INT_MAX);
		expect(weirdPeak(27)).toBe(9232);
		expect(weirdLength(27) - 1).toBe(111);
		expect(weirdLength(837799)).toBe(525);
		// 837799 has the longest sequence below 1e6 (memoised lengths)
		const N = 1e6;
		const len = new Int32Array(N);
		len[1] = 1;
		let longest = 1;
		for (let k = 2; k < N; k++) {
			let x = k;
			let steps = 0;
			while (x >= N || len[x] === 0) {
				x = x % 2 === 0 ? x / 2 : 3 * x + 1;
				steps++;
			}
			len[k] = len[x] + steps;
			if (len[k] > len[longest]) longest = k;
		}
		expect(longest).toBe(837799);
		expect(wrap32(200000n * 200001n)).not.toBe(40000200000);
		expect(1e5 * 1e5).toBeGreaterThan(INT_MAX);
		expect(2n ** 64n - 1n).toBe(18446744073709551615n);
		expect(Math.round((256 * 2 ** 20) / 4 / 1e6)).toBe(67);
		expect(Math.round(n * Math.log2(n) / 1e5) / 10).toBe(3.5);
		// a bitset-free check of the frequency-array claim: 1e9 ints = 4e9 bytes
		expect(1e9 * 4).toBe(4e9);
	});

	it('limits table', () => {
		expect(limitsTable('en')).toEqual([
			{ n: '10³', brute: '5·10⁵', bruteFits: 'yes', sort: '1.0·10⁴', sortFits: 'yes' },
			{ n: '10⁴', brute: '5·10⁷', bruteFits: 'barely', sort: '1.3·10⁵', sortFits: 'yes' },
			{ n: '10⁵', brute: '5·10⁹', bruteFits: 'no', sort: '1.7·10⁶', sortFits: 'yes' },
			{ n: '2·10⁵', brute: '2·10¹⁰', bruteFits: 'no', sort: '3.5·10⁶', sortFits: 'yes' },
			{ n: '10⁶', brute: '5·10¹¹', bruteFits: 'no', sort: '2.0·10⁷', sortFits: 'yes' },
		]);
		expect(sci(1e6)).toBe('10⁶');
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	it('bytes printed on the page', () => {
		expect(4 * 2e5).toBe(800_000); // vector<int> of Distinct Numbers: 0.8 MB
		expect((800_000 / LIMIT) * 100).toBeCloseTo(0.3, 1); // about 0.3% of 256 MB
		expect(Math.round(LIMIT / 4 / 1e6) / 10).toBe(6.7); // 256 MB holds about 6.7e7 ints
	});
});
