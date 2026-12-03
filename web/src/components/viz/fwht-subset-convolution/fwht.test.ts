import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	FWHT_CODE,
	FWHT_EXAMPLE,
	andBrute,
	fwht,
	fwhtByDefinition,
	fwhtLayers,
	messages,
	mobius,
	orBrute,
	subsetBrute,
	subsetConvolution,
	xorBrute,
	xorConvolution,
	xorConvolutionSteps,
	zeta,
} from './fwht';
import { counterexample, exampleSteps, hadamard, overview, scaleNumbers, stepIndex, subsetFigures } from './figures';

const randArr = (rng: () => number, n: number, lo = -9, hi = 9) => Array.from({ length: n }, () => randInt(rng, lo, hi));

describe('models', () => {
	it('fwht matches its definition and the convolutions match brute force', () => {
		const rng = seeded(11);
		for (let round = 0; round < 300; round++) {
			const n = 2 ** randInt(rng, 0, 4);
			const a = randArr(rng, n);
			const b = randArr(rng, n);
			expect(fwht(a)).toEqual(fwhtByDefinition(a));
			expect(fwht(fwht(a))).toEqual(a.map((x) => x * n));
			expect(xorConvolution(a, b).c).toEqual(xorBrute(a, b));
			expect(mobius(zeta(a))).toEqual(a);
			expect(mobius(zeta(a).map((x, i) => x * zeta(b)[i] + 0))).toEqual(orBrute(a, b));
			expect(subsetConvolution(a, b).c).toEqual(subsetBrute(a, b));
			// the full rank products give the same c as the template's trimmed ones
			const sc = subsetConvolution(a, b);
			const full = sc.h.map(mobius);
			expect(sc.c).toEqual(a.map((_, m) => full[m.toString(2).split('1').length - 1][m]));
			expect(andBrute(a, b).length).toBe(n);
		}
	});
});

describe('visualizer', () => {
	it('every message key exists, the code lines are found, the last step shows c', () => {
		const rng = seeded(5);
		for (let round = 0; round < 60; round++) {
			const n = [2, 4, 8][randInt(rng, 0, 2)];
			const a = randArr(rng, n);
			const b = randArr(rng, n);
			const S = collect(xorConvolutionSteps(a, b));
			expect(missingMessages(S, messages)).toEqual([]);
			const bits = Math.log2(n);
			// init + 3 x (copy + n/2 * bits butterflies + bits layer ends) + product + scale + done
			expect(S.length).toBe(1 + 3 * (1 + (n / 2) * bits + bits) + 3);
			expect(S.length).toBeLessThanOrEqual(80);
			expect(S.at(-1)!.state.cells[6]).toEqual(xorBrute(a, b));
			for (const s of S) if (s.line !== undefined) expect(s.line).toBeGreaterThan(0);
		}
		expect(FWHT_CODE).toContain('void fwht_xor(');
		expect(FWHT_CODE).toContain('vector<Mint> xor_convolution(');
		expect(FWHT_CODE).not.toContain('int main()');
		expect(FWHT_CODE).not.toContain('fwht_or(');
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		const { a, b } = FWHT_EXAMPLE;
		expect(a).toEqual([1, 2, 3, 4]);
		expect(b).toEqual([4, 3, 2, 1]);
		expect(fwhtLayers(a)).toEqual([
			[1, 2, 3, 4],
			[3, -1, 7, -1],
			[10, -2, -4, 0],
		]);
		expect(fwhtLayers(b)).toEqual([
			[4, 3, 2, 1],
			[7, 1, 3, 1],
			[10, 2, 4, 0],
		]);
		const r = xorConvolution(a, b);
		expect(r.P).toEqual([100, -4, -16, 0]);
		expect(fwhtLayers(r.P)[1]).toEqual([96, 104, -16, -16]);
		expect(r.NC).toEqual([80, 88, 112, 120]);
		expect(r.c).toEqual([20, 22, 28, 30]);
		const S = exampleSteps();
		const ix = stepIndex(S);
		expect(ix.total).toBe(25);
		expect(S[ix.firstBfly].args).toMatchObject({ x: 1, y: 2, s: 3, d: -1, jb: '00', kb: '01' });
		expect(S[ix.aBit0].state.cells[1]).toEqual([3, -1, 7, -1]);
		expect(S[ix.aDone].state.cells[1]).toEqual([10, -2, -4, 0]);
		expect(S[ix.product].state.cells[4]).toEqual([100, -4, -16, 0]);
		expect(S[ix.invDone].state.cells[5]).toEqual([80, 88, 112, 120]);
		expect(S[ix.scale].state.cells[6]).toEqual([20, 22, 28, 30]);
		// motivating sample: N = 3, a = 1..8, b = 9..16; c[0] = 492 by hand
		const sa = [1, 2, 3, 4, 5, 6, 7, 8];
		const sb = [9, 10, 11, 12, 13, 14, 15, 16];
		expect(xorBrute(sa, sb)).toEqual([492, 488, 476, 472, 428, 424, 412, 408]);
		expect(andBrute(sa, sb)).toEqual([957, 412, 515, 208, 751, 292, 337, 128]);
		expect(subsetBrute(sa, sb)).toEqual([9, 28, 38, 100, 58, 144, 172, 408]);
		expect(fwht(sa)[0]).toBe(36);
		expect(fwht(sb)[0]).toBe(100);
	});

	it('figures', () => {
		const ov = overview('en');
		expect(ov.c).toEqual([20, 22, 28, 30]);
		const h = hadamard('en');
		expect(h.state.cells[3]).toEqual(['+1', '−1', '−1', '+1']);
		const cx = counterexample('en');
		expect(cx.za).toEqual([1, 3, 4, 10]);
		expect(cx.zb).toEqual([4, 7, 6, 10]);
		expect(cx.prod).toEqual([4, 21, 24, 100]);
		expect(cx.orc).toEqual([4, 17, 20, 59]);
		expect(cx.orc).toEqual(cx.orBrute);
		expect(cx.xc).toEqual([20, 22, 28, 30]);
		expect(cx.state.cells.length).toBe(7);
		const sf = subsetFigures('en');
		expect(sf.c).toEqual([4, 11, 14, 30]);
		expect(sf.fa).toEqual([
			[1, 1, 1, 1],
			[0, 2, 3, 5],
			[0, 0, 0, 4],
		]);
		expect(sf.fb).toEqual([
			[4, 4, 4, 4],
			[0, 3, 2, 5],
			[0, 0, 0, 1],
		]);
		expect(sf.h).toEqual([
			[4, 4, 4, 4],
			[0, 11, 14, 25],
			[0, 6, 6, 42],
		]);
		expect(sf.hTemplate).toEqual([
			[4, 0, 0, 0],
			[0, 11, 14, 0],
			[0, 6, 6, 42],
		]);
		expect(sf.back).toEqual([
			[4, -4, -4, 4],
			[0, 11, 14, -25],
			[0, 6, 6, 30],
		]);
		expect(['en', 'vi'].every((l) => subsetFigures(l as 'en').l2.caption.includes('4 11 14 30'))).toBe(true);
	});

	it('How Far It Scales', () => {
		const rows = scaleNumbers();
		const r20 = rows.find((r) => r.B === 20)!;
		expect(r20.n).toBe(1048576);
		expect(r20.brutePairs).toBe(2 ** 40);
		expect(r20.bfly).toBe(31457280);
		expect(r20.subsetBrute).toBe(3486784401);
		expect(r20.xorMem).toBe(8388608);
		expect(r20.subsetMem).toBe(176160768);
		console.log(JSON.stringify(rows));
	});
});
