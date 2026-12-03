import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { bruteRange, CODE, diceCounts, diceDist, EXAMPLE, messages, parseDice, SAMPLE } from './dice';
import { candySample, modExample, noReplacement, overview, scaling, stepIndex, workedNumbers, workedSteps } from './figures';

describe('dice distribution model', () => {
	it('matches the brute force on every small input', () => {
		for (let k = 2; k <= 6; k++)
			for (let n = 1; n <= 3; n++) {
				const cnt = diceCounts(k, n);
				for (let a = 0; a <= n * k; a++)
					for (let b = a; b <= n * k; b++) {
						let hit = 0;
						for (let s = a; s <= b; s++) hit += cnt[n][s];
						expect(hit / k ** n).toBeCloseTo(bruteRange(k, n, a, b), 12);
					}
			}
	});
	it('CSES sample: 7/36 = 0.194444', () => {
		const cnt = diceCounts(SAMPLE.k, SAMPLE.n);
		expect((cnt[2][9] + cnt[2][10]) / 36).toBeCloseTo(7 / 36, 15);
		expect(((cnt[2][9] + cnt[2][10]) / 36).toFixed(6)).toBe('0.194444');
	});
	it('generator: messages, step count, code lines, answer', () => {
		const steps = workedSteps('en');
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(steps.length).toBe(11);
		for (const st of steps) expect(st.line).toBeGreaterThan(0);
		const last = steps.at(-2)!;
		expect(last.args?.p).toBe('7/16');
		expect(last.args?.dec).toBe('0.437500');
		expect(steps.at(-1)!.args?.e).toBe('5');
		for (let k = 2; k <= 6; k++)
			for (let n = 1; n * k <= 12 && n <= 3; n++) {
				const s = collect(diceDist(k, n, 1, n * k));
				expect(s.length).toBeLessThanOrEqual(80);
				expect(s.at(-2)!.args?.p).toBe('1');
				expect(missingMessages(s, messages)).toEqual([]);
			}
		expect(CODE).toContain('nxt[s + d] += cur[s] * step[d];');
	});
	it('parses input', () => {
		expect(parseDice('4 2 5 6')).toEqual(EXAMPLE);
		expect(parseDice('6 2 9 10')).toEqual(SAMPLE);
		expect(parseDice('6 3 1 2')).toBeNull();
		expect(parseDice('4 2 6 5')).toBeNull();
	});
});

describe('figures and printed numbers', () => {
	it('overview: 7 of 16 outcomes', () => {
		const o = overview('en');
		expect([o.hits, o.total, o.p]).toEqual([7, 16, '7/16']);
	});
	it('worked example', () => {
		const w = workedNumbers();
		expect(w.row1).toEqual([0, 1, 1, 1, 1]);
		expect(w.row2).toEqual([0, 0, 1, 2, 3, 4, 3, 2, 1]);
		expect([w.den, w.hit, w.p, w.dec, w.mean]).toEqual([16, 7, '7/16', 0.4375, 5]);
		const ix = stepIndex();
		expect(ix).toEqual({ total: 11, push0: 1, layer1: 2, skip: 3, push12: 5, layer2: 8, range: 9, expect: 10 });
	});
	it('counterexample: drawing without replacement', () => {
		const c = noReplacement('en');
		expect(c.truth).toEqual(['0', '1/3', '1/3', '1/3', '0']);
		expect(c.dp).toEqual(['1/9', '2/9', '1/3', '2/9', '1/9']);
		expect(c.differAt).toEqual([2, 3, 5, 6]);
	});
	it('How Far It Scales', () => {
		const s = scaling();
		expect(s.ops100).toBe(178800);
		expect(s.layer100).toBe(9616);
		expect(s.both100).toBe(19232);
		expect(s.brute100).toBeCloseTo(6.53e77, -75);
		expect(s.rows.map((r) => r.ops)).toEqual([178800, 17988000, 1799880000, 16199640000]);
		expect(s.rows.map((r) => r.bytes)).toEqual([19232, 192032, 1920032, 5760032]);
	});
	it('modular and Candy Lottery numbers', () => {
		expect(modExample()).toEqual({ inv2: 499122177, sevenHalves: 499122180, sevenOver36: 27729010 });
		const c = candySample();
		expect(c.terms).toEqual(['1', '8/9', '5/9']);
		expect(c.dec).toBe('2.444444');
	});
});

describe('precision paragraph', () => {
	it('numbers', async () => {
		const { precisionNumbers, twoSixes } = await import('./figures');
		const p = precisionNumbers();
		expect(p.mcError).toBeCloseTo(5e-4, 12);
		expect(p.epsDouble).toBeCloseTo(1.11e-16, 18);
		expect(p.epsLong).toBeCloseTo(5.42e-20, 22);
		expect(10 ** (-(p.pow100 - 78))).toBeCloseTo(1.53, 2); // 6^-100 = 1.53e-78
		expect(10 ** (-(p.pow1000 - 779))).toBeCloseTo(7.06, 2); // 6^-1000 = 7.06e-779
		expect(p.minDouble).toBe(4.9e-324);
		expect(Math.round(twoSixes())).toBe(42);
	});
});
