import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { buildTable, formatInput, parseInput, query, sparseTable, ST_CODE, ST_EXAMPLE, stMessages } from './sparse-table';
import { eulerFigure, overview, sumCounterexample, workedFigureSteps } from './figures';

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));

describe('sparse table model', () => {
	test('queries match a direct minimum on random arrays', () => {
		const rnd = seeded(3);
		for (let round = 0; round < 200; round++) {
			const a = Array.from({ length: randInt(rnd, 1, 20) }, () => randInt(rnd, -9, 9));
			const t = buildTable(a);
			for (let l = 1; l <= a.length; l++) for (let r = l; r <= a.length; r++) expect(query(t, l, r).ans).toBe(Math.min(...a.slice(l - 1, r)));
		}
	});
	test('messages, code lines, step count, parse round trip', () => {
		for (const lang of ['en', 'vi'] as const) {
			const steps = collect(sparseTable(ST_EXAMPLE, lang));
			expect(missingMessages(steps, stMessages)).toEqual([]);
			expect(steps.length).toBeGreaterThanOrEqual(8);
			expect(steps.length).toBeLessThanOrEqual(40);
			for (const s of steps) expect(s.line).toBeGreaterThan(0);
		}
		expect(Object.keys(stMessages.vi).sort()).toEqual(Object.keys(stMessages.en).sort());
		const f = formatInput(ST_EXAMPLE);
		expect(parseInput(f.a, f.q)).toEqual(ST_EXAMPLE);
		expect(parseInput('1 2', '0 2')).toBeNull();
		expect(parseInput('1 2', '1 3')).toBeNull();
		expect(parseInput('1 2', '1 2')).not.toBeNull();
		expect(ST_CODE).toContain('lg[i] = lg[i >> 1] + 1;');
		// the largest input the visualizer accepts stays within the step budget
		expect(collect(sparseTable({ a: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], queries: [[1, 10], [1, 2], [4, 9], [6, 6]] }, 'en')).length).toBeLessThanOrEqual(40);
	});
});

