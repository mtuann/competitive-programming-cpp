import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { EXAMPLE, FORWARD_TRAP, REST_CODE, SAMPLE, brute, bruteTimes, greedyStops, restDemo, ruleStops, valueOf, type Trail } from './reststops';
import { garden, gardenBrute, nonAdjacentDp, nonAdjacentGreedy, pairingRange, pairSum, stonks, stonksBrute, stonksNoRegret, ticketsAllOnTop, ticketsBrute, ticketsGreedy } from './models';
import { GARDEN, REGRET_DAYS, forwardTrap, gardenFigure, overview, regretFigure, stepIndex } from './figures';

const randomTrail = (rnd: () => number): Trail => restDemo.random(rnd);

describe('rest stops demo', () => {
	it('satisfies the engine contract', () => {
		checkDemoContract(expect, restDemo, { minSteps: 6, maxSteps: 80 });
	});

	it('the code panel is the solution core', () => {
		const lines = REST_CODE.split('\n');
		expect(lines[0].startsWith('vector<bool> best(n, false);')).toBe(true);
		expect(lines.at(-1)).toBe("cout << total << '\\n';");
		expect(REST_CODE).toContain('long long rest = (x[i] - last) * (rF - rB);');
	});

	it('ends with the brute-force optimum on random trails', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 300; k++) {
			const t = randomTrail(rnd);
			const steps = stepsOf(restDemo, t, 'en');
			expect(steps.at(-1)!.msg).toBe('done');
			expect(steps.at(-1)!.vars!.total).toBe(brute(t));
			expect(steps.length).toBe(2 + t.x.length + greedyStops(t).filter(Boolean).length);
		}
	});
});

describe('the greedy against two referees', () => {
	it('greedy = subset search = search over integer rest times', () => {
		const rnd = seeded(9);
		for (let k = 0; k < 400; k++) {
			const t = randomTrail(rnd);
			const g = valueOf(t, greedyStops(t)).total;
			expect(g).toBe(brute(t));
			expect(g).toBe(bruteTimes(t));
		}
	});

	it('the numbers of the page', () => {
		expect(valueOf(SAMPLE, greedyStops(SAMPLE)).total).toBe(15);
		expect(bruteTimes(SAMPLE)).toBe(15);
		expect(valueOf(SAMPLE, ruleStops(SAMPLE, 'tastiest')).total).toBe(14);
		// worked example: L 12, rF 3, rB 1; stops 2:3 3:5 5:2 6:4 8:1 10:2
		expect(greedyStops(EXAMPLE)).toEqual([false, true, false, true, false, true]);
		const v = valueOf(EXAMPLE, greedyStops(EXAMPLE));
		expect(v.rest).toEqual([0, 6, 0, 6, 0, 8]);
		expect(v.total).toBe(70);
		expect(bruteTimes(EXAMPLE)).toBe(70);
		const o = overview('en');
		expect(o.totals).toEqual({ tastiest: 30, every: 50, greedy: 70, brute: 70 });
		const f = forwardTrap('en');
		expect([f.every, f.greedy]).toEqual([11, 14]);
		// Check Yourself 1 and Guided Exercise 5
		const cy1: Trail = { L: 9, rF: 4, rB: 2, x: [1, 4, 7], c: [4, 6, 3] };
		expect(greedyStops(cy1)).toEqual([false, true, true]);
		expect(valueOf(cy1, greedyStops(cy1)).total).toBe(66);
		expect(brute(cy1)).toBe(66);
		const ge5: Trail = { L: 10, rF: 2, rB: 1, x: [2, 4, 6, 8], c: [4, 3, 2, 1] };
		expect(greedyStops(ge5)).toEqual([true, true, true, true]);
		expect(valueOf(ge5, greedyStops(ge5)).total).toBe(20);
		// mistake 3 (rest from the trail start) on the sample: 7 * 2 + 8 * 1
		expect(7 * 1 * 2 + 8 * 1 * 1).toBe(22);
		// Check Yourself 2: ahead starting at c[n-1] never uses the last stop
		expect(valueOf(SAMPLE, [true, false]).total).toBe(14);
		// Check Yourself 3: non-positive tastiness is never used and the greedy stays optimal
		const neg: Trail = { L: 10, rF: 3, rB: 1, x: [2, 5, 8], c: [0, 3, -2] };
		expect(greedyStops(neg)).toEqual([false, true, false]);
		expect(valueOf(neg, greedyStops(neg)).total).toBe(brute(neg));
		// brute force sizes quoted in How Far It Scales
		expect(2 ** 20).toBe(1048576);
	});

	it('visualizer steps on the worked example', () => {
		const ix = stepIndex();
		expect(ix.total).toBe(11);
		const steps = stepsOf(restDemo, EXAMPLE, 'en');
		expect(steps[ix.firstSkip].args).toMatchObject({ x: 8, c: 1, a: 2 });
		expect(steps[ix.lastScan].msg).toBe('skip');
		expect(steps[ix.lastScan].args).toMatchObject({ x: 2, c: 3, a: 5 });
		expect(steps[ix.rest1].args).toMatchObject({ x: 3, s: 6, g: 30 });
		expect(steps.filter((s) => s.msg === 'rest').map((s) => s.args!.g)).toEqual([30, 24, 16]);
	});
});

