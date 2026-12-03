import { describe, expect, it } from 'vitest';
import { messages } from './digit-dp';
import { distinctDigits, freeAfterDigit, kthValid, popcountWalk, beautiful, bruteYears, digitSum, divisors2520, segmentSumBytes, bruteCount, countPadded, exampleSteps, freeStatesPerPos, memoBytes, overview, paddedStrip, stepIndex, validAdj, workPerBound } from './figures';

describe('digit dp figures: every number the page prints', () => {
	const steps = exampleSteps();
	const at = stepIndex(steps);

	it('worked example x = 325', () => {
		expect(steps.length).toBe(18);
		expect(at).toEqual({ root: 1, firstLeaf: 3, reuse: 8, tightLeaf: 15, last: 17 });
		expect(steps[at.root].state.limit).toBe(3);
		expect(steps[at.firstLeaf].args).toMatchObject({ name: 'dp(2, 0, 0, 10)', v: 10 });
		expect(steps[5].args).toMatchObject({ name: 'dp(1, 0, 0, 10)', v: 91 });
		expect(steps[7].args).toMatchObject({ name: 'dp(2, 0, 1, 0)', v: 9 });
		expect(steps[at.reuse].args).toMatchObject({ pruned: '1', gained: 72 });
		expect(steps[9].args).toMatchObject({ name: 'dp(1, 0, 1, 1)', v: 81 });
		expect(steps[at.tightLeaf].args).toMatchObject({ name: 'dp(2, 1, 1, 2)', v: 5, skipped: '2', parentAns: 23 });
		expect(steps[16].args).toMatchObject({ name: 'dp(1, 1, 1, 3)', v: 23, parentAns: 276 });
		expect(steps[at.last].args).toMatchObject({ result: 276, computed: 17 });
		// 91 (first digit 0) + 81 (1) + 81 (2) + 23 (3) = 276 = brute force.
		expect(91 + 81 + 81 + 23).toBe(276);
		expect(bruteCount(0, 325, validAdj)).toBe(276);
		expect(bruteCount(123, 321, validAdj)).toBe(171);
		for (const st of steps) expect(messages.vi[st.msg]).toBeTruthy();
	});

	it('overview: the tight path of 347', () => {
		const ov = overview('347');
		expect(ov.branches.map((b) => b.total)).toEqual([300, 40, 7]);
		expect(ov.total).toBe(348);
		expect(ov.total).toBe(bruteCount(0, 347));
		expect(overview('325').total).toBe(326);
	});

	it('counterexample: no started flag', () => {
		expect(bruteCount(0, 100, validAdj)).toBe(91);
		expect(countPadded(100)).toBe(81);
		expect(paddedStrip(7, 3)).toEqual({ values: [0, 0, 7], marks: { 0: 'bad', 1: 'bad' } });
	});

	it('how far it scales', () => {
		expect(memoBytes).toBe(3960);
		expect(freeStatesPerPos).toBe(11);
		expect(workPerBound).toBe(2280);
		// count_up_to(10^18) = 1 + sum_{L=1..18} 9^L
		let c = 1n;
		for (let L = 1n; L <= 18n; L++) c += 9n ** L;
		expect(c).toBe(168856464709124011n);
		expect(bruteYears).toBe(6021); // the page says "about 6 000 years"
		expect(digitSum).toEqual({ states: 1e6, work: 1e7, bytes: 8e6 });
		expect(divisors2520).toBe(48);
		expect(beautiful).toEqual({ states: 2298240, bytes: 18385920 });
		expect(segmentSumBytes).toBe(622592);
	});

	it('going deeper examples', () => {
		expect([kthValid(1), kthValid(10), kthValid(11), kthValid(91), kthValid(92), kthValid(100)]).toEqual([0, 9, 10, 98, 101, 109]);
		expect(bruteCount(0, 99, validAdj)).toBe(91);
		expect(freeAfterDigit(2)).toBe(81);
		const w = popcountWalk(13, 2);
		expect(w).toEqual({ bits: '1101', terms: [3, 2, 1], total: 6 });
		expect(bruteCount(0, 13, (x) => x.toString(2).split('1').length - 1 === 2)).toBe(6);
		// digit sum divisible by 3 in [1, 30]
		expect(bruteCount(1, 30, (x) => String(x).split('').reduce((s, c) => s + +c, 0) % 3 === 0)).toBe(10);
		// segment sum: numbers in [10, 25] with at most 1 distinct digit
		let sum = 0;
		for (let x = 10; x <= 25; x++) if (distinctDigits(x) <= 1) sum += x;
		expect(sum).toBe(33);
		// 55D: divisible by each nonzero digit
		const beaut = (x: number) => String(x).split('').every((c) => c === '0' || x % +c === 0);
		expect(bruteCount(1, 9, beaut)).toBe(9);
		expect(bruteCount(12, 15, beaut)).toBe(2);
		// lucky13: no substring "13" in [0, 100]
		expect(bruteCount(0, 100, (x) => !String(x).includes('13'))).toBe(100);
		expect(bruteCount(0, 200, (x) => !String(x).includes('13'))).toBe(189);
	});
});
