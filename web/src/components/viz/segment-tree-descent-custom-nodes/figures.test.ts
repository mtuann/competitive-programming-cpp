import { describe, expect, it } from 'vitest';
import { customNodes, pageNumbers, sampleTrace } from './figures';

describe('Segment Tree: Descent and Custom Nodes, page numbers', () => {
	it('overview: the 3rd one in [1, 0, 1, 1, 0, 1, 0, 1] is at position 4', () => {
		expect(pageNumbers().overview.answer).toBe(4);
		expect(pageNumbers().overview.visited).toBe(4);
	});
	it('sample of List Removals prints 1 2 2 6 4', () => {
		expect(pageNumbers().output).toEqual([1, 2, 2, 6, 4]);
		expect(sampleTrace().map((r) => r.i)).toEqual([3, 1, 5, 2, 4]);
		expect(sampleTrace()[2].counts).toEqual([0, 1, 0, 1, 1]);
	});
	it('worked example, removal 1: k = 3 on five ones goes left then right', () => {
		const s = pageNumbers().step1;
		expect(s.answer).toBe(3);
		expect(s.rights).toEqual([{ ls: 2, k: 3, nk: 1, right: 5 }]);
	});
	it('worked example, removal 3: k = 3 on [0, 1, 0, 1, 1] goes right twice', () => {
		const s = pageNumbers().step3;
		expect(s.answer).toBe(5);
		expect(s.rights).toEqual([
			{ ls: 1, k: 3, nk: 2, right: 3 },
			{ ls: 1, k: 2, nk: 1, right: 7 },
		]);
	});
	it('max descent: first i ≥ 2 with a[i] ≥ 8 in [5, 3, 7, 2, 6, 1, 9, 4] is 7', () => {
		expect(pageNumbers().descent.answer).toBe(7);
	});
	it('custom nodes: [2, -5, 3, 4] and (min, count)', () => {
		const c = customNodes();
		expect(c.L).toEqual({ sum: -3, pref: 2, suf: -3, best: 2 });
		expect(c.R).toEqual({ sum: 7, pref: 7, suf: 7, best: 7 });
		expect(c.root.best).toBe(7);
		expect(c.minCount).toEqual([1, 2]);
		expect(c.kth3).toBe(4);
	});
});
