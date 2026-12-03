import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { bruteNonadjacent, EXAMPLE, gapsOf, L, regretDemo, regretRun, SAMPLE_X } from './regret';
import { pairsBrute, plainGreedy, regretWorkedSteps, TRAP } from './figures';

describe('regret demo (min_nonadjacent)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, regretDemo, { minSteps: 3, maxSteps: 40 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
	});
	it('matches the O(m^2) DP for every k', () => {
		const r = seeded(3);
		for (let it = 0; it < 600; it++) {
			const a = Array.from({ length: randInt(r, 1, 11) }, () => randInt(r, it % 2 ? -5 : 0, 9));
			expect(regretRun(a).best).toEqual(bruteNonadjacent(a));
		}
	});
	it('the chosen items are non-adjacent, k of them, and sum to the total', () => {
		const r = seeded(9);
		for (let it = 0; it < 300; it++) {
			const a = Array.from({ length: randInt(r, 1, 11) }, () => randInt(r, 0, 9));
			for (const e of regretRun(a).events) {
				const idx = e.chosen.flatMap((c, i) => (c ? [i] : []));
				expect(idx.length).toBe(e.k);
				for (let q = 1; q < idx.length; q++) expect(idx[q] - idx[q - 1]).toBeGreaterThan(1);
				expect(idx.reduce((s, i) => s + a[i], 0)).toBe(e.total);
			}
		}
	});
	it('minimum cost pairs = non-adjacent gaps (brute force over all pairings)', () => {
		const r = seeded(17);
		for (let it = 0; it < 200; it++) {
			const x = Array.from({ length: randInt(r, 2, 9) }, () => randInt(r, 1, 12));
			expect(regretRun(gapsOf(x)).best).toEqual(pairsBrute(x));
		}
	});
});

describe('page numbers', () => {
	it('CSES 3402 sample', () => {
		expect(EXAMPLE).toEqual([1, 1, 0, 1, 3, 0, 2]);
		const run = regretRun(EXAMPLE);
		expect(run.best).toEqual([0, 0, 1, 6]);
		expect(pairsBrute(SAMPLE_X)).toEqual([0, 0, 1, 6]);
		expect(run.events.map((e) => e.v)).toEqual([0, 0, 1, 5]);
		expect(run.events.map((e) => (e.nv === Infinity ? 'inf' : e.nv))).toEqual([2, 5, 'inf', 'inf']);
		// k = 4 takes the regret node 3 + 2 - 0 = 5: gap #6 (0) is given back, gaps #5 (3) and #7 (2) are taken
		expect(run.events[3].chosen).toEqual([true, false, true, false, true, false, true]);
		expect(regretWorkedSteps()).toEqual({ total: 10, takes: [1, 3, 5], regrets: [7], merges: [2, 4], ends: [6, 8], done: 9 });
	});
	it('counterexample 5 1 5: plain greedy is stuck at k = 2, regret gives 10', () => {
		expect(plainGreedy(TRAP, 1)).toBe(1);
		expect(plainGreedy(TRAP, 2)).toBeNull();
		expect(regretRun(TRAP).best).toEqual([1, 10]);
		expect(bruteNonadjacent([4, 1, 3, 9])).toEqual([1, 7]);
		expect(regretRun([4, 1, 3, 9]).best).toEqual([1, 7]);
		expect(plainGreedy([4, 1, 3, 9], 2)).toBe(10);
	});
});
