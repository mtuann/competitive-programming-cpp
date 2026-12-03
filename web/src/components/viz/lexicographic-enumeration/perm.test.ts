import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { overview, rankRows, rankSteps, scaleNumbers, stepIndex, unrankRows, exampleSteps } from './figures';
import { allPermutations, fact, kthPermutation, parseQuery, permDemo, permSteps, permutationRank } from './perm';
import { collect } from '../kit/types';

describe('lexicographic enumeration model', () => {
	it('unrank and rank match the full list for n <= 6', () => {
		for (let n = 1; n <= 6; n++) {
			const all = allPermutations(n);
			expect(all.length).toBe(fact(n));
			all.forEach((p, r) => {
				expect(kthPermutation(n, r)).toEqual(p);
				expect(permutationRank(p)).toBe(r);
			});
		}
	});
	it('demo contract', () => {
		checkDemoContract(expect, permDemo);
		expect(parseQuery('1 4 25').ok).toBe(false);
		expect(parseQuery('2 3 1 1 2').ok).toBe(false);
		expect(parseQuery('1 9 1').ok).toBe(false);
	});
	it('the steps end with the right answers', () => {
		const s = collect(permSteps({ type: 1, n: 5, k: 42 }, 'en'));
		expect(s.at(-1)!.args?.perm).toBe('2 4 5 3 1');
		const t = rankSteps('vi');
		expect(t.at(-1)!.args?.k).toBe(42);
		const small = collect(permSteps({ type: 1, n: 6, k: 3 }, 'en'));
		expect(small.some((x) => x.msg === 'prefix')).toBe(true);
	});
	it('worked example numbers', () => {
		expect(unrankRows().map((r) => [r.r, r.block, r.d, r.v])).toEqual([
			[14, 6, 2, 3],
			[2, 2, 1, 2],
			[0, 1, 0, 1],
			[0, 1, 0, 4],
		]);
		expect(rankRows().map((r) => [r.v, r.smaller, r.block, r.add, r.total])).toEqual([
			[2, 1, 24, 24, 24],
			[4, 2, 6, 12, 36],
			[5, 2, 2, 4, 40],
			[3, 1, 1, 1, 41],
			[1, 0, 1, 0, 41],
		]);
		const ix = stepIndex();
		expect([ix.choose0, ix.place0, ix.choose1, ix.place1, ix.done, ix.total]).toEqual([1, 2, 3, 4, 9, 10]);
		expect(exampleSteps('en')[ix.done].args?.perm).toBe('3 2 1 4');
		expect(overview('en').rows[0].values).toEqual(['123', '132', '213', '231', '312', '321']);
	});
	it('scale numbers', () => {
		const s = scaleNumbers();
		expect(s.f20).toBe('2432902008176640000');
		expect(s.f21).toBe('51090942171709440000');
		expect(s.maxFit).toBe(20);
		expect(s.mFor1e18).toBe(20);
		expect(s.totalOps).toBe(400000);
		expect(s.rankSample).toBe(41);
	});
});
