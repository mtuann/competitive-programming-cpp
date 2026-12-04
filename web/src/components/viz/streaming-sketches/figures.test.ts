import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { CM, CM_EXAMPLE, cmDemo, cmRun, exactCounts, MG, mgDemo, mgRun } from './streaming';
import { bloomBestH, bloomRate, cmNumbers, cmSize, cmWorkedSteps, mgNumbers, mgWorkedSteps, reservoirExact } from './figures';

describe('Misra-Gries demo', () => {
	it('passes the engine contract', () => checkDemoContract(expect, mgDemo, { minSteps: 6, maxSteps: 60 }));
	it('every code line exists', () => {
		for (const v of [...Object.values(MG), ...Object.values(CM)]) expect(v).toBeGreaterThan(0);
	});
	it('f - n/(K+1) <= estimate <= f, at most K counters, d <= n/(K+1)', () => {
		const r = seeded(5);
		for (let it = 0; it < 3000; it++) {
			const n = randInt(r, 1, 30), K = randInt(r, 1, 5), heavy = randInt(r, 0, 4);
			const s = Array.from({ length: n }, () => (r() < 0.3 ? heavy : randInt(r, 0, randInt(r, 1, 9))));
			const run = mgRun(s, K);
			const f = exactCounts(s);
			expect(run.counters.length).toBeLessThanOrEqual(K);
			expect(run.rounds * (K + 1)).toBeLessThanOrEqual(n);
			for (const [v, c] of f) {
				const e = run.counters.find(([u]) => u === v)?.[1] ?? 0;
				expect(e).toBeLessThanOrEqual(c);
				expect(c - e).toBeLessThanOrEqual(run.rounds);
				if (c * (K + 1) > n) expect(e).toBeGreaterThan(0);
			}
		}
	});
});

describe('Count-Min demo', () => {
	it('passes the engine contract', () => checkDemoContract(expect, cmDemo, { minSteps: 4, maxSteps: 40 }));
	it('never under-estimates', () => {
		const r = seeded(11);
		for (let it = 0; it < 500; it++) {
			const input = { stream: Array.from({ length: randInt(r, 1, 12) }, () => randInt(r, 0, 99)), width: randInt(r, 2, 8), depth: randInt(r, 1, 4) };
			const c = cmRun(input);
			for (const [x, v] of exactCounts(input.stream)) expect(c.estimate(x)).toBeGreaterThanOrEqual(v);
		}
	});
});

describe('page numbers', () => {
	it('Misra-Gries running example and the P2397 sample', () => {
		expect(mgNumbers()).toEqual({ n: 14, K: 2, d: 4, counters: [[1, 1], [7, 1]], f1: 5, f2: 4, bm: [[3, 3]] });
		expect(mgWorkedSteps()).toEqual({ full: 3, cutAll: 4, cut: 17, done: 19, bmCut: 3, bmDone: 7 });
	});
	it('Count-Min example', () => {
		expect(cmNumbers()).toEqual({ n: 9, table: [[3, 1, 2, 3], [3, 0, 5, 1], [2, 1, 5, 1]], over: [20], est20: 2, bound: 6.12 });
		expect(cmWorkedSteps()).toEqual({ firstAdd: 1, lastAdd: 9, over: 15, done: 16 });
		// depth 1 (row 0 only): 7 and 12 share a cell, 5 and 20 share a cell
		const one = cmRun({ ...CM_EXAMPLE, depth: 1 });
		const f = exactCounts(CM_EXAMPLE.stream);
		expect([...f.keys()].filter((x) => one.estimate(x) > f.get(x)!).sort((a, b) => a - b)).toEqual([5, 7, 12, 20]);
		expect([7, 12, 5, 20].map((x) => one.estimate(x))).toEqual([3, 3, 2, 2]);
		expect(cmSize(0.01, 0.05)).toEqual({ width: 272, depth: 3 });
		expect(cmSize(0.001, 0.001)).toEqual({ width: 2719, depth: 7 });
	});
	it('Bloom numbers', () => {
		expect(bloomRate(8, 5).toFixed(4)).toBe('0.0217');
		expect(bloomRate(10, 7).toFixed(5)).toBe('0.00819');
		expect(bloomBestH(8).toFixed(2)).toBe('5.55');
		expect(bloomBestH(10).toFixed(2)).toBe('6.93');
	});
	it('Algorithm R is exactly uniform (all choice sequences enumerated)', () => {
		for (const [n, k] of [[3, 1], [4, 2], [5, 2], [6, 3], [7, 3]]) {
			const { out, total } = reservoirExact(n, k);
			let fact = 1;
			for (let i = k + 1; i <= n; i++) fact *= i;
			expect(total).toBe(fact);
			let binom = 1;
			for (let i = 0; i < k; i++) binom = (binom * (n - i)) / (i + 1);
			expect(out.size).toBe(binom);
			for (const c of out.values()) expect(c * binom).toBe(total);
		}
	});
});
