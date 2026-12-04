import { describe, expect, it } from 'vitest';
import { backStep, candidateStrip, dpTable, overview, shiftStep } from './figures';
import {
	bruteStrict,
	candidates,
	farthestBrute,
	farthestRotated,
	farthestWrong,
	inversions,
	MANHATTAN_PTS,
	raiseOnly,
	SAMPLE1,
	SAMPLE2,
	shift,
	solve,
	solveCandidatesFromInput,
	strictOverInputValues,
	topicsBrute,
	topicsSorted,
	type Pt,
} from './model';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('713C model', () => {
	it('the two rewrites agree with the brute force on random small arrays', () => {
		for (let seed = 1; seed <= 300; seed++) {
			const r = rng(seed);
			const a = Array.from({ length: 1 + r(7) }, () => 1 + r(10));
			const s = solve(a);
			expect(s.answer).toBe(bruteStrict(a));
			// the reconstruction is strictly increasing and costs the answer
			for (let i = 1; i < a.length; i++) expect(s.target[i]).toBeGreaterThan(s.target[i - 1]);
			expect(a.reduce((acc, x, i) => acc + Math.abs(x - s.target[i]), 0)).toBe(s.answer);
		}
	});

	it('samples and the worked-example numbers', () => {
		const s = solve(SAMPLE1);
		expect(s.answer).toBe(9);
		expect(solve(SAMPLE2).answer).toBe(12);
		expect(shift(SAMPLE1)).toEqual([1, -1, 2, 7, 0, 3, 4]);
		expect(candidates(shift(SAMPLE1))).toEqual([-1, 0, 1, 2, 3, 4, 7]);
		expect(s.rows[0]).toEqual([2, 1, 0, 1, 2, 3, 6]);
		expect(s.rows[1]).toEqual([2, 2, 2, 3, 4, 5, 8]);
		expect(s.rows[3]).toEqual([13, 11, 9, 7, 6, 5, 2]);
		expect(s.rows[6]).toEqual([23, 18, 15, 12, 10, 9, 12]);
		expect(s.fit).toEqual([1, 1, 2, 3, 3, 3, 4]);
		expect(s.target).toEqual([2, 3, 5, 7, 8, 9, 11]);
		// the official note's target is another optimum
		const note = [2, 3, 5, 6, 7, 9, 11];
		expect(SAMPLE1.reduce((acc, x, i) => acc + Math.abs(x - note[i]), 0)).toBe(9);
		expect(solve(SAMPLE2).target).toEqual([1, 2, 3, 4, 5]);
		expect(SAMPLE1.length * SAMPLE1.length).toBe(49);
	});

	it('wrong reasoning: the numbers the page prints', () => {
		expect(solve(SAMPLE1, false).answer).toBe(7); // no shift: non-decreasing only
		expect(solve(SAMPLE1, false).target).toEqual([2, 2, 5, 9, 9, 9, 11]);
		expect(raiseOnly(SAMPLE1)).toBe(16);
		expect(raiseOnly(SAMPLE2)).toBe(20);
		expect(strictOverInputValues([1, 1])).toBe(Infinity);
		expect(solveCandidatesFromInput([1, 1])).toBe(3);
		expect(solveCandidatesFromInput(SAMPLE1)).toBe(11);
		expect(bruteStrict([1, 1])).toBe(1);
		expect(strictOverInputValues(SAMPLE1)).toBe(Infinity);
		expect(bruteStrict([3, 3, 1])).toBe(4);
		expect(solve([3, 3, 1]).target).toEqual([2, 3, 4]);
		expect(solve([1, 1, 1]).target).toEqual([0, 1, 2]);
		expect(solve([7, 7, 7, 7, 7]).answer).toBe(6);
	});

	it('Manhattan: rotation equals the definition, the per-axis formula does not', () => {
		expect(farthestBrute(MANHATTAN_PTS)).toBe(4);
		expect(farthestRotated(MANHATTAN_PTS)).toBe(4);
		expect(farthestWrong(MANHATTAN_PTS)).toBe(6);
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			const p: Pt[] = Array.from({ length: 1 + r(6) }, () => [r(21) - 10, r(21) - 10]);
			expect(farthestRotated(p)).toBe(farthestBrute(p));
		}
	});

	it('sorting: fine for a symmetric pair condition, wrong for an order-dependent one', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			const n = 1 + r(7);
			const a = Array.from({ length: n }, () => 1 + r(9));
			const b = Array.from({ length: n }, () => 1 + r(9));
			expect(topicsSorted(a, b)).toBe(topicsBrute(a, b));
		}
		expect(inversions([2, 1])).toBe(1);
		expect(inversions([1, 2])).toBe(0);
	});
});

describe('figures', () => {
	it('print the model numbers', () => {
		const o = overview('en');
		expect(o.original.subs).toEqual(['→ 2', '→ 3', '→ 5', '→ 7', '→ 8', '→ 9', '→ 11']);
		expect(o.rewritten.subs).toEqual(['→ 1', '→ 1', '→ 2', '→ 3', '→ 3', '→ 3', '→ 4']);
		expect(o.original.caption).toContain('cost 9');
		expect(shiftStep('en').b.values).toEqual([1, -1, 2, 7, 0, 3, 4]);
		expect(candidateStrip('en').values).toEqual([-1, 0, 1, 2, 3, 4, 7]);
		expect(dpTable('en', 2).rows[2]).toEqual(['', '', '', '', '', '', '']);
		expect(dpTable('en', 7).title).toBe('last row: minimum 9; green = one optimal choice per row');
		expect(Object.keys(dpTable('en', 7).marks)).toEqual(['0,2', '1,2', '2,3', '3,4', '4,4', '5,4', '6,5']);
		expect(backStep('en').target.values).toEqual([2, 3, 5, 7, 8, 9, 11]);
		expect(backStep('vi').target.title).toBe('dãy đích c[i] = dãy xấp xỉ + i (tăng ngặt), chi phí 9');
	});
});
