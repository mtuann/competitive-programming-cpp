import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { LIS_EXAMPLE, lisEndingAt, tailsDemo, tailsRun, tailsSteps } from './tails';
import { quadMessages, quadraticRun, quadraticSteps } from './quadratic';
import { CE, counterexample, fewestChanges, memoryAtLimits, lisIndices, nesting, neverReplace, overview, parents, patiencePiles, quadraticFigure, tailsFigureSteps } from './figures';

/** Exhaustive LIS over all subsets (n <= 12). */
function brute(a: number[], strict = true): number {
	let best = 0;
	for (let m = 0; m < 1 << a.length; m++) {
		const s = a.filter((_, i) => m & (1 << i));
		if (s.every((v, i) => i === 0 || (strict ? s[i - 1] < v : s[i - 1] <= v))) best = Math.max(best, s.length);
	}
	return best;
}

describe('tails demo (lis_length)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, tailsDemo, { minSteps: 8, maxSteps: 40 }));
	it('matches brute force and the O(n^2) recurrence on random arrays', () => {
		const r = seeded(11);
		for (let k = 0; k < 300; k++) {
			const a = Array.from({ length: randInt(r, 0, 11) }, () => randInt(r, -4, 6));
			const run = tailsRun(a);
			expect(run.length).toBe(brute(a));
			expect(run.endLen).toEqual(lisEndingAt(a)); // k + 1 is the LIS ending at a[i]
			expect(quadraticRun(a).best).toBe(run.length);
			const idx = lisIndices(a).seq;
			expect(idx.length).toBe(run.length);
			idx.slice(1).forEach((i, t) => {
				expect(i).toBeGreaterThan(idx[t]);
				expect(a[i]).toBeGreaterThan(a[idx[t]]);
			});
			const nd = lisIndices(a, false).seq;
			expect(nd.length).toBe(brute(a, false));
		}
	});
	it('worked example numbers', () => {
		const run = tailsRun(LIS_EXAMPLE);
		expect(run.events.map((e) => e.tails)).toEqual([[7], [3], [3, 5], [3, 5], [3, 5, 6], [2, 5, 6], [2, 5, 6, 9], [2, 5, 6, 8]]);
		expect(run.events.map((e) => e.k)).toEqual([0, 0, 1, 0, 2, 0, 3, 3]);
		expect(run.endLen).toEqual([1, 1, 2, 1, 3, 1, 4, 4]);
		expect(run.length).toBe(4);
		expect(lisIndices(LIS_EXAMPLE).seq).toEqual([1, 2, 4, 7]); // 3 5 6 8
		expect(lisIndices(LIS_EXAMPLE).parent).toEqual([-1, -1, 1, -1, 2, -1, 4, 4]);
		const s = collect(tailsSteps(LIS_EXAMPLE, 'en'));
		expect(s.length).toBe(18);
		const f = tailsFigureSteps();
		expect(f.total).toBe(18);
		expect(s[f.same3].msg).toBe('replace.same');
		expect(s[f.replace5].args?.old).toBe(3);
		expect(s[f.replace7].args?.old).toBe(9);
	});
	it('counterexample: tails is not a subsequence', () => {
		expect(tailsRun(CE).tails).toEqual([1, 4, 5]);
		expect(lisIndices(CE).seq).toEqual([0, 1, 2]);
		expect(counterexample('vi').rows[1].values).toEqual([1, 4, 5]);
	});
	it('figures render in both languages', () => {
		for (const lang of ['en', 'vi'] as const) {
			expect(overview(lang).rows[0].values).toEqual(LIS_EXAMPLE);
			expect(parents(lang).rows[1].values).toEqual([-1, -1, 1, -1, 2, -1, 4, 4]);
		}
	});
});

