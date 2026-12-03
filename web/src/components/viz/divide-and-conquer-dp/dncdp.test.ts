import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect, format } from '../kit/types';
import {
	bruteGondolas,
	CODE,
	COUNTER,
	dncBound,
	dncCalls,
	dncLayers,
	dncSteps,
	EXAMPLE,
	fullCandidates,
	fullScan,
	messages,
	pairCost,
	parseMatrix,
	qiViolation,
	randomMatrix,
	SAMPLES,
	showMatrix,
} from './dncdp';
import { BEST_GROUPS, counter, exampleMatrix, figSteps, overview, prefixBytes, scaleRows, stepIndex } from './figures';

const text = (lang: 'en' | 'vi', s: { msg: string; vars?: Record<string, string | number>; args?: Record<string, string | number> }) =>
	format(messages[lang][s.msg], { ...s.vars, ...s.args });

describe('divide and conquer dp model', () => {
	it('the three samples of CF 321E', () => {
		for (const s of SAMPLES) {
			const n = s.u.length;
			expect(dncLayers(n, s.k, pairCost(s.u)).dp[s.k][n]).toBe(s.answer);
			expect(bruteGondolas(s.u, s.k)).toBe(s.answer);
		}
		// sample 3 by hand: {1, 2} | {3} costs 2, {1} | {2, 3} costs 3
		const c = pairCost(SAMPLES[2].u);
		expect([c(1, 2) + c(3, 3), c(1, 1) + c(2, 3)]).toEqual([2, 3]);
	});

	it('worked example numbers (page: costs, layers, opt rows, answer, partition)', () => {
		const cost = pairCost(EXAMPLE.u);
		const { dp, opt, calls } = fullScan(7, 3, cost);
		expect(dp[1].slice(1)).toEqual([0, 0, 4, 10, 11, 18, 25]);
		expect(dp[2].slice(2)).toEqual([0, 0, 3, 3, 8, 11]);
		expect(dp[3].slice(3)).toEqual([0, 0, 0, 3, 3]);
		expect(opt[2].slice(2)).toEqual([1, 2, 2, 2, 3, 5]);
		expect(opt[3].slice(3)).toEqual([2, 3, 3, 5, 5]);
		expect(bruteGondolas(EXAMPLE.u, 3)).toBe(3);
		// the optimal partition 1..2 | 3..5 | 6..7
		expect([cost(1, 2), cost(3, 5), cost(6, 7)]).toEqual([0, 3, 0]);
		// costs used in the step texts
		expect([cost(2, 4), cost(3, 4), cost(4, 4), cost(3, 6), cost(4, 6), cost(4, 7), cost(6, 7)]).toEqual([7, 3, 0, 9, 4, 8, 0]);
		// u(1, 3) + u(1, 4) + u(3, 4) = 1 + 2 + 3 = cost(1, 4) - ... : cost(1, 3) = 4 = u12 + u13 + u23
		expect(cost(1, 3)).toBe(EXAMPLE.u[0][1] + EXAMPLE.u[0][2] + EXAMPLE.u[1][2]);
		const D = dncLayers(7, 3, cost);
		expect(D.dp[3][7]).toBe(3);
		expect(D.opt[2].slice(2)).toEqual([1, 2, 2, 2, 3, 5]);
		expect(D.calls - 7).toBe(27);
		expect(calls - 28).toBe(36); // the full scan of layer 1 tries 1 + 2 + ... + 7 = 28 splits
		expect(fullCandidates(7, 3)).toBe(36);
		expect(qiViolation(7, cost)).toBeNull();
	});

	it('the recursion of layer 2 (page: calls, windows, scanned counts)', () => {
		const C = dncCalls(7, 3, pairCost(EXAMPLE.u)).filter((c) => c.g === 2);
		expect(C.map((c) => [c.left, c.right, c.optL, c.optR, c.mid, c.best, c.scanned])).toEqual([
			[2, 7, 1, 6, 4, 2, 3],
			[2, 3, 1, 2, 2, 1, 1],
			[3, 3, 1, 2, 3, 2, 2],
			[5, 7, 2, 6, 6, 3, 4],
			[5, 5, 2, 3, 5, 2, 2],
			[7, 7, 3, 6, 7, 5, 4],
		]);
		const C3 = dncCalls(7, 3, pairCost(EXAMPLE.u)).filter((c) => c.g === 3);
		expect(C3.reduce((s, c) => s + c.scanned, 0)).toBe(11);
	});

	it('counterexample (page: negative entry, quadrangle violation, 0 instead of -1)', () => {
		const cost = pairCost(COUNTER.u);
		expect(qiViolation(4, cost)).toEqual([1, 3, 3, 4]);
		// the violation of the page: a = 2, b = 3, c = 3, d = 4
		expect([cost(2, 3) + cost(3, 4), cost(2, 4) + cost(3, 3)]).toEqual([1, -1]);
		expect(fullScan(4, 2, cost).dp[2][4]).toBe(-1);
		expect(dncLayers(4, 2, cost).dp[2][4]).toBe(0);
		expect(bruteGondolas(COUNTER.u, 2)).toBe(-1);
		const cx = counter('en');
		expect([cx.truth, cx.got]).toEqual([-1, 0]);
		expect(cx.caption).toContain('k = 1, 2, 1');
		expect(fullScan(4, 2, cost).opt[2].slice(2)).toEqual([1, 2, 1]);
	});

	it('quadrangle inequality: random non-negative matrices pass, D&C equals the full scan and the brute force', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const n = randInt(rnd, 1, 8);
			const k = randInt(rnd, 1, n);
			const u = randomMatrix(rnd, n, 0, 9);
			const cost = pairCost(u);
			expect(qiViolation(n, cost)).toBeNull();
			const D = dncLayers(n, k, cost);
			const F = fullScan(n, k, cost);
			expect(D.dp[k][n]).toBe(F.dp[k][n]);
			expect(D.dp[k][n]).toBe(bruteGondolas(u, k));
			for (let g = 2; g <= k; g++) expect(D.opt[g].slice(g)).toEqual(F.opt[g].slice(g));
			expect(D.calls - n).toBeLessThanOrEqual(dncBound(n, k));
		}
	});

	it('how far it scales (page: candidates, bound, memory)', () => {
		expect(scaleRows()).toEqual([
			{ n: 100, k: 20, full: 78090, bound: 13547 },
			{ n: 1000, k: 200, full: 81012900, bound: 1968110 },
			{ n: 4000, k: 2, full: 7998000, bound: 51975 },
			{ n: 4000, k: 800, full: 5200211600, bound: 37383612 },
		]);
		expect(prefixBytes(4000)).toBe(64032004);
		expect(9 * 4000 * 4000).toBe(144000000); // largest prefix value, fits in int
		expect((9 * 4000 * 3999) / 2).toBe(71982000); // largest answer (k = 1, all 9)
		expect(4000 * 4000).toBe(16000000); // numbers in the input
		expect(Math.ceil(Math.log2(4001))).toBe(12);
	});
});

