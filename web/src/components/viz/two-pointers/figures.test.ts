import { describe, expect, it } from 'vitest';
import { bruteLongest, EXAMPLE_LIMIT, EXAMPLE_VALUES, EXERCISE_LIMIT, EXERCISE_VALUES } from './two-pointers';
import { bestWindow, bruteCount, counterexample, countValid, moves, overview, traceRows, twoEndRows, twoEndStep, windowStep } from './figures';

/** Every number the two-pointers page prints (EN and VI) is asserted here. */
describe('two pointers figures (the numbers printed on the page)', () => {
	it('motivating sample and worked example trace', () => {
		const a = EXAMPLE_VALUES;
		expect(a).toEqual([4, 1, 2, 1, 1, 3, 1]);
		expect(EXAMPLE_LIMIT).toBe(5);
		expect(bruteLongest(a, 5)).toBe(4);
		// the three windows of length 5 sum to 9, 8, 8
		expect([0, 1, 2].map((l) => a.slice(l, l + 5).reduce((s, x) => s + x, 0))).toEqual([9, 8, 8]);
		const rows = traceRows();
		expect(rows.map((r) => [r.r, r.ar, r.afterAdd, r.removed.join(', '), `${r.l}..${r.r}`, r.sum, r.best])).toEqual([
			[0, 4, 4, '', '0..0', 4, 1],
			[1, 1, 5, '', '0..1', 5, 2],
			[2, 2, 7, '4', '1..2', 3, 2],
			[3, 1, 4, '', '1..3', 4, 3],
			[4, 1, 5, '', '1..4', 5, 4],
			[5, 3, 8, '1, 2', '3..5', 5, 4],
			[6, 1, 6, '1', '4..6', 5, 4],
		]);
		expect(rows.map((r) => r.repair)).toEqual(['4', '5', '7 − 4 = 3', '4', '5', '8 − 1 − 2 = 5', '6 − 1 = 5']);
		expect(moves()).toEqual({ lMoves: 4, rMoves: 7, total: 11, bound: 14 });
	});

	it('step figures', () => {
		const s1 = windowStep('en', 1, 'best');
		expect([s1.l, s1.sum, s1.best]).toEqual([0, 5, 2]);
		const s2a = windowStep('en', 2, 'add');
		expect(s2a.sum).toBe(7);
		const s2 = windowStep('en', 2, 'best');
		expect([s2.l, s2.sum, s2.removed]).toEqual([1, 3, [4]]);
		const s4 = windowStep('en', 4, 'best');
		expect([s4.l, s4.sum, s4.len, s4.best]).toEqual([1, 5, 4, 4]);
		expect(s4.strip.bracketLabel).toBe('sum = 5, length 4');
		expect(windowStep('vi', 4, 'best').strip.bracketLabel).toBe('sum = 5, độ dài 4');
		expect(s2a.strip.bracketLabel).toBe('sum = 7 > K');
		const s5a = windowStep('en', 5, 'add');
		expect(s5a.sum).toBe(8);
		const s5 = windowStep('en', 5, 'best');
		expect([s5.l, s5.sum, s5.removed]).toEqual([3, 5, [1, 2]]);
		// after removing a[1] = 1 the sum is 7, still too heavy
		expect(8 - 1).toBe(7);
		const b = bestWindow();
		expect([b.best, b.from, b.to, b.foundAt]).toEqual([4, 1, 4, 4]);
	});

	it('overview staircase', () => {
		const o = overview('en');
		expect(o.L).toEqual([0, 0, 1, 1, 1, 3, 4]);
		for (let r = 1; r < o.L.length; r++) expect(o.L[r]).toBeGreaterThanOrEqual(o.L[r - 1]);
		expect(o.windows).toBe(28);
		expect(o.kept).toBe(7);
		expect(overview('vi').matrix.rows).toEqual(o.matrix.rows);
	});

	it('guided exercise answers', () => {
		const ex = traceRows(EXERCISE_VALUES, EXERCISE_LIMIT);
		expect(EXERCISE_VALUES).toEqual([2, 1, 3, 2, 1, 1, 4, 2]);
		expect([ex[2].l, ex[2].sum, ex[2].best]).toEqual([0, 6, 3]);
		expect([ex[3].afterAdd, ex[3].removed, ex[3].l, ex[3].sum]).toEqual([8, [2], 1, 6]);
		expect([ex[6].l, ex[6].sum]).toEqual([4, 6]);
		expect([ex[7].afterAdd, ex[7].removed, ex[7].l, ex[7].sum, ex[7].best]).toEqual([8, [1, 1], 6, 6, 3]);
		expect(moves(EXERCISE_VALUES, EXERCISE_LIMIT)).toMatchObject({ lMoves: 6, rMoves: 8 });
		const sevens = traceRows([7, 7, 7], 5);
		for (const row of sevens) expect([row.l, row.removed]).toEqual([row.r + 1, [7]]);
		expect(sevens.at(-1)!.best).toBe(0);
	});

	it('counting variant and check-yourself numbers', () => {
		const c = countValid();
		expect(c.terms).toEqual([1, 2, 2, 3, 4, 3, 3]);
		expect(c.total).toBe(18);
		expect(bruteCount(EXAMPLE_VALUES, EXAMPLE_LIMIT)).toBe(18);
		expect(traceRows()[3]).toMatchObject({ l: 1, sum: 4, removed: [] });
		for (let seed = 1; seed <= 200; seed++) {
			let s = seed;
			const rnd = (m: number) => ((s = (s * 1103515245 + 12345) % 2 ** 31), s % m);
			const a = Array.from({ length: 1 + rnd(10) }, () => rnd(6));
			const K = rnd(12);
			expect(countValid(a, K).total).toBe(bruteCount(a, K));
		}
	});

	it('counterexample with a negative value', () => {
		const ce = counterexample('en');
		expect([ce.loop, ce.truth, ce.total]).toEqual([2, 3, 2]);
		expect(ce.end.bracketLabel).toBe('loop answer: 2, true answer: 3');
	});

	it('mistake tests and Books samples', () => {
		expect(bruteLongest([7], 3)).toBe(0); // mistake 1: expected 0
		expect(bruteLongest([3, 1, 1], 3)).toBe(2); // mistake 4: expected 2
		expect(bruteLongest([3, 1, 2, 1], 5)).toBe(3); // Books sample 1
		expect(bruteLongest([2, 2, 3], 3)).toBe(1); // Books sample 2
		expect(bruteCount([1, 2], 1)).toBe(1); // mistake 2: counting expects 1
	});

	it('sorted two-end scan', () => {
		const rows = twoEndRows([1, 2, 5, 7, 9, 11], 14);
		expect(rows.map((r) => [r.step, r.l, r.r, r.sum, r.action])).toEqual([
			[1, 0, 5, 12, 'l++'],
			[2, 1, 5, 13, 'l++'],
			[3, 2, 5, 16, 'r--'],
			[4, 2, 4, 14, 'found'],
		]);
		expect(twoEndStep('en', 3).strip.title).toBe('step 3: 5 + 11 = 16 > 14');
		expect(twoEndStep('en', 4).strip.title).toBe('step 4: 5 + 9 = 14');
		expect(twoEndStep('en', 4).pairs).toBe(15);
		// unsorted input: the scan misses 1 + 3 = 4 in [1, 3, 2]
		expect(twoEndRows([1, 3, 2], 4).some((r) => r.action === 'found')).toBe(false);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		expect(8 * 2e5).toBe(1_600_000); // motivating problem: vector<long long>, 1.6 MB
	});
});
