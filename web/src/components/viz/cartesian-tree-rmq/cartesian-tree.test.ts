import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { bruteMinSum, buildCT, CT_CODE, CT_EXAMPLE, ctBuild, ctMessages, depthsOf, eulerTour, lcaOf, leftmostArgmin, minSum, parseValues } from './cartesian-tree';
import { blocksFigure, buildFigureSteps, dncFigure, eulerFigure, overview, queryFigure, tieCounterexample } from './figures';

/** The recursive definition: the leftmost minimum of [l, r] is the root, the sides are its subtrees. */
function bruteParents(a: number[]): number[] {
	const par = new Array<number>(a.length + 1).fill(0);
	const go = (l: number, r: number, p: number) => {
		if (l > r) return;
		const m = leftmostArgmin(a, l, r);
		par[m] = p;
		go(l, m - 1, m);
		go(m + 1, r, m);
	};
	go(1, a.length, 0);
	return par;
}

describe('cartesian tree model', () => {
	test('stack build = recursive definition; LCA = leftmost argmin; ranges; Euler tour is ±1', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 300; round++) {
			const n = randInt(rnd, 1, 14);
			const a = Array.from({ length: n }, () => randInt(rnd, 0, round % 2 ? 3 : 50));
			const ct = buildCT(a);
			expect(ct.par).toEqual(bruteParents(a));
			for (let l = 1; l <= n; l++) for (let r = l; r <= n; r++) expect(lcaOf(ct, l, r)).toBe(leftmostArgmin(a, l, r));
			for (let v = 1; v <= n; v++) expect(leftmostArgmin(a, ct.lo[v], ct.hi[v])).toBe(v);
			const e = eulerTour(ct);
			expect(e.E.length).toBe(2 * n - 1);
			for (let k = 1; k < e.D.length; k++) expect(Math.abs(e.D[k] - e.D[k - 1])).toBe(1);
			expect(minSum(a).total).toBe(bruteMinSum(a));
			const steps = collect(ctBuild(a));
			const last = steps[steps.length - 1].state;
			expect(last.par).toEqual(ct.par);
			expect(last.hi).toEqual(ct.hi);
			expect(last.lo).toEqual(ct.lo);
		}
	});
	test('messages, code lines, step count, parsing', () => {
		for (const k of Object.values({ a: CT_CODE })) expect(k).toContain('while (!st.empty() && a[st.back()] > a[i])');
		const steps = collect(ctBuild(CT_EXAMPLE));
		expect(missingMessages(steps, ctMessages)).toEqual([]);
		expect(Object.keys(ctMessages.vi).sort()).toEqual(Object.keys(ctMessages.en).sort());
		for (const s of steps) expect(s.line).toBeGreaterThan(0);
		expect(steps.length).toBe(13);
		// the largest input: 12 values, at most 1 + 12 + 11 + 1 steps
		expect(collect(ctBuild([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])).length).toBeLessThanOrEqual(25);
		expect(parseValues('5 2 7')).toEqual([5, 2, 7]);
		expect(parseValues('')).toBeNull();
		expect(parseValues('1 2 100')).toBeNull();
		expect(parseValues('1 2 3 4 5 6 7 8 9 10 11 12 13')).toBeNull();
	});
});

