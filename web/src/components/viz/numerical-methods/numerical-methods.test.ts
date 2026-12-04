import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/math/numerical-methods.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { newtonOverviewDemo, pageNumbers, workedSteps } from './figures';
import { NEWTON_CODE, NEWTON_EXAMPLE, SIMPSON_CODE, SIMPSON_EXAMPLE, newtonDemo, newtonMessages, newtonTrace, simpsonDemo, simpsonMessages, simpsonTrace, type SimpsonInput } from './numerical';

describe('numerical methods demos', () => {
	it('code panels come from the template', () => {
		expect(NEWTON_CODE.startsWith('double newton_safe(')).toBe(true);
		expect(SIMPSON_CODE.startsWith('static double adaptive_rec(')).toBe(true);
		expect(template).toContain('if (!(next > lo && next < hi)) next = (lo + hi) / 2;');
		expect(template).toContain('return left + right + delta / 15;');
	});
	it('contract', () => {
		checkDemoContract(expect, newtonDemo, { minSteps: 4 });
		checkDemoContract(expect, simpsonDemo, { minSteps: 2 });
		checkDemoContract(expect, newtonOverviewDemo, { minSteps: 1, randomRuns: 1 });
	});
	it('rejects bad input', () => {
		checkErrors(expect, newtonDemo, [{ q: '2' }, { q: 'a b' }, { q: '0.1 2' }, { q: '4 1.5' }, { q: '2 11' }]);
		checkErrors(expect, simpsonDemo, [{ fn: 'cos', k: '2' }, { fn: 'sqrt', k: '0' }, { fn: 'sqrt', k: '5' }, { fn: 'sin', k: '1.5' }]);
	});
	it('every message key exists in both languages', () => {
		expect(missingMessages(collect(newtonDemo.run(NEWTON_EXAMPLE, 'en')), newtonMessages)).toEqual([]);
		expect(missingMessages(collect(newtonDemo.run({ c: 2, hi: 1.5 }, 'en')), newtonMessages)).toEqual([]);
		expect(missingMessages(collect(simpsonDemo.run(SIMPSON_EXAMPLE, 'en')), simpsonMessages)).toEqual([]);
		expect(missingMessages(collect(simpsonDemo.run({ fn: 'sqrt', k: 3 }, 'en')), simpsonMessages)).toEqual([]);
	});
	it('Newton reaches sqrt(c) for every input in range, and the bracket always holds the root', () => {
		for (let c = 0.5; c <= 9; c += 0.5)
			for (let hi = Math.sqrt(c) + 0.1; hi <= 10; hi += 0.37) {
				const ev = newtonTrace({ c, hi });
				const last = ev.at(-1)!;
				expect(last.kind).toBe('done');
				expect(Math.abs(last.x - Math.sqrt(c))).toBeLessThan(1e-12);
				for (const e of ev) if (e.kind !== 'done') expect(e.lo <= Math.sqrt(c) && Math.sqrt(c) <= e.hi).toBe(true);
			}
	});
	it('adaptive Simpson meets eps on smooth sin and on sqrt for small eps', () => {
		for (const k of [3, 4, 6]) expect(Math.abs(simpsonTrace({ fn: 'sin', k }).total - 2)).toBeLessThanOrEqual(10 ** -k);
		for (const k of [4, 6]) expect(Math.abs(simpsonTrace({ fn: 'sqrt', k }).total - 16 / 3)).toBeLessThanOrEqual(10 ** -k);
		expect(stepsOf(simpsonDemo, { fn: 'peak', k: 4 } as SimpsonInput, 'en').length).toBeLessThan(400);
	});
});

describe('page numbers', () => {
	it('Newton on x^2 - 2 from x0 = 1 inside [0, 2]', () => {
		const p = pageNumbers();
		expect(p.newtonIterates.map((x) => x.toFixed(9))).toEqual(['1.500000000', '1.416666667', '1.414215686', '1.414213562', '1.414213562']);
		expect(p.newtonIterates[3] - Math.SQRT2).toBeCloseTo(1.6e-12, 13);
		expect(p.newtonIters).toBe(6);
		expect(workedSteps()).toMatchObject({ newton: [1, 2, 3], newtonTotal: 7 });
	});
	it('the bracket rescues a bad start: c = 2, hi = 1.5', () => {
		const p = pageNumbers();
		expect(p.fallbackFirst).toMatchObject({ kind: 'bisect', x: 0.75, next: 1.125 });
		expect((p.fallbackFirst as { tangentTo: number }).tangentTo.toFixed(4)).toBe('1.7083');
		expect(p.fallbackIters).toBe(7);
	});
	it('adaptive Simpson on sqrt over [0, 4] with eps = 1e-3', () => {
		const p = pageNumbers();
		expect(p.worked.calls).toBe(15);
		expect(p.worked.pieces).toEqual([[0, 0.03125], [0.03125, 0.0625], [0.0625, 0.125], [0.125, 0.25], [0.25, 0.5], [0.5, 1], [1, 2], [2, 4]]);
		expect(p.worked.total.toFixed(6)).toBe('5.333280');
		expect(Math.abs(p.worked.total - 16 / 3).toExponential(1)).toBe('5.3e-5');
		expect(p.worked.evals).toBe(33);
		expect(workedSteps()).toMatchObject({ simpsonSplit: 0, simpsonFirstAccept: 7, simpsonLastAccept: 14, simpsonTotal: 16 });
		const s = simpsonTrace({ fn: 'sqrt', k: 3 }).calls;
		expect(s[0].whole.toFixed(6)).toBe('5.104569');
		expect((s[0].left + s[0].right).toFixed(6)).toBe('5.252210');
		expect(Math.abs(s[0].delta).toFixed(4)).toBe('0.1476');
		expect(Math.abs(s[7].delta).toExponential(2)).toBe('1.02e-4');
		expect((15 * s[7].eps).toExponential(3)).toBe('1.172e-4');
	});
	it('the error test can be fooled', () => {
		const p = pageNumbers();
		expect(p.fooled.calls).toBe(1);
		expect(p.fooled.total.toFixed(6)).toBe('5.262053');
		expect(Math.abs(p.fooled.delta).toFixed(4)).toBe('0.1476');
		expect((16 / 3 - p.fooled.total).toFixed(4)).toBe('0.0713');
		expect(p.fooledPeak.calls).toBe(7);
		expect(Math.abs(p.fooledPeak.total - p.fooledPeak.exact).toFixed(4)).toBe('0.0132');
		expect(p.k4).toMatchObject({ evals: 61 });
	});
});
