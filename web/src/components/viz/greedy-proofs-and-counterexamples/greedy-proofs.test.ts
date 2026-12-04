import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import {
	BREAKER,
	RULES,
	SAMPLE,
	TALL_BREAKER,
	TOWERS_CODE,
	breakCount,
	brute,
	greedyChain,
	lnds,
	simulate,
	staysAhead,
	topsStaySorted,
	towersDemo,
} from './towers';
import { largestOnSample, overview, stepIndex } from './figures';
import {
	dpCoins,
	greedyCoins,
	knapsackBrute,
	knapsackRatioGreedy,
	kozenZaksLimit,
	readingBooks,
	readingBooksBrute,
	readingSchedule,
	scheduleValid,
	smallestCounterexample,
} from './moves';

describe('towers demo', () => {
	it('satisfies the engine contract', () => {
		checkDemoContract(expect, towersDemo, { minSteps: 6, maxSteps: 80 });
	});

	it('the code panel is the solution loop', () => {
		const lines = TOWERS_CODE.split('\n');
		expect(lines[0].startsWith('multiset<int> tops;')).toBe(true);
		expect(TOWERS_CODE).toContain('auto it = tops.upper_bound(k);');
		expect(lines.at(-1)).toBe("cout << tops.size() << '\\n';");
		expect(lines.length).toBe(9);
	});

	it('the visualizer ends with the greedy count and a chain of that length', () => {
		const rnd = seeded(3);
		for (let k = 0; k < 300; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 8) }, () => randInt(rnd, 1, 5));
			const steps = stepsOf(towersDemo, a, 'en');
			const last = steps.at(-1)!;
			expect(last.msg).toBe('done');
			expect(last.vars!.towers).toBe(brute(a));
			expect(steps.length).toBe(2 * a.length + 2);
		}
	});
});

describe('the rules against the brute force', () => {
	it('smallest top (and first tower) always match; tops stay sorted; the chain is a certificate', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 800; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 8) }, () => randInt(rnd, 1, 5));
			const opt = brute(a);
			expect(simulate(a, 'smallest').count).toBe(opt);
			expect(simulate(a, 'first').count).toBe(opt);
			expect(lnds(a).length).toBe(opt);
			expect(topsStaySorted(a)).toBe(true);
			const chain = greedyChain(a);
			expect(chain.length).toBe(opt);
			for (let q = 1; q < chain.length; q++) {
				expect(chain[q - 1]).toBeLessThan(chain[q]);
				expect(a[chain[q - 1]]).toBeLessThanOrEqual(a[chain[q]]);
			}
		}
	});

	it('greedy stays ahead of every strategy (exhaustive, n <= 6, values 1..3)', () => {
		const rnd = seeded(12);
		for (let k = 0; k < 120; k++) {
			const a = Array.from({ length: randInt(rnd, 1, 6) }, () => randInt(rnd, 1, 3));
			expect(staysAhead(a)).toBe(true);
		}
		expect(staysAhead(SAMPLE)).toBe(true);
		expect(staysAhead(BREAKER)).toBe(true);
	});

	it('the numbers the page prints about breaking rules', () => {
		// no input of length <= 3 (values 1..4) breaks "largest top"; "tallest tower" survives length 4 too
		for (let n = 1; n <= 3; n++) expect(breakCount('largest', n, 4).bad).toBe(0);
		for (let n = 1; n <= 4; n++) expect(breakCount('tallest', n, 4).bad).toBe(0);
		expect(breakCount('largest', 4, 4)).toEqual({ bad: 5, total: 256, first: [2, 3, 1, 2] });
		expect(breakCount('largest', 5, 4).bad).toBe(48);
		expect(breakCount('tallest', 5, 4)).toEqual({ bad: 1, total: 1024, first: TALL_BREAKER });
		expect(breakCount('ge', 2, 4).first).toEqual([1, 1]);
		expect(breakCount('smallest', 6, 4).bad).toBe(0);
		expect(simulate(BREAKER, 'largest').count).toBe(3);
		expect(simulate(TALL_BREAKER, 'tallest').count).toBe(3);
		expect(brute(TALL_BREAKER)).toBe(2);
		expect(brute(BREAKER)).toBe(2);
		// the sample: "largest top" fails it, "tallest tower" passes it
		expect(simulate(SAMPLE, 'largest').count).toBe(3);
		expect(simulate(SAMPLE, 'tallest').count).toBe(2);
		expect(simulate(SAMPLE, 'smallest').towers).toEqual([[3, 2, 1], [8, 5]]);
		expect(simulate(SAMPLE, 'largest').towers).toEqual([[3, 1], [8, 2], [5]]);
		expect(simulate([1, 1], 'ge').count).toBe(1);
		expect(brute([1, 1])).toBe(2);
		expect(RULES.length).toBe(5);
	});

	it('figures', () => {
		const ov = overview('en');
		expect(ov.counts).toEqual({ largest: 3, smallest: 2, brute: 2 });
		expect(ov.rows[1].values).toEqual(['T1', 'T2', 'T2', 'T3']);
		expect(ov.rows[2].values).toEqual(['T1', 'T2', 'T1', 'T2']);
		const wr = largestOnSample('vi');
		expect([wr.count, wr.optimum]).toEqual([3, 2]);
		expect(stepIndex()).toEqual({ total: 12, open8: 4, find2: 5, onto1: 8, onto5: 10, done: 11 });
		const steps = stepsOf(towersDemo, SAMPLE, 'en');
		expect(steps[stepIndex().find2].args).toEqual({ t: 3, tw: 1 });
		expect(steps[stepIndex().done].args!.chain).toBe('3 ≤ 8');
		expect(steps[stepIndex().onto5].args).toEqual({ t: 8, tw: 2 });
	});
});

