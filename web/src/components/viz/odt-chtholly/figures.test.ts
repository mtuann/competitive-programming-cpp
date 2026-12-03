import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { bruteAnswers, L, odtDemo } from './model';
import { EXAMPLE, frames, resultOf, runOdt } from './figures';

describe('ODT visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, odtDemo, { minSteps: 6, maxSteps: 120 });
		checkErrors(expect, odtDemo, [
			{ a: '', ops: '1 1 1 1' },
			{ a: '1 2 100', ops: '1 1 1 1' },
			{ a: '1 2 0', ops: '1 1 1 1' },
			{ a: '1 2 3 4 5 6 7 8 9 1 2 3 4', ops: '1 1 1 1' },
			{ a: '1 2 3', ops: '' },
			{ a: '1 2 3', ops: '5 1 1 1' },
			{ a: '1 2 3', ops: '1 2 1 1' },
			{ a: '1 2 3', ops: '1 1 4 1' },
			{ a: '1 2 3', ops: '3 1 2 3' },
			{ a: '1 2 3', ops: '4 1 2 3' },
			{ a: '1 2 3', ops: '1 1 2 3 4' },
			{ a: '1 2 3', ops: '1 1 1 100' },
			{ a: '1 2 3', ops: Array(11).fill('1 1 1 1').join('; ') },
		]);
		expect(missingMessages(runOdt(), odtDemo.messages)).toEqual([]);
	});

	it('code panel lines exist', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('answers agree with a brute force; the intervals always partition [1, n]', () => {
		const rnd = seeded(5);
		for (let round = 0; round < 500; round += 1) {
			const input = odtDemo.random(rnd);
			expect(resultOf(input).answers, JSON.stringify(input)).toEqual(bruteAnswers(input));
			for (const s of runOdt(input)) {
				let next = 0;
				for (const b of s.state.brackets) {
					expect(b.from).toBe(next);
					next = b.to + 1;
				}
				expect(next).toBe(input.a.length);
			}
		}
	});

	it('the numbers printed on the page', () => {
		const f = frames();
		const st = runOdt();
		const res = resultOf();
		expect(res.answers).toEqual([2, 1, 0, 3]);
		expect(res.answers).toEqual(bruteAnswers(EXAMPLE));
		expect(res.counts).toEqual([9, 9, 10, 10, 4, 5, 6, 7, 6, 7]);
		expect(res.touched).toEqual([2, 7, 3, 2, 7, 3, 2, 3, 2, 5]);
		expect(st[f.build].args).toMatchObject({ S: 10 });
		expect(st[f.assign1].args).toMatchObject({ k: 2, l: 6, r: 7, x: 9, S: 9 });
		expect(st[f.add1].args).toMatchObject({ x: 8, k: 7, S: 9 });
		expect(st[f.split1].args).toMatchObject({ p: 7, l: 6, r: 7, v: 17, p1: 6 });
		expect(st[f.pow1].args).toMatchObject({ k: 3, ans: 2 });
		expect(st[f.assign2].args).toMatchObject({ k: 7, S: 4 });
		expect(f.split1).toBeGreaterThan(f.add1);
		expect(f.count).toBe(52);
	});
});
