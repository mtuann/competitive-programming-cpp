import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { POW_CODE, messages, powBig, powMod, slowPow, trace } from './powmod';
import { bitLen1e18, bitLen1e9, calcRows, counterexamples, exampleSteps, overflowLimits, overview, samples, stepIndex } from './figures';

describe('modular-arithmetic model', () => {
	it('trace matches e multiplications for all small inputs', () => {
		for (let m = 1; m <= 30; m++)
			for (let a = 0; a <= 30; a++)
				for (let e = 0; e <= 70; e++) {
					const t = trace(a, e, m);
					expect(t.length ? t.at(-1)!.result : 1 % m).toBe(slowPow(a, e, m));
				}
	});
	it('page numbers', () => {
		expect(calcRows().map((r) => [r.k, r.bit, r.a, r.before, r.result])).toEqual([
			[0, 1, 3, 1, 3],
			[1, 0, 9, 3, 3],
			[2, 1, 13, 3, 5],
			[3, 1, 16, 5, 12],
		]);
		expect(slowPow(3, 13, 17)).toBe(12);
		expect(overview('en').strip!.values).toEqual([3, 9, 13, 16]);
		expect(stepIndex()).toEqual({ init: 0, take0: 1, skip1: 3, take2: 5, take3: 7, done: 9, total: 10 });
		expect([bitLen1e9, bitLen1e18]).toEqual([30, 60]);
		expect(overflowLimits()).toEqual({ ll: 3037000500n, ull: 4294967296n });
		expect(counterexamples()).toEqual({ cancel: { lhs: 0, rhs: 0 }, expo: { small: 2, big: 4 }, fermat10: { claimed: 1, real: 7 } });
		const s = samples();
		expect(s.exp).toEqual([81n, 256n, 921450052n]);
		expect(s.exp2).toEqual([2187n, 50625n, 763327764n]);
		expect([s.rightReduce, s.wrongReduce]).toEqual([71108578n, 35554289n]);
		expect(powBig(2n, 1000000005n, 1000000007n)).toBe(500000004n);
	});
	it('visualizer steps are well formed', () => {
		for (const [a, e, m] of [[3, 13, 17], [0, 0, 1], [5, 0, 7], [2, 255, 1000], [7, 1, 1]]) {
			for (const lang of ['en', 'vi'] as const) {
				const steps = collect(powMod(a, e, m, lang));
				const lines = POW_CODE.split('\n').length;
				for (const s of steps) {
					expect(s.line).toBeGreaterThanOrEqual(1);
					expect(s.line).toBeLessThanOrEqual(lines);
					const text = messages[lang][s.msg];
					expect(text).toBeTruthy();
					for (const k of text.matchAll(/\{(\w+)\}/g)) expect({ ...s.vars, ...s.args }).toHaveProperty(k[1]);
				}
				expect(steps.at(-1)!.vars!.result).toBe(slowPow(a, e, m));
			}
		}
		expect(exampleSteps('vi').length).toBe(10);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	it('bytes printed on the page', () => {
		expect(2 * 8 * (1e6 + 1)).toBe(16_000_016); // fact + inv_fact as long long, N = 1e6: 16 MB
		expect(16_000_016 < LIMIT).toBe(true);
	});
});
