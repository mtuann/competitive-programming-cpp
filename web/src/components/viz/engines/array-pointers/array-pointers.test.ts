import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { kmpDemo, brutePrefix, KMP_CODE } from './demos/kmp-prefix';
import { bruteNextGreater, nextGreaterDemo } from './demos/next-greater';
import { bruteSlidingMin, SLIDING_CODE, slidingMinDemo } from './demos/sliding-min';
import { bruteZ, zDemo, Z_CODE } from './demos/z-function';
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

describe('demo: KMP prefix function', () => {
	it('code panel is prefix_function', () => {
		expect(KMP_CODE.startsWith('vector<int> prefix_function')).toBe(true);
		expect(KMP_CODE.trim().endsWith('}')).toBe(true);
	});
	it('contract', () => checkDemoContract(expect, kmpDemo));
	it('matches brute force', () => {
		const rnd = seeded(3);
		for (let t = 0; t < 80; t++) {
			const n = 1 + Math.floor(rnd() * 12);
			let s = '';
			for (let i = 0; i < n; i++) s += 'abc'[Math.floor(rnd() * (t % 2 ? 2 : 3))];
			const steps = stepsOf(kmpDemo, s, 'en');
			expect(finalRow(steps, (x) => x.startsWith('pi')).map(Number)).toEqual(brutePrefix(s));
		}
	});
	it('rejects bad input', () => checkErrors(expect, kmpDemo, [{ s: '' }, { s: 'ABC' }, { s: 'abcdefghijklm' }, { s: 'a b' }]));
});

describe('demo: Z-function', () => {
	it('code panel is z_function', () => expect(Z_CODE.startsWith('vector<int> z_function')).toBe(true));
	it('contract', () => checkDemoContract(expect, zDemo));
	it('matches brute force', () => {
		const rnd = seeded(4);
		for (let t = 0; t < 80; t++) {
			const n = 1 + Math.floor(rnd() * 12);
			let s = '';
			for (let i = 0; i < n; i++) s += 'ab'[Math.floor(rnd() * 2)];
			const steps = stepsOf(zDemo, s, 'en');
			const z = finalRow(steps, (x) => x.startsWith('z[i]')).map((v, i) => (i === 0 ? 0 : Number(v)));
			expect(z).toEqual(bruteZ(s));
		}
	});
});
