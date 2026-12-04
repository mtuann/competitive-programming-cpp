import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/advanced/gradient-descent.cpp?raw';
import template1d from '../../../../../templates/advanced/gradient-descent-linear-regression-1d.cpp?raw';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import type { Pt } from '../engines/geometry/types';
import { bcNumbers, gdStepAfter, GD_DIVERGE, GD_SLOW, GD_ZIGZAG, workedNumbers } from './figures';
import { BC_CODE, BC_EXAMPLE, bcDemo, bcMessages, bcRun, exactCircle, GD_CODE, GD_EXAMPLE, gdDemo, gdMessages, gdRun, lossModel, maxDist } from './gd';

const r3 = (v: number) => Math.round(v * 1000) / 1000;

describe('demos', () => {
	it('code panels come from the templates', () => {
		expect(GD_CODE).toContain('train_linear_regression_1d_batch_gd(');
		expect(BC_CODE).toContain('Vec minimax_center(');
		expect(template1d).toContain('state.w -= alpha * dw;');
		expect(template).toContain('c[j] += t * (pts[far][j] - c[j]);');
	});
	it('contract', () => {
		checkDemoContract(expect, gdDemo, { minSteps: 8, maxSteps: 45 });
		checkDemoContract(expect, bcDemo, { minSteps: 8, maxSteps: 62 });
	});
	it('rejects bad input', () => {
		checkErrors(expect, gdDemo, [{ p: '1 1', a: '0', k: '5' }, { p: '1 1', a: '3', k: '5' }, { p: '1 1', a: '0.1', k: '0' }, { p: '1 1', a: '0.1', k: '41' }, { p: '1', a: '0.1', k: '5' }]);
		checkErrors(expect, bcDemo, [{ p: '1 1', k: '5' }, { p: '1 1, 1 1', k: '5' }, { p: '0 0, 1 1', k: '1' }, { p: '0 0, 1 1', k: '31' }]);
	});
	it('every message key exists in both languages', () => {
		for (const inp of [GD_EXAMPLE, GD_ZIGZAG, GD_DIVERGE, GD_SLOW, { pts: [[2, 5]] as Pt[], alpha: 0.1, epochs: 5 }])
			expect(missingMessages(collect(gdDemo.run(inp, 'en')), gdMessages)).toEqual([]);
		expect(missingMessages(collect(bcDemo.run(BC_EXAMPLE, 'en')), bcMessages)).toEqual([]);
		expect(Object.keys(gdMessages.en).sort()).toEqual(Object.keys(gdMessages.vi).sort());
		expect(Object.keys(bcMessages.en).sort()).toEqual(Object.keys(bcMessages.vi).sort());
	});
});

describe('theorems on random inputs', () => {
	it('step 1/L: J never increases, J - J* <= L |theta*|^2 / (2k), |theta_k - theta*|^2 <= (1 - mu/L)^k |theta*|^2', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const n = randInt(rnd, 2, 8);
			const pts: Pt[] = Array.from({ length: n }, () => [randInt(rnd, -5, 5), randInt(rnd, -9, 9)] as Pt);
			const m = lossModel(pts);
			if (!m.opt || m.mu < 1e-9) continue;
			const path = gdRun(pts, 1 / m.L, 80);
			const Js = m.J(m.opt[0], m.opt[1]);
			const R2 = m.opt[0] ** 2 + m.opt[1] ** 2;
			for (let k = 1; k <= 80; k++) {
				const [w, b] = path[k];
				expect(m.J(w, b)).toBeLessThanOrEqual(m.J(...path[k - 1]) + 1e-12);
				expect(m.J(w, b) - Js).toBeLessThanOrEqual((m.L * R2) / (2 * k) + 1e-12);
				expect((w - m.opt[0]) ** 2 + (b - m.opt[1]) ** 2).toBeLessThanOrEqual((1 - m.mu / m.L) ** k * R2 * (1 + 1e-9) + 1e-12);
			}
		}
	});
	it('Badoiu-Clarkson: R(c_k) <= (1 + 1/sqrt k) r* and |c_k - c*|^2 <= r*^2 / k', () => {
		const rnd = seeded(11);
		for (let t = 0; t < 300; t++) {
			const pts: Pt[] = Array.from({ length: randInt(rnd, 2, 9) }, () => [randInt(rnd, -7, 7), randInt(rnd, -7, 7)] as Pt);
			const opt = exactCircle(pts);
			const { centers } = bcRun(pts, 40);
			centers.forEach((c, i) => {
				const k = i + 1;
				expect(maxDist(pts, c)).toBeLessThanOrEqual((1 + 1 / Math.sqrt(k)) * opt.r + 1e-9);
				expect((c[0] - opt.c[0]) ** 2 + (c[1] - opt.c[1]) ** 2).toBeLessThanOrEqual((opt.r * opt.r) / k + 1e-9);
			});
		}
	});
});

describe('numbers printed on the page', () => {
	it('worked example', () => {
		const w = workedNumbers();
		expect([r3(w.L), r3(w.mu), Math.round(w.kappa * 100) / 100, r3(w.two), r3(w.inv)]).toEqual([4.203, 0.297, 14.13, 0.476, 0.238]);
		expect(w.opt.map(r3)).toEqual([2, 1]);
		expect([w.J0, w.Js, w.R2]).toEqual([10.5, 0, 5]);
		const a = [1, 2, 5, 30].map((k) => w.at(k));
		expect(a.map((x) => [r3(x.w), r3(x.b)])).toEqual([
			[1.7, 0.8],
			[1.97, 0.93],
			[2.018, 0.962],
			[2.004, 0.992],
		]);
		expect(a[0].J).toBeCloseTo(0.2675, 12);
		expect(a.slice(1).map((x) => r3(x.J))).toEqual([0.007, 0, 0]);
		expect(Number(a[2].J.toExponential(1))).toBe(2.6e-4);
		expect(gdStepAfter(1)).toBe(1);
		expect(gdStepAfter(30)).toBe(30);
	});
	it('exercise runs', () => {
		const zig = gdRun(GD_ZIGZAG.pts, 0.45, 30);
		expect([zig[1], zig[2], zig[30]].map(([w, b]) => [r3(w), r3(b)])).toEqual([
			[3.825, 1.8],
			[0.411, 0.208],
			[1.937, 0.969],
		]);
		const div = collect(gdDemo.run(GD_DIVERGE, 'en'));
		expect(div.at(-1)!.msg).toBe('diverge');
		expect(r3(0.5 * lossModel(GD_EXAMPLE.pts).L)).toBe(2.101);
		const slow = gdRun(GD_SLOW.pts, 0.05, 30);
		expect([r3(slow[10][0]), r3(slow[30][0]), r3(slow[30][1])]).toEqual([1.83, 2.014, 0.966]);
		expect(collect(gdDemo.run(GD_ZIGZAG, 'en')).filter((s) => s.msg === 'step.zig').length).toBeGreaterThan(5);
	});
	it('Badoiu-Clarkson overview', () => {
		const b = bcNumbers();
		expect([r3(b.opt.r), r3(b.R[0]), r3(b.R[1]), r3(b.R[2]), r3(b.last), r3(b.last / b.opt.r), r3(1 + 1 / Math.sqrt(12))]).toEqual([6.028, 12.042, 6.265, 7.379, 6.251, 1.037, 1.289]);
		expect(b.opt.c.map(r3)).toEqual([-0.024, -0.214]);
	});
});
