import { describe, expect, it } from 'vitest';
import { missingMessages, lineFinder } from '../kit/stepper/code';
import { bruteByCost, CODE, countByCost, layers, messages, parseInput, SAMPLE, stepsFor } from './open-groups';
import { bell, decomposition, memoryBytes, scaleRows, unsortedNumbers, workedSteps } from './figures';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('open-groups DP model', () => {
	it('matches the brute force over every division, for every exact cost', () => {
		let seed = 7;
		const r = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let it = 0; it < 300; it++) {
			const n = 1 + r(7);
			const t = Array.from({ length: n }, () => r(9));
			const X = r(14);
			expect(countByCost(t, X)).toEqual(bruteByCost(t, X));
		}
	});
	it('the sample: 2 5 3, X = 2 -> 3', () => {
		expect(sum(countByCost(SAMPLE.t, SAMPLE.X))).toBe(3);
		expect(countByCost(SAMPLE.t, SAMPLE.X)).toEqual([1, 1, 1]);
		expect(countByCost(SAMPLE.t, 3)).toEqual([1, 1, 1, 2]);
	});
	it('every code line the steps use exists, every message exists', () => {
		const line = lineFinder(CODE);
		for (const n of ['f[0][0] = 1;', 'long long nc = c + 1LL * gap * j;', 'g[j + 1][nc] = (g[j + 1][nc] + v) % MOD;', 'return f[0];']) expect(line(n)).toBeGreaterThan(0);
		for (const lang of ['en', 'vi'] as const) {
			const steps = stepsFor([3, 1, 4, 1, 5, 9], 7, lang);
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.length).toBeLessThanOrEqual(80);
			for (const s of steps) for (const v of Object.values(s.args ?? {})) expect(String(v)).not.toMatch(/\{\w+\}/);
		}
	});
	it('input check', () => {
		expect(parseInput('2 5 3', '2')).toEqual({ t: [2, 5, 3], X: 2 });
		expect(parseInput('', '2')).toBeNull();
		expect(parseInput('1 2 3 4 5 6 7', '2')).toBeNull();
		expect(parseInput('1 2', '8')).toBeNull();
		expect(parseInput('1 10', '1')).toBeNull();
	});
});

describe('page numbers', () => {
	it('worked example layers (sorted 2 3 5, X = 2)', () => {
		const L = layers(SAMPLE.t, SAMPLE.X);
		expect(L.t).toEqual([2, 3, 5]);
		// after coder 2: (0,0) = 1, (1,0) = 1
		expect(L.after[0][0]).toEqual([1, 0, 0]);
		expect(L.after[0][1]).toEqual([1, 0, 0]);
		// gap 1: row 1 moves to c = 1
		expect(L.shifted[1][1]).toEqual([0, 1, 0]);
		// after coder 3
		expect(L.after[1][0]).toEqual([1, 1, 0]);
		expect(L.after[1][1]).toEqual([1, 2, 0]);
		expect(L.after[1][2]).toEqual([0, 1, 0]);
		// gap 2: row 1 moves by 2 (one survives at c = 2), row 2 moves by 4 (dropped)
		expect(L.shifted[2][0]).toEqual([1, 1, 0]);
		expect(L.shifted[2][1]).toEqual([0, 0, 1]);
		expect(L.shifted[2][2]).toEqual([0, 0, 0]);
		expect(L.dropped[2]).toBe(3);
		expect(L.ways).toEqual([1, 1, 1]);
		const w = workedSteps();
		expect(w).toEqual({ total: 7, init: 0, first: 1, gaps: [2, 4], places: [3, 5], answer: 6 });
	});
	it('overview: 1 2 4 4 7 9 with teams A B A B A C', () => {
		const d = decomposition();
		expect(d.open).toEqual([1, 2, 2, 1, 0]);
		expect(d.gap).toEqual([1, 2, 0, 3, 2]);
		expect(d.paid).toEqual([1, 4, 0, 3, 0]);
		expect(d.total).toBe(8);
		expect(d.penalty).toBe(8);
		expect(d.span.map((s) => s.pen)).toEqual([6, 2, 0]);
	});
	it('counterexample: unsorted 2 5 3 pays 3 - 2 = 1 instead of 3', () => {
		expect(unsortedNumbers()).toEqual({ paid: 1, real: 3, steps: [3, -2] });
	});
	it('How Far It Scales', () => {
		expect(bell(10)).toBe(115975n);
		expect(bell(20)).toBe(51724158235372n);
		expect(String(bell(100)).length).toBe(116);
		expect(scaleRows().map((r) => r.dp)).toEqual([500000, 2000000, 50000000]);
		expect(memoryBytes()).toBe(8161632);
		expect(Number(bell(100) % 1000000007n)).toBe(193120002);
	});
});
