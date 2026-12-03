import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { EXAMPLE, RHO_CODE, gcd, messages, parseInput, rhoShape, rhoSteps, rhoTrace, sequence, smallestPrime, splitTree } from './pollard-rho';
import { counterexample, exampleSteps, numbers, overview, splitNodes, stepIndex } from './figures';

describe('pollard rho model', () => {
	it('rhoTrace returns a divisor > 1 of n, a proper one or n, for every odd composite below 3000', () => {
		for (let n = 9; n < 3000; n += 2) {
			if (smallestPrime(n) === n) continue;
			for (const [x0, c] of [
				[2, 1],
				[3, 2],
				[5, 7],
			]) {
				const g = rhoTrace(n, x0, c).result;
				expect(g > 1 && n % g === 0).toBe(true);
			}
		}
	});
	it('worked example n = 3599 (numbers printed on the page)', () => {
		const nb = numbers();
		expect(nb.seq).toEqual([2, 5, 26, 677, 1257, 89, 724, 2322, 383, 2730, 2971, 2094, 1255]);
		expect(nb.result).toBe(59);
		expect(nb.rows).toBe(7);
		expect(nb.hitRow).toMatchObject({ xi: 6, x: 724, yi: 12, y: 1255, diff: 531, q: 3481 });
		expect(nb.lastQ).toBe(1239);
		expect(gcd(1239, 3599)).toBe(59);
		expect(nb.shape59).toEqual({ mu: 6, lambda: 3 });
		expect(nb.shape61).toEqual({ mu: 3, lambda: 10 });
		expect(nb.shapeN).toEqual({ mu: 6, lambda: 30 });
		expect(nb.shape8051).toEqual({ p83: { mu: 4, lambda: 5 }, p97: { mu: 1, lambda: 3 } });
		const t = rhoTrace(3599, 2, 1).rows;
		expect(t.map((r) => [r.yi, r.y, r.diff, r.q])).toEqual([
			[2, 26, 24, 24],
			[5, 89, 63, 1512],
			[6, 724, 698, 869],
			[11, 2094, 1370, 2860],
			[12, 1255, 531, 3481],
			[13, 2263, 1539, 1947],
			[14, 3392, 2668, 1239],
		]);
		expect(sequence(2, 1, 59, 13).slice(6)).toEqual([16, 21, 29, 16, 21, 29, 16]);
	});
	it('other runs quoted on the page', () => {
		// 8051: two rounds, 2839 - 26 = 2813 = 29 * 97, q = 6305
		const a = rhoTrace(8051, 2, 1);
		expect(a.result).toBe(97);
		expect(a.rows.map((r) => r.y)).toEqual([26, 2839, 871]);
		expect(a.rows[2].q).toBe(6305);
		expect(sequence(2, 1, 8051, 7)).toEqual([2, 5, 26, 677, 7474, 2839, 871]);
		// 1517: x13 = x6 = 862, q = 0, gcd = n, replay finds 37 at x11 = 196
		const b = numbers().replay1517;
		expect(b.result).toBe(37);
		const zero = b.rows.find((r) => r.q === 0 && !r.replay)!;
		expect(zero).toMatchObject({ yi: 13, y: 862, x: 862 });
		expect(b.rows[b.rows.length - 1]).toMatchObject({ replay: true, yi: 11, y: 196, diff: 666, g: 37 });
		// 3599 with c = n - 2 from 2: stuck at 2
		expect(rhoTrace(3599, 2, 3597).result).toBe(3599);
		// 25: c = 1 fails, c = 2 gives 5
		expect(rhoTrace(25, 2, 1).result).toBe(25);
		expect(rhoTrace(25, 2, 2).result).toBe(5);
		expect(sequence(2, 1, 25, 4)).toEqual([2, 5, 1, 2]);
		// counterexample: the prime 59
		const c = rhoTrace(59, 2, 1);
		expect(c.result).toBe(59);
		expect(c.rows.find((r) => r.q === 0 && !r.replay)).toMatchObject({ xi: 6, x: 16, yi: 12, y: 16 });
		expect(numbers().counterRows).toBe(9);
		expect(counterexample('en').cells).toHaveLength(9);
	});
	it('split tree of 4 * 3599 * 8051', () => {
		const t = splitTree(4n * 3599n * 8051n);
		const leaves = t.filter((s) => s.prime).map((s) => Number(s.n)).sort((x, y) => x - y);
		expect(leaves).toEqual([2, 2, 59, 61, 83, 97]);
		expect(t.map((s) => s.n.toString())).toEqual(['115902196', '2', '57951098', '2', '28975549', '97', '298717', '4897', '83', '59', '61']);
		expect(splitNodes('vi')).toHaveLength(11);
	});
	it('steps: messages, indices, input parsing', () => {
		const s = exampleSteps();
		expect(missingMessages(s, messages)).toEqual([]);
		expect(stepIndex()).toEqual({ round1: 3, round2: 7, hit: 10, found: 13, total: 14 });
		expect(RHO_CODE).toContain('g = gcd(q, n);');
		for (const inp of ['1517 2 1', '25 2 1', '3599 2 3597', '8051 2 1']) {
			const v = parseInput(inp)!;
			expect(missingMessages(collect(rhoSteps(v.n, v.x0, v.c)), messages)).toEqual([]);
		}
		expect(parseInput('3599')).toEqual(EXAMPLE);
		expect(parseInput('59')).toBeNull();
		expect(parseInput('100')).toBeNull();
		expect(parseInput('3599 3599 1')).toBeNull();
		expect(overview('vi').cells).toHaveLength(3);
		expect(rhoShape(2, 1, 7)).toEqual({ mu: 1, lambda: 1 });
	});
});
