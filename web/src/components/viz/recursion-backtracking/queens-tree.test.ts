import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { queensSearch } from './recursion-backtracking';
import { QUEENS_CODE, queensMessages, queensTree } from './queens-tree';

describe('queens recursion tree (recursion-tree engine)', () => {
	it('code panel is place(r) of the solution', () => {
		expect(QUEENS_CODE.startsWith('long long place(int r) {')).toBe(true);
		expect(QUEENS_CODE.trim().endsWith('}')).toBe(true);
	});
	it('visits the same states as the page figures and counts the solutions', () => {
		for (let n = 1; n <= 5; n++) {
			const steps = collect(queensTree(n, 'en'));
			const last = steps.at(-1)!;
			const ref = queensSearch(n);
			expect(last.state.nodes.length).toBe(ref.nodes.length);
			expect(last.args?.ways).toBe(ref.solutions.length);
			expect(last.state.stack).toEqual([]);
			expect(missingMessages(steps, queensMessages)).toEqual([]);
		}
	});
	it('4 × 4: 17 states, readable step count', () => {
		const steps = collect(queensTree(4, 'vi'));
		expect(steps.at(-1)!.state.nodes).toHaveLength(17);
		expect(steps.length).toBeGreaterThan(20);
		expect(steps.length).toBeLessThan(40);
	});
});
