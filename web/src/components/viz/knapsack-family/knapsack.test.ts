import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import {
	brute01,
	bruteUnbounded,
	byValue,
	countWays,
	EXAMPLE,
	exactVsAtMost,
	grouped,
	ONE,
	overview,
	parseItems,
	reconstruct,
	row1d,
	rowMessages,
	splitCount,
	subsetSums,
	table01,
	tableMessages,
} from './knapsack';
import { figureSteps, rowSteps, tableSteps } from './figures';

describe('knapsack model', () => {
	it('worked example numbers', () => {
		const t = table01(EXAMPLE);
		expect(t).toEqual([
			[0, 0, 0, 0, 0, 0, 0],
			[0, 0, 0, 4, 4, 4, 4],
			[0, 0, 0, 4, 5, 5, 5],
			[0, 0, 3, 4, 5, 7, 8],
		]);
		expect(reconstruct(t, EXAMPLE.w, EXAMPLE.W).taken).toEqual([2, 3]);
		expect(row1d(EXAMPLE, 'down')).toEqual(t[3]);
		expect(row1d(EXAMPLE, 'up')).toEqual([0, 0, 3, 4, 6, 7, 9]);
		expect(row1d(EXAMPLE, 'wrong')).toEqual([0, 0, 3, 4, 6, 7, 9]);
		expect(brute01(EXAMPLE)).toBe(8);
		expect(bruteUnbounded(EXAMPLE)).toBe(9);
		// The unbounded row before item 3 (items 1 and 2 only): two copies of item 1 at j = 6.
		expect(row1d({ ...EXAMPLE, w: [3, 4], v: [4, 5] }, 'up')).toEqual([0, 0, 0, 4, 5, 5, 8]);
	});

	it('counterexample: one item (3, 5), W = 6', () => {
		expect(row1d(ONE, 'down')[6]).toBe(5);
		expect(row1d(ONE, 'wrong')[6]).toBe(10);
		expect(brute01(ONE)).toBe(5);
		expect(bruteUnbounded(ONE)).toBe(10);
	});

	it('random agreement with brute force', () => {
		let seed = 7;
		const r = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let it = 0; it < 400; it++) {
			const n = 1 + r(5);
			const items = { w: Array.from({ length: n }, () => 1 + r(7)), v: Array.from({ length: n }, () => 1 + r(15)), W: r(16) };
			expect(row1d(items, 'down')[items.W]).toBe(brute01(items));
			expect(table01(items)[n][items.W]).toBe(brute01(items));
			expect(row1d(items, 'up')[items.W]).toBe(bruteUnbounded(items));
			expect(byValue(items)).toBe(brute01(items));
		}
	});

	it('limits (How Far It Scales)', () => {
		// Book Shop: n = 1000, x = 10^5.
		expect(1000 * 1e5).toBe(1e8);
		expect(1001 * 100001 * 4).toBe(400404004); // 2D int table: about 400 MB > 256 MB
		expect(1001 * 100001 * 4 > 256 * 1024 * 1024).toBe(true);
		expect(100001 * 4).toBe(400004); // 1D row: about 0.4 MB
		expect(Math.round((1000 * 100001) / 8)).toBe(12500125); // one choice bit per (item, capacity): 12.5 MB
		// Rows of the limits table.
		expect(2 ** 20).toBe(1048576);
		expect((2 ** 40).toExponential(1)).toBe('1.1e+12');
		expect((2 ** 1000).toExponential(1)).toBe('1.1e+301');
		expect(21 * 100001 * 4).toBe(8400084); // n = 20: 8.4 MB
		expect(41 * 100001 * 4).toBe(16400164); // n = 40: 16.4 MB
		// Knapsack 2 (AtCoder dp_e): n = 100, W = 10^9, v <= 1000 -> the value axis has 10^5 + 1 entries.
		expect(100 * 1e9).toBe(1e11);
		expect((2 ** 100).toExponential(1)).toBe('1.3e+30');
		expect((1e9 + 1) * 4).toBe(4000000004); // one int row of W = 10^9: 4 GB
		expect((1e9 + 1) * 8).toBe(8000000008); // long long: 8 GB
		expect(256 * 1024 * 1024).toBe(268435456);
		expect(Math.floor(268435456 / 4)).toBe(67108864);
		expect(100 * 1000).toBe(1e5);
		expect((100 * 1000 + 1) * 8).toBe(800008);
		expect(100 * 1e5).toBe(1e7);
		// Knapsack 1 (dp_d): values up to 10^9, 100 items: 10^11 does not fit in int.
		expect(100 * 1e9 > 2 ** 31 - 1).toBe(true);
		// Book Shop answer fits in int: 1000 books of 1000 pages.
		expect(1000 * 1000 < 2 ** 31 - 1).toBe(true);
	});

	it('binary splitting of 13 copies', () => {
		expect(splitCount(13)).toEqual([1, 2, 4, 6]);
		const s = subsetSums([1, 2, 4, 6]);
		for (let c = 0; c <= 13; c++) expect(s.has(c)).toBe(true);
		expect(Math.max(...s)).toBe(13);
		expect(splitCount(1000).length).toBe(10);
		expect(splitCount(20)).toEqual([1, 2, 4, 8, 5]);
	});

	it('counting: sets vs sequences, and 0/1 counting', () => {
		expect(countWays([1, 2], 3, 'sets')).toBe(2);
		expect(countWays([1, 2], 3, 'sequences')).toBe(3);
		expect(countWays([2, 3, 5], 9, 'sets')).toBe(3); // CSES Coin Combinations II sample
		expect(countWays([2, 3, 5], 9, 'sequences')).toBe(8); // CSES Coin Combinations I sample
		expect(countWays([1, 2, 3], 3, 'once')).toBe(2); // {3}, {1, 2}
		expect(countWays([1, 2, 3], 3, 'sets')).toBe(3); // + {1, 1, 1}
	});

	it('grouped: snapshot vs in place', () => {
		const g = [
			[
				{ w: 2, v: 3 },
				{ w: 3, v: 4 },
			],
		];
		expect(grouped(g, 5, true)).toBe(4);
		expect(grouped(g, 5, false)).toBe(7);
	});

	it('exact vs at most', () => {
		expect(exactVsAtMost({ w: [2], v: [5], W: 3 })).toEqual({ atMost: 5, exact: -Infinity });
	});

	it('figures', () => {
		const f = figureSteps();
		const t = tableSteps('en');
		expect(f.tTotal).toBe(1 + 3 * 7 + 1);
		expect(t[f.t26].args).toMatchObject({ skip: 4, take: 5, val: 5 });
		expect(t[f.t36].args).toMatchObject({ skip: 5, take: 8, val: 8 });
		expect(t[f.tEnd].args).toMatchObject({ val: 8, rows: '2, 3' });
		const down = rowSteps('en', 'down');
		expect(f.downTotal).toBe(1 + 3 + (4 + 3 + 5) + 1);
		expect(down[f.down36].state.cells[0]).toEqual([0, 0, 0, 4, 5, 5, 5]);
		expect(down[f.down36].args).toMatchObject({ keep: 5, take: 8, val: 8, jw: 4 });
		expect(down[f.down34].args).toMatchObject({ keep: 5, take: 3, val: 5, jw: 2 });
		const up = rowSteps('en', 'up');
		expect(up[f.up34].state.cells[0]).toEqual([0, 0, 0, 4, 5, 5, 8]);
		expect(up[f.up34].args).toMatchObject({ keep: 5, take: 6, val: 6, jw: 2 });
		expect(up[f.up34].state.reads?.[0].mark).toBe('candidate');
		expect(up[f.upEnd].state.cells[1]).toEqual([0, 0, 3, 4, 6, 7, 9]);
		const wrong = rowSteps('en', 'wrong', ONE);
		expect(wrong[f.wrong6].args).toMatchObject({ keep: 0, take: 10, val: 10, jw: 3 });
		expect(wrong[f.wrong6].state.reads?.[0].mark).toBe('bad');
		expect(wrong[wrong.length - 1].args?.note).toContain('5');
		// Downward never reads an updated cell.
		for (const st of down) for (const r of st.state.reads ?? []) expect(r.mark).toBeUndefined();
		expect(overview('vi').state.arrows?.length).toBe(3);
	});

	it('messages and parsing', () => {
		expect(missingMessages(tableSteps('en'), tableMessages)).toEqual([]);
		expect(missingMessages(rowSteps('vi', 'wrong'), rowMessages)).toEqual([]);
		expect(parseItems('3:4 4:5 2:3', '6')).toEqual(EXAMPLE);
		expect(parseItems('3:4', '13')).toBeNull();
		expect(parseItems('0:4', '6')).toBeNull();
		expect(parseItems('1:1 1:1 1:1 1:1 1:1', '6')).toBeNull();
	});
});

describe('counting: removing an item undoes the downward pass', () => {
	it('add 1, 2, 3 (each once), remove 2 = only 1 and 3', () => {
		const x = 6;
		const add = (dp: number[], w: number) => {
			for (let j = x; j >= w; j--) dp[j] += dp[j - w];
		};
		const remove = (dp: number[], w: number) => {
			for (let j = w; j <= x; j++) dp[j] -= dp[j - w];
		};
		const a = [1, 0, 0, 0, 0, 0, 0];
		[1, 2, 3].forEach((w) => add(a, w));
		expect(a).toEqual([1, 1, 1, 2, 1, 1, 1]);
		remove(a, 2);
		const b = [1, 0, 0, 0, 0, 0, 0];
		[1, 3].forEach((w) => add(b, w));
		expect(a).toEqual(b);
	});
});
