import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import {
	bruteMerge,
	bruteRemoval,
	catalan,
	circularMerge,
	CODE,
	EXAMPLE,
	greedyMerge,
	greedyRemoval,
	knuthHolds,
	lps,
	matrixChain,
	mergeCost,
	clearString,
	triangulation,
	mergeSumBug,
	mergeRowMajorBug,
	parenthesize,
	parseArray,
	removalGame,
	SAMPLES,
	splitCount,
	tableBytes,
	messages,
	mergeSteps,
} from './interval-dp';
import { collect } from '../kit/types';
import { counterTrees, overview, scaleRows, stepIndex, steps } from './figures';

describe('interval dp model', () => {
	it('worked example numbers (page: dp table, splits of [1, 4], merge order)', () => {
		const { dp, opt } = mergeCost(EXAMPLE);
		expect([dp[1][2], dp[2][3], dp[3][4]]).toEqual([6, 5, 6]);
		expect([dp[1][3], dp[2][4]]).toEqual([13, 14]);
		expect(dp[1][4]).toBe(24);
		const S = EXAMPLE.reduce((x, y) => x + y, 0);
		expect(S).toBe(12);
		expect([1, 2, 3].map((k) => dp[1][k] + dp[k + 1][4] + S)).toEqual([26, 24, 25]);
		expect([1, 2].map((k) => dp[1][k] + dp[k + 1][3] + 8)).toEqual([13, 14]);
		expect([2, 3].map((k) => dp[2][k] + dp[k + 1][4] + 9)).toEqual([15, 14]);
		expect([opt[1][3], opt[2][4], opt[1][4]]).toEqual([1, 3, 2]);
		expect(parenthesize(EXAMPLE, opt, 1, 4)).toBe('((3 3) (2 4))');
	});
	it('samples', () => {
		for (const s of SAMPLES) expect(mergeCost(s.a).dp[1][s.a.length]).toBe(s.answer);
	});
	it('greedy counterexample: 25 vs 24; cost = sum of a[i] x depth', () => {
		expect(greedyMerge(EXAMPLE).cost).toBe(25);
		expect(greedyMerge(EXAMPLE).merges.map((m) => m.sum)).toEqual([5, 8, 12]);
		expect(3 * 2 + 3 * 2 + 2 * 2 + 4 * 2).toBe(24);
		expect(3 * 2 + 3 * 3 + 2 * 3 + 4 * 1).toBe(25);
	});
	it('DP = brute force on random arrays, Knuth bound holds, circular = min over rotations', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const n = randInt(rnd, 1, 7);
			const a = Array.from({ length: n }, () => randInt(rnd, 1, t % 2 ? 5 : 50));
			expect(mergeCost(a).dp[1][n]).toBe(bruteMerge(a));
			expect(knuthHolds(a)).toBe(true);
			let rot = Infinity;
			for (let i = 0; i < n; i++) {
				// a cut circle is a line starting at i; the last merge of a circle joins two arcs, so trying all cuts is enough
				rot = Math.min(rot, mergeCost([...a.slice(i), ...a.slice(0, i)]).dp[1][n]);
			}
			expect(circularMerge(a)).toBe(rot);
		}
	});
	it('removal game: sample, greedy trap, brute force', () => {
		expect(removalGame([4, 5, 1, 3]).first).toBe(8);
		expect(removalGame([4, 5, 1, 3]).diff[1][4]).toBe(3);
		expect(greedyRemoval([4, 5, 1, 3])).toBe(7);
		expect(removalGame([2, 100, 1, 1]).first).toBe(101);
		expect(greedyRemoval([2, 100, 1, 1])).toBe(3);
		const rnd = seeded(11);
		for (let t = 0; t < 300; t++) {
			const a = Array.from({ length: randInt(rnd, 1, 10) }, () => randInt(rnd, -9, 20));
			expect(removalGame(a).first).toBe(bruteRemoval(a));
		}
	});
	it('variant examples', () => {
		expect(lps('bbbab')).toBe(4);
		expect(lps('character')).toBe(5);
		expect(matrixChain([30, 35, 15, 5, 10, 20, 25])).toBe(15125);
		expect(matrixChain([10, 30, 5, 60])).toBe(4500);
		expect(circularMerge([4, 5, 9, 4])).toBe(43);
		expect(mergeCost([4, 5, 9, 4]).dp[1][4]).toBe(44);
		expect(clearString('abaca')).toBe(3);
		expect(clearString('abcddcba')).toBe(4);
		expect(triangulation([1, 2, 3])).toBe(6);
		expect(triangulation([3, 7, 4, 5])).toBe(144);
	});
	it('guided exercise answers', () => {
		const a = [1, 2, 3, 4, 5];
		const r = mergeCost(a);
		expect(r.dp[1][5]).toBe(33);
		expect(parenthesize(a, r.opt, 1, 5)).toBe('(((1 2) 3) (4 5))');
		expect(3 + 6 + 10 + 15).toBe(34);
		const b = [5, 1, 1, 5];
		const q = mergeCost(b);
		expect([1, 2, 3].map((k) => q.dp[1][k] + q.dp[k + 1][4] + 12)).toEqual([21, 24, 21]);
		expect(parenthesize(b, q.opt, 1, 4)).toBe('(5 ((1 1) 5))');
		expect(splitCount(5)).toBe(20);
		expect(matrixChain([10, 20, 5, 30])).toBe(2500);
		const m = mergeCost(EXAMPLE);
		expect([2, 3].map((k) => m.dp[2][k] + m.dp[k + 1][4] + 9)).toEqual([15, 14]);
	});
	it('common mistakes outputs', () => {
		expect(mergeRowMajorBug([10, 20, 30, 40])).toBe(100);
		expect(mergeRowMajorBug(EXAMPLE)).toBe(12);
		expect(mergeSumBug(EXAMPLE)).toBe(16);
		// mistake 2: base case dp[i][i] = a[i] adds every a[i] once more: 190 + 100 = 290
		expect(mergeCost([10, 20, 30, 40]).dp[1][4] + 100).toBe(290);
		expect(mergeSumBug([10, 20, 30, 40])).toBe(150);
	});
	it('How Far It Scales numbers', () => {
		expect(scaleRows()).toEqual([
			{ n: 10, splits: 165, bytes: 968 },
			{ n: 100, splits: 166650, bytes: 81608 },
			{ n: 400, splits: 10666600, bytes: 1286408 },
			{ n: 1000, splits: 166666500, bytes: 8016008 },
			{ n: 2000, splits: 1333333000, bytes: 32032008 },
			{ n: 5000, splits: 20833332500, bytes: 200080008 },
		]);
		expect(splitCount(4)).toBe(10);
		expect(tableBytes(5000) / 2).toBe(100040004); // the int opt table at n = 5000
		expect(catalan(19)).toBe(1767263190n); // n = 20 piles
		expect(catalan(29)).toBe(1002242216651368n); // n = 30
		expect(catalan(3)).toBe(5n); // n = 4: the five merge trees of the worked example
		// Removal Game, n = 5000: full table vs one row
		expect(5001 * 5001 * 8).toBe(200080008);
		expect(5001 * 8).toBe(40008);
	});
});

