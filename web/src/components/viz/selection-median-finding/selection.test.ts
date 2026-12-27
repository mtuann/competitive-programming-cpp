import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { EXAMPLE, QS_CODE, qsMessages, quickselectDemo, quickselectSteps, trace } from './quickselect';
import { groupsOfFive, KILLER, numbers, overview, stepIndex } from './figures';

describe('quickselect demo', () => {
	it('meets the demo contract', () => {
		checkDemoContract(expect, quickselectDemo);
	});

	it('finds the k-th smallest and leaves the nth_element post-condition (random inputs, both pivot rules)', () => {
		const r = seeded(42);
		for (let t = 0; t < 2000; t++) {
			const n = 1 + Math.floor(r() * 12);
			const a = Array.from({ length: n }, () => Math.floor(r() * (r() < 0.5 ? 4 : 50)));
			const k = Math.floor(r() * n);
			const seed = Math.floor(r() * 5);
			const res = trace({ a, k, seed });
			const s = [...a].sort((x, y) => x - y);
			expect(res.answer).toBe(s[k]);
			expect(res.final[k]).toBe(s[k]);
			for (let i = 0; i < k; i++) expect(res.final[i]).toBeLessThanOrEqual(s[k]);
			for (let i = k + 1; i < n; i++) expect(res.final[i]).toBeGreaterThanOrEqual(s[k]);
			expect([...res.final].sort((x, y) => x - y)).toEqual(s);
			const steps = collect(quickselectSteps({ a, k, seed }, 'en'), 1000);
			expect(missingMessages(steps, qsMessages)).toEqual([]);
		}
	});

	it('code panel is the template function', () => {
		expect(QS_CODE).toContain('T quickselect(vector<T> &a, int k)');
		expect(QS_CODE).toContain('select_rng() % (hi - lo)');
	});
});

describe('page numbers', () => {
	it('worked example (a = 7 2 9 4 4 1 8 5 3 6, k = 4, seed 30)', () => {
		const N = numbers();
		expect(EXAMPLE).toEqual({ a: [7, 2, 9, 4, 4, 1, 8, 5, 3, 6], k: 4, seed: 30 });
		expect(N.answer).toBe(4);
		expect(N.rounds).toBe(3);
		expect(N.visits).toBe(21);
		expect(N.pivots).toEqual([3, 7, 4]);
		// [lo, hi, lt, gt] per round
		expect(N.ranges).toEqual([
			[0, 10, 2, 3],
			[3, 10, 7, 8],
			[3, 7, 3, 5],
		]);
		expect(N.afterRound1).toEqual([2, 1, 3, 4, 4, 8, 5, 9, 6, 7]);
		expect(N.final).toEqual([2, 1, 3, 4, 4, 6, 5, 7, 9, 8]);
		const F = stepIndex();
		expect(F.total).toBe(28);
		expect([F.pivot1, F.round1, F.round2, F.pivot3, F.end]).toEqual([1, 12, 21, 22, 27]);
		expect(F.round1).toBeLessThan(F.round2);
		expect(F.pivot3).toBeLessThan(F.end);
	});

	it('killer input for the middle pivot', () => {
		const N = numbers();
		expect(KILLER.a).toEqual([7, 8, 5, 9, 6, 1, 2, 10, 3, 4]);
		expect(N.killerAnswer).toBe(6);
		expect(N.killerRounds).toBe(6);
		expect(N.killerVisits).toBe(45);
		expect(N.killerPivots).toEqual([1, 2, 3, 4, 5, 6]);
		expect(N.killerRandomVisits).toBe(20);
	});

	it('overview', () => {
		const o = overview('en');
		expect(o.after.values[4]).toBe(4);
		expect(o.sorted.values).toEqual([1, 2, 3, 4, 4, 5, 6, 7, 8, 9]);
		expect(overview('vi').legend.length).toBe(3);
	});
});

describe('groups-of-5 figure', () => {
	it('every shaded cell is on the stated side of the pivot', () => {
		const g = groupsOfFive('en');
		expect(g.p).toBe(14);
		expect([...g.rows.flat()].sort((x, y) => x - y)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
		for (const [key, mark] of Object.entries(g.marks)) {
			const [r, c] = key.split(',').map(Number);
			if (mark === 'visited') expect(g.rows[r][c]).toBeLessThanOrEqual(g.p);
			if (mark === 'candidate') expect(g.rows[r][c]).toBeGreaterThanOrEqual(g.p);
		}
	});
});