describe('divide and conquer dp figures and visualizer', () => {
	const S = figSteps();
	const F = stepIndex(S);
	it('figure steps and their texts', () => {
		expect(Object.values(F).every((i) => i >= 0)).toBe(true);
		expect(S.length).toBe(55);
		expect(text('en', S[F.first])).toBe('Layer g = 1: one gondola takes people 1..i, so dp[1][i] = cost(1, i) = [0, 0, 4, 10, 11, 18, 25].');
		expect(text('en', S[F.mid4])).toBe('dp[2][4] = 3 with opt = 2. Left states 2..3 search only k ≤ 2; right states 5..7 only k ≥ 2.');
		expect(text('en', S[F.right])).toBe('Call: states i = 5..7, splits k = 2..6. Middle state i = 6: try k = 2..5.');
		expect(text('en', S[F.layer2])).toBe('Layer g = 2 done: opt[2] = [1, 2, 2, 2, 3, 5] never decreases. 16 candidates instead of 21.');
		expect(text('en', S[F.l3mid])).toBe('dp[3][5] = 0 with opt = 3. Left states 3..4 search only k ≤ 3; right states 6..7 only k ≥ 3.');
		expect(text('en', S[F.end])).toBe('Answer dp[3][7] = 3. Divide and conquer evaluated 27 candidates; the full scan needs 36.');
		expect(S[F.end].state.cells[2]).toEqual(['∞', '∞', '∞', 0, 0, 0, 3, 3]);
		expect(S[F.end].state.cells[3]).toEqual(['', '', 1, 2, 2, 2, 3, 5]);
		expect(S[F.end].state.cells[4]).toEqual(['', '', '', 2, 3, 3, 5, 5]);
		// the middle state 4 of layer 2 tried k = 1, 2, 3 with 7, 3, 4
		const tries = S.slice(0, F.mid4).filter((s) => s.vars?.mid === 4 && s.vars?.g === 2 && s.vars?.k !== undefined);
		expect(tries.map((s) => s.vars!.cand)).toEqual([7, 3, 4]);
		// the right call of layer 2: state 6 tries 9, 8, 13, 11
		const six = S.filter((s) => s.vars?.mid === 6 && s.vars?.g === 2 && s.vars?.k !== undefined);
		expect(six.map((s) => s.vars!.cand)).toEqual([9, 8, 13, 11]);
	});
	it('example matrix figure', () => {
		const m = exampleMatrix('en');
		expect(m.caption).toContain('u(3, 4) = 3 is paid');
		const cost = pairCost(EXAMPLE.u);
		expect(BEST_GROUPS.reduce((s, [l, r]) => s + cost(l, r), 0)).toBe(3);
		expect(Object.values(m.marks).filter((x) => x === 'bad').length).toBe(2);
	});
	it('overview', () => {
		const o = overview('en');
		expect([o.scanned, o.total]).toEqual([16, 21]);
		expect(o.opt).toEqual([1, 2, 2, 2, 3, 5]);
		expect(o.state.cells[2]).toEqual([7, 3, 4, '·', '·', '·']); // row i = 4: k = 1, 2, 3
		expect(overview('vi').caption).toContain('16');
	});
	it('every message exists in both languages; lines exist; random inputs match the brute force', () => {
		expect(missingMessages(S, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(CODE).toContain('long long cand = prev[k] + cost(k + 1, mid);');
		expect(CODE).not.toContain('int main()');
		const rnd = seeded(11);
		for (let t = 0; t < 60; t++) {
			const n = randInt(rnd, 1, 7);
			const k = randInt(rnd, 1, Math.min(n, 4));
			const u = randomMatrix(rnd, n, 0, 3);
			const st = collect(dncSteps(u, k));
			expect(st.at(-1)!.vars!.answer).toBe(bruteGondolas(u, k));
			expect(st.length).toBeLessThanOrEqual(120);
			expect(st.every((s) => s.line !== undefined && s.line >= 1)).toBe(true);
			expect(missingMessages(st, messages)).toEqual([]);
		}
	});
	it('parse', () => {
		expect(parseMatrix(showMatrix(EXAMPLE.u))).toEqual(EXAMPLE.u);
		expect(parseMatrix('0 2 0 / 2 0 3 / 0 3 0')).toEqual(SAMPLES[2].u);
		expect(parseMatrix('0 1 / 2 0')).toBeNull(); // not symmetric
		expect(parseMatrix('1')).toBeNull(); // diagonal
		expect(parseMatrix('0 10 / 10 0')).toBeNull();
		expect(parseMatrix('0 1 / 1')).toBeNull();
		expect(parseMatrix('0')).toEqual([[0]]);
	});
});
