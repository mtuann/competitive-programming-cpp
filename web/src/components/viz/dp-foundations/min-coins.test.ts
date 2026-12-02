import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { naiveTree, memoTree, onceCounterexample, workedFigureSteps, workedSteps } from './figures';
import {
	coinTable,
	coinTree,
	EXAMPLE,
	greedyCoins,
	INF,
	memoCalls,
	minCoinsBrute,
	minCoinsOnce,
	minCoinsTable,
	naiveCalls,
	NAIVE_CODE,
	parseCoins,
	SAMPLE,
	tableMessages,
	treeMessages,
} from './min-coins';

/** "2.1·10⁴" style, as printed in the limits table. */
function sci(x: number | bigint): string {
	const s = BigInt(x).toString();
	const e = s.length - 1;
	let m = Math.round(Number(s.slice(0, 3)) / 10) / 10;
	let ee = e;
	if (m >= 10) {
		m /= 10;
		ee += 1;
	}
	const sup = String(ee).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	return `${m.toFixed(1)}·10${sup}`;
}

describe('motivating problem and worked example numbers', () => {
	it('sample: coins 1 5 7, x = 11 -> 3; worked example table 0 1 2 1 1 2 2', () => {
		expect(minCoinsTable(SAMPLE.coins, SAMPLE.X)[SAMPLE.X]).toBe(3);
		expect(minCoinsTable(EXAMPLE.coins, EXAMPLE.X)).toEqual([0, 1, 2, 1, 1, 2, 2]);
	});
	it('greedy pays 6 = 4 + 1 + 1 (3 coins) and 11 = 7 + 1 + 1 + 1 + 1 (5 coins); the DP finds 2 and 3', () => {
		expect(greedyCoins([1, 3, 4], 6)).toEqual([4, 1, 1]);
		expect(greedyCoins([1, 5, 7], 11)).toEqual([7, 1, 1, 1, 1]);
		expect(greedyCoins([2], 3)).toBeNull();
	});
	it('the worked-example steps: one per total plus init and answer; x = 5 ties (c = 1 and c = 4)', () => {
		const f = workedFigureSteps();
		expect(f.total).toBe(8);
		const s = workedSteps('en');
		expect(s[f.x3].args?.terms).toBe('2+1, 0+1');
		expect(s[f.x4].args?.terms).toBe('1+1, 1+1, 0+1');
		expect(s[f.x5].args?.terms).toBe('1+1, 2+1, 1+1');
		expect(s[f.x5].args?.best).toBe(1);
		expect(s[f.x6].args?.terms).toBe('2+1, 1+1, 2+1');
		expect(s[f.x6].args?.best).toBe(3);
		expect(s[f.answer].msg).toBe('tb.answer');
	});
});

