import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { stepsOf } from '../kit/stepper/demo';
import { seeded, randInt } from '../kit/stepper/demo';
import {
	EXAMPLE,
	SAMPLE,
	THREE_SUM_CODE,
	bruteExists,
	comparisonsPerFixed,
	solve,
	solveReuse,
	solveUnsorted,
	sortedOf,
	threeSumDemo,
} from './three-sum';
import { overview, stepIndex } from './figures';
import {
	harmonicWork,
	increasingTriplesBrute,
	increasingTriplesFixMiddle,
	maxPairGcdBrute,
	maxPairGcdByAnswer,
	pleasantPairsBrute,
	pleasantPairsFix,
	trianglesBrute,
	trianglesFixMax,
	walkCost,
} from './moves';

describe('three-sum demo', () => {
	it('satisfies the engine contract', () => {
		checkDemoContract(expect, threeSumDemo, { minSteps: 6, maxSteps: 80 });
	});

	it('the code panel is the solution loop', () => {
		expect(THREE_SUM_CODE.split('\n')[0]).toBe('sort(a.begin(), a.end());');
		expect(THREE_SUM_CODE).toContain('int l = i + 1, r = n - 1;');
		expect(THREE_SUM_CODE.trim().endsWith('cout << "IMPOSSIBLE\\n";')).toBe(true);
	});

	it('agrees with the triple loop on random inputs; any answer printed is valid', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 600; k++) {
			const n = randInt(rnd, 1, 8);
			const a = Array.from({ length: n }, () => randInt(rnd, 1, 10));
			const x = randInt(rnd, 3, 30);
			const t = solve({ a, x });
			expect(t.answer !== null).toBe(bruteExists({ a, x }));
			if (t.answer) {
				expect(new Set(t.answer).size).toBe(3);
				expect(t.answer.reduce((s, p) => s + a[p - 1], 0)).toBe(x);
			}
			const last = stepsOf(threeSumDemo, { a, x }, 'en').at(-1)!;
			expect(last.msg).toBe(t.answer ? 'found' : 'impossible');
		}
	});

	it('worked example: the numbers the page prints', () => {
		expect(sortedOf(EXAMPLE.a).map((p) => p.v)).toEqual([1, 2, 4, 7, 9, 13]);
		expect(sortedOf(EXAMPLE.a).map((p) => p.pos)).toEqual([6, 4, 2, 5, 1, 3]);
		const t = solve(EXAMPLE);
		expect(t.answer).toEqual([2, 5, 1]);
		expect(t.comparisons).toBe(9);
		expect(comparisonsPerFixed(EXAMPLE)).toEqual([4, 3, 2]);
		const ix = stepIndex();
		expect(ix).toEqual({ total: 15, fix0: 1, end0: 6, end1: 11, fix2: 12, found: 14 });
		const ov = overview('en');
		expect(ov.total).toBe(9);
		expect(solve(SAMPLE).answer).toEqual([4, 1, 3]);
	});

	it('Wrong Reasoning 1 and 2', () => {
		expect(solveReuse({ a: [3, 3, 5], x: 9 })).toEqual([1, 1, 2]);
		expect(bruteExists({ a: [3, 3, 5], x: 9 })).toBe(false);
		expect(solveReuse({ a: [5, 2, 3], x: 11 })).not.toBeNull();
		expect(bruteExists({ a: [5, 2, 3], x: 11 })).toBe(false);
		expect(solveUnsorted(SAMPLE)).toBeNull();
		expect(bruteExists(SAMPLE)).toBe(true);
		// Wrong Reasoning 3: the int sum
		expect(1_000_000_000 + 999_999_999 + 700_000_000).toBeGreaterThan(2 ** 31 - 1);
	});
});

describe('variants', () => {
	it('triangles by fixing the largest side', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 300; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 9) }, () => randInt(rnd, 1, 12));
			expect(trianglesFixMax(a)).toBe(trianglesBrute(a));
		}
		expect(trianglesFixMax([2, 3, 4, 5, 9])).toBe(3);
	});

	it('increasing triples by fixing the middle', () => {
		const rnd = seeded(6);
		for (let k = 0; k < 300; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 9) }, () => randInt(rnd, 1, 9));
			expect(increasingTriplesFixMiddle(a).total).toBe(increasingTriplesBrute(a));
		}
		const r = increasingTriplesFixMiddle([2, 5, 3, 4, 1, 6]);
		expect(r.perMiddle).toEqual([0, 1, 2, 2, 0, 0]);
		expect(r.total).toBe(5);
	});

	it('largest pair gcd by iterating the answer', () => {
		const rnd = seeded(8);
		for (let k = 0; k < 200; k++) {
			const x = Array.from({ length: randInt(rnd, 2, 8) }, () => randInt(rnd, 1, 60));
			expect(maxPairGcdByAnswer(x).answer).toBe(maxPairGcdBrute(x));
		}
		expect(maxPairGcdByAnswer([3, 14, 15, 7, 9]).answer).toBe(7);
		expect(harmonicWork(1_000_000)).toBe(13970034);
	});

	it('Pleasant Pairs by fixing i and walking multiples', () => {
		const rnd = seeded(9);
		for (let k = 0; k < 200; k++) {
			const n = randInt(rnd, 2, 12);
			const pool = Array.from({ length: 2 * n }, (_, q) => q + 1);
			for (let q = pool.length - 1; q > 0; q--) {
				const j = randInt(rnd, 0, q);
				[pool[q], pool[j]] = [pool[j], pool[q]];
			}
			const a = pool.slice(0, n);
			expect(pleasantPairsFix(a).count).toBe(pleasantPairsBrute(a));
		}
		expect(pleasantPairsBrute([3, 1])).toBe(1);
		expect(pleasantPairsBrute([6, 1, 5])).toBe(1);
		expect(pleasantPairsBrute([3, 1, 5, 9, 2])).toBe(3);
	});

	it('sqrt threshold costs', () => {
		expect(walkCost(500000, 708)).toBe(707);
		expect(Math.floor(Math.sqrt(500000))).toBe(707);
	});
});

describe('guided exercise', () => {
	it('the predicted runs', () => {
		expect(solve({ a: [3, 3, 5], x: 9 })).toEqual({ answer: null, comparisons: 1, fixed: 3 });
		expect(solve(SAMPLE)).toEqual({ answer: [4, 1, 3], comparisons: 2, fixed: 1 });
		const first = stepsOf(threeSumDemo, EXAMPLE, 'en')[2];
		expect(first.msg).toBe('less');
	});
});
