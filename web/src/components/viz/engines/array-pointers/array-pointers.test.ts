import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { bruteNextGreater, nextGreaterDemo } from './demos/next-greater';
import { bruteSlidingMin, SLIDING_CODE, slidingMinDemo } from './demos/sliding-min';
import { bracketLevels, type ApFrame } from './types';

const finalRow = (frames: { state: ApFrame }[], title: (t: string) => boolean) => frames.at(-1)!.state.rows.find((r) => title(r.title ?? ''))!.values;

describe('array-pointers layout', () => {
	it('stacks overlapping brackets and keeps disjoint ones on one level', () => {
		expect(bracketLevels([{ from: 0, to: 2 }, { from: 4, to: 6 }])).toEqual([0, 0]);
		expect(bracketLevels([{ from: 0, to: 5 }, { from: 2, to: 3 }])).toEqual([1, 0]);
		expect(bracketLevels([{ from: 0, to: 2 }, { from: 2, to: 4 }, { from: 1, to: 1 }])).toEqual([1, 0, 0]);
	});
});

describe('demo: next greater element', () => {
	it('contract', () => checkDemoContract(expect, nextGreaterDemo));
	it('matches brute force', () => {
		const rnd = seeded(1);
		for (let k = 0; k < 60; k++) {
			const a = Array.from({ length: 1 + Math.floor(rnd() * 16) }, () => Math.floor(rnd() * 7) - 3);
			const steps = stepsOf(nextGreaterDemo, a, 'en');
			expect(finalRow(steps, (t) => t.startsWith('ans')).map(Number)).toEqual(bruteNextGreater(a));
			expect(steps.length).toBeLessThanOrEqual(2 * a.length + 2);
		}
	});
	it('rejects bad input', () => checkErrors(expect, nextGreaterDemo, [{ a: '' }, { a: '1 x' }, { a: '1.5' }, { a: '100' }, { a: Array(17).fill(1).join(' ') }]));
});

describe('demo: sliding window minimum', () => {
	it('code panel comes from the template', () => {
		for (const needle of ['struct MonotonicMinDeque', 'dq.pop_back()', 'dq.pop_front()', 'mins.push_back', 'return mins;']) expect(SLIDING_CODE).toContain(needle);
	});
	it('contract', () => checkDemoContract(expect, slidingMinDemo));
	it('matches brute force', () => {
		const rnd = seeded(2);
		for (let t = 0; t < 60; t++) {
			const n = 1 + Math.floor(rnd() * 16);
			const a = Array.from({ length: n }, () => Math.floor(rnd() * 9) - 4);
			const k = 1 + Math.floor(rnd() * n);
			const steps = stepsOf(slidingMinDemo, { a, k }, 'vi');
			expect(steps.at(-1)!.state.rows[2].values).toEqual(bruteSlidingMin(a, k));
		}
	});
	it('rejects bad input', () => checkErrors(expect, slidingMinDemo, [{ a: '1 2', k: '3' }, { a: '1 2', k: '0' }, { a: 'a', k: '1' }]));
});
