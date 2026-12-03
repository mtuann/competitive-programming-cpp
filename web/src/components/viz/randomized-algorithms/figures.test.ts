import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/advanced/random-sample-verify.cpp?raw';
import { collect } from '../kit/types';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { EXAMPLE, HL_CODE, findLinesDemo, hitFraction, maxLine, needOf, trace, trialsFor } from './findlines';
import { numbers, overviewDemo, stepIndex, trialTable } from './figures';

describe('find lines demo', () => {
	it('code panel is heavy_line of the template', () => {
		expect(HL_CODE.startsWith('bool heavy_line(')).toBe(true);
		expect(template).toContain(HL_CODE.split('\n')[1]);
	});
	it('contract', () => checkDemoContract(expect, findLinesDemo));
	it('one-sided: "possible" always backed by a real line; matches brute force when the budget is large', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 300; k++) {
			const x = findLinesDemo.random(rnd);
			const r = trace(x);
			const truth = maxLine(x.pts) >= needOf(x.pts.length, x.p);
			if (r.found) expect(truth).toBe(true);
			if (!truth) expect(r.found).toBe(false);
			const last = stepsOf(findLinesDemo, x, 'en').at(-1)!;
			expect(last.vars!.result).toBe(String(r.found));
		}
	});
	it('pairs are uniform with i != j', () => {
		const counts = new Map<string, number>();
		const n = EXAMPLE.pts.length;
		for (let s = 0; s < 4000; s++) {
			const r = trace({ ...EXAMPLE, p: 100, seed: s });   // need = 8: every trial misses, all T pairs recorded
			for (const { i, j } of r.trials) {
				expect(i).not.toBe(j);
				counts.set(`${i},${j}`, (counts.get(`${i},${j}`) ?? 0) + 1);
			}
		}
		expect(counts.size).toBe(n * (n - 1));
	});
});

describe('numbers printed on the page', () => {
	it('worked example', () => {
		expect(needOf(8, 50)).toBe(4);
		expect(maxLine(EXAMPLE.pts)).toBe(4);
		expect(hitFraction(EXAMPLE.pts, 4)).toEqual([12, 56]);
		expect(hitFraction(EXAMPLE.pts, 3)).toEqual([12, 56]);   // no other three points are collinear
		const r = trace(EXAMPLE);
		expect(r.T).toBe(29);
		expect(r.trials.map((t) => [t.i, t.j, t.on])).toEqual([
			[0, 1, 2],
			[7, 4, 2],
			[4, 2, 4],
		]);
		const ix = stepIndex();
		expect(ix).toEqual({ init: 0, pick1: 1, miss1: 2, hit: 6, total: 7 });
		expect(collect(overviewDemo.run(null, 'en')).length).toBe(1);
		// Guided Exercise checks
		expect([0, 1, 2].map((seed) => trace({ ...EXAMPLE, seed }).trials.length)).toEqual([1, 4, 2]);
		const p60 = trace({ ...EXAMPLE, p: 60 });
		expect([p60.need, p60.T, p60.found, p60.trials.length]).toEqual([5, 16, false, 16]);
		expect(trace({ ...EXAMPLE, p: 20 }).need).toBe(2);
		const moved = EXAMPLE.pts.map((q, k) => (k === 1 ? ([-2, -2] as [number, number]) : q));
		expect(hitFraction(moved, 4)).toEqual([20, 56]);
		expect(trace({ ...EXAMPLE, pts: moved }).T).toBe(29);
	});
	it('trial table', () => {
		const t = trialTable('en');
		expect(t.budget).toBe(29);
		expect(t.state.cells[0].slice(0, 3)).toEqual(['0.214', '0.168', '0.132']);
		expect(t.state.cells[1].slice(0, 3)).toEqual(['0.786', '0.617', '0.485']);
		expect(t.missAll).toBeCloseTo(9.18e-4, 5);
		expect(t.state.cells[1][6]).toBe('0.0009');
		expect(t.state.colHeaders!.at(-1)).toBe('T = 29');
		expect(t.expected).toBeCloseTo(14 / 3, 12);
	});
	it('Finding Lines limits and amplification', () => {
		const x = numbers();
		expect(x.qSmall).toBeCloseTo(6 / 210, 15);
		expect(x.qBig).toBeCloseTo(0.04, 4);
		expect(x.tSmall).toBe(954);
		expect(x.tBig).toBe(677);
		expect(x.workBig).toBe(67_700_000);
		expect(x.amplify).toBe(1 / 1024);
		expect(trialsFor(1, 1e-12)).toBe(1);
	});
});