describe('interval dp visualizer', () => {
	const S = steps();
	it('ends with the answer and the optimal tree, step count in bounds', () => {
		expect(S.length).toBe(18);
		expect(S.at(-1)!.args!.v).toBe(24);
		expect(S.at(-1)!.state.path).toEqual([[0, 3], [0, 1], [0, 0], [1, 1], [2, 3], [2, 2], [3, 3]]);
		expect(missingMessages(S, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});
	it('figure steps', () => {
		const F = stepIndex(S);
		expect(Object.values(F).every((i) => i >= 0)).toBe(true);
		expect(S[F.k1].vars!.cand).toBe(26);
		expect(S[F.k2].vars!.cand).toBe(24);
		expect(S[F.k3].vars!.cand).toBe(25);
		expect(S[F.k3].msg).toBe('worse');
		expect(S[F.set13].vars!['dp[l][r]']).toBe(13);
		expect(S[F.len2].state.cells[0]).toEqual([0, 6, null, null]);
		expect(F.len2).toBeLessThan(F.set13);
	});
	it('every random input matches brute force; lines exist', () => {
		expect(CODE).toContain('long long cand =');
		const rnd = seeded(3);
		for (let t = 0; t < 50; t++) {
			const a = Array.from({ length: randInt(rnd, 2, 7) }, () => randInt(rnd, 1, 99));
			const st = collect(mergeSteps(a));
			expect(st.at(-1)!.args!.v).toBe(bruteMerge(a));
			expect(st.length).toBeLessThanOrEqual(80);
			expect(st.every((s) => s.line !== undefined && s.line >= 1)).toBe(true);
		}
	});
	it('parse', () => {
		expect(parseArray('3 3 2 4')).toEqual([3, 3, 2, 4]);
		expect(parseArray('3')).toBeNull();
		expect(parseArray('1 2 3 4 5 6 7 8')).toBeNull();
		expect(parseArray('0 1')).toBeNull();
		expect(parseArray('a b')).toBeNull();
	});
	it('overview and counterexample', () => {
		expect(overview('en').caption).toContain('k = 2');
		const c = counterTrees('vi');
		expect([c.optCost, c.greedyCost]).toEqual([24, 25]);
	});
});
