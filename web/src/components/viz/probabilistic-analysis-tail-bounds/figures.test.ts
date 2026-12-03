import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { EXAMPLE, QS_CODE, exactDist, expected, pGreater, pairProb, qsMessages, quicksortDemo, quicksortSteps, trace, variance } from './quicksort';
import { distTable, numbers, overview, pairMatrix, stepIndex } from './figures';

describe('quicksort demo', () => {
	it('meets the demo contract', () => {
		checkDemoContract(expect, quicksortDemo);
	});

	it('sorts, counts like the template and has every message (random inputs)', () => {
		const r = seeded(5);
		for (let t = 0; t < 1500; t++) {
			const n = 2 + Math.floor(r() * 9);
			const a = Array.from({ length: n }, (_, i) => i * 3 + 1);
			for (let i = n - 1; i > 0; i--) {
				const j = Math.floor(r() * (i + 1));
				[a[i], a[j]] = [a[j], a[i]];
			}
			const seed = 1 + Math.floor(r() * 999);
			const tr = trace({ a, seed });
			expect(tr.sorted).toEqual([...a].sort((x, y) => x - y));
			expect(tr.pairs.length).toBe(tr.comparisons);
			// no pair is compared twice
			expect(new Set(tr.pairs.map((p) => p.join(','))).size).toBe(tr.comparisons);
			const steps = collect(quicksortSteps({ a, seed }, 'en'), 400);
			expect(missingMessages(steps, qsMessages)).toEqual([]);
			expect(steps.at(-1)!.vars!.comparisons).toBe(tr.comparisons);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});

	it('code panel is the template function', () => {
		expect(QS_CODE).toContain('long long quicksort_count(vector<int> &a, int lo, int hi, mt19937_64 &rng)');
		expect(QS_CODE).toContain('return (hi - lo - 1) + quicksort_count');
	});
});

describe('page numbers', () => {
	it('motivating sample: 7/10 + 2/7 + 1/14 = 37/35 = 1.057143', () => {
		const o = overview('en');
		expect(o.pairs).toEqual(['7/10', '2/7', '1/14']);
		expect(o.total).toEqual([37, 35]);
		expect(o.decimal).toBe('1.057143');
		expect(pGreater(2, 64)).toEqual([1, 128]);
		expect(pGreater(9, 1)).toEqual([8, 9]);
		expect(pGreater(1, 9)).toEqual([0, 1]);
		// brute force over all pairs of values
		for (let ra = 1; ra <= 12; ra++)
			for (let rb = 1; rb <= 12; rb++) {
				let c = 0;
				for (let u = 1; u <= ra; u++) for (let v = 1; v <= rb; v++) c += u > v ? 1 : 0;
				const [p, q] = pGreater(ra, rb);
				expect(p * ra * rb).toBe(c * q);
			}
	});

	it('worked run a = 4 1 5 3 2, seed 1: pivots 3, 1, 5 and 6 comparisons', () => {
		expect(EXAMPLE).toEqual({ a: [4, 1, 5, 3, 2], seed: 1 });
		const tr = trace(EXAMPLE);
		expect(tr.pivots).toEqual([3, 1, 5]);
		expect(tr.comparisons).toBe(6);
		expect(tr.pairs).toEqual([[3, 4], [1, 3], [3, 5], [2, 3], [1, 2], [4, 5]]);
		expect(stepIndex()).toEqual({ pick1: 1, place1: 6, place2: 9, end: 13, total: 14 });
		// guided-exercise seeds
		expect(trace({ a: EXAMPLE.a, seed: 12 }).comparisons).toBe(10);
		expect(trace({ a: EXAMPLE.a, seed: 12 }).pivots).toEqual([1, 2, 3, 5]);
		expect(trace({ a: EXAMPLE.a, seed: 4 }).comparisons).toBe(7);
		expect(trace({ a: EXAMPLE.a, seed: 4 }).pivots).toEqual([2, 5, 4]);
	});

	it('pair lemma, E[C_5] = 37/5 and the exact distribution of C_5', () => {
		expect(pairMatrix('en').sum).toEqual([37, 5]);
		expect(pairProb(1, 5)).toEqual([2, 5]);
		expect(pairProb(2, 3)).toEqual([1, 1]);
		const d = distTable('en');
		expect(d.dist).toEqual([[6, '1/3'], [7, '4/15'], [8, '1/5'], [9, '1/15'], [10, '2/15']]);
		expect(d.mean).toBeCloseTo(7.4, 12);
		expect(d.variance).toBeCloseTo(1.84, 10);
		expect(d.tail).toBe('2/15');
		expect(d.markov).toBeCloseTo(0.74, 12);
		expect(d.chebyshev.toFixed(3)).toBe('0.272');
		// mean and variance of the exact distributions equal the closed forms
		for (let n = 1; n <= 12; n++) {
			let m = 0,
				m2 = 0;
			for (const [c, [p, q]] of exactDist(n)) {
				m += (c * p) / q;
				m2 += (c * c * p) / q;
			}
			expect(m).toBeCloseTo(expected(n), 9);
			expect(m2 - m * m).toBeCloseTo(variance(n), 6);
		}
		// the pair lemma by simulation over every pivot sequence is in the C++ test; here: sum formula
		for (let n = 2; n <= 30; n++) {
			let s = 0;
			for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) s += 2 / (j - i + 1);
			expect(s).toBeCloseTo(expected(n), 9);
		}
	});

	it('scaling, tail-bound comparison and birthday numbers', () => {
		const N = numbers();
		expect(N.quick.mean).toBe(2018053);
		expect(N.quick.sd).toBe(64812);
		expect(N.quick.perNLog2.toFixed(2)).toBe('1.21');
		expect(N.quick.cheb.toFixed(4)).toBe('0.0041');
		expect(N.coin.markov.toFixed(3)).toBe('0.667');
		expect(N.coin.chebyshev).toBe(0.04);
		expect(N.coin.chernoff.toFixed(4)).toBe('0.0045');
		expect(N.coin.exact.toExponential(1)).toBe('2.8e-7');
		expect(N.birthday.m1e5p1e9.lower.toFixed(3)).toBe('0.993');
		expect(N.birthday.m1e5p61.upper.toExponential(1)).toBe('2.2e-9');
		expect(N.birthday.m1e6p61.upper.toExponential(1)).toBe('2.2e-7');
		expect(N.birthday.half1e9).toBe(37233);
		expect(N.hiringH(10).toFixed(2)).toBe('2.93');
		expect(N.hiringH(1000).toFixed(2)).toBe('7.49');
		expect(overview('vi').legend.length).toBe(2);
		expect(distTable('vi').legend.length).toBe(1);
	});
});
