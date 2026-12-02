import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { BUDGET, ceilLog2, iaLines, kthDemo, kthRun, play } from './interactive-problems';
import { exercise, scaling, worked } from './figures';

describe('binary search for the k-th zero vs brute force', () => {
	it('random arrays: right position, at most ceil(log2 n) queries', () => {
		const rand = seeded(5);
		for (let round = 0; round < 2000; round++) {
			const n = 1 + Math.floor(rand() * 40);
			const bits = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
			if (!bits.includes(0)) bits[Math.floor(rand() * n)] = 0;
			const zeros = bits.filter((b) => b === 0).length;
			const k = 1 + Math.floor(rand() * zeros);
			const p = play(bits, k);
			expect(p.answer).toBe(p.want);
			expect(p.rounds.length).toBeLessThanOrEqual(ceilLog2(n));
		}
	});
});

describe('visualizer', () => {
	it('demo contract, lines, verdict', () => {
		checkDemoContract(expect, kthDemo, { minSteps: 6, maxSteps: 80 });
		for (const v of Object.values(iaLines)) expect(v).toBeGreaterThan(0);
		const rand = seeded(8);
		for (let k = 0; k < 40; k++) expect(collect(kthRun(kthDemo.random(rand), 'en')).at(-1)!.msg).toBe('answer');
	});
});

describe('numbers printed on the page', () => {
	it('worked example', () => {
		const w = worked();
		expect(w.n).toBe(16);
		expect(w.zeros).toEqual([2, 5, 6, 8, 12, 13, 15]);
		expect(w.rounds.map((r) => [r.m, r.reply, r.zeros, r.yes, r.lo, r.hi])).toEqual([
			[8, 4, 4, false, 9, 16],
			[12, 7, 5, true, 9, 12],
			[10, 6, 4, false, 11, 12],
			[11, 7, 4, false, 12, 12],
		]);
		expect([w.answer, w.want, w.offByOne]).toEqual([12, 12, 13]);
		expect([w.steps, w.firstAsk, w.firstNarrow, w.firstYes, w.last]).toEqual([10, 1, 2, 4, 9]);
	});
	it('How Far It Scales', () => {
		const s = scaling();
		expect([s.queries, s.budget, s.linear]).toEqual([18, 20, 200000]);
		expect([s.f2Naive, s.f2Budget]).toEqual([180000, 60000]);
		expect(s.interactorBytes).toBe(800004);
		expect(BUDGET).toBe(20);
	});
	it('guided exercise answers', () => {
		const e = exercise();
		expect(e.lastQueries).toEqual([4, 6, 7]);
		expect(e.lastAnswer).toBe(8);
		expect(e.firstQueries).toEqual([4, 2, 1]);
		expect([e.k1, e.k1Queries, e.k7, e.k7Queries]).toEqual([2, 4, 15, 4]);
		expect([e.n16, e.n17, e.n17Left, e.n17Right]).toEqual([4, 5, 5, 4]);
	});
});
