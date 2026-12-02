import { describe, expect, it } from 'vitest';
import { EXAMPLE_VALUES } from './binary-search';
import { arraySteps, ceilLog2, counterexample, factoryTrace, lowerBound, overview, products, squareTrace, stripMarks, trace } from './figures';

const A = EXAMPLE_VALUES;
const G = [2, 4, 4, 4, 8, 11, 13, 20];

describe('binary search figures (the numbers printed on the page)', () => {
	it('overview: last bad 3, first good 4', () => {
		const o = overview('en');
		expect(o.first).toBe(4);
		expect(o.lastBad).toBe(3);
		expect(o.strip.subs.join('')).toBe('FFFFFTTTTTTT');
	});

	it('worked example 1: probes 4, 1, 2, 3, answer 4 = lower_bound, bound 4', () => {
		const s = arraySteps('en');
		expect(s.probes.map((p) => [p.l, p.r, p.mid, p.half, p.value, p.good])).toEqual([
			[-1, 10, 4, 5, 7, true],
			[-1, 4, 1, 2, 3, false],
			[1, 4, 2, 1, 3, false],
			[2, 4, 3, 1, 5, false],
		]);
		expect([s.final.l, s.final.r, s.final.answer, s.bound]).toEqual([3, 4, 4, 4]);
		expect(s.probes.length).toBe(4);
		// GUIDE.md: the discarded halves are muted, (l, r] is range, mid is active
		const first = s.probes[0].strip.marks;
		expect(first[0]).toBe('muted');
		expect(first[5]).toBe('active');
		expect(first[1]).toBe('range');
		expect(first[11]).toBe('range');
		const second = s.probes[1].strip.marks;
		expect(second[6]).toBe('muted');
		expect(Object.values(s.final.strip.marks).filter((m) => m === 'done').length).toBe(1);
	});

	it('upper_bound: probes 4, 7, 5, 6, returns 7, three copies of 7', () => {
		const t = trace(-1, 10, (i) => A[i] > 7);
		expect(t.probes).toEqual([4, 7, 5, 6]);
		expect(t.firstTrue).toBe(7);
		expect(t.firstTrue - lowerBound(A, 7)).toBe(3);
	});

	it('example 2: x² ≥ 30', () => {
		const t = squareTrace();
		expect(t.rows.map((r) => [r.l, r.r, r.mid, r.sq, r.good])).toEqual([
			[0, 30, 15, 225, true],
			[0, 15, 7, 49, true],
			[0, 7, 3, 9, false],
			[3, 7, 5, 25, false],
			[5, 7, 6, 36, true],
		]);
		expect([t.firstTrue, t.lastFalse, t.bound]).toEqual([6, 5, 5]);
		expect(Math.floor(Math.sqrt(29))).toBe(5);
	});

	it('example 3 and the sample: Factory Machines', () => {
		const f = factoryTrace();
		expect([f.r0, f.pr0]).toEqual([14, 13]);
		expect(f.rows.map((r) => [r.l, r.r, r.mid, ...r.terms, r.made, r.good])).toEqual([
			[0, 14, 7, 2, 3, 1, 6, false],
			[7, 14, 10, 3, 5, 2, 10, true],
			[7, 10, 8, 2, 4, 1, 7, true],
		]);
		expect([f.l, f.r, f.bound]).toEqual([7, 8, 4]);
		expect(products([3, 2, 5], 9)).toBe(8); // "exactly m" is not monotone
	});

	it('counterexample: T F F F T F F, probes 2 3 4, returns 5, true first 1', () => {
		const c = counterexample('en');
		expect(c.pattern).toBe('T F F F T F F');
		expect(c.probes).toEqual([2, 3, 4]);
		expect([c.returned, c.trueFirst]).toEqual([5, 1]);
		const broken = trace(-1, 2, (i) => [1, 2, 3][i] >= 5);
		expect(broken.probes).toEqual([0, 1]);
		expect(broken.firstTrue).toBe(2);
		expect(lowerBound([1, 2, 3], 5)).toBe(3);
	});

	it('guided exercise answers', () => {
		const run = (x: number) => trace(-1, G.length, (i) => G[i] >= x);
		expect([run(5).probes, run(5).firstTrue, run(5).lastFalse]).toEqual([[3, 5, 4], 4, 3]);
		expect([run(25).probes, run(25).firstTrue]).toEqual([[3, 5, 6, 7], 8]);
		expect([run(1).probes, run(1).firstTrue]).toEqual([[3, 1, 0], 0]);
		expect([run(4).probes, run(4).firstTrue]).toEqual([[3, 1, 0], 1]);
		expect(run(5).firstTrue - run(4).firstTrue).toBe(3);
	});

	it('check yourself, mistakes and the board example', () => {
		expect(trace(-1, 10, (i) => A[i] >= 20).probes).toEqual([4, 7, 8, 9]);
		expect(trace(-1, 10, (i) => A[i] >= 20).firstTrue).toBe(10);
		const feasible = [true, true, true, true, false, false, false]; // x = 0..6, feasible for x <= 3
		expect(trace(0, 6, (x) => !feasible[x]).lastFalse).toBe(3);
		expect(trace(0, 11, (x) => x > Math.floor(10 / x)).firstTrue).toBe(4); // mistake 4 returns 4
		expect(trace(0, 11, (x) => x > Math.floor(10 / x)).lastFalse).toBe(3);
		const B = [2, 4, 4, 4, 8];
		expect(lowerBound(B, 4)).toBe(1);
		expect(trace(-1, 5, (i) => B[i] > 4).firstTrue).toBe(4);
		// mistake 5: first mid of (0, 1e18], 20 machines with k = 1, m = 1e9
		expect(5e17 * 20).toBe(1e19);
		expect(Math.ceil(1e9 / 20)).toBe(5e7);
	});

	it('limits table: ceil(log2) of the ranges', () => {
		expect([2e5 + 1, 1e6 + 1, 1e5, 1e9, 1e18].map(ceilLog2)).toEqual([18, 20, 17, 30, 60]);
		expect([11, 30, 14].map(ceilLog2)).toEqual([4, 5, 4]);
		expect(18 * 2e5).toBe(3.6e6);
		expect(60 * 2e5).toBe(1.2e7);
	});

	it('stripMarks keeps [l, r) for last_false', () => {
		const m = stripMarks({ a: [1, 2], x: 2, variant: 'last', l: -1, r: 2, mid: null, checked: {}, answer: null });
		expect([m[0], m[1], m[2], m[3]]).toEqual(['range', 'range', 'range', 'muted']);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		expect(8 * 2e5).toBe(1_600_000); // Factory Machines: vector<long long>, 1.6 MB
	});
});