describe('Going Deeper examples', () => {
	it('discount tickets: heap greedy = brute force; all-on-top is wrong', () => {
		expect(ticketsGreedy([2, 13, 8], 3)).toEqual({ total: 9, halved: [13, 8, 6] });
		expect(ticketsGreedy([16, 9], 3).total).toBe(8);
		expect(ticketsAllOnTop([16, 9], 3)).toBe(11);
		expect(ticketsGreedy([7, 7, 7], 2).total).toBe(13);
		expect(ticketsAllOnTop([7, 7, 7], 2)).toBe(15);
		expect(ticketsGreedy(Array(10).fill(1e9), 1).total).toBe(9.5e9);
		const rnd = seeded(21);
		for (let k = 0; k < 400; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 4) }, () => randInt(rnd, 1, 40));
			const m = randInt(rnd, 1, 7);
			expect(ticketsGreedy(a, m).total).toBe(ticketsBrute(a, m));
		}
	});

	it('grand garden: sum of rises = BFS; the construction uses exactly that many ranges and reaches h', () => {
		expect(gardenFigure('en').answer).toBe(5);
		expect(garden(GARDEN).rises).toEqual([3, 0, 1, 1, 0]);
		expect(garden([1, 2, 2, 1]).answer).toBe(2);
		expect(garden([4, 23, 75, 0, 23, 96, 50, 100]).answer).toBe(221);
		const rnd = seeded(33);
		for (let k = 0; k < 300; k++) {
			const h = Array.from({ length: randInt(rnd, 1, 5) }, () => randInt(rnd, 0, 3));
			const g = garden(h);
			expect(g.answer).toBe(gardenBrute(h));
			expect(g.ranges.length).toBe(g.answer);
			const got = h.map(() => 0);
			for (const [l, r] of g.ranges) for (let i = l; i <= r; i++) got[i - 1]++;
			expect(got).toEqual(h);
		}
	});

	it('stonks: regret greedy = DP; no-regret greedy fails on 1 2 3', () => {
		expect(stonks([2, 5, 4, 3, 7, 1, 8, 6]).profit).toBe(16);
		expect(stonks(REGRET_DAYS).profit).toBe(2);
		expect(stonksNoRegret(REGRET_DAYS)).toBe(1);
		expect(stonks(REGRET_DAYS).days.map((d) => d.heap)).toEqual([[1], [2, 2], [2, 3, 3]]);
		expect(regretFigure('en').profit).toBe(2);
		expect(stonks([1, 2, 3, 3]).profit).toBe(3);
		const cy6 = stonks([3, 1, 4, 1, 5]);
		expect(cy6.profit).toBe(7);
		expect(cy6.days.map((d) => d.heap)).toEqual([[3], [1, 3], [3, 4, 4], [1, 3, 4, 4], [3, 4, 4, 5, 5]]);
		expect(stonksBrute([3, 1, 4, 1, 5])).toBe(7);
		const rnd = seeded(44);
		for (let k = 0; k < 400; k++) {
			const p = Array.from({ length: randInt(rnd, 1, 8) }, () => randInt(rnd, 1, 6));
			expect(stonks(p).profit).toBe(stonksBrute(p));
		}
	});

	it('rearrangement: same order is the maximum, opposite order the minimum', () => {
		expect(pairingRange([1, 3, 5], [2, 4, 6])).toEqual({ max: 44, min: 28 });
		expect(pairSum([1, 3, 5], [2, 4, 6])).toBe(44);
		expect(pairSum([1, 3, 5], [6, 4, 2])).toBe(28);
		const rnd = seeded(55);
		for (let k = 0; k < 200; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 5) }, () => randInt(rnd, -5, 9)).sort((u, v) => u - v);
			const b = Array.from({ length: a.length }, () => randInt(rnd, -5, 9)).sort((u, v) => u - v);
			const r = pairingRange(a, b);
			expect(pairSum(a, b)).toBe(r.max);
			expect(pairSum(a, [...b].reverse())).toBe(r.min);
		}
	});

	it('non-adjacent picks: largest-first fails, DP is right', () => {
		expect(nonAdjacentGreedy([3, 4, 3])).toBe(4);
		expect(nonAdjacentDp([3, 4, 3])).toBe(6);
	});
});

describe('variant chooser', () => {
	it('every leaf is a topic page', async () => {
		const { existsSync } = await import('node:fs');
		const { leafTopics } = await import('../../visual/decision-tree/types');
		const { chooser } = await import('./figures');
		const ids = leafTopics(chooser.root);
		expect(ids.length).toBeGreaterThan(5);
		for (const id of ids) expect(existsSync(`src/content/docs/topics/${id}.mdx`), id).toBe(true);
	});
});
