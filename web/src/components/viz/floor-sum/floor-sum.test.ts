import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/math/floor-sum.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { counterDemo, overviewDemo, workedNumbers, workedSteps } from './figures';
import { EXAMPLE, FLOOR_SUM_CODE, brute, floorSumDemo, messages, trace } from './floor-sum';

describe('floor sum demo', () => {
	it('code panel is floor_sum_unsigned from the template', () => {
		expect(FLOOR_SUM_CODE.startsWith('ull floor_sum_unsigned(')).toBe(true);
		expect(template).toContain('swap(m, a);');
	});
	it('contract', () => {
		checkDemoContract(expect, floorSumDemo, { minSteps: 6 });
		checkDemoContract(expect, overviewDemo, { minSteps: 1, randomRuns: 1 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () => checkErrors(expect, floorSumDemo, [{ q: '1 2 3' }, { q: '0 5 1 1' }, { q: '6 0 1 1' }, { q: 'a b c d' }, { q: '12 1 40 40' }]));
	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(floorSumDemo.run(EXAMPLE, 'en')), messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});
	it('the loop equals the column sum on every small input', () => {
		for (let n = 1; n <= 12; n++)
			for (let m = 1; m <= 12; m++)
				for (let a = 0; a <= 40; a++)
					for (let b = 0; b <= 40; b += 3) expect(trace({ n, m, a, b }).answer).toBe(brute({ n, m, a, b }));
		const rnd = seeded(5);
		for (let k = 0; k < 200; k++) {
			const q = floorSumDemo.random(rnd);
			const last = stepsOf(floorSumDemo, q, 'en').at(-1)!;
			expect(last.vars!.ans).toBe(brute(q));
		}
	});
});

describe('page numbers', () => {
	it('worked example f(6, 5, 4, 3)', () => {
		expect(workedSteps()).toEqual({ start: 0, swap1: 1, reduceA: 2, swap2: 3, reduceB: 5, done: 7, total: 8 });
		const w = workedNumbers();
		expect(w.heights).toEqual([0, 1, 2, 3, 3, 4]);
		expect(w.answer).toBe(13);
		expect(w.brute).toBe(13);
		expect(w.instances).toEqual([
			{ n: 6, m: 5, a: 4, b: 3 },
			{ n: 5, m: 4, a: 5, b: 2 },
			{ n: 1, m: 1, a: 4, b: 3 },
		]);
		expect(w.adds).toEqual([10, 0, 3]);
		expect(w.ymax).toEqual([27, 7, 0]);
		const s = collect(floorSumDemo.run(EXAMPLE, 'en'));
		expect(s[1].args).toMatchObject({ rows: '0 + 1 + 3 + 4 + 5', sum: 13 });
		expect(s[3].args).toMatchObject({ rows: '3', sum: 3 });
	});
	it('counterexample f(2, 2, 1, 5)', () => {
		const w = workedNumbers();
		expect(w.counterTrue).toBe(5);
		expect(w.counterRows).toEqual([
			{ y: 1, from: -3, count: 5 },
			{ y: 2, from: -1, count: 3 },
			{ y: 3, from: 1, count: 1 },
		]);
		const c = collect(counterDemo.run(counterDemo.example, 'en'))[0];
		expect(c.args).toMatchObject({ right: 5, wrong: 9 });
	});
});
