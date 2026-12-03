import { describe, expect, it } from 'vitest';
import { caption, counterexample, overview, prefixFigure, stepIndex, steps } from './figures';
import { buildBasis, CODE, EXAMPLE, greedyMax, kth, messages, parseValues, prefixMax, reduced, SAMPLE, span, takeAll, waysTo, xorBasisSteps } from './xorbasis';
import { collect } from '../kit/types';
import template from '../../../../../templates/math/xor-basis.cpp?raw';

describe('xor basis model', () => {
	it('worked example numbers', () => {
		const { basis, independent } = buildBasis(EXAMPLE, 4);
		expect(basis).toEqual([0, 2, 6, 8]);
		expect(independent).toEqual([true, true, true, false]);
		expect(greedyMax(basis)).toBe(14);
		expect(takeAll(basis)).toBe(12);
		expect(span(EXAMPLE)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
		expect(kth(basis, 3)).toBe(6);
		expect(reduced(basis)).toEqual([2, 4, 8]);
		expect(waysTo(EXAMPLE, 12)).toBe(2);
		expect(waysTo(EXAMPLE, 14)).toBe(2);
		expect(waysTo(EXAMPLE, 5)).toBe(0);
		expect(greedyMax(buildBasis(SAMPLE, 4).basis)).toBe(7);
		expect(14 ^ 2).toBe(12);
		expect(2 ^ 12).toBe(14); // the second subset for 14
		expect(2 ** 20).toBe(1048576);
		expect(61 * 20).toBe(1220);
		expect(61 * 60).toBe(3660);
		expect(61 * 1e5).toBe(6.1e6);
		expect(Number(2n ** 60n) / 1e18).toBeCloseTo(1.15, 2);
		// guided exercise and check-yourself numbers
		expect(greedyMax(buildBasis([8, 9, 5], 4).basis)).toBe(13);
		expect(buildBasis([8, 9, 5], 4).basis).toEqual([1, 0, 5, 8]);
		expect(buildBasis([7, 6, 5, 4], 4).basis).toEqual([1, 2, 7, 0]);
		expect(greedyMax(buildBasis([7, 6, 5, 4], 4).basis)).toBe(7);
		expect(waysTo([5, 5, 5], 5)).toBe(4);
		expect(waysTo([6, 5, 3], 0)).toBe(2);
		expect(prefixMax([3, 1, 2], 2, 2, 3, false)).toBe(1);
		expect(prefixMax([3, 1, 2], 2, 2, 3, true)).toBe(3);
	});
	it('greedy max, kth and the prefix basis agree with enumeration', () => {
		let seed = 7;
		const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) % 256;
		for (let it = 0; it < 500; it++) {
			const vals = Array.from({ length: 1 + (it % 7) }, rnd);
			const { basis } = buildBasis(vals, 8);
			const s = span(vals);
			expect(greedyMax(basis)).toBe(s[s.length - 1]);
			s.forEach((v, k) => expect(kth(basis, k)).toBe(v));
			for (let r = 1; r <= vals.length; r++)
				for (let l = 1; l <= r; l++) {
					const t = span(vals.slice(l - 1, r));
					expect(prefixMax(vals, 8, l, r)).toBe(t[t.length - 1]);
				}
		}
	});
	it('prefix basis on the example', () => {
		expect([1, 2, 3, 4].map((l) => prefixMax(EXAMPLE, 4, l, 4))).toEqual([14, 14, 14, 12]);
		expect(prefixMax(EXAMPLE, 4, 3, 4, false)).toBe(6);
	});
	it('code panel lines come from the template', () => {
		expect(template).toContain(CODE.split('\n')[0].trim());
		const S = collect(xorBasisSteps(EXAMPLE));
		for (const s of S) {
			expect(s.line).toBeGreaterThan(0);
			expect(messages.en[s.msg]).toBeDefined();
			expect(messages.vi[s.msg]).toBeDefined();
		}
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		expect(S.length).toBeGreaterThanOrEqual(8);
		expect(S.length).toBeLessThanOrEqual(80);
	});
	it('visualizer input and step count limits', () => {
		expect(parseValues('8 2 14 12')).toEqual(EXAMPLE);
		expect(parseValues('256')).toBeNull();
		expect(parseValues('1 2 3 4 5 6 7')).toBeNull();
		expect(parseValues('0')).toEqual([0]);
		expect(collect(xorBasisSteps([255, 254, 253, 252, 251, 250])).length).toBeLessThanOrEqual(80);
		expect(collect(xorBasisSteps([0, 3])).map((s) => s.msg)).toContain('zero');
	});
});

describe('xor basis page figures', () => {
	it('step figures', () => {
		const S = steps();
		expect(S.map((s) => s.msg)).toEqual(['start', 'read', 'store', 'read', 'store', 'read', 'xor', 'store', 'read', 'xor', 'xor', 'xor', 'dep', 'maxStart', 'take', 'take', 'skip', 'ret']);
		const F = stepIndex(S);
		expect(caption(S, F.store8, 'en')).toContain('store x = 8 there');
		expect(caption(S, F.xor14, 'en')).toContain('x ^= 8 gives 6');
		expect(caption(S, F.store6, 'en')).toContain('store x = 6 there');
		expect(caption(S, F.dep12, 'en')).toContain('12 = 2 ^ 14 is already a XOR of earlier inputs');
		expect(caption(S, F.take6, 'en')).toContain('ans ^ basis[2] = 14 > 8');
		expect(caption(S, F.skip2, 'en')).toContain('ans ^ basis[1] = 12 < 14');
		expect(caption(S, F.end, 'en')).toContain('Answer 14 = 1110');
		expect(caption(S, F.end, 'en')).toContain('2^3 = 8 values');
		expect(caption(S, F.end, 'en')).toContain('2^1 = 2 subsets');
		for (const k of Object.values(F)) expect(caption(S, k, 'vi')).not.toMatch(/\{\w+\}/);
	});
	it('static figures', () => {
		expect(overview('en').caption).toContain('8, 6, 2');
		expect(overview('en').caption).toContain('maximum 14');
		expect(counterexample('en').caption).toContain('8 ^ 6 ^ 2 = 12');
		expect(prefixFigure('en', true).caption).toContain('positions 4, 1, 3');
		expect(prefixFigure('en', true).caption).toContain('give 14');
		expect(prefixFigure('en', false).caption).toContain('positions 1, 3, 2');
		expect(prefixFigure('en', false).caption).toContain('answer is 6, not 14');
	});
});
