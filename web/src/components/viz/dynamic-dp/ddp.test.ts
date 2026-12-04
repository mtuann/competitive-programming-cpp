import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bruteAnswer, DDP_CODE, DdpModel, ddpDemo, ddpSteps, EXAMPLE, L, mul, NEG, runUpdates, type DdpInput, type M2 } from './ddp';
import { counterexample, exampleNumbers, orderNumbers, stepIndex } from './figures';

function randomInput(r: () => number, n: number): DdpInput {
	const parent = [0, 0];
	for (let v = 2; v <= n; v++) parent.push(randInt(r, 1, v - 1));
	const w = [0, ...Array.from({ length: n }, () => randInt(r, -20, 20))];
	const ups = Array.from({ length: randInt(r, 1, 8) }, () => ({ v: randInt(r, 1, n), x: randInt(r, -20, 20) }));
	return { parent, w, ups };
}

describe('dynamic DP demo (dynamic-dp-hld.cpp)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, ddpDemo, { minSteps: 10, maxSteps: 80 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
		expect(DDP_CODE).toContain('g1[v] += x - w[v];');
	});
	it('(max, +) product is associative, with -infinity entries', () => {
		const r = seeded(3);
		const m = (): M2 => [
			[r() < 0.2 ? NEG : randInt(r, -9, 9), r() < 0.2 ? NEG : randInt(r, -9, 9)],
			[r() < 0.2 ? NEG : randInt(r, -9, 9), r() < 0.2 ? NEG : randInt(r, -9, 9)],
		];
		for (let k = 0; k < 500; k++) {
			const [a, b, c] = [m(), m(), m()];
			expect(mul(mul(a, b), c)).toEqual(mul(a, mul(b, c)));
		}
	});
	it('the model matches the plain DP after every update', () => {
		const r = seeded(11);
		for (let k = 0; k < 400; k++) {
			const input = randomInput(r, randInt(r, 1, 14));
			const m = new DdpModel(input.parent, input.w);
			expect(m.answer()).toBe(bruteAnswer(input.parent, input.w));
			const w = input.w.slice();
			const want = input.ups.map((u) => ((w[u.v] = u.x), bruteAnswer(input.parent, w)));
			expect(runUpdates(input)).toEqual(want);
		}
	});
	it('the stepped run prints the same answers as the plain DP', () => {
		const r = seeded(5);
		for (let k = 0; k < 100; k++) {
			const input = randomInput(r, randInt(r, 2, 10));
			input.ups = input.ups.slice(0, 3);
			const steps = collect(ddpSteps(input, 'en'));
			const answers = steps.filter((s) => s.msg === 'answer');
			expect(answers.map((s) => s.args?.ans)).toEqual(answers.map((s) => s.args?.brute));
			expect(answers.map((s) => s.args?.ans)).toEqual(runUpdates(input));
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		const e = exampleNumbers();
		expect(e.heavy).toEqual([2, 4, 6]);
		expect(e.chains).toEqual([[1, 2, 4], [3, 6], [5]]);
		expect(e.pos).toEqual([1, 2, 4, 3, 6, 5]);
		expect(e.g).toEqual([[7, 10], [6, 2], [0, 5], [0, 4], [0, 6], [0, 7]]);
		expect(e.f).toEqual([[17, 20], [10, 2], [7, 5], [0, 4], [0, 6], [0, 7]]);
		expect(e.M1).toEqual([[7, 7], [10, NEG]]);
		expect(e.M2).toEqual([[6, 6], [2, NEG]]);
		expect(e.M4).toEqual([[0, 0], [4, NEG]]);
		expect(e.root).toEqual([17, 20]);
		expect(e.answer).toBe(20);
		expect(e.answers).toEqual([15, 10]);
		expect(runUpdates(EXAMPLE)).toEqual([15, 10]);
	});
	it('guided exercise check 5: three chain steps', () => {
		const input: DdpInput = { parent: [0, 0, 1, 2, 3, 4, 1, 6, 6, 7], w: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1], ups: [{ v: 8, x: 5 }] };
		const S = collect(ddpSteps(input, 'en'));
		expect(S.filter((s) => s.msg === 'chain').length).toBe(3);
		expect(S.filter((s) => s.msg === 'patch').map((s) => s.args?.p)).toEqual([6, 1]);
		const star: DdpInput = { parent: [0, 0, 1, 1, 1, 1, 1], w: [0, 1, 2, 3, 4, 5, 6], ups: [{ v: 6, x: -9 }] };
		const T = collect(ddpSteps(star, 'en'));
		expect(T.find((s) => s.msg === 'patch')?.args).toMatchObject({ p: 1, d0: -6, d1: 0 });
		expect(runUpdates(star)).toEqual([14]);
		expect(runUpdates({ parent: [0, 0, 1, 2, 3, 4, 5], w: [0, 1, 1, 1, 1, 1, 1], ups: [{ v: 6, x: 5 }] })).toEqual([7]);
		expect(runUpdates({ ...EXAMPLE, ups: [{ v: 2, x: 50 }] })).toEqual([57]);
	});
	it('step figures', () => {
		const ix = stepIndex();
		expect(ix.total).toBe(19);
		for (const [k, v] of Object.entries(ix)) expect(v, k).toBeGreaterThanOrEqual(0);
		const S = collect(ddpSteps(EXAMPLE, 'en'));
		expect(S[ix.chain5].args).toMatchObject({ o0: 0, o1: 6, n0: 0, n1: 1 });
		expect(S[ix.patch2].args).toMatchObject({ d0: -5, d1: 0, a0: 6, b0: 1, a1: 2, b1: 2 });
		expect(S[ix.root1].args).toMatchObject({ o0: 17, o1: 20, n0: 12, n1: 15 });
		expect(S[ix.answer1].args).toMatchObject({ ans: 15 });
		expect(S[ix.chain3].args).toMatchObject({ o0: 7, o1: 5, n0: 1, n1: 5 });
		expect(S[ix.answer2].args).toMatchObject({ ans: 10 });
		expect(S[ix.answer2 - 2].args).toMatchObject({ d0: -2, d1: -6, a0: 7, b0: 5, a1: 10, b1: 4 });
		expect(S[ix.answer2 - 1].args).toMatchObject({ o0: 12, o1: 15, n0: 10, n1: 9 });
	});
	it('counterexample: bottom-up order', () => {
		const o = orderNumbers();
		expect(o.right).toEqual([[7, 0], [5, 5]]);
		expect(o.wrong).toEqual([[5, 0], [7, 7]]);
		expect(o.fRight).toEqual([7, 5]);
		expect(o.fWrong).toEqual([5, 7]);
		expect([o.answerRight, o.answerWrong]).toEqual([20, 18]);
		expect(o.rootWrong).toEqual([16, 20]);
		expect(counterexample('vi').caption).toContain('18');
	});
});