describe('naive recursion vs memoization', () => {
	it('best(6) for coins 1 3 4: 24 naive calls, 9 of them repeats; 14 memoized calls (5 memo hits, 3 base calls)', () => {
		const n = naiveTree();
		expect(n[n.length - 1].vars?.calls).toBe(24);
		expect(n[n.length - 1].args?.rep).toBe(9);
		expect(Number(naiveCalls([1, 3, 4], 6))).toBe(24);
		const m = memoTree();
		expect(m[m.length - 1].vars?.calls).toBe(14);
		expect(memoCalls([1, 3, 4], 6)).toBe(14);
		const last = m[m.length - 1].state.nodes;
		expect(last.filter((x) => x.status === 'memo').length).toBe(5);
		expect(last.filter((x) => x.label === '0').length).toBe(3);
		// 9 leaves best(0) in the naive tree: the 9 orders of coins 1 3 4 that add up to 6
		expect(n[n.length - 1].state.nodes.filter((x) => x.label === '0').length).toBe(9);
		// best(2) is solved 4 times by the naive tree, best(3) twice
		expect(n[n.length - 1].state.nodes.filter((x) => x.label === '2').length).toBe(4);
		expect(n[n.length - 1].state.nodes.filter((x) => x.label === '3').length).toBe(2);
	});
	it('limits table: naive calls for coins 1 3 4 and for 1..100, table steps 100 x', () => {
		const c134 = (x: number) => sci(naiveCalls([1, 3, 4], x));
		const c100 = (x: number) => sci(naiveCalls(Array.from({ length: 100 }, (_, k) => k + 1), x));
		expect([20, 30, 40, 60].map(c134)).toEqual(['2.1·10⁴', '2.6·10⁶', '3.1·10⁸', '4.7·10¹²']);
		expect([20, 30, 40, 60].map(c100)).toEqual(['1.0·10⁶', '1.1·10⁹', '1.1·10¹²', '1.2·10¹⁸']);
		// calls(x) for coins 1..100 is exactly 2^x while x <= 100
		expect(naiveCalls(Array.from({ length: 100 }, (_, k) => k + 1), 30)).toBe(2n ** 30n);
		// growth of the coins 1 3 4 recursion: the golden ratio (r^4 - r^3 - r - 1 = (r^2 - r - 1)(r^2 + 1))
		const r = Number(naiveCalls([1, 3, 4], 61)) / Number(naiveCalls([1, 3, 4], 60));
		expect(r).toBeCloseTo((1 + Math.sqrt(5)) / 2, 6);
		expect(100 * 1e6).toBe(1e8);
		// mistake 5: with -1 as both 'impossible' and 'not computed', coins 2 4 and x = 101 behave like the naive recursion
		expect(naiveCalls([2, 4], 101)).toBe(53316291172n);
		expect(4 * (1e6 + 1)).toBe(4000004); // bytes of the int table
		expect(4 * (1e6 + 1) < 256 * 1024 * 1024 / 64).toBe(true); // under 4 MB of a 256 MB limit
		expect(64 * 1e6).toBe(64e6); // 10^6 levels x 64 bytes = 64 MB of stack
		expect(Math.round((8 * 1024 * 1024) / 64)).toBe(131072); // 8 MB stack / 64 bytes per call (measured)
	});
	it('every message key exists; step counts readable', () => {
		const t = collect(coinTree([1, 3, 4], 6, false));
		const tm = collect(coinTree([1, 3, 4], 6, true));
		expect(missingMessages(t, treeMessages)).toEqual([]);
		expect(missingMessages(tm, treeMessages)).toEqual([]);
		expect(t.length).toBeGreaterThanOrEqual(8);
		expect(t.length).toBeLessThanOrEqual(80);
		expect(tm.length).toBeLessThanOrEqual(80);
		const tb = workedSteps('vi');
		expect(missingMessages(tb, tableMessages)).toEqual([]);
		expect(NAIVE_CODE).not.toContain('memo[x] != -1');
	});
});

describe('generators agree with the brute force', () => {
	it('random coins and totals', () => {
		let seed = 7;
		const rnd = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let round = 0; round < 200; round++) {
			const coins = Array.from({ length: 1 + rnd(4) }, () => 1 + rnd(9));
			const X = rnd(13);
			const dp = minCoinsTable(coins, X);
			for (let x = 0; x <= X; x++) expect(dp[x]).toBe(minCoinsBrute(coins, x));
			const s = collect(coinTable(coins, X, 'en'));
			expect(s[s.length - 1].vars?.['dp[X]']).toBe(dp[X] === INF ? '∞' : dp[X]);
			expect(missingMessages(s, tableMessages)).toEqual([]);
			if (X <= 7) {
				const tr = collect(coinTree(coins, X, true));
				expect(tr[tr.length - 1].args?.v).toBe(dp[X] === INF ? '∞' : dp[X]);
				expect(tr[tr.length - 1].vars?.calls).toBe(memoCalls(coins, X));
			}
		}
	});
	it('input parsing', () => {
		expect(parseCoins('1 3 4', '6', 12)).toEqual({ coins: [1, 3, 4], X: 6 });
		expect(parseCoins('1 3 4 5 6', '6', 12)).toBeNull();
		expect(parseCoins('0 3', '6', 12)).toBeNull();
		expect(parseCoins('2', '13', 12)).toBeNull();
	});
});

describe('counterexample: each coin at most once', () => {
	it('the 1D DP says dp[6] = 2 (3 + 3) but 6 is not a sum of distinct coins; also wrong at x = 2', () => {
		const c = onceCounterexample('en');
		expect(c.wrongAt).toEqual([2, 6]);
		expect(c.dp6).toBe(2);
		expect(c.truth6).toBe('∞');
		expect(minCoinsOnce([1, 3, 4], 8)[8]).toBe(3);
		expect(minCoinsOnce([1, 3, 4], 7)[7]).toBe(2);
	});
});
