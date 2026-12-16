import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import {
	EXAMPLE_N,
	GCD_A,
	GCD_B,
	ROW_CAP,
	blocks,
	floors,
	gcdConvolution,
	gcdConvolutionBrute,
	messages,
	multipleMobius,
	multipleZeta,
	parseInput,
	quotientValues,
	sigmaPrefixBrute,
	sigmaSteps,
} from './dirichlet';
import { counterexample, exampleSteps, gcdTable, numbers, overview, stepIndex, wrongBlocks } from './figures';

describe('quotient blocks', () => {
	it('tile [1, n], keep one quotient each and are maximal, for every n up to 2000', { timeout: 30_000 }, () => {
		for (let n = 1; n <= 2000; n++) {
			const bs = blocks(n);
			expect(bs[0].l).toBe(1);
			expect(bs[bs.length - 1].r).toBe(n);
			let sqrt = 0;
			while ((sqrt + 1) * (sqrt + 1) <= n) sqrt++;
			expect(bs.length).toBeLessThanOrEqual(2 * sqrt);
			for (let i = 0; i < bs.length; i++) {
				const b = bs[i];
				expect(Math.floor(n / b.l)).toBe(b.q);
				expect(Math.floor(n / b.r)).toBe(b.q);
				if (b.r < n) expect(Math.floor(n / (b.r + 1))).toBeLessThan(b.q);
				if (i) expect(bs[i - 1].r + 1).toBe(b.l);
			}
		}
	});
	it('the block sum equals sum_{k <= n} sigma(k)', () => {
		for (let n = 1; n <= 300; n++) {
			const bs = blocks(n);
			expect(bs[bs.length - 1].total).toBe(sigmaPrefixBrute(n));
			// a third route: add sigma(k) one k at a time
			let slow = 0;
			for (let k = 1; k <= n; k++) for (let d = 1; d <= k; d++) if (k % d === 0) slow += d;
			expect(bs[bs.length - 1].total).toBe(slow);
		}
	});
	it('the number of distinct quotients is at most 2 sqrt(n)', () => {
		for (const n of [1, 2, 4, 20, 99, 100, 101, 1000, 10000]) {
			const q = quotientValues(n);
			expect(new Set(floors(n)).size).toBe(q.length);
			expect(q.length).toBeLessThanOrEqual(2 * Math.floor(Math.sqrt(n)));
		}
	});
});

describe('worked example n = 20 (the numbers printed on the page)', () => {
	const nb = numbers();
	it('has 8 blocks and the answer 339', () => {
		expect(EXAMPLE_N).toBe(20);
		expect(nb.blockCount).toBe(8);
		expect(nb.answer).toBe(339);
		expect(nb.quotients).toEqual([1, 2, 3, 4, 5, 6, 10, 20]);
		expect(nb.blocks.map((b) => [b.l, b.r, b.q, b.sum, b.add, b.total])).toEqual([
			[1, 1, 20, 1, 20, 20],
			[2, 2, 10, 2, 20, 40],
			[3, 3, 6, 3, 18, 58],
			[4, 4, 5, 4, 20, 78],
			[5, 5, 4, 5, 20, 98],
			[6, 6, 3, 6, 18, 116],
			[7, 10, 2, 34, 68, 184],
			[11, 20, 1, 155, 155, 339],
		]);
	});
	it('the wrong block end r = floor(n/q) + 1 gives 401 and reads past n', () => {
		const w = wrongBlocks(20);
		expect(w.total).toBe(401);
		expect(w.rows.map((b) => [b.l, b.r, b.q])).toEqual([
			[1, 2, 20],
			[3, 4, 6],
			[5, 6, 4],
			[7, 11, 2],
			[12, 21, 1],
		]);
		expect(w.rows[w.rows.length - 1].r).toBeGreaterThan(20);
	});
	it('the steps fill the table and end on the answer', () => {
		const steps = exampleSteps();
		expect(missingMessages(steps, messages)).toEqual([]);
		expect(steps.length).toBe(1 + 3 * 8 + 1);
		const ix = stepIndex();
		expect(steps[ix.first].state.cells[0]).toEqual([1, 1, 20, 1, 20, 20]);
		expect(steps[ix.second].state.cells[1]).toEqual([2, 2, 10, 2, 20, 40]);
		expect(steps[ix.wideAdd].state.cells[6]).toEqual([7, 10, 2, 34, 68, 184]);
		const last = steps[ix.last];
		expect(last.msg).toBe('done');
		expect(last.state.cells[7][5]).toBe(339);
		expect(last.state.path).toEqual([[7, 5]]);
	});
	it('every step has a code line and the table never shrinks', () => {
		const steps = collect(sigmaSteps(37));
		let rows = 0;
		for (const s of steps) {
			expect(s.line).toBeGreaterThan(0);
			expect(s.state.cells.length).toBeGreaterThanOrEqual(rows);
			rows = s.state.cells.length;
		}
	});
	it('caps a long run and still reports it', () => {
		const steps = collect(sigmaSteps(10000));
		expect(steps[steps.length - 1].msg).toBe('cap');
		expect(steps[steps.length - 1].state.cells.length).toBe(ROW_CAP);
	});
});

describe('figures', () => {
	it('the overview shows floor(20/d) and the weights d · floor(20/d)', () => {
		const ov = overview('en');
		expect(ov.cells[0]).toEqual([20, 10, 6, 5, 4, 3, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
		expect(ov.cells[1].slice(0, 6)).toEqual([20, 20, 18, 20, 20, 18]);
		expect(ov.cells[1].reduce((a, b) => (a as number) + (b as number), 0)).toBe(339);
		expect(overview('vi').title).toContain('n = 20');
	});
	it('the counterexample marks the rows whose last d has another quotient', () => {
		const ce = counterexample('en');
		expect(ce.cells.length).toBe(5);
		expect(ce.title).toContain('401');
		expect(ce.marks?.['0,1']).toBe('bad');
	});
	it('the gcd table matches the Library Checker sample', () => {
		const t = gcdTable('en');
		expect(t.cells[2]).toEqual([21, 12, 9, 4, 5, 6]);
		expect(t.cells[3]).toEqual([21, 9, 5, 3, 2, 1]);
		expect(t.cells[4]).toEqual([441, 108, 45, 12, 10, 6]);
		expect(t.cells[5]).toEqual([284, 90, 39, 12, 10, 6]);
	});
});

describe('gcd convolution model', () => {
	it('agrees with the definition on random arrays', () => {
		let seed = 12345;
		const rnd = (m: number) => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return seed % m;
		};
		for (let it = 0; it < 60; it++) {
			const n = 1 + rnd(30);
			const a = Array.from({ length: n }, () => rnd(20));
			const b = Array.from({ length: n }, () => rnd(20));
			expect(gcdConvolution(a, b).c).toEqual(gcdConvolutionBrute(a, b));
			expect(multipleMobius(multipleZeta(a))).toEqual(a);
		}
	});
	it('the sample gives 284 90 39 12 10 6', () => {
		expect(gcdConvolution(GCD_A, GCD_B).c).toEqual([284, 90, 39, 12, 10, 6]);
	});
});

describe('visualizer input', () => {
	it('accepts n in range and rejects the rest', () => {
		expect(parseInput('20')).toBe(20);
		expect(parseInput(' 1 ')).toBe(1);
		expect(parseInput('0')).toBeNull();
		expect(parseInput('-5')).toBeNull();
		expect(parseInput('10001')).toBeNull();
		expect(parseInput('12.5')).toBeNull();
		expect(parseInput('abc')).toBeNull();
	});
});