describe('numbers printed on the page', () => {
	test('worked example', () => {
		const ct = buildCT(CT_EXAMPLE);
		expect(ct.root).toBe(4);
		expect(ct.par).toEqual([0, 2, 4, 2, 0, 4, 7, 5]);
		expect(ct.lc).toEqual([0, 0, 1, 0, 2, 0, 0, 6]);
		expect(ct.rc).toEqual([0, 0, 3, 0, 5, 7, 0, 0]);
		expect(ct.lo).toEqual([0, 1, 1, 3, 1, 5, 6, 6]);
		expect(ct.hi).toEqual([0, 1, 3, 3, 7, 7, 6, 7]);
		expect(depthsOf(ct)).toEqual([0, 2, 1, 2, 0, 1, 3, 2]);
		expect(buildFigureSteps()).toEqual({ total: 13, start: 0, ins3: 4, pop4a: 5, pop4b: 6, ins4: 7, ins6: 9, pop7: 10, ins7: 11, finish: 12 });
		const steps = collect(ctBuild(CT_EXAMPLE));
		expect(steps.map((s) => s.msg)).toEqual(['start', 'first', 'pop', 'newroot', 'right', 'pop', 'pop', 'newroot', 'right', 'right', 'pop', 'both', 'finish']);
		expect(steps[4].state.st).toEqual([2, 3]);
		expect(steps[9].state.st).toEqual([4, 5, 6]);
		expect(steps[11].state.st).toEqual([4, 5, 7]);
		// 7 pushes, 4 pops (1, 3, 2, 6)
		expect(steps.filter((s) => s.msg === 'pop').map((s) => s.vars?.top)).toEqual([1, 3, 2, 6]);
		// Guided exercise and Check Yourself queries
		expect(lcaOf(ct, 1, 3)).toBe(2);
		expect(lcaOf(ct, 5, 7)).toBe(5);
		expect(lcaOf(ct, 6, 7)).toBe(7);
		expect(lcaOf(ct, 2, 5)).toBe(4);
	});
	test('overview, Euler tour, blocks, ties, divide and conquer', () => {
		const o = overview('en');
		expect([o.lca, o.argmin]).toEqual([4, 4]);
		expect(o.path).toEqual([3, 2, 4, 5, 7, 6]);
		expect(queryFigure('en', 1, 3).lca).toBe(2);
		expect(queryFigure('en', 5, 7)).toMatchObject({ lca: 5, argmin: 5, path: [5, 7] });
		const e = eulerFigure('en');
		expect(e.E.values).toEqual([4, 2, 1, 2, 3, 2, 4, 5, 7, 6, 7, 5, 4]);
		expect(e.D.values).toEqual([0, 1, 2, 1, 2, 1, 0, 1, 2, 3, 2, 1, 0]);
		expect([e.first[3], e.first[6], e.best, e.lca, e.length]).toEqual([5, 10, 7, 4, 13]);
		expect(e.E.pointers).toEqual([{ at: 6, label: 'LCA' }]);
		expect(o.graph.nodes.find((x) => x.id === 4)?.sub).toBe('#4 LCA');
		expect(o.strip.pointers).toEqual([{ at: 3, label: 'min' }]);
		const b = blocksFigure('en');
		expect(b.bmin).toEqual([3, 2, 1]);
		expect(b.parts).toEqual({ left: 5, middle: 2, right: 1 });
		expect(b.answer).toBe(1);
		const c = tieCounterexample('en');
		expect([c.wrong, c.right]).toEqual([8, 6]);
		expect(c.rightRanges).toEqual([[1, 2], [2, 2]]);
		const d = dncFigure('en');
		expect(d.total).toBe(85);
		expect(d.rows.map((r) => [r.v, r.lo, r.hi, r.c])).toEqual([
			[1, 1, 1, 5],
			[2, 1, 3, 16],
			[3, 3, 3, 8],
			[4, 1, 8, 20],
			[5, 5, 8, 8],
			[6, 6, 7, 12],
			[7, 7, 7, 7],
			[8, 6, 8, 9],
		]);
		expect(minSum([2, 1, 3]).total).toBe(9);
		expect(minSum([1, 3, 2, 4]).total).toBe(19);
	});
	test('limits', () => {
		// Library Checker: N = 1e6 ints; par, lc, rc, stack: 4 int arrays + the input = 5 * 4 MB
		expect((5 * 4 * 1_000_001) / 1e6).toBeCloseTo(20, 0);
		// AGC005 B: the answer for 1..N increasing is N(N+1)(N+2)/6
		const n = 200000;
		expect((n * (n + 1) * (n + 2)) / 6).toBeGreaterThan(2 ** 31);
		expect((3000 * 3001 * 3002) / 6).toBe(4504501000);
	});
});
