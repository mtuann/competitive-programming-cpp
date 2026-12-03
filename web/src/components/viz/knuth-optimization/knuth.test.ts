import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	bruteCut,
	bytesBoth,
	CODE,
	COUNTER_MIN,
	COUNTER_SQRT,
	diagonalWork,
	EXAMPLE,
	EXAMPLE_ANSWER,
	fullScan,
	fullSplits,
	knuth,
	knuthSteps,
	messages,
	minCost,
	monotone,
	optMonotone,
	parenthesize,
	parseArray,
	quadrangle,
	sqrtCost,
	sumCost,
} from './knuth';
import { counterexample, overview, stepIndex, steps } from './figures';

describe('knuth model', () => {
	it('worked example: tables, windows, work', () => {
		const n = EXAMPLE.length;
		const { dp, opt, work } = knuth(n, sumCost(EXAMPLE));
		expect(dp[1][n]).toBe(EXAMPLE_ANSWER);
		expect([dp[1][2], dp[2][3], dp[3][4], dp[4][5]]).toEqual([9, 10, 5, 7]);
		expect([dp[1][3], dp[2][4], dp[3][5]]).toEqual([21, 17, 15]);
		expect([dp[1][4], dp[2][5]]).toEqual([28, 32]);
		expect([opt[1][3], opt[2][4], opt[3][5], opt[1][4], opt[2][5], opt[1][5]]).toEqual([2, 2, 4, 2, 2, 2]);
		expect(work).toBe(15);
		expect(fullScan(n, sumCost(EXAMPLE)).work).toBe(20);
		expect([2, 3, 4, 5].map((len) => diagonalWork(n, opt, len))).toEqual([4, 6, 4, 1]);
		// all splits of [1, 4] and [1, 5] (the skipped ones are worse)
		const s = sumCost(EXAMPLE);
		expect([1, 2, 3].map((k) => dp[1][k] + dp[k + 1][4] + s(1, 4))).toEqual([31, 28, 35]);
		expect([1, 2, 3, 4].map((k) => dp[1][k] + dp[k + 1][5] + s(1, 5))).toEqual([51, 43, 47, 47]);
		expect([2, 3, 4].map((k) => dp[2][k] + dp[k + 1][5] + s(2, 5))).toEqual([32, 34, 34]);
		expect(s(1, 5)).toBe(19);
		expect(parenthesize(EXAMPLE, opt, 1, 5)).toBe('((2 7) ((3 2) 5))');
		expect(19 + 9 + 10 + 5).toBe(43);
	});
	it('window = full scan = brute force on random arrays; conditions hold for sum', () => {
		const rnd = seeded(2088);
		for (let t = 0; t < 300; t++) {
			const n = randInt(rnd, 1, 8);
			const a = Array.from({ length: n }, () => randInt(rnd, 1, t % 2 ? 3 : 50));
			const w = sumCost(a);
			const kn = knuth(n, w);
			const fs = fullScan(n, w);
			expect(kn.dp[1][n]).toBe(fs.dp[1][n]);
			expect(kn.dp[1][n]).toBe(bruteCut(a));
			expect(optMonotone(n, fs.opt)).toBe(true);
			// the smallest best split is monotone too (mirror image): the < rule gives the same answers
			expect(knuth(n, w, false).dp[1][n]).toBe(fs.dp[1][n]);
			expect(optMonotone(n, fullScan(n, w, false).opt)).toBe(true);
			expect(kn.work).toBeLessThanOrEqual(2 * n * n);
		}
		expect(quadrangle(5, sumCost(EXAMPLE))).toBe(true);
		expect(monotone(5, sumCost(EXAMPLE))).toBe(true);
	});
	it('convex function of the sum keeps both conditions', () => {
		const a = [3, 1, 4, 1, 5, 9];
		const s = sumCost(a);
		const sq = (l: number, r: number) => s(l, r) ** 2;
		expect(quadrangle(6, sq) && monotone(6, sq)).toBe(true);
		expect(knuth(6, sq).dp[1][6]).toBe(fullScan(6, sq).dp[1][6]);
	});
	it('counterexamples: min breaks monotonicity, sqrt breaks the quadrangle inequality', () => {
		const wm = minCost(COUNTER_MIN);
		expect(quadrangle(4, wm)).toBe(true);
		expect(monotone(4, wm)).toBe(false);
		const fm = fullScan(4, wm);
		expect(fm.dp[1][4]).toBe(3);
		expect([fm.opt[1][3], fm.opt[2][4], fm.opt[1][4]]).toEqual([2, 2, 3]);
		expect([1, 2, 3].map((k) => fm.dp[1][k] + fm.dp[k + 1][4] + 1)).toEqual([5, 4, 3]);
		expect([fm.dp[1][3], fm.dp[2][4]]).toEqual([2, 4]);
		expect(knuth(4, wm).dp[1][4]).toBe(4);
		expect(knuth(4, wm, false).dp[1][4]).toBe(4);
		expect(wm(2, 3)).toBe(3);
		expect(wm(1, 4)).toBe(1);
		const ws = sqrtCost(COUNTER_SQRT);
		expect(quadrangle(5, ws)).toBe(false);
		expect(monotone(5, ws)).toBe(true);
		expect(fullScan(5, ws).dp[1][5]).toBe(11);
		expect(knuth(5, ws).dp[1][5]).toBe(12);
		const c = counterexample('en');
		expect([c.truth, c.window]).toEqual([3, 4]);
	});
	it('guided exercise and check-yourself answers', () => {
		const ones = [1, 1, 1, 1, 1, 1];
		const o = knuth(6, sumCost(ones));
		expect([o.dp[1][6], o.opt[1][6]]).toEqual([16, 4]);
		expect([1, 2, 3, 4].map((l) => o.opt[l][l + 2])).toEqual([2, 3, 4, 5]);
		const inc = [1, 2, 3, 4, 5, 6];
		const q = knuth(6, sumCost(inc));
		expect([q.dp[1][6], q.opt[1][6], q.work, fullSplits(6)]).toEqual([51, 4, 24, 35]);
		// product of the ends breaks the conditions: window 43, full scan 33
		const e = [3, 6, 2, 5];
		const pe = (l: number, r: number) => e[l - 1] * e[r - 1];
		expect([knuth(4, pe).dp[1][4], fullScan(4, pe).dp[1][4]]).toEqual([43, 33]);
		expect(monotone(4, pe)).toBe(false);
		// sample by hand: cutting at the middle of the sum first costs 48
		expect(19 + 12 + 10 + 7).toBe(48);
		const s = sumCost(EXAMPLE);
		expect([s(1, 5), s(2, 3), s(2, 3) + 0, s(4, 5)]).toEqual([19, 10, 10, 7]);
		expect(s(1, 1) + s(2, 3)).toBe(12);
		// length 4 windows: 1 + 3 candidates = opt[3][5] - opt[1][3] + 2
		const k = knuth(5, s);
		expect(k.opt[3][5] - k.opt[1][3] + 2).toBe(4);
	});
	it('How Far It Scales numbers', () => {
		expect(fullSplits(5000)).toBe(20833332500);
		expect(fullSplits(400)).toBe(10666600);
		expect(fullSplits(1000)).toBe(166666500);
		expect(fullSplits(2000)).toBe(1333333000);
		expect(bytesBoth(5000)).toBe(300120012);
		expect(5001 * 5001 * 8).toBe(200080008);
		expect(5000 * 5000).toBe(25000000);
		expect(bytesBoth(1000)).toBe(12024012);
		expect(bytesBoth(2000)).toBe(48048012);
	});
});

