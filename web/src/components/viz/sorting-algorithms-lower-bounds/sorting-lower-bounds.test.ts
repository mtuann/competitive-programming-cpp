import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { EXAMPLE, MS_CODE, countPairs, mergeSortDemo, mergeSortSteps, msMessages, trace } from './mergesort';
import { decisionTree, decisionTreeSorts, heapNumbers, numbers, overview, partitionCosts, partitionFigure, radixFigure, stepIndex } from './figures';
import { heapsort, hoare, lomuto, quicksortVisits, radixPasses, threeWay } from './partitions';

describe('merge sort demo', () => {
	it('meets the demo contract', () => {
		checkDemoContract(expect, mergeSortDemo);
		checkErrors(expect, mergeSortDemo, [{ a: '' }, { a: '1 2 x' }, { a: '1 2 3 4 5 6 7 8 9 10 11' }, { a: '100' }, { a: '1.5' }]);
	});

	it('counts inversions, sorts, and every step has a message (random inputs with duplicates)', () => {
		const r = seeded(42);
		for (let t = 0; t < 1500; t++) {
			const n = 1 + Math.floor(r() * 10);
			const a = Array.from({ length: n }, () => Math.floor(r() * (r() < 0.5 ? 4 : 50)));
			const res = trace({ a });
			expect(res.inversions).toBe(countPairs(a));
			expect(res.sorted).toEqual([...a].sort((x, y) => x - y));
			const steps = collect(mergeSortSteps({ a }, 'en'), 1000);
			expect(missingMessages(steps, msMessages)).toEqual([]);
			const last = steps[steps.length - 1];
			expect(last.msg).toBe('done');
			expect(last.args?.total).toBe(res.inversions);
			expect(last.args?.cmp).toBe(res.comparisons);
		}
	});

	it('code panel is the template function', () => {
		expect(MS_CODE).toContain('long long merge_count(vector<T> &a, vector<T> &tmp, int lo, int hi)');
		expect(MS_CODE).toContain('inv += mid - i;');
	});
});

describe('page numbers', () => {
	it('worked example 5 2 8 4 7 1 3 6', () => {
		const N = numbers();
		expect(EXAMPLE.a).toEqual([5, 2, 8, 4, 7, 1, 3, 6]);
		expect(N.inversions).toBe(15);
		expect(N.pairs).toBe(15);
		expect(N.comparisons).toBe(17);
		// [lo, hi, cross] in the order the merges finish
		expect(N.merges).toEqual([
			[0, 2, 1],
			[2, 4, 1],
			[0, 4, 1],
			[4, 6, 1],
			[6, 8, 0],
			[4, 8, 2],
			[0, 8, 9],
		]);
		const F = stepIndex();
		expect(F.total).toBe(47);
		expect([F.firstSplit, F.firstCopy, F.midMerge, F.midRight, F.leftDone, F.lastMerge, F.lastMergeRight, F.lastMergeRight2, F.lastCopy, F.end]).toEqual([
			1, 7, 13, 15, 18, 36, 37, 39, 45, 46,
		]);
		const s = collect(mergeSortSteps(EXAMPLE, 'en'));
		expect(s[F.lastMergeRight].args).toEqual({ u: 2, v: 1, cnt: 4, i: 0, mid: 4, total: 10 });
		expect(s[F.lastMergeRight2].args).toEqual({ u: 4, v: 3, cnt: 3, i: 1, mid: 4, total: 13 });
		expect(s[F.end].args).toEqual({ total: 15, cmp: 17 });
	});

	it('overview', () => {
		const o = overview('en');
		expect(o.halves.values).toEqual([2, 4, 5, 8, 1, 3, 6, 7]);
		expect(o.halves.brackets?.map((b) => b.label)).toEqual(['3 inside', '3 inside']);
		expect(o.merged.brackets?.[0].label).toBe('9 cross pairs');
		expect(overview('vi').legend.length).toBe(3);
	});

	it('partition schemes on 4 7 1 4 9 2 6 4', () => {
		const P = partitionFigure('en');
		expect(P.lomuto.values).toEqual([4, 1, 4, 2, 4, 7, 6, 9]);
		expect(P.lomuto.pointers?.[0].at).toBe(4);
		expect(P.hoare.values).toEqual([4, 2, 1, 4, 9, 7, 6, 4]);
		expect(P.hoare.pointers?.[0].at).toBe(3);
		expect(P.three.values).toEqual([1, 2, 4, 4, 4, 6, 9, 7]);
		expect(P.three.pointers?.map((p) => p.at)).toEqual([2, 5]);
	});

	it('whole quicksort cost: all-equal and sorted, n = 1000', () => {
		const C = partitionCosts(1000);
		expect(C.equal.lomuto).toBe(499500); // n(n-1)/2
		expect(C.equal.threeway).toBe(1000); // one pass
		expect(C.equal.hoare).toBe(11862);
		expect(C.sorted.lomuto).toBe(499500);
		expect(C.sorted.hoare).toBe(501498);
		expect(C.sorted.threeway).toBe(36164); // swaps scramble the range: not printed on the page
	});

	it('every scheme sorts', () => {
		const r = seeded(5);
		for (let t = 0; t < 500; t++) {
			const n = 1 + Math.floor(r() * 12);
			const a = Array.from({ length: n }, () => Math.floor(r() * 6));
			const s = [...a].sort((x, y) => x - y);
			for (const sc of ['lomuto', 'hoare', 'threeway'] as const) expect(quicksortVisits(a, sc).sorted).toEqual(s);
			expect(heapsort(a).sorted).toEqual(s);
			if (n >= 2) {
				const L = lomuto([...a]);
				for (let i = 0; i < n; i++) expect(i < L.q ? L.after[i] <= L.after[L.q] : i === L.q || L.after[i] > L.after[L.q]).toBe(true);
				const H = hoare([...a]);
				expect(H.j).toBeLessThan(n - 1);
				const p = a[0];
				for (let i = 0; i < n; i++) expect(i <= H.j ? H.after[i] <= p : H.after[i] >= p).toBe(true);
				const T = threeWay([...a], p);
				for (let i = 0; i < n; i++) expect(i < T.lt ? T.after[i] < p : i < T.gt ? T.after[i] === p : T.after[i] > p).toBe(true);
			}
		}
	});

	it('heapsort and radix sort numbers', () => {
		const H = heapNumbers();
		expect(H.built).toEqual([8, 7, 5, 6, 2, 1, 3, 4]);
		expect(H.sorted).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(H.comparisons).toBe(25);
		expect(radixPasses([170, 45, 75, 90, 802, 24, 2, 66])).toEqual([
			[170, 90, 802, 2, 24, 45, 75, 66],
			[802, 2, 24, 45, 66, 170, 75, 90],
			[2, 24, 45, 66, 75, 90, 170, 802],
		]);
		expect(radixFigure('vi').length).toBe(4);
	});

	it('decision tree for n = 3', () => {
		expect(decisionTreeSorts()).toBe(true);
		const T = decisionTree('en');
		expect(T.nodes.filter((x) => x.mark === 'done').length).toBe(6);
		expect(T.nodes.filter((x) => x.label.endsWith('?')).length).toBe(5);
	});
});
