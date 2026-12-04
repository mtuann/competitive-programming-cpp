import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { WALK_CODE, bruteBounds, continuedFraction, convergents, fr, gcd, messages, sbEncode, show, walk, walkSteps } from './stern-brocot';
import { convergentTable, counterexample, euclidTable, numbers, overview, walkIndex, walkStepsExample } from './figures';

describe('stern-brocot model', () => {
	it('best_bounds equals the brute force for small boxes', () => {
		for (let n = 1; n <= 12; n++)
			for (let y = 1; y <= 14; y++)
				for (let x = 0; x <= 30; x++) {
					const w = walk(n, x, y);
					const [lo, hi] = bruteBounds(x, y, n, n);
					expect([show(w.lo), show(w.hi)]).toEqual([show(lo), show(hi)]);
				}
	});
	it('continued fractions, convergents and the determinant identity', () => {
		for (let q = 1; q <= 60; q++)
			for (let p = 0; p <= 90; p++) {
				const c = convergents(continuedFraction(p, q));
				const g = gcd(p, q);
				expect(c[c.length - 1]).toEqual(fr(p / g, q / g));
				let prev = fr(1, 0);
				c.forEach((f, i) => {
					expect(f.p * prev.q - prev.p * f.q).toBe(i % 2 === 0 ? -1 : 1);
					prev = f;
				});
			}
	});
	it('numbers printed on the page', () => {
		const n = numbers();
		expect(n.cf).toEqual([4, 2, 6, 7]);
		expect(n.convergents).toEqual(['4/1', '9/2', '58/13', '415/93']);
		expect(n.runs).toEqual(['R4', 'L2', 'R5', 'L0', 'R0', 'L0']);
		expect(n.answer).toEqual(['49/11', '9/2']);
		expect(n.sample1).toEqual(['2/7', '1/3']);
		expect(n.sample1Runs).toEqual(['R0', 'L3', 'R2', 'L0', 'R0', 'L0']);
		expect(n.path35).toBe('L1 R1 L1');
		expect(n.path511).toBe('L2 R4');
		// limits of the worked example's runs (cross, box)
		expect(walk(50, 415, 93).runs.map((r) => [r.cross, r.box])).toEqual([[4, 50], [2, 12], [6, 5], [0, 0], [1, 0], [0, 0]]);
		// guided exercise inputs
		expect(walk(1000, 1, 1000)).toMatchObject({ end: 'hi', runs: [{ k: 0 }, { k: 1000 }] });
		expect(show(walk(6, 4, 6).lo)).toBe('2/3');
		expect(walk(6, 4, 6).end).toBe('lo');
		const fib = walk(100, 89, 55);
		expect(fib.end).toBe('lo');
		expect(fib.runs.map((r) => r.k)).toEqual(continuedFraction(89, 55));
		expect(continuedFraction(89, 55)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 2]);
		expect(sbEncode(89, 55).map((r) => r.n)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 1]);
		// semiconvergent of pi (Common Mistakes / Going Deeper): q <= 100 gives 311/99 and 22/7
		const pi = walk(0, 314159265, 100000000, 1000000, 100);
		expect([show(pi.lo), show(pi.hi)]).toEqual(['311/99', '22/7']);
	});
	it('steps, figures, messages', () => {
		const s = walkStepsExample();
		expect(missingMessages(s, messages)).toEqual([]);
		const ix = walkIndex();
		expect(ix.total).toBe(8);
		expect(s[ix.r1].vars).toMatchObject({ k: 4, lo: '4/1' });
		expect(s[ix.r2].vars).toMatchObject({ k: 2, hi: '9/2' });
		expect(s[ix.r3].vars).toMatchObject({ k: 5, cross: 6, box: 5, lo: '49/11' });
		expect(s[ix.stop].vars).toMatchObject({ lo: '49/11', hi: '9/2', m: '58/13' });
		for (const [n, x, y] of [[7, 3, 10], [9, 3, 6], [2, 7, 3], [1, 1, 1], [1000, 1, 1000], [6, 4, 6], [100, 89, 55], [5, 0, 3]])
			expect(missingMessages(collect(walkSteps(n, x, y)), messages)).toEqual([]);
		expect(WALK_CODE).toContain('lo = step(lo, k1, hi);');
		expect(euclidTable('en').cells).toEqual([[415, 93, 4, 43], [93, 43, 2, 7], [43, 7, 6, 1], [7, 1, 7, 0]]);
		expect(convergentTable('en').cells[3]).toEqual(['', '', '-1', '+1', '-1', '+1']);
		const ce = counterexample('vi');
		expect(ce.cells[1][1]).toBe('4,4545');
		expect(counterexample('en').cells.map((r) => r[2])).toEqual(['0.4624 ✗ shortcut', '0.0078 ★', '0.0008']);
		const ov = overview();
		expect(ov.length).toBe(15);
		expect(ov.filter((x) => x.edgeLabel).map((x) => `${x.edgeLabel}:${x.id}`)).toEqual(['L:1/2', 'R:2/3', 'L:3/5']);
	});
});
