import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_A, EXAMPLE_B, MOD, bruteConvolution, run } from './fft';
import { counterexample, cyclicWrap, example, nttTrace, overview, scale, steps, wildcardFigure, wildcardSums } from './figures';

describe('fft page figures', () => {
	it('worked example numbers (printed on the page)', () => {
		const e = example();
		expect(e.a).toEqual([1, 2, 3, 0]);
		expect(e.b).toEqual([4, 5, 0, 0]);
		expect(e.bitrevA).toEqual([1, 3, 2, 0]);
		expect(e.stagesA).toEqual([
			[4, 95, 2, 2],
			[6, 42, 2, 51],
		]);
		expect(e.A).toEqual([6, 42, 2, 51]);
		expect(e.evalA).toEqual(e.A); // the transform is evaluation at 1, w, w², w³
		expect(e.B).toEqual([9, 17, 96, 88]);
		expect(e.C).toEqual([54, 35, 95, 26]);
		expect(e.rawInv).toEqual([16, 52, 88, 60]);
		expect(e.c).toEqual([4, 13, 22, 15]);
		expect(e.brute).toEqual([4, 13, 22, 15]);
		expect([e.w4, e.w2, e.w4inv, e.invN]).toEqual([22, 96, 75, 73]);
		expect((e.w4 * e.w4inv) % MOD).toBe(1);
		expect((4 * e.invN) % MOD).toBe(1);
		expect(1 + 2 * 22 + 3 * 22 * 22).toBe(1497);
		expect(1497 % 97).toBe(42);
	});
	it('agrees with the visualizer run (same loops)', () => {
		const st = collect(run(EXAMPLE_A, EXAMPLE_B, ''));
		const last = st[st.length - 1].state;
		expect(last.c!.slice(0, 4)).toEqual(example().c);
		expect(last.A).toEqual(example().A);
		expect(last.B).toEqual(example().B);
	});
	it('nttTrace matches brute force on random inputs', () => {
		let s = 7;
		const r = (k: number) => ((s = (s * 1103515245 + 12345) % 2 ** 31), s % k);
		for (let it = 0; it < 300; it++) {
			const a = Array.from({ length: 1 + r(4) }, () => r(10));
			const b = Array.from({ length: 1 + r(4) }, () => r(10));
			let n = 1;
			while (n < a.length + b.length - 1) n <<= 1;
			const pa = [...a, ...Array(n - a.length).fill(0)];
			const pb = [...b, ...Array(n - b.length).fill(0)];
			const A = nttTrace(pa).out;
			const B = nttTrace(pb).out;
			const c = nttTrace(A.map((x, i) => (x * B[i]) % MOD), true).out;
			expect(c.slice(0, a.length + b.length - 1)).toEqual(bruteConvolution(a, b).map((x) => x % MOD));
		}
	});
	it('counterexample, wildcard sums and scale numbers', () => {
		expect(cyclicWrap()).toEqual({ linear: [1, 2, 3, 2, 1], cyclic: [2, 2, 3, 2] });
		expect(wildcardSums()).toEqual([6, 4, 12, 0, 4, 0]);
		const sc = scale();
		expect(sc).toMatchObject({ len: 1048575, n: 1048576, lg: 20, brute: 274877906944, butterflies: 10485760, bytesNtt: 8388608, bytesFft: 41943040 });
	});
	it('figures build in both languages', () => {
		for (const lang of ['en', 'vi'] as const) {
			expect(overview(lang).state.cells).toHaveLength(6);
			expect(Object.keys(steps(lang))).toHaveLength(6);
			expect(counterexample(lang).cells[1][0]).toBe(2);
			expect(wildcardFigure(lang).cells[1]).toHaveLength(8);
		}
	});
});
