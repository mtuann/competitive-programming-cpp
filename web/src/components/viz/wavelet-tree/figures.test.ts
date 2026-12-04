import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { bruteKth, buildModel, waveletDemo } from './wavelet';
import { COUNTER, EXAMPLE, EXERCISES, kthModel, memory, stepsFor, workedSteps } from './figures';

const steps = stepsFor(EXAMPLE);
const A = (i: number) => (steps[i].args ?? {}) as Record<string, unknown>;

describe('wavelet tree page figures', () => {
	it('demo contract', () => {
		checkDemoContract(expect, waveletDemo, { minSteps: 5, maxSteps: 40 });
		expect(steps.length).toBe(9);
	});

	it('worked example numbers', () => {
		const W = workedSteps();
		expect(Object.values(W)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
		const rows = steps[W.build].state.rows;
		expect(rows.length).toBe(4);
		expect(rows[0].values).toEqual([1, 5, 2, 6, 3, 7, 4]);
		expect(rows[0].subs).toEqual([1, 1, 2, 2, 3, 3, 4]);
		expect(rows[1].values).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(rows[1].subs).toEqual([1, 2, 2, 2, 1, 2, 2]);
		expect(A(W.count1)).toMatchObject({ v: 1, ll: 1, lr: 3, cnt: 2, len: 4, vmid: 4 });
		expect(A(W.right1)).toMatchObject({ nk: 1, nl: 1, nr: 2 });
		expect(A(W.count2)).toMatchObject({ v: 3, ll: 0, lr: 2, cnt: 2, vlo: 5, vhi: 7, vmid: 6 });
		expect(A(W.left2)).toMatchObject({ nl: 1, nr: 2, k: 1 });
		expect(A(W.count3)).toMatchObject({ v: 6, ll: 0, lr: 1, cnt: 1, vmid: 5 });
		expect(A(W.left3)).toMatchObject({ nl: 1, nr: 1 });
		expect(A(W.leaf)).toMatchObject({ ans: 5 });
		expect(bruteKth(EXAMPLE.a, EXAMPLE.q)).toBe(5);
		// the other two sample queries
		expect(kthModel(EXAMPLE.a, [4, 4, 1])).toBe(6);
		expect(kthModel(EXAMPLE.a, [1, 7, 3])).toBe(3);
		expect(buildModel(EXAMPLE.a).depth).toBe(4);
	});

	it('counterexample: ranges not translated', () => {
		expect(bruteKth(COUNTER.a, COUNTER.q)).toBe(2);
		expect(kthModel(COUNTER.a, COUNTER.q)).toBe(2);
		expect(kthModel(COUNTER.a, COUNTER.q, 'noTranslate')).toBe(1);
		expect(buildModel(COUNTER.a).nodes.get(1)!.left).toEqual([0, 1, 2, 3, 3, 4, 5]);
	});

	it('random inputs agree with sorting', () => {
		const rnd = seeded(11);
		for (let t = 0; t < 400; t++) {
			const n = randInt(rnd, 1, 12);
			const a = Array.from({ length: n }, () => randInt(rnd, 0, t % 2 ? 3 : 99));
			const l = randInt(rnd, 1, n), r = randInt(rnd, l, n), k = randInt(rnd, 1, r - l + 1);
			expect(kthModel(a, [l, r, k])).toBe(bruteKth(a, [l, r, k]));
			const last = stepsFor({ a, q: [l, r, k] }).at(-1)!;
			expect(last.msg).toBe('leaf');
			expect((last.args as Record<string, unknown>).ans).toBe(bruteKth(a, [l, r, k]));
		}
	});

	it('guided exercise answers', () => {
		const d = stepsFor(EXERCISES.dup);
		expect(d.length).toBe(3); // build, root, leaf: one distinct value, the root is a leaf
		expect((d.at(-1)!.args as Record<string, unknown>).ans).toBe(3);
		const two = stepsFor(EXERCISES.two);
		expect(two.filter((s) => s.msg === 'count').length).toBe(1);
		expect(kthModel(EXERCISES.two.a, EXERCISES.two.q)).toBe(5);
		expect(two.find((s) => s.msg === 'count')!.args).toMatchObject({ cnt: 3 });
		const w = stepsFor(EXERCISES.whole);
		expect(w.filter((s) => s.msg === 'goRight').length).toBe(3);
		expect(kthModel(EXERCISES.whole.a, EXERCISES.whole.q)).toBe(9);
	});

	it('memory model', () => {
		const m = memory(200000, 200000);
		expect(m.levels).toBe(18);
		expect(m.LOG).toBe(18);
		expect(Math.round(m.treeBytes / 1e6)).toBe(35);
		expect(Math.round(m.matrixBytes / 1e3)).toBe(675);
	});
});