describe('numbers printed on the page', () => {
	test('worked example table and queries', () => {
		const t = buildTable([5, 2, 7, 1, 3, 6]);
		expect(t.st).toEqual([[5, 2, 7, 1, 3, 6], [2, 2, 1, 1, 3], [1, 1, 1]]);
		expect(t.lg).toEqual([0, 0, 1, 1, 2, 2, 2]);
		expect(query(t, 2, 6)).toEqual({ k: 2, j: 3, left: 1, right: 1, ans: 1 });
		expect(query(t, 5, 6)).toMatchObject({ k: 1, j: 5, ans: 3 });
		expect(query(t, 1, 3)).toMatchObject({ k: 1, j: 2, left: 2, right: 2, ans: 2 });
		expect(query(t, 3, 4).ans).toBe(1);
		// Guided Exercise checks: queries 1 6; 4 4; 3 6, then 9 8 7 6 5 4 3 2 with 2 7
		expect(query(t, 1, 6)).toMatchObject({ k: 2, j: 3, ans: 1 });
		expect(query(t, 4, 4)).toMatchObject({ k: 0, j: 4, ans: 1 });
		expect(query(t, 3, 6)).toMatchObject({ k: 2, j: 3, ans: 1 });
		expect(query(buildTable([9, 8, 7, 6, 5, 4, 3, 2]), 2, 7)).toMatchObject({ k: 2, j: 4, left: 5, right: 3, ans: 3 });
		expect(buildTable([4, 4, 4, 4, 4, 4, 4]).st.reduce((x, r) => x + r.length, 0)).toBe(17);
		expect(t.st.reduce((s, r) => s + r.length, 0)).toBe(14);
		expect(workedFigureSteps()).toEqual({ total: 13, row0: 0, cell13: 3, cell15: 5, cell21: 6, built: 9, q26: 10, q56: 11, q13: 12 });
	});
	test('CSES sample and template demo', () => {
		const t = buildTable([3, 2, 4, 5, 1, 1, 5, 3]);
		expect([[2, 4], [5, 6], [1, 8], [3, 3]].map(([l, r]) => query(t, l, r).ans)).toEqual([2, 1, 1, 4]);
		expect(t.levels).toBe(4);
		expect(query(buildTable([5, 2, 7, 1, 3]), 2, 4).ans).toBe(1);
	});
	test('overview, sum counterexample, gcd, Euler tour', () => {
		const o = overview('en');
		expect(o.strip.brackets.map((b) => [b.from + 1, b.to + 1])).toEqual([[2, 5], [3, 6]]);
		const c = sumCounterexample('en');
		expect([c.trueSum, c.formula]).toEqual([18, 28]);
		// range gcd a[1..4] = [12, 18, 24, 30], query [2, 4]: two blocks of length 2
		expect(gcd(gcd(18, 24), gcd(24, 30))).toBe(6);
		expect(gcd(gcd(18, 24), 30)).toBe(6);
		const e = eulerFigure('en');
		expect([e.l, e.r, e.best, e.lca]).toEqual([3, 5, 4, 2]);
	});
	test('limits: levels and memory for n = 2e5', () => {
		const n = 200000;
		let lg = 0;
		while (1 << (lg + 1) <= n) lg++;
		expect(lg + 1).toBe(18);
		let cells = 0;
		for (let k = 0; k <= lg; k++) cells += n - (1 << k) + 1;
		expect(cells).toBe(3337875);
		expect(18 * n * 4).toBe(14400000);
		// How Far It Scales rows: levels = floor(log2 n) + 1, template memory = levels * n ints
		const rows = [100000, 200000, 500000, 1000000].map((m) => {
			const lv = Math.floor(Math.log2(m)) + 1;
			return [lv, (lv * m * 4) / 1e6];
		});
		expect(rows).toEqual([[17, 6.8], [18, 14.4], [19, 38], [20, 80]]);
	});
	test('Going Deeper examples', () => {
		// O(log n) sum query on a[1..6]: [2, 6] has length 5 = 4 + 1 -> sum st[2][2] + st[0][6]
		const a = [0, 5, 2, 7, 1, 3, 6]; // a[0] unused
		const s = (l: number, r: number) => a.slice(l, r + 1).reduce((x, y) => x + y, 0);
		expect([s(2, 5), a[6], s(2, 5) + a[6], s(2, 6)]).toEqual([13, 6, 19, 19]);
		// disjoint sparse table on a[1..8]: l = 3, r = 6, l ^ r = 5 -> level 2, block [0, 7], middle 4
		const b = [0, 5, 2, 7, 1, 3, 6, 4, 8];
		expect(3 ^ 6).toBe(5);
		expect(31 - Math.clz32(3 ^ 6)).toBe(2);
		// suf[2][3] = a[3] (left half [0, 3]), pre[2][6] = a[4] + a[5] + a[6] (right half [4, 7])
		expect([b[3], b[4] + b[5] + b[6], b.slice(3, 7).reduce((x, y) => x + y, 0)]).toEqual([7, 10, 17]);
		// Check Yourself 6: l = 4, r = 5 -> 4 ^ 5 = 1, level 0
		expect(31 - Math.clz32(4 ^ 5)).toBe(0);
		// binary search on gcd: a[1..5] = [6, 12, 18, 9, 3] from l = 1, gcd of a[1..r]
		const c = [6, 12, 18, 9, 3];
		const pre: number[] = [];
		c.reduce((g, v) => (pre.push(gcd(g, v)), gcd(g, v)), 0);
		expect(pre).toEqual([6, 6, 6, 3, 3]);
		// 2D: M = N = 1000 -> 10 levels per axis, about 10^8 cells
		expect(Math.floor(Math.log2(1000)) + 1).toBe(10);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	test('bytes printed on the page', () => {
		expect(18 * 2e5 * 4).toBe(14_400_000); // motivating n = 2e5: 18 rows of ints, 14.4 MB
		expect(14_400_000 < LIMIT).toBe(true);
	});
});
