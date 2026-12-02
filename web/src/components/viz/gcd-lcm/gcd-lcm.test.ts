import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXT_CODE, extGcd, extRows, gcdBrute, messages, worstPair } from './ext-gcd';
import { bruteWorst, calcRows, counterexample, lameRows, remainderChain, stepIndex } from './figures';

describe('gcd-lcm model', () => {
	it('ext_gcd rows match the C++ test (99, 78) -> g = 3, x = -11, y = 14', () => {
		const { rows, g } = extRows(99, 78);
		expect(g).toBe(3);
		expect([rows[0].x, rows[0].y]).toEqual([-11, 14]);
		expect(remainderChain()).toEqual([99, 78, 21, 15, 6, 3, 0]);
	});
	it('Bezout identity and gcd on every row, for all small pairs (incl. negatives and zeros)', () => {
		for (let a = -30; a <= 30; a++)
			for (let b = -30; b <= 30; b++) {
				const { rows, g } = extRows(a, b);
				expect(g).toBe(gcdBrute(a, b));
				for (const r of rows) expect(r.a * r.x + r.b * r.y).toBe(gcdBrute(r.a, r.b));
			}
	});
	it('page numbers', () => {
		expect(calcRows().map((r) => [r.a, r.b, r.q, r.rem, r.x, r.y, r.check])).toEqual([
			[99, 78, 1, 21, -11, 14, 3],
			[78, 21, 3, 15, 3, -11, 3],
			[21, 15, 1, 6, -2, 3, 3],
			[15, 6, 2, 3, 1, -2, 3],
			[6, 3, 2, 0, 0, 1, 3],
			[3, 0, null, null, 1, 0, 3],
		]);
		expect(counterexample()).toEqual({ xs: [2, 4, 6], gcd: 2, lcm: 12, product: 48 });
		expect(lameRows().map((r) => r.label + ' ' + r.aText)).toEqual(['100 89', '10⁶ 832\u2009040', '10⁹ 701\u2009408\u2009733', '10¹⁸ 679\u2009891\u2009637\u2009638\u2009612\u2009258']);
		expect(lameRows().map((r) => [r.N, r.a, r.b, r.steps, r.bound])).toEqual([
			[100n, 89n, 55n, 9, 10],
			[10n ** 6n, 832040n, 514229n, 28, 29],
			[10n ** 9n, 701408733n, 433494437n, 42, 44],
			[10n ** 18n, 679891637638612258n, 420196140727489673n, 85, 87],
		]);
		for (const N of [10, 30, 100, 300, 1000]) expect(bruteWorst(N)).toBe(worstPair(BigInt(N)).steps);
		expect(stepIndex()).toEqual({ firstCall: 0, lastCall: 4, base: 5, firstBack: 6, midBack: 9, done: 11, total: 12 });
	});
	it('visualizer steps are well formed', () => {
		const steps = collect(extGcd(99, 78));
		const lines = EXT_CODE.split('\n').length;
		for (const s of steps) {
			expect(s.line).toBeGreaterThanOrEqual(1);
			expect(s.line).toBeLessThanOrEqual(lines);
			for (const lang of ['en', 'vi'] as const) {
				const text = messages[lang][s.msg];
				expect(text).toBeTruthy();
				for (const m of text.matchAll(/\{(\w+)\}/g)) expect({ ...s.vars, ...s.args }).toHaveProperty(m[1]);
			}
		}
		const last = steps.at(-1)!.state.cells;
		expect(last[0].slice(3)).toEqual([-11, 14]);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const depth = (a: bigint, b: bigint): number => (b === 0n ? 1 : 1 + depth(b, a % b));
		expect(depth(701408733n, 433494437n)).toBe(43); // up to 1e9: 42 steps + the base call
		expect(depth(679891637638612258n, 420196140727489673n)).toBe(86); // up to 1e18
		expect(86 * 64 < 8 * 1024).toBe(true); // a few KB at about 64 bytes per frame
	});
});
