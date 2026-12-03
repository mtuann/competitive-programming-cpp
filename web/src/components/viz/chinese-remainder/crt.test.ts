import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { BAD, CRT_CODE, EXAMPLE, crtBrute, crtSteps, crtSystem, merge, messages, type Eq } from './crt';
import { countInRange, mixedRadix, badSteps, calcRows, counterexample, exampleSteps, kattisSample, overview, scaleNumbers, stepIndex, walk } from './figures';

describe('chinese remainder model', () => {
	it('matches the brute force on random small systems', () => {
		const rng = seeded(7);
		for (let round = 0; round < 3000; round++) {
			const k = randInt(rng, 1, 4);
			const eqs: Eq[] = Array.from({ length: k }, () => [randInt(rng, 0, 40), randInt(rng, 1, 12) * randInt(rng, 1, 3)]);
			const r = crtSystem(eqs);
			const b = crtBrute(eqs);
			expect(r.ok).toBe(b.x !== null);
			if (r.ok) expect([r.a, r.M]).toEqual([b.x, b.L]);
		}
	});
	it('worked example: 14 (mod 30), then 194 (mod 210)', () => {
		const rows = calcRows();
		expect(rows.map((m) => [m.g, m.diff, m.t, m.a, m.M])).toEqual([
			[1, 2, 2, 2, 6],
			[2, 2, 2, 14, 30],
			[1, -9, 6, 194, 210],
		]);
		expect(rows[1]).toMatchObject({ mod: 5, inv: 2, p: 2 });
		expect(rows[2]).toMatchObject({ mod: 7, inv: 4 });
		expect(194 % 6).toBe(2);
		expect(194 % 10).toBe(4);
		expect(194 % 7).toBe(5);
		expect(crtSystem([[2, 3], [3, 5], [2, 7]])).toMatchObject({ ok: true, a: 23, M: 105 });
		expect(merge(2, 3, 3, 5)).toMatchObject({ a: 8, M: 15 });
	});
	it('counterexample and the Kattis sample', () => {
		expect(counterexample()).toEqual({ g: 2, diff: 1, ok: false, seen: [1, 5, 3] });
		const s = kattisSample();
		expect(s[0].ok).toBe(false);
		expect([s[1].a, s[1].M]).toEqual([10000, 23000]);
		expect([s[2].a, s[2].M]).toEqual([489234, 2002000]);
		expect(s[2].g).toBe(2);
	});
	it('variants: mixed radix and counting', () => {
		expect(mixedRadix()).toEqual({ digits: [2, 2, 1], x: 23 });
		expect(countInRange(194, 210, 1, 1000)).toBe(4);
		let brute = 0;
		for (let x = 1; x <= 1000; x++) if (x % 210 === 194) brute++;
		expect(brute).toBe(4);
		expect(merge(0, 1, 6 * 4 % 10, 10).ok).toBe(true);
	});
	it('overview walk', () => {
		expect(walk().map((w) => w.x)).toEqual([2, 8, 14, 20, 26, 32]);
		expect(walk().map((w) => w.r)).toEqual([2, 8, 4, 0, 6, 2]);
		expect(overview('en').rows).toHaveLength(2);
	});
	it('scale numbers', () => {
		const n = scaleNumbers();
		expect(n.sqrtLL).toBe(3037000499);
		expect(String(n.LL_MAX)).toBe(n.llMaxText.replace(/ /g, ''));
		expect(n.kattisWorstEuclid).toBe(42);
		expect(n.mergeKattis).toBe(43000);
		expect(n.llWorstEuclid).toBe(90);
	});
	it('steps: messages, lines, bounds', () => {
		const steps = exampleSteps();
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(steps.length).toBe(14);
		expect(steps.every((s) => (s.line ?? 0) > 0)).toBe(true);
		const ix = stepIndex();
		expect(steps[ix.done].vars).toMatchObject({ a: 194, M: 210 });
		expect(steps[ix.merged2].vars).toMatchObject({ na: 14, nM: 30 });
		const bad = badSteps();
		expect(missingMessages(bad, messages)).toEqual([]);
		expect(bad.at(-1)!.msg).toBe('none');
		expect(bad.at(-2)!.msg).toBe('fail');
		expect(CRT_CODE).toContain('merge_congruence');
		expect(collect(crtSteps(BAD)).length).toBeLessThan(10);
		expect(EXAMPLE).toHaveLength(3);
	});
});
