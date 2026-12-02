import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { buildSpf, divisorsBrute, factorizeSpf, factorizeTrial, sigmaOf, tauOf } from './ntb';
import { SIEVE_CODE, sieveDemo } from './sieve';
import { calcRows, counterexample, exampleSpf, gcdLcmExample, limitsRows, overviewChain, sci, stepIndex, work1e6 } from './figures';

describe('model', () => {
	it('spf matches the smallest divisor; factorizations multiply back; tau and sigma match brute force', () => {
		const spf = buildSpf(500);
		for (let x = 2; x <= 500; x++) {
			const d = divisorsBrute(x);
			expect(spf[x]).toBe(d[1]);
			const f = factorizeSpf(x, spf);
			expect(f).toEqual(factorizeTrial(x));
			expect(f.reduce((s, [p, e]) => s * p ** e, 1)).toBe(x);
			expect(tauOf(f)).toBe(d.length);
			expect(sigmaOf(f)).toBe(d.reduce((s, v) => s + v, 0));
		}
	});
	it('numbers printed on the page', () => {
		expect(exampleSpf()).toEqual([0, 0, 2, 3, 2, 5, 2, 7, 2, 3, 2, 11, 2, 13, 2, 3, 2]);
		expect(overviewChain()).toEqual([12, 6, 3, 1]);
		const rows = calcRows();
		expect(rows.map((r) => [r.x, r.factors, r.tau])).toEqual([
			[12, '2^2 · 3', 6],
			[16, '2^4', 5],
			[13, '13', 2],
			[17, '17', 2],
			[18, '2 · 3^2', 6],
		]);
		expect(rows[0].divisors).toBe('1, 2, 3, 4, 6, 12');
		expect(counterexample()).toEqual([
			{ x: 12, wrong: 8, right: 6, factors: '2^2 · 3' },
			{ x: 8, wrong: 8, right: 4, factors: '2^3' },
			{ x: 36, wrong: 16, right: 9, factors: '2^2 · 3^2' },
		]);
		const g = gcdLcmExample();
		expect([g.gcd, g.lcm]).toEqual([120, 2520]);
		expect(g.rows).toEqual([
			{ p: 2, ea: 3, eb: 3 },
			{ p: 3, ea: 2, eb: 1 },
			{ p: 5, ea: 1, eb: 1 },
			{ p: 7, ea: 0, eb: 1 },
		]);
		expect(tauOf(factorizeTrial(360))).toBe(24);
		expect(sigmaOf(factorizeTrial(12))).toBe(28);
		expect(work1e6()).toEqual({ marks: 2122048, harmonic: 13970034 });
	});
	it('limits table', () => {
		expect(sci(1e11)).toBe('10¹¹');
		expect(sci(2.2e6)).toBe('2.2·10⁶');
		const r = limitsRows('en');
		expect(r.map((x) => [x.X, x.brute, x.bruteOk, x.trial, x.trialOk, x.sieve, x.sieveOk, x.memoryMB])).toEqual([
			['10⁴', '10⁹', 'risky', '10⁷', 'yes', '1.4·10⁶', 'yes', 0.04],
			['10⁵', '10¹⁰', 'no', '3.2·10⁷', 'yes', '2·10⁶', 'yes', 0.4],
			['10⁶', '10¹¹', 'no', '10⁸', 'yes', '5.1·10⁶', 'yes', 4],
			['10⁷', '10¹²', 'no', '3.2·10⁸', 'risky', '3.5·10⁷', 'yes', 40],
		]);
	});
});

describe('sieve visualizer', () => {
	it('code panel comes from the template', () => {
		for (const needle of ['vector<int> build_spf(int n)', 'spf[j] = i;', 'factors.push_back({p, cnt});', 'result *= e + 1;']) expect(SIEVE_CODE).toContain(needle);
	});
	it('contract', () => checkDemoContract(expect, sieveDemo));
	it('final table and answers match the model', () => {
		const rnd = seeded(3);
		for (let k = 0; k < 40; k++) {
			const input = sieveDemo.random(rnd);
			const steps = stepsOf(sieveDemo, input, 'en');
			const built = steps.find((s) => s.msg === 'built')!;
			expect(built.state.rows[0].values).toEqual(buildSpf(input.n).slice(2));
			const answers = steps.filter((s) => s.msg === 'answer').map((s) => s.args!.tau);
			expect(answers).toEqual(input.xs.filter((x) => x > 1).map((x) => divisorsBrute(x).length));
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});
	it('step figures', () => {
		const ix = stepIndex();
		expect(ix).toEqual({ afterTwo: 8, keep12: 11, built: 26, peel12: 28, answer12: 30, total: 37 });
	});
	it('rejects bad input', () =>
		checkErrors(expect, sieveDemo, [
			{ n: '1', xs: '1' },
			{ n: '21', xs: '1' },
			{ n: '10', xs: '11' },
			{ n: '10', xs: '1 2 3 4' },
			{ n: '10', xs: '' },
		]));
});
