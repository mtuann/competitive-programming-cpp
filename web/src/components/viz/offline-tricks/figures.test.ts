import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { bruteDistinct, LINES, parseQueries, sweepAnswers, sweepDemo, SWEEP_EXAMPLE } from './sweep';
import { firstOccurrenceCounterexample, thresholdExample, lookupMemory, scaleRows, solutionMemory, workedSteps } from './figures';

describe('sweep demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, sweepDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, sweepDemo, [
			{ a: '', qs: '1-1' },
			{ a: '1 2 3', qs: '2-4' },
			{ a: '1 2 3', qs: '3-2' },
			{ a: '1 2 3', qs: '' },
			{ a: '1 2 3 4 5 6 7 8 9 10 11 12 13', qs: '1-2' },
		]);
	});
	test('every code line is found', () => {
		for (const [k, v] of Object.entries(LINES)) expect(v, k).toBeGreaterThan(0);
	});
	test('answers vs brute force', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 500; round += 1) {
			const n = randInt(rnd, 1, 12);
			const a = Array.from({ length: n }, () => randInt(rnd, 1, 4));
			const qs: [number, number][] = Array.from({ length: randInt(rnd, 1, 6) }, () => {
				const l = randInt(rnd, 1, n);
				return [l, randInt(rnd, l, n)];
			});
			const { ans } = sweepAnswers({ a, qs });
			expect(ans).toEqual(qs.map(([l, r]) => bruteDistinct(a, l, r)));
			const steps = collect(sweepDemo.run({ a, qs }, 'en'));
			expect(steps.length).toBeLessThan(80);
		}
	});
	test('query parser', () => {
		expect(parseQueries('2-5 1,3; 4:8', 8)).toEqual([[2, 5], [1, 3], [4, 8]]);
		expect(parseQueries('0-2', 8)).toBeNull();
	});
});

describe('page numbers', () => {
	test('worked example', () => {
		expect(SWEEP_EXAMPLE.a).toEqual([1, 2, 1, 3, 2, 2, 4, 1]);
		const { ans, order } = sweepAnswers(SWEEP_EXAMPLE);
		expect(ans).toEqual([3, 2, 4, 3]);
		expect(order).toEqual([1, 0, 3, 2]);
		const w = workedSteps();
		const steps = collect(sweepDemo.run(SWEEP_EXAMPLE, 'en'));
		expect(w.count).toBe(18);
		expect(steps[w.remove3].vars).toMatchObject({ i: 3, 'last[a[i]]': 1 });
		expect(steps[w.answerQ1].args).toMatchObject({ j: 1, l: 1, r: 3, s: 2 });
		expect(steps[w.answerQ0].args).toMatchObject({ j: 0, l: 2, r: 5, s: 3 });
		expect(steps[w.remove6].vars).toMatchObject({ i: 6, 'last[a[i]]': 5 });
		expect(steps[w.answerQ3].args).toMatchObject({ j: 3, l: 3, r: 6, s: 3 });
		expect(steps[w.answerQ2].args).toMatchObject({ j: 2, l: 4, r: 8, s: 4 });
		// marks after i = 5: last occurrences of 1, 3, 2 at positions 3, 4, 5
		const at5 = steps[w.answerQ0].state.rows[1].values;
		expect(at5).toEqual([0, 0, 1, 1, 1, 0, 0, 0]);
		const atEnd = steps[w.done].state.rows[1].values;
		expect(atEnd).toEqual([0, 0, 0, 1, 0, 1, 1, 1]); // 3@4, 2@6, 4@7, 1@8
		// threshold demo of the template: a = 5 1 4 2 3, (x, l, r) = (3,1,5) (1,2,4) (5,1,2) (0,1,5) -> 3 1 2 0
		const a = [5, 1, 4, 2, 3];
		const tq: [number, number, number][] = [[3, 1, 5], [1, 2, 4], [5, 1, 2], [0, 1, 5]];
		expect(tq.map(([x, l, r]) => a.slice(l - 1, r).filter((v) => v <= x).length)).toEqual([3, 1, 2, 0]);
		// strict "< 3" instead of "<= 3" on [1, 5]: 2
		expect(a.filter((v) => v < 3).length).toBe(2);
	});
	test('memory', () => {
		const m = lookupMemory();
		expect(m.vector).toBe(1600000);
		expect(m.map).toBe(9600000);
		expect(m.umap).toBe(9208488);
		expect(m.umapReserve).toBe(9686856);
		expect(m.perValue.vector).toBe(8);
		expect(m.perValue.map).toBe(48);
		expect(Math.round(m.perValue.umap)).toBe(46);
		const s = solutionMemory();
		expect(s.total).toBe(6400008);
	});
	test('variants and counterexample', () => {
		expect(thresholdExample()).toEqual({ ans: [false, true, false], order: [2, 0, 1] });
		expect(firstOccurrenceCounterexample()).toMatchObject({ first: 1, last: 2, truth: 2 });
	});
	test('scale table', () => {
		const r = scaleRows();
		expect(r.map((x) => x.brute)).toEqual([5e5, 5e7, 5e9, 2e10]);
		expect(r.map((x) => x.sweep)).toEqual([40000, 560000, 6800000, 14400000]);
		expect(r.map((x) => [x.bruteOk, x.sweepOk])).toEqual([[true, true], [true, true], [false, true], [false, true]]);
	});
});
