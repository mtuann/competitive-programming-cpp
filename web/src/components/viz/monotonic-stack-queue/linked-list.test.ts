import { describe, expect, it } from 'vitest';
import { bruteMinSum, linkedListSteps, llStrip, owner } from './linked-list';

describe('contribution counting with a linked list (numbers printed on the page)', () => {
	it('worked example [3, 1, 2, 1]', () => {
		const s = linkedListSteps();
		expect(s.map((x) => x.i)).toEqual([1, 3, 4, 2]);
		expect(s.map((x) => [x.L, x.R])).toEqual([[0, 2], [2, 4], [2, 5], [0, 5]]);
		expect(s.map((x) => x.count)).toEqual([1, 1, 2, 6]);
		expect(s.map((x) => x.contribution)).toEqual([3, 2, 2, 6]);
		expect(s.reduce((t, x) => t + x.contribution, 0)).toBe(13);
		expect(bruteMinSum([3, 1, 2, 1])).toBe(13);
		// the whole array [1, 4] has two minimums; position 2 (the leftmost) owns it
		expect(owner([3, 1, 2, 1], 1, 4)).toBe(2);
		const f = llStrip('en', 3);
		expect(f.marks).toEqual({ 0: 'muted', 2: 'muted', 1: 'candidate', 3: 'active' });
		expect(f.box).toMatchObject({ from: 2, to: 3, label: '2 × 1' });
		expect(f.title).toBe('visit 3: i = 4, neighbors L = 2, R = 5');
	});

	it('random arrays with ties: each subarray is counted once, by its leftmost minimum', () => {
		let seed = 11;
		const rnd = (m: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % m);
		for (let round = 0; round < 400; round++) {
			const a = Array.from({ length: 1 + rnd(8) }, () => 1 + rnd(3));
			const steps = linkedListSteps(a);
			expect(steps.reduce((t, x) => t + x.contribution, 0)).toBe(bruteMinSum(a));
			for (const st of steps)
				for (let l = st.L + 1; l <= st.i; l++) for (let r = st.i; r < st.R; r++) expect(owner(a, l, r)).toBe(st.i);
		}
	});
});