describe('going deeper', () => {
	it('Reading Books: bound and construction', () => {
		expect(readingBooks([2, 8, 3])).toBe(16);
		expect(readingBooks([3, 3, 4])).toBe(10);
		const rnd = seeded(21);
		for (let k = 0; k < 400; k++) {
			const t = Array.from({ length: randInt(rnd, 1, 7) }, () => randInt(rnd, 1, 20));
			const sch = readingSchedule(t);
			expect(scheduleValid(t, sch)).toBe(true);
			expect(sch.end).toBe(readingBooks(t));
		}
		for (let k = 0; k < 40; k++) {
			const t = Array.from({ length: randInt(rnd, 1, 3) }, () => randInt(rnd, 1, 3));
			expect(readingBooksBrute(t)).toBe(readingBooks(t));
		}
		// the tempting answer "sum of the times" is wrong when one book dominates
		expect([2, 8, 3].reduce((p, q) => p + q, 0)).toBe(13);
	});

	it('coin systems', () => {
		expect(greedyCoins([1, 5, 7], 11)).toBe(5);
		expect(dpCoins([1, 5, 7], 11)).toBe(3);
		expect(smallestCounterexample([1, 5, 7], 100)).toBe(10);
		expect(greedyCoins([1, 3, 4], 6)).toBe(3);
		expect(dpCoins([1, 3, 4], 6)).toBe(2);
		expect(smallestCounterexample([1, 3, 4], 100)).toBe(6);
		expect(smallestCounterexample([1, 5, 10, 25], 1000)).toBeNull();
		expect(smallestCounterexample([1, 2, 5, 10, 20, 50, 100, 200, 500], 2000)).toBeNull();
		expect(greedyCoins([2, 5], 6)).toBe(Infinity);
		expect(dpCoins([2, 5], 6)).toBe(3);
		// Kozen-Zaks: when a counterexample exists, the smallest is below the two largest coins' sum
		const rnd = seeded(31);
		for (let k = 0; k < 300; k++) {
			const set = new Set<number>([1]);
			const m = randInt(rnd, 2, 5);
			while (set.size < m) set.add(randInt(rnd, 2, 30));
			const coins = [...set];
			const far = smallestCounterexample(coins, 200);
			const near = smallestCounterexample(coins, kozenZaksLimit(coins) - 1);
			expect(near).toBe(far);
		}
	});

	it('0/1 knapsack: best ratio first fails', () => {
		const items = [
			{ w: 10, v: 60 },
			{ w: 20, v: 100 },
			{ w: 30, v: 120 },
		];
		expect(knapsackRatioGreedy(items, 50)).toBe(160);
		expect(knapsackBrute(items, 50)).toBe(220);
	});
});

describe('guided exercise', () => {
	it('the predicted runs', () => {
		expect(simulate([2, 3, 1, 2], 'smallest').towers).toEqual([[2, 1], [3, 2]]);
		expect(simulate([5, 5, 5], 'smallest').count).toBe(3);
		expect(simulate([4, 3, 2, 1], 'smallest').count).toBe(1);
		expect(simulate([1, 2, 3, 4], 'smallest').count).toBe(4);
		expect(lnds([4, 1, 3, 2, 2, 5]).length).toBe(4);
		expect(simulate([4, 1, 3, 2, 2, 5], 'smallest').count).toBe(4);
	});
});
