import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { bruteDominance, CDQ_EXAMPLE, CDQ_LINES, cdqAnswers, cdqDemo, itemsOf, type Triple } from './cdq';
import { memory, scale, scaleRows, workedSteps } from './figures';

describe('CDQ demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, cdqDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, cdqDemo, [
			{ points: '', queries: '1,1,1' },
			{ points: '1,1,0', queries: '1,1,1' },
			{ points: '1,1,1', queries: '' },
			{ points: '1,1,1 1,1,1 1,1,1 1,1,1 1,1,1 1,1,1 1,1,1', queries: '1,1,1' },
			{ points: '1,1,1', queries: '1,1,1 1,1,1 1,1,1 1,1,1' },
			{ points: '12,1,1', queries: '1,1,1' },
		]);
	});
	test('every code line is found', () => {
		for (const [k, v] of Object.entries(CDQ_LINES)) expect(v, k).toBeGreaterThan(0);
	});
	test('answers vs brute force (with many equal keys)', () => {
		const rnd = seeded(3810);
		for (let round = 0; round < 1000; round += 1) {
			const tri = (): Triple => [randInt(rnd, 0, 3), randInt(rnd, 0, 3), randInt(rnd, 1, 3)];
			const input = { points: Array.from({ length: randInt(rnd, 1, 6) }, tri), queries: Array.from({ length: randInt(rnd, 1, 3) }, tri) };
			expect(cdqAnswers(input).ans).toEqual(bruteDominance(input));
			const steps = collect(cdqDemo.run(input, 'en'));
			expect(steps.length).toBeLessThanOrEqual(80);
			const last = steps[steps.length - 1];
			expect(last.msg).toBe('done');
		}
	});
	test('worked example numbers', () => {
		expect(itemsOf(CDQ_EXAMPLE).map((x) => x.name).join(' ')).toBe('A q0 B C q1 D E q2');
		const { ans, parts } = cdqAnswers(CDQ_EXAMPLE);
		expect(ans).toEqual([1, 2, 4]);
		expect(parts).toEqual([
			{ l: 0, r: 2, id: 0, got: 1 },
			{ l: 6, r: 8, id: 2, got: 1 },
			{ l: 4, r: 8, id: 2, got: 0 },
			{ l: 0, r: 8, id: 1, got: 2 },
			{ l: 0, r: 8, id: 2, got: 3 },
		]);
		const w = workedSteps();
		const s = collect(cdqDemo.run(CDQ_EXAMPLE, 'en'));
		expect(w.count).toBe(s.length);
		expect(s[w.firstAnswer].args?.s).toBe(1);
		expect(s[w.zeroAnswer].msg).toBe('answer.zero');
		expect(s[w.topQ1].args?.fresh).toBe('A');
		expect(s[w.topQ2].args?.fresh).toBe('—');
		expect(s[w.topQ1].args?.s).toBe(2);
		expect(s[w.topQ2].args?.s).toBe(3);
		expect(s[w.topQ2].args?.total).toBe(4);
		expect(s[w.topHalves].args?.left).toBe('B C A q0');
		expect(s[w.topHalves].args?.right).toBe('E q1 q2 D');
	});
	test('scale and memory numbers', () => {
		const c = scale();
		expect(c.items).toBe(500000);
		expect(c.levels).toBe(19);
		expect(Math.round(c.cdq / 1e7) / 10).toBe(3.6);
		expect(c.brute).toBe(2e10);
		const m = memory();
		expect(Math.round(m.total / 1e5) / 10).toBe(55.2);
		expect(scaleRows().map((r) => [r.bruteOk, r.cdqOk])).toEqual([
			[true, true],
			[true, true],
			[false, true],
			[false, true],
		]);
		expect(scaleRows()[3].cdq).toBe(2 * 500000 * 19 * 19);
	});
	test('guided exercise answers', () => {
		const base = CDQ_EXAMPLE;
		const withD = { ...base, points: base.points.map((p, i) => (i === 3 ? ([6, 4, 2] as Triple) : p)) };
		const r1 = cdqAnswers(withD);
		expect(r1.ans).toEqual([1, 2, 5]);
		expect(r1.parts.find((x) => x.l === 4 && x.r === 8 && x.id === 2)?.got).toBe(1);
		const withF = { ...base, points: [...base.points, [2, 4, 3] as Triple] };
		expect(cdqAnswers(withF).ans).toEqual([2, 2, 5]);
		expect(itemsOf(withF).map((x) => x.name).slice(0, 3).join(' ')).toBe('A F q0');
		const q1c4 = { ...base, queries: base.queries.map((q, i) => (i === 1 ? ([5, 3, 4] as Triple) : q)) };
		const r3 = cdqAnswers(q1c4);
		expect(r3.ans).toEqual([1, 3, 4]);
		expect(r3.parts.find((x) => x.l === 0 && x.r === 8 && x.id === 1)?.got).toBe(3);
	});
});
