import { describe, expect, it } from 'vitest';
import {
	answer,
	bruteBothWays,
	bruteIncreasesOnly,
	bruteMaxDisjoint,
	EXAMPLE_X,
	EXERCISE_X,
	greedyCount,
	inversions,
	repaired,
	scan,
	SHORT_TRAP,
	START_TRAP,
	strictAnswer,
	wrongNeighbour,
	wrongOverwrite,
} from './reasoning';
import { overview, scanStep } from './figures';

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('Increasing Array model', () => {
	it('greedy equals the brute force on random small arrays', () => {
		for (let seed = 1; seed <= 400; seed++) {
			const r = rng(seed);
			const x = Array.from({ length: 1 + r(7) }, () => 1 + r(6));
			expect(answer(x)).toBe(bruteIncreasesOnly(x));
		}
	});

	it('worked example: the numbers the text prints', () => {
		expect(answer(EXAMPLE_X)).toBe(5);
		expect(repaired(EXAMPLE_X)).toEqual([3, 3, 5, 5, 7]);
		expect(scan(EXAMPLE_X).map((r) => [r.need, r.moves])).toEqual([
			[3, 0],
			[3, 1],
			[5, 1],
			[5, 5],
			[7, 5],
		]);
		expect(scan(EXAMPLE_X).map((r) => r.cost)).toEqual([0, 1, 0, 4, 0]);
		expect(overview('en').answer).toBe(5);
		expect(scanStep(5).title).toContain('3 3 5 5 7');
		expect(repaired([3, 1, 1])).toEqual([3, 3, 3]);
	});

	it('guided exercise table', () => {
		expect(scan(EXERCISE_X).map((r) => [r.x, r.need, r.moves])).toEqual([
			[4, 4, 0],
			[1, 4, 3],
			[3, 4, 4],
			[2, 4, 6],
			[6, 6, 6],
			[5, 6, 7],
		]);
		expect(repaired(EXERCISE_X)).toEqual([4, 4, 4, 4, 6, 6]);
		expect(wrongNeighbour(EXERCISE_X)).toBe(5);
	});

	it('limits and overflow numbers', () => {
		const n = 200000;
		expect(BigInt(n - 1) * BigInt(1e9 - 1)).toBe(199998999800001n);
		expect((n * (n - 1)) / 2).toBe(19999900000);
		expect(answer([1e9, 1, 1, 1])).toBe(2999999997);
		expect(answer([1e9, 1, 1, 1, 1, 1, 1, 1])).toBe(6999999993);
		expect(2999999997).toBeGreaterThan(2 ** 31 - 1);
		expect(answer([5, 4, 3, 2, 1])).toBe(10);
		expect(answer([3, 1, 3, 1, 3])).toBe(4);
		// n = 5000, O(n^2 log n)
		expect(Math.round(5000 ** 2 * Math.log2(5000) / 1e8)).toBe(3);
		// 256 MB of int / long long
		expect(Math.round((256 * 2 ** 20) / 4 / 1e6)).toBe(67);
		expect(Math.round((256 * 2 ** 20) / 8 / 1e6)).toBe(34);
	});

	it('wrong reasoning: the tests that expose each mistake', () => {
		expect(wrongNeighbour([3, 1, 1])).toBe(2);
		expect(answer([3, 1, 1])).toBe(4);
		expect(wrongOverwrite([3, 1, 2])).toBe(2);
		expect(answer([3, 1, 2])).toBe(3);
		expect(wrongOverwrite([5, 4, 3, 2, 1])).toBe(4);
		// with at most two elements the left neighbour is the prefix maximum: the wrong code is still right
		for (let a = 1; a <= 5; a++) for (let b = 1; b <= 5; b++) expect(wrongNeighbour([a, b])).toBe(answer([a, b]));
	});

	it('counterexamples when a condition is dropped', () => {
		expect(answer([3, 1, 1])).toBe(4);
		expect(bruteBothWays([3, 1, 1])).toBe(2);
		expect(answer([1, 1])).toBe(0);
		expect(strictAnswer([1, 1])).toBe(1);
	});

	it('monovariant and exchange examples', () => {
		expect(inversions([4, 3, 2, 1])).toBe(6);
		expect(greedyCount(START_TRAP, 'start')).toBe(1);
		expect(bruteMaxDisjoint(START_TRAP)).toBe(2);
		expect(greedyCount(SHORT_TRAP, 'length')).toBe(1);
		expect(bruteMaxDisjoint(SHORT_TRAP)).toBe(2);
		expect(greedyCount(START_TRAP, 'end')).toBe(2);
		expect(greedyCount(SHORT_TRAP, 'end')).toBe(2);
		for (let seed = 1; seed <= 200; seed++) {
			const r = rng(seed);
			const iv = Array.from({ length: 1 + r(6) }, (): [number, number] => {
				const a = r(10);
				return [a, a + 1 + r(5)];
			});
			expect(greedyCount(iv, 'end')).toBe(bruteMaxDisjoint(iv));
		}
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		expect(4 * 2e5).toBe(800_000); // storing all values as int: 0.8 MB
	});
});
