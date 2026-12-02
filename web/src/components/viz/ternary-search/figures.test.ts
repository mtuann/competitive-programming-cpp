import { describe, expect, it } from 'vitest';
import { costRows, overview, plateau, realRates, scaling, slopeExample, workedSteps } from './figures';

describe('ternary search figures (numbers printed on the page)', () => {
	it('overview: first probes m1 = 4 (f = 13), m2 = 9 (f = 10)', () => {
		const o = overview('en');
		expect([o.m1, o.f1, o.m2, o.f2]).toEqual([4, 13, 9, 10]);
		expect(overview('vi').frame.legend?.length).toBe(3);
	});

	it('cost table of a = 2 9 10, b = 5 6 12', () => {
		const r = costRows();
		expect(r.map((x) => x.f)).toEqual([20, 17, 15, 13, 11, 10, 10, 10, 10, 11, 13, 15]);
		expect(r.map((x) => x.slope)).toEqual([-3, -2, -2, -2, -1, 0, 0, 0, 1, 2, 2, null]);
		expect([r[5].up, r[5].down]).toEqual([4, 6]);
	});

	it('worked example: three cuts, window [7, 9], answer f(7) = 10 after 10 calls', () => {
		const w = workedSteps();
		expect(w.run.probes.map((p) => [p.lo, p.hi, p.m1, p.m2, p.f1, p.f2, p.cut])).toEqual([
			[1, 12, 4, 9, 13, 10, 'left'],
			[5, 12, 7, 10, 10, 11, 'right'],
			[5, 9, 6, 8, 10, 10, 'left'],
		]);
		expect(w.run.window).toEqual([7, 9]);
		expect([w.run.best, w.run.calls]).toEqual([7, 10]);
		expect(w.probes).toEqual([1, 3, 5]);
		expect([w.scan, w.last]).toEqual([7, 10]);
	});

	it('slope search on the worked example: mids 6, 3, 4, 5; returns 6 after 8 calls', () => {
		const s = slopeExample();
		expect(s.mids).toEqual([6, 3, 4, 5]);
		expect([s.best, s.value, s.calls]).toEqual([6, 10, 8]);
	});

	it('plateau counterexample: ternary returns 3 instead of 1; mirror breaks the slope search', () => {
		const p = plateau();
		expect(p.run.probes.map((q) => [q.m1, q.m2, q.f1, q.f2])).toEqual([
			[3, 6, 3, 3],
			[5, 7, 3, 3],
		]);
		expect([p.run.best, p.returned, p.truth]).toEqual([6, 3, 1]);
		expect([p.slopeBest, p.slopeValue]).toEqual([1, 1]);
		expect(p.mirror).toEqual([5, 3, 3, 3, 3, 3, 3, 1]);
		expect([p.mirrorSlopeBest, p.mirrorSlopeValue, p.mirrorTernaryValue]).toEqual([2, 3, 1]);
	});

	it('How Far It Scales', () => {
		const s = scaling();
		expect(s.rows.map((r) => [r.ternary, r.slope])).toEqual([
			[30, 20],
			[64, 40],
			[98, 60],
			[202, 120],
		]);
		expect(s.bruteAllX).toBe(2e14);
		expect(s.bruteValues).toBe(4e10);
		expect(s.ternaryOps).toBe(1.96e7);
		expect(s.slopeOps).toBe(1.2e7);
		expect(s.inputBytes).toBe(1.6e6);
		expect(s.inputBytes / s.limitBytes).toBeLessThan(0.01);
	});

	it('real version rates', () => {
		const r = realRates();
		expect(r.after100).toBeLessThan(5e-9);
		expect(r.after100).toBeGreaterThan(4.9e-9);
		expect(r.perCallTernary.toFixed(3)).toBe('0.816');
		expect(r.perCallGolden.toFixed(3)).toBe('0.618');
		expect(r.perCallDichotomy.toFixed(3)).toBe('0.707');
		expect([r.callsTernary, r.callsGolden, r.callsDichotomy]).toEqual([104, 45, 60]);
		expect(r.ulp1e9.toExponential(2)).toBe('1.19e-7');
	});
});

describe('Deadline trap', () => {
	it('d = 9: f(0..9) = 9 6 5 6 6 7 8 9 9 10, ternary returns 6, the minimum is 5 at x = 2; first failing d is 9', async () => {
		const { deadline } = await import('./figures');
		const r = deadline(9);
		expect(r.values).toEqual([9, 6, 5, 6, 6, 7, 8, 9, 9, 10]);
		expect([r.returned, r.truth, r.at, r.firstFail]).toEqual([6, 5, 2, 9]);
	});
});

describe('numbers in exercises and mistakes', () => {
	it('guided exercise 2: three rounds, window [5, 7], best x = 6 (f = 5), 10 calls', async () => {
		const { ternaryRun } = await import('./ternary-search');
		const v = [20, 15, 11, 8, 6, 5, 5, 6, 8, 11, 15, 20];
		const r = ternaryRun(1, 12, (x) => v[x - 1]);
		expect(r.probes.map((p) => [p.m1, p.m2, p.f1, p.f2])).toEqual([
			[4, 9, 8, 8],
			[7, 10, 5, 11],
			[6, 8, 5, 6],
		]);
		expect([r.window, r.best, r.calls]).toEqual([[5, 7], 6, 10]);
	});
	it('mistake 5: ternary_min on -(x-5)^2 over [0, 10] returns 10; Deadline d = 9 compares f(1) = f(4) = 6 in round 2', async () => {
		const { ternaryRun } = await import('./ternary-search');
		expect(ternaryRun(0, 10, (x) => -((x - 5) ** 2)).best).toBe(10);
		const d = ternaryRun(0, 9, (x) => x + Math.ceil(9 / (x + 1)));
		expect(d.probes.map((p) => [p.m1, p.m2, p.f1, p.f2])).toEqual([
			[3, 6, 6, 8],
			[1, 4, 6, 6],
			[3, 4, 6, 6],
		]);
	});
	it('check yourself 3: the minimum code on -(x-1)^2 over [0, 4] converges to 4', () => {
		let lo = 0;
		let hi = 4;
		const f = (x: number) => -((x - 1) ** 2);
		for (let i = 0; i < 100; i++) {
			const m1 = lo + (hi - lo) / 3;
			const m2 = hi - (hi - lo) / 3;
			if (f(m1) < f(m2)) hi = m2;
			else lo = m1;
		}
		expect(Math.abs((lo + hi) / 2 - 4)).toBeLessThan(1e-9);
	});
});
