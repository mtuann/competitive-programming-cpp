import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { formatPref, parsePref, randomPref } from './gale-shapley';
import { allStable, blockingPairs, EXAMPLE, firstCome, gsAnswer, gsDef, gsFrames, gsRun, minRankSum, scale } from './figures';

describe('Gale-Shapley on the UVa 1175 sample', () => {
	it('prints the numbers of the page', () => {
		const r = gsAnswer();
		expect(r.match_p).toEqual([0, 1, 2, 5, 3, 4]);
		expect(r.proposals).toBe(7);
		expect(r.events).toEqual(['1→1′ take', '2→5′ take', '3→3′ take', '4→3′ swap 3', '3→5′ swap 2', '2→2′ take', '5→4′ take']);
	});
	it('frames', () => {
		const st = gsRun();
		const f = gsFrames();
		expect(st[f.firstTake].args).toMatchObject({ p: 1, a: 1 });
		expect(st[f.firstSwap].args).toMatchObject({ p: 4, a: 3, q: 3, rp: 3, rq: 4 });
		expect(st[f.secondSwap].args).toMatchObject({ p: 3, a: 5, q: 2, rp: 2, rq: 3 });
		expect(st[f.afterChain].args).toMatchObject({ p: 2, a: 2 });
		expect(missingMessages(st, gsDef.messages)).toEqual([]);
	});
	it('the four stable matchings, the two optimal ones, and the counterexamples', () => {
		const all = allStable(EXAMPLE).map((m) => m.slice(1));
		expect(all).toEqual([
			[1, 2, 5, 3, 4],
			[1, 3, 2, 4, 5],
			[1, 4, 2, 3, 5],
			[3, 1, 2, 4, 5],
		]);
		const rank = (p: number, a: number) => EXAMPLE.prop[p - 1].indexOf(a);
		// girl-optimal: every girl's partner in the GS result is her best over all stable matchings
		const gs = gsAnswer().match_p;
		for (const m of all) for (let p = 1; p <= 5; p += 1) expect(rank(p, gs[p])).toBeLessThanOrEqual(rank(p, m[p - 1]));
		const mr = minRankSum(EXAMPLE);
		expect(mr.mp.slice(1)).toEqual([1, 2, 3, 4, 5]);
		expect(mr.sum).toBe(20);
		expect(blockingPairs(EXAMPLE, mr.mp)).toEqual([[4, 3]]);
		const gsSum = [1, 2, 3, 4, 5].reduce((s, p) => s + rank(p, gs[p]) + 1 + EXAMPLE.acc[gs[p] - 1].indexOf(p) + 1, 0);
		expect(gsSum).toBe(22);
		const fc = firstCome(EXAMPLE);
		expect(fc.slice(1)).toEqual([1, 5, 3, 4, 2]);
		expect(blockingPairs(EXAMPLE, fc)).toEqual([[4, 3], [5, 1], [5, 5]]);
	});
});

describe('Gale-Shapley vs brute force', () => {
	it('random inputs: stable and proposer-optimal; parse round-trip', () => {
		let seed = 11;
		const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
		for (let t = 0; t < 200; t += 1) {
			const x = randomPref(rand);
			const p = parsePref(formatPref(x));
			expect(p.ok && p.input).toEqual(x);
			const r = gsAnswer(x);
			expect(blockingPairs(x, r.match_p)).toEqual([]);
			const rank = (q: number, a: number) => x.prop[q - 1].indexOf(a);
			for (const m of allStable(x)) for (let q = 1; q <= x.n; q += 1) expect(rank(q, r.match_p[q])).toBeLessThanOrEqual(rank(q, m[q]));
			expect(r.proposals).toBeLessThanOrEqual(x.n * x.n - x.n + 1);
		}
		expect(parsePref('2: 1 2 / 1 1 ; 1 2 / 2 1').ok).toBe(false);
		expect(parsePref('2: 1 2 / 2 1').ok).toBe(false);
	});
	it('scale', () => {
		expect(scale(1000)).toEqual({ proposals: 999_001, rankBytes: 4_032_028, numbers: 2_000_000 });
	});
});
