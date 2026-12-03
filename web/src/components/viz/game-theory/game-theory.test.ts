import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { bruteWins, CODE, EXAMPLE, grundyTable, grundyValues, messages, parseGame, winningMove } from './grundy';
import { nimNumbers, orNumbers, sampleTable, scaling, stepIndex, workedSteps } from './figures';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

describe('grundy model', () => {
	it('xor rule = brute-force minimax on random small games (Sprague-Grundy)', () => {
		const r = rng(7);
		for (let t = 0; t < 200; t++) {
			const moves = [...new Set(Array.from({ length: 1 + Math.floor(r() * 3) }, () => 1 + Math.floor(r() * 5)))];
			const heaps = Array.from({ length: 1 + Math.floor(r() * 3) }, () => Math.floor(r() * 9));
			const sg = grundyValues(moves, 8);
			for (const g of sg) expect(g).toBeLessThanOrEqual(moves.length); // mex bound
			const X = heaps.reduce((a, h) => a ^ sg[h], 0);
			expect(X !== 0).toBe(bruteWins(moves, heaps));
			const mv = winningMove(moves, heaps, sg);
			expect(mv !== null).toBe(X !== 0);
			if (mv) {
				const after = heaps.map((h, i) => (i === mv.i ? mv.to : h));
				expect(bruteWins(moves, after)).toBe(false);
			}
		}
	});
	it('generator: messages, step count, lines', () => {
		const steps = workedSteps('en');
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(steps.length).toBe(10);
		for (const st of steps) expect(st.line).toBeGreaterThan(0);
		expect(CODE).toContain('grundy[x] = mex;');
		const r = rng(3);
		for (let t = 0; t < 50; t++) {
			const moves = [...new Set([1 + Math.floor(r() * 9), 1 + Math.floor(r() * 9)])];
			const heaps = [Math.floor(r() * 13), Math.floor(r() * 13)];
			const s = collect(grundyTable(moves, heaps));
			expect(s.length).toBeLessThanOrEqual(80);
			expect(missingMessages(s, messages)).toEqual([]);
		}
	});
	it('parses input', () => {
		expect(parseGame('2 5', '2 4 7')).toEqual(EXAMPLE);
		expect(parseGame('2 2', '1')).toBeNull();
		expect(parseGame('2', '13')).toBeNull();
	});
});

describe('figures and printed numbers', () => {
	it('worked example', () => {
		expect(stepIndex()).toEqual({ total: 10, x1: 1, x2: 2, x5: 5, x7: 7, xor: 8, move: 9 });
		const st = sampleTable();
		expect(st.sg).toEqual([0, 0, 1, 1, 0, 2, 1, 0, 0, 1, 1, 0, 2]);
		expect(st.p).toEqual([0, 1, 4, 7, 8, 11]);
		expect(st.pos).toEqual([0, 1, 2]); // L W W
		const s = workedSteps('en');
		expect(s[8].args?.terms).toBe('1 ^ 0 ^ 0');
		expect(s[9].args).toMatchObject({ s: 2, heap: 2, to: 0 });
	});
	it('Nim overview and OR counterexample', () => {
		expect(nimNumbers()).toEqual({ X: 2, to: 1, after: 0, brute: true });
		expect(orNumbers()).toEqual({ g2: 1, g3: 1, x: 0, w2: true, w3: true, w23: false });
	});
	it('How Far It Scales', () => {
		const s = scaling();
		expect([s.ops, s.tableBytes, s.seenBytes, s.xorOps, s.bruteDigits]).toEqual([1e6, 40004, 404, 10000, 400]);
		expect(s.rows.map((r) => r.bytes)).toEqual([40004, 400004, 4000004, 40000004]);
	});
});

describe('numbers in Check Yourself and Common Mistakes', () => {
	it('S = {1, 4}, {1, 2, 3}, {1, 3, 4}', () => {
		expect(grundyValues([1, 4], 9)).toEqual([0, 1, 0, 1, 2, 0, 1, 0, 1, 2]);
		expect(grundyValues([1, 2, 3], 7)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
		expect(grundyValues([1, 3, 4], 13)).toEqual([0, 1, 0, 1, 2, 3, 2, 0, 1, 0, 1, 2, 3, 2]);
		expect(bruteWins([7, 9], [3, 6])).toBe(false);
		expect(bruteWins([2, 5], [2, 5])).toBe(true);
		expect(bruteWins([2, 5], [7])).toBe(false);
		expect(1 ^ 2 ^ 4).toBe(7);
		expect(4 ^ 7).toBe(3);
	});
});