describe('O(n^2) table (lis_quadratic)', () => {
	it('messages and step count', () => {
		const steps = collect(quadraticSteps(LIS_EXAMPLE, 'en'));
		expect(missingMessages(steps, quadMessages)).toEqual([]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(quadraticFigure('vi').length).toBe(steps.length);
	});
	it('worked example: dp and the walked-back subsequence', () => {
		const run = quadraticRun(LIS_EXAMPLE);
		expect(run.dp).toEqual([1, 1, 2, 1, 3, 1, 4, 4]);
		expect(run.end).toBe(6);
		expect(run.path).toEqual([1, 2, 4, 6]); // 3 5 6 9
		const steps = collect(quadraticSteps(LIS_EXAMPLE, 'en'));
		expect(steps.length).toBe(1 + 8 + 1 + 3 + 1);
	});
	it('random arrays: the walk-back is a valid longest subsequence', () => {
		const r = seeded(5);
		for (let k = 0; k < 200; k++) {
			const a = Array.from({ length: randInt(r, 1, 8) }, () => randInt(r, 1, 9));
			const run = quadraticRun(a);
			expect(run.best).toBe(brute(a));
			expect(run.path.length).toBe(run.best);
			run.path.slice(1).forEach((i, t) => expect(a[i]).toBeGreaterThan(a[run.path[t]]));
			expect(() => collect(quadraticSteps(a, 'vi'))).not.toThrow();
		}
	});
});

describe('numbers in Why It Works and Going Deeper', () => {
	it('never-replace counterexample', () => {
		expect(neverReplace([3, 4, 1, 2, 3])).toBe(2);
		expect(tailsRun([3, 4, 1, 2, 3]).length).toBe(3);
	});
	it('non-decreasing variant', () => {
		expect(tailsRun([1, 2, 2, 3, 2]).length).toBe(3);
		expect(lisIndices([1, 2, 2, 3, 2], false).seq.length).toBe(4);
	});
	it('patience piles = tails', () => {
		const p = patiencePiles(LIS_EXAMPLE);
		expect(p).toEqual([[7, 3, 3, 2], [5], [6], [9, 8]]);
		expect(p.map((q) => q[q.length - 1])).toEqual(tailsRun(LIS_EXAMPLE).tails);
		const r = seeded(3);
		for (let k = 0; k < 200; k++) {
			const a = Array.from({ length: randInt(r, 0, 10) }, () => randInt(r, 1, 6));
			expect(patiencePiles(a).length).toBe(brute(a));
		}
	});
	it('fewest changes: a[i] - i', () => {
		const f = fewestChanges([1, 2, 2, 3]);
		expect(f.b).toEqual([1, 1, 0, 0]);
		expect(f.changes).toBe(2);
		expect(f.naive).toBe(1);
	});
	it('nesting: ties by second value descending', () => {
		const p: [number, number][] = [[1, 1], [1, 2], [1, 3]];
		expect(nesting(p)).toBe(1);
		expect(nesting(p, false)).toBe(3);
	});
});

describe('numbers in the guided exercise and Check Yourself', () => {
	it('exercise checks', () => {
		expect(tailsRun([1, 2, 2, 3, 2]).events.map((e) => e.tails)).toEqual([[1], [1, 2], [1, 2], [1, 2, 3], [1, 2, 3]]);
		expect(tailsRun([3, 4, 1, 2, 3]).events.map((e) => e.tails)).toEqual([[3], [3, 4], [1, 4], [1, 2], [1, 2, 3]]);
		expect(quadraticRun([5, 1, 4, 2, 3]).dp).toEqual([1, 1, 2, 2, 3]);
		expect(tailsRun([5, 1, 4, 2, 3]).endLen).toEqual([1, 1, 2, 2, 3]);
		expect(quadraticRun([1, 2, 0]).dp).toEqual([1, 2, 1]);
		expect(tailsRun([9, 1, 2, 3]).length).toBe(3);
	});
	it('check yourself', () => {
		const t = tailsRun([2, 5, 9, 5]);
		expect(t.tails).toEqual([2, 5, 9]);
		expect(t.endLen[3]).toBe(2);
		const r = lisIndices([2, 5, 1, 6, 0, 7]);
		expect(tailsRun([2, 5, 1, 6, 0, 7]).events.map((e) => e.tails)).toEqual([[2], [2, 5], [1, 5], [1, 5, 6], [0, 5, 6], [0, 5, 6, 7]]);
		expect(r.parent).toEqual([-1, 0, -1, 1, -1, 3]);
		expect(r.seq).toEqual([0, 1, 3, 5]);
		expect(tailsRun([2, 2, 2, 2]).length).toBe(1);
	});
});

describe('memory at the real limits', () => {
	it('bytes printed in How Far It Scales', () => {
		const m = memoryAtLimits();
		expect(m.cses).toBe(1048576); // 1.0 MB
		expect(m.lc).toBe(10291456); // 10.3 MB
		expect(m.dp).toBe(120000); // 0.12 MB
		expect(m.fenwick).toBe(8000008); // 8.0 MB
		for (const v of [m.cses, m.lc, m.dp, m.fenwick]) expect(v).toBeLessThan(m.limit / 20);
	});
});
