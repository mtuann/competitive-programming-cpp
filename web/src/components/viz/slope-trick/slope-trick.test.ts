import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteValues, EXAMPLE, LN, messages, parseOps, runOps, slopeDemo, type Op } from './slope-trick';
import { counterDemo, overviewDemo, OVERVIEW, scaleNumbers, slopesOf, twoValleys, workedNumbers, workedSteps } from './figures';

const xs = Array.from({ length: 31 }, (_, i) => i - 15);

describe('model', () => {
	it('matches an explicit table of f on random operation lists', () => {
		const rnd = seeded(7);
		for (let it = 0; it < 400; it++) {
			const ops = slopeDemo.random(rnd);
			const s = runOps(ops);
			const brute = bruteValues(ops, xs);
			const finite = brute.filter((v) => Number.isFinite(v));
			expect(s.minF).toBe(Math.min(...finite));
			// reachable values agree exactly (outside a start point's reach the seed walls stand in for +inf)
			xs.forEach((x, i) => {
				if (Number.isFinite(brute[i])) expect(s.valueAt(x)).toBe(brute[i]);
			});
		}
	});
	it('parses and rejects inputs', () => {
		expect(parseOps('start 0; widen 1; ax 3').ok).toBe(true);
		expect(parseOps('widen 1; start 0').ok).toBe(false);
		expect(parseOps('shift 2 1').ok).toBe(false);
		expect(parseOps('xa 10').ok).toBe(false);
		expect(parseOps('foo 1').ok).toBe(false);
		expect(parseOps('').ok).toBe(false);
	});
});

describe('visualizer', () => {
	it('satisfies the demo contract', () => {
		checkDemoContract(expect, slopeDemo, { minSteps: 3, maxSteps: 80 });
		checkDemoContract(expect, overviewDemo, { minSteps: 1, maxSteps: 1 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, maxSteps: 1 });
	});
	it('every emitted message exists and the code lines are found', () => {
		const S = collect(slopeDemo.run(EXAMPLE, 'en'));
		expect(missingMessages(S, messages)).toEqual([]);
		for (const v of Object.values(LN)) expect(v).toBeGreaterThan(0);
	});
});

describe('numbers printed on the page', () => {
	it('worked example: Snuketoon sample 1', () => {
		const n = workedNumbers();
		expect(n.answer).toBe(7);
		// after: start, widen 1, ax 3, widen 2, xa 0, widen 1, ax 6
		expect(n.mins).toEqual([0, 0, 2, 2, 2, 2, 7]);
		expect(n.argmin).toEqual([1, 4]);
		const w = workedSteps();
		expect(w.total).toBe(12);
		expect([w.seed, w.widen1, w.cut1, w.move1, w.widen2, w.xaFlat, w.xaMove, w.cut3, w.done]).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 11]);
		const s = collect(slopeDemo.run(EXAMPLE, 'en'));
		expect(s[w.seed].args?.copies).toBe(4);
		expect(s[w.cut1].args?.rise).toBe(2);
		expect(s[w.cut3].args?.rise).toBe(5);
		// the bottom after each move
		const after = (k: number) => runOps(EXAMPLE, k);
		expect(after(3).argmin()).toEqual([1, 1]);
		expect(after(4).argmin()).toEqual([-1, 3]);
		expect(after(5).argmin()).toEqual([-1, 0]);
		expect(after(6).argmin()).toEqual([-2, 1]);
		expect(after(3).left()).toEqual([1, -1, -1, -1, -1]);
		expect(after(3).right()).toEqual([1, 1, 1, 3]);
	});
	it('overview: the template demo', () => {
		const s = runOps(OVERVIEW);
		expect(s.minF).toBe(3);
		expect(s.left()).toEqual([-1, -1]);
		expect(s.right()).toEqual([5, 6, 6]);
		expect(s.argmin()).toEqual([-1, 5]);
		expect(s.valueAt(-3)).toBe(7);
		expect(s.valueAt(8)).toBe(3 + 1 * 3 + 2 * 2 + 3 * 1 - 3); // slopes +1, +3 after 5, 6, 6
	});
	it('guided exercise answers', () => {
		const run = (raw: string) => {
			const r = parseOps(raw);
			if (!r.ok) throw new Error(r.error);
			const s = runOps(r.value);
			return [s.minF, ...s.argmin()];
		};
		expect(run('abs 4; abs 1')).toEqual([3, 1, 4]);
		expect(run('abs 2; abs 5; abs 9')).toEqual([7, 5, 5]);
		expect(run('abs 3; widen 2; xa 1')).toEqual([0, 1, 1]);
		expect(run('start 0; pmin; abs 4')).toEqual([0, 4, 4]);
		expect(run('start 0; widen 1; ax 1; widen 5; xa 1; widen 2; ax -1')[0]).toBe(0);
		const r = parseOps('start 0; widen 1; ax 1; widen 5; xa 1; widen 2; ax -1');
		if (r.ok) expect(collect(slopeDemo.run(r.value, 'en')).length).toBe(12);
	});
	it('counterexample slopes', () => {
		const xs2 = Array.from({ length: 12 }, (_, i) => i - 4);
		expect(slopesOf(twoValleys, xs2)).toEqual([-2, -2, -2, -2, 2, 2, 2, -2, -2, -2, 2]);
		expect(twoValleys(3)).toBe(6);
	});
	it('how far it scales', () => {
		const n = scaleNumbers();
		expect(n.bruteCells).toBeCloseTo(2e18, -16);
		expect(n.breakpoints).toBe(600020);
		expect(n.memoryMB).toBeCloseTo(4.8, 1);
		expect(n.maxAnswer).toBe(4e14);
		expect(n.heapOps).toBe(7677841);
	});
});

export type { Op };
