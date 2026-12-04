import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { bruteBeats, beatsDemo, type BeatsInput } from './beats';
import { COUNTER, EXAMPLE, overviewStep, potentials, runModel, scale, stepsFor, workedSteps } from './figures';

const steps = stepsFor(EXAMPLE);
const st = (i: number) => steps[i].state;
const A = (i: number) => (steps[i].args ?? {}) as Record<string, unknown>;

describe('segment tree beats page figures', () => {
	it('demo contract', () => {
		checkDemoContract(expect, beatsDemo, { minSteps: 8, maxSteps: 120 });
		expect(steps.length).toBe(37);
	});

	it('worked example numbers', () => {
		const W = workedSteps();
		expect(A(W.start)).toMatchObject({ sum: 42, max1: 9, max2: '8' });
		expect(st(W.start).values[1]).toBe('9|8');
		expect(A(W.rootExtra)).toMatchObject({ v: 1, max2: '8', x: 6 });
		expect(A(W.tag4)).toMatchObject({ v: 4, max1: 9, max2: '4', before: 13, after: 10, d: 3, cnt: 1 });
		expect(A(W.extra3)).toMatchObject({ v: 3, max1: 8, max2: '6', x: 6 });
		expect(A(W.break7)).toMatchObject({ v: 7, max1: 6 });
		const d1 = A(W.done1);
		expect(d1).toMatchObject({ visited: 7, tags: 3, extra: 3, stops: 1, sum: 36 });
		expect(st(W.done1).values[1]).toBe('6|5');
		expect(st(W.done1).tags?.[1]?.text).toBe('×4');
		expect(st(W.done1).array.values).toEqual([4, 6, 2, 6, 5, 6, 1, 6]);
		// leaf 9 (a[2]) still stores 9 under the cap of node 4 until the push of the second chmin
		expect(st(W.done1).values[9]).toBe('9');
		expect(A(W.push4)).toMatchObject({ v: 4, kids: '9', cap: 6 });
		expect(st(W.push4).values[9]).toBe('6');
		expect(A(W.done2)).toMatchObject({ visited: 11, tags: 3, extra: 0, stops: 3, sum: 28 });
		expect(st(W.done2).array.values).toEqual([4, 3, 2, 3, 3, 6, 1, 6]);
		expect(A(W.sumDone)).toMatchObject({ result: 12, pieces: 1 });
		expect(bruteBeats(EXAMPLE)).toEqual({ a: [4, 3, 2, 3, 3, 6, 1, 6], answers: [12] });
		expect(overviewStep()).toBe(W.done1);
		const order = [W.start, W.rootExtra, W.tag4, W.extra3, W.break7, W.done1, W.push4, W.done2, W.sumDone];
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it('potential of the example: 32, 27, 27', () => {
		expect(potentials(EXAMPLE.a, EXAMPLE.ops)).toEqual([32, 27, 27]);
	});

	it('counterexample: a tag on every covered node gives 15 instead of 14', () => {
		expect(runModel(COUNTER.a, COUNTER.ops).answers).toEqual([14]);
		expect(runModel(COUNTER.a, COUNTER.ops, 'tagOnCover').answers).toEqual([15]);
		expect(bruteBeats(COUNTER as BeatsInput).answers).toEqual([14]);
	});

	it('a non-strict tag condition keeps the answers (random)', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 300; round += 1) {
			const n = randInt(rnd, 1, 12);
			const a = Array.from({ length: n }, () => randInt(rnd, 0, 6));
			const ops: BeatsInput['ops'] = [];
			for (let k = 0; k < 8; k += 1) {
				const l = randInt(rnd, 1, n);
				const r = randInt(rnd, l, n);
				ops.push(k % 2 ? { kind: 'sum', l, r } : { kind: 'chmin', l, r, x: randInt(rnd, 0, 6) });
			}
			const want = bruteBeats({ a, ops }).answers;
			expect(runModel(a, ops).answers).toEqual(want);
			expect(runModel(a, ops, 'nonStrictTag').answers).toEqual(want);
		}
	});

	it('demo vs brute force on random inputs', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 100; round += 1) {
			const input = beatsDemo.random(rnd);
			const s = stepsFor(input);
			const last = s[s.length - 1].state.result as { answers: number[]; sum: number };
			const b = bruteBeats(input);
			expect(last.answers).toEqual(b.answers);
			expect(last.sum).toBe(b.a.reduce((x, y) => x + y, 0));
		}
	});

	it('guided exercise answers', () => {
		const done = (input: BeatsInput, k = 0) => {
			const s = stepsFor(input);
			return s.filter((x) => x.msg === 'chmin.done')[k].args as Record<string, unknown>;
		};
		expect(done({ a: [5, 5, 5, 5], ops: [{ kind: 'chmin', l: 1, r: 4, x: 3 }] })).toMatchObject({ visited: 1, tags: 1, sum: 12 });
		const ex3 = { a: [1, 2, 3, 4, 5, 6, 7, 8], ops: [{ kind: 'chmin', l: 1, r: 8, x: 0 }, { kind: 'chmin', l: 1, r: 8, x: 0 }] } as BeatsInput;
		expect(done(ex3, 0)).toMatchObject({ visited: 15, tags: 8, extra: 7, sum: 0 });
		expect(done(ex3, 1)).toMatchObject({ visited: 1, stops: 1 });
		expect(potentials(ex3.a, ex3.ops)).toEqual([32, 15, 15]);
		const ex5 = { a: [3, 9, 3, 9], ops: [{ kind: 'chmin', l: 2, r: 3, x: 5 }] } as BeatsInput;
		const s5 = stepsFor(ex5);
		expect(s5.filter((x) => x.msg.endsWith('.push')).length).toBe(0);
		expect(s5.filter((x) => x.msg === 'partial').map((x) => x.args?.v)).toEqual([1, 2, 3]);
		expect(s5.filter((x) => x.msg.startsWith('tag')).map((x) => x.args?.v)).toEqual([5]);
		expect(s5.filter((x) => x.msg === 'break').map((x) => x.args?.v)).toEqual([6]);
		expect(bruteBeats(ex5).a).toEqual([3, 5, 3, 9]);
		// check 1: the second chmin of the example
		const s = stepsFor(EXAMPLE);
		const second = s.slice(workedSteps().done1 + 1, workedSteps().done2);
		expect(second.filter((x) => x.msg.startsWith('partial')).map((x) => x.args?.v)).toEqual([1, 2, 4, 3, 6]);
		expect(second.filter((x) => x.msg.startsWith('tag')).map((x) => x.args?.v)).toEqual([9, 5, 12]);
		expect(second.filter((x) => x.msg === 'out').map((x) => x.args?.v)).toEqual([8, 13, 7]);
	});

	it('scale numbers', () => {
		expect(scale()).toEqual({ nodes: 4000000, coreBytes: 128000000, fullBytes: 224000000, brute: 1e12, levels: 21 });
	});
});
