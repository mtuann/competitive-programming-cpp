import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/geometry/closest-pair-sweep.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import type { Pt } from '../engines/geometry/types';
import { closestPairSweep, dist2, EXAMPLE, isqrt, nearestPairDemo, sortXY, SWEEP_CODE, sweepMessages, type SweepCounts } from './sweep';
import { allPairs, CELL_DIAMETER, checksWithoutWindow, exampleCounts, MEMORY, stepsOf, sweepInOrder, UNSORTED, workedSteps } from './figures';

const brute = (p: Pt[]) => Math.min(...allPairs(p).map((x) => x.d2));

describe('nearest pair page: worked example', () => {
	it('the demo passes the engine contract and shows the template function', () => {
		checkDemoContract(expect, nearestPairDemo);
		expect(SWEEP_CODE.startsWith('ClosestPair closest_pair(const vector<Point> &pts)')).toBe(true);
		expect(template).toContain('while (pts[ord[left]].x < p.x - d)');
	});
	it('step indices and the numbers printed on the page', () => {
		const w = workedSteps();
		const s = stepsOf();
		expect(w).toEqual({ sorted: 1, firstBetter: 11, firstRemove: 14, overview: 34, best10: 26, emptyWindow: 31, total: 43 });
		expect(sortXY(EXAMPLE)).toEqual([[-8, 2], [-6, -3], [-5, 5], [-2, 0], [-1, 6], [1, 1], [3, -4], [4, 3], [6, 0]]);
		expect(s[w.sorted].args).toMatchObject({ best: 29 });
		expect(s[w.firstBetter].vars).toMatchObject({ c: 18 });
		expect(s[w.firstBetter].args).toMatchObject({ q: '0', p: '2', old: 29 });
		expect(s[w.firstBetter - 1].args).toMatchObject({ cnt: 1, skip: 1, ylo: 0, yhi: 10 });
		expect(s[w.firstRemove].args).toMatchObject({ q: '0', xl: -6 });
		expect(s[w.overview].args).toMatchObject({ ylo: 0, yhi: 6, cnt: 1, skip: 1 });
		expect(s[w.overview].vars).toMatchObject({ k: 7, d: 3 });
		expect(s[w.best10 - 2].args).toMatchObject({ q: '2', xl: -3 });
		expect(s[w.best10 - 1].args).toMatchObject({ ylo: -3, yhi: 5, cnt: 1, skip: 1 });
		expect(s[w.best10].args).toMatchObject({ q: '3', p: '5', old: 17 });
		expect(s[w.emptyWindow].args).toMatchObject({ cnt: 0, skip: 1, ylo: -7, yhi: -1 });
		expect(s[w.emptyWindow - 1].args).toMatchObject({ q: '4', xl: 0 });
		expect(s.at(-1)!.args).toMatchObject({ a: '3', b: '5', best: 10, checks: 7, pairs: 36 });
		expect(exampleCounts()).toEqual({ checks: 7, removed: 6, best: 10, pair: [3, 5] });
		// improvements 29 -> 18 -> 17 -> 10
		expect(s.filter((x) => x.msg === 'better').map((x) => x.vars!.c)).toEqual([18, 17, 10]);
		// brute force: the two smallest distances
		expect(allPairs().slice(0, 3).map((x) => x.d2)).toEqual([10, 13, 13]);
	});
});