describe('knuth visualizer', () => {
	const S = steps();
	it('ends with the answer; messages exist', () => {
		expect(S.at(-1)!.args!.v).toBe(43);
		expect(S.at(-1)!.args!.work).toBe(15);
		expect(S.length).toBe(1 + 10 + 15 + 10 + 1);
		expect(missingMessages(S, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(CODE).toContain('int lo = opt[l][r - 1]');
	});
	it('figure steps', () => {
		const F = stepIndex(S);
		expect(Object.values(F).every((i) => i >= 0)).toBe(true);
		expect(S[F.win14].msg).toBe('windowSkip');
		expect(S[F.win14].args!.ks).toBe('1, 3');
		expect(S[F.win15].args!.ks).toBe('1, 3, 4');
		expect(S[F.win25].msg).toBe('window');
		expect(S[F.k14].vars!.cand).toBe(28);
		expect(S[F.set13].vars!['opt[l][r]']).toBe(2);
		expect(S[F.len2].args!.work).toBe(4);
	});
	it('random inputs: answer = brute force, step count <= 80', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 50; t++) {
			const a = Array.from({ length: randInt(rnd, 2, 6) }, () => randInt(rnd, 1, 99));
			const st = collect(knuthSteps(a));
			expect(st.at(-1)!.args!.v).toBe(bruteCut(a));
			expect(st.length).toBeLessThanOrEqual(80);
			expect(st.every((s) => s.line !== undefined && s.line >= 1)).toBe(true);
		}
	});
	it('parse, overview', () => {
		expect(parseArray('2 7 3 2 5')).toEqual(EXAMPLE);
		expect(parseArray('1')).toBeNull();
		expect(parseArray('1 2 3 4 5 6 7')).toBeNull();
		expect(overview('en').caption).toContain('= 43');
	});
});