describe('nearest pair page: claims', () => {
	it('the demo agrees with the brute force on random inputs, and checks stay at most 6 per point', () => {
		const rnd = seeded(2194);
		for (let t = 0; t < 2000; t++) {
			const n = randInt(rnd, 2, 12);
			const r = randInt(rnd, 1, 9);
			const p: Pt[] = Array.from({ length: n }, () => [randInt(rnd, -r, r), randInt(rnd, -r, r)] as Pt);
			const c = { checks: 0 } as SweepCounts;
			const steps = collect(closestPairSweep(p, 'en', c));
			expect(c.best).toBe(brute(p));
			const s = sortXY(p);
			expect(dist2(s[c.pair[0]], s[c.pair[1]])).toBe(c.best);
			// per point at most 6 window checks when best > 0 (packing bound)
			let run = 0;
			for (const x of steps) {
				if (x.msg === 'window') run = 0;
				if (x.msg === 'better' || x.msg === 'worse') run++;
				expect(run).toBeLessThanOrEqual(6);
			}
		}
	});
	it('packing: a cell of 1/2 x 2/3 has diameter 5/6 < 1', () => expect(CELL_DIAMETER).toBeCloseTo(5 / 6, 12));
	it('counterexample: the sweep without sorting erases (0,0) and (3,0) and returns 9 instead of 1', () => {
		expect(sweepInOrder(UNSORTED)).toEqual({ best: 9, erased: [0, 1] });
		expect(brute(UNSORTED)).toBe(1);
	});
	it('without the y-window a vertical line costs n(n-1)/2 checks', () => {
		const line: Pt[] = Array.from({ length: 50 }, (_, i) => [0, 3 * i] as Pt);
		expect(checksWithoutWindow(line)).toEqual({ best: 9, checks: 1225 });
		const c = { checks: 0 } as SweepCounts;
		collect(closestPairSweep(line.map(([x, y]) => [x, y] as Pt), 'en', c), 100000);
		expect(c.checks).toBe(49 * 1 + 0);
	});
	it('isqrt and the numbers of How Far It Scales', () => {
		expect([isqrt(29), isqrt(18), isqrt(17), isqrt(10), isqrt(26), isqrt(25)]).toEqual([5, 4, 4, 3, 5, 5]);
		expect(2n * (2n * 10n ** 9n) ** 2n).toBe(8n * 10n ** 18n);
		expect(8n * 10n ** 18n < (1n << 63n) - 1n).toBe(true);
		expect(MEMORY.points + MEMORY.ord + MEMORY.strip).toBe(13600000);
		expect((2e5 * (2e5 - 1)) / 2).toBe(19999900000);
		expect(Math.floor(Math.sqrt(2e8))).toBe(14142);
		expect(Math.round(2e5 * Math.log2(2e5))).toBe(3521928);
		// the double trap of Common Mistakes: 1999999994000000005 is not a double
		expect(BigInt(999999999) ** 2n + BigInt(999999998) ** 2n).toBe(1999999994000000005n);
		expect(BigInt(Number(1999999994000000005n))).not.toBe(1999999994000000005n);
	});
	it('check yourself and exercise numbers', () => {
		// Q1 trace: best 13 -> 9 -> 8
		const q1 = stepsOf([[0, 0], [2, 3], [3, 0], [5, 2]]);
		expect(q1.filter((x) => x.msg === 'better').map((x) => x.vars!.c)).toEqual([9, 8]);
		expect(q1[1].args).toMatchObject({ best: 13 });
		// Q2: the window looked only upward misses (1, 1) below (2, 3): 53 instead of 5
		const p = sortXY([[0, 10], [1, 1], [2, 3]]);
		let best = dist2(p[0], p[1]);
		for (let k = 1; k < p.length; k++) for (let q = 0; q < k; q++) if (p[q][1] >= p[k][1] && p[q][1] <= p[k][1] + isqrt(best)) best = Math.min(best, dist2(p[q], p[k]));
		expect([best, brute(p)]).toEqual([53, 5]);
		// exercise: vertical line 4 checks; window edge 26 vs 34; sample 1 check
		const ex = (pts: Pt[]) => {
			const c = { checks: 0 } as SweepCounts;
			collect(closestPairSweep(pts, 'en', c));
			return [c.best, c.checks];
		};
		expect(ex([[0, 0], [0, 3], [0, 6], [0, 9], [0, 12]])).toEqual([9, 4]);
		expect(ex([[0, 10], [3, 5], [4, 0]])).toEqual([26, 2]);
		expect(ex([[2, 1], [4, 4], [1, 2], [6, 3]])).toEqual([2, 1]);
		expect(stepsOf([[0, 0], [5, 5], [0, 0], [9, 9]]).some((x) => x.msg === 'stop')).toBe(true);
		// Chebyshev cells and the 3e9 overflow
		expect(2n * (6n * 10n ** 9n) ** 2n > (1n << 63n) - 1n).toBe(true);
	});
	it('every message key is in both languages', () => {
		expect(missingMessages(stepsOf([[0, 0], [0, 0], [1, 1]]), sweepMessages)).toEqual([]);
		expect(missingMessages(stepsOf(), sweepMessages)).toEqual([]);
	});
});
