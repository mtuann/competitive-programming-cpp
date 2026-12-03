import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteOps, EXAMPLE, OPS_LINES, parseOps, stOpsDemo, type StOp } from './st-ops';
import { customNodes, exampleNumbers, iterNumbers, leafNode, mergeSub, scale, workedSteps, wrongIdentity } from './figures';

describe('segment tree page visualizer (st-ops)', () => {
	it('contract: example in 8..80 steps', () => checkDemoContract(expect, stOpsDemo, { minSteps: 8, maxSteps: 80 }));
	it('every code line is found in the solution', () => {
		for (const [k, v] of Object.entries(OPS_LINES)) expect(v, k).toBeGreaterThan(0);
		expect(stOpsDemo.code.startsWith('void build(int v, int tl, int tr')).toBe(true);
	});
	it('answers equal a brute force on random inputs, with and without build', () => {
		const rnd = seeded(9);
		for (let k = 0; k < 150; k += 1) {
			const n = 2 + Math.floor(rnd() * 15);
			const a = Array.from({ length: n }, () => Math.floor(rnd() * 41) - 20);
			const ops: StOp[] = rnd() < 0.5 ? [{ kind: 'build' }] : [];
			for (let j = 0; j < 3; j += 1) {
				const l = 1 + Math.floor(rnd() * n);
				const r = l + Math.floor(rnd() * (n - l + 1));
				ops.push(rnd() < 0.5 ? { kind: 'min', l, r } : { kind: 'set', p: l, x: Math.floor(rnd() * 41) - 20 });
			}
			const last = stepsOf(stOpsDemo, { a, ops }, 'en').at(-1)!.state;
			expect(last.result!.answers).toEqual(bruteOps({ a, ops }));
		}
	});
	it('parse', () => {
		expect(parseOps('build; min 2 7; set 6 9', 8)).toEqual([{ kind: 'build' }, { kind: 'min', l: 2, r: 7 }, { kind: 'set', p: 6, x: 9 }]);
		expect(parseOps('min 0 3', 8)).toBeNull();
		expect(parseOps('min 3 2', 8)).toBeNull();
		expect(parseOps('set 9 1', 8)).toBeNull();
	});
});

describe('segment tree page: numbers printed in the text', () => {
	it('worked example', () => {
		const x = exampleNumbers();
		expect(EXAMPLE.a).toEqual([5, 3, 7, 2, 6, 1, 4, 8]);
		// built min tree: root 1; [1,4] = 2, [5,8] = 1; [1,2] = 3, [3,4] = 2, [5,6] = 1, [7,8] = 4
		expect([x.built[1], x.built[2], x.built[3], x.built[4], x.built[5], x.built[6], x.built[7]]).toEqual([1, 2, 1, 3, 2, 1, 4]);
		expect(x.query1).toMatchObject({ answer: '1', pieces: 4, visited: 11 });
		expect(x.used1).toEqual([9, 5, 6, 14]);
		expect(x.setDone).toMatchObject({ changed: 4 });
		expect([x.after[13], x.after[6], x.after[3], x.after[1]]).toEqual([9, 6, 4, 2]);
		expect(x.query2).toMatchObject({ answer: '2', pieces: 4, visited: 11 });
		expect(x.steps).toBe(60);
		// overview: min tree over 16 values, [3, 14] = [3,4] + [5,8] + [9,12] + [13,14]
		expect(x.overview.used).toEqual([9, 5, 6, 14]);
		expect(x.overview.answer).toBe(1);
		expect(x.overview.visited).toBe(11);
		// guided exercise: min 1 16 uses the root only; min 2 15 uses 6 nodes; set 11 0 changes 5 nodes
		expect(x.exercise[0]).toMatchObject({ answer: '1', pieces: 1, visited: 1 });
		expect(x.exercise[1]).toMatchObject({ answer: '1', pieces: 6, visited: 15, used: [17, 9, 5, 6, 14, 30] });
		expect(x.exercise[2]).toMatchObject({ changed: 5 });
		// descent: first i >= 2 with a[i] >= 8 in [5, 3, 7, 2, 6, 1, 9, 4] is 7
		expect(x.descent.answer).toBe(7);
	});
	it('counterexamples in Why It Works', () => {
		expect(wrongIdentity(0)).toEqual({ answer: 0, outside: [8, 15] });
		expect(wrongIdentity(Infinity).answer).toBe(1);
		const avg = (x: number, y: number) => (x + y) / 2;
		expect(avg(avg(1, 2), 3)).toBe(2.25);
		expect(avg(1, avg(2, 3))).toBe(1.75);
	});
	it('iterative variant: [2, 7) of [2, 1, 3, 4, 5, 7, 6, 8] = 3 + 4 + 5 + 7 + 6', () => {
		const x = iterNumbers();
		expect(x.answer).toBe(25);
		expect(x.used).toEqual([14, 5, 6]);
	});
	it('custom nodes: max subarray of [2, -5, 3, 4], (min, count) of [2, 1, 1, 3], 3rd one', () => {
		const c = customNodes();
		expect(c.L).toEqual({ sum: -3, pref: 2, suf: -3, best: 2 });
		expect(c.R).toEqual({ sum: 7, pref: 7, suf: 7, best: 7 });
		expect(c.root).toEqual({ sum: 4, pref: 4, suf: 7, best: 7 });
		expect(c.minCount).toEqual([1, 2]);
		expect(c.kth3).toBe(4);
		// brute force: max subarray over random arrays equals the merged root (any split)
		for (let k = 0; k < 200; k += 1) {
			const a = Array.from({ length: 1 + (k % 9) }, (_, i) => ((i * 7 + k * 13) % 11) - 5);
			let best = -Infinity;
			for (let i = 0; i < a.length; i += 1) for (let j = i, s = 0; j < a.length; j += 1) best = Math.max(best, (s += a[j]));
			const rec = (l: number, r: number): ReturnType<typeof leafNode> => (l === r ? leafNode(a[l]) : mergeSub(rec(l, Math.floor((l + r) / 2)), rec(Math.floor((l + r) / 2) + 1, r)));
			expect(rec(0, a.length - 1).best).toBe(best);
		}
	});
	it('worked step figures exist in order', () => {
		const W = workedSteps();
		const order = [W.pull4, W.built, W.full6, W.query1, W.leaf, W.setDone, W.query2];
		expect([...order].sort((p, q) => p - q)).toEqual(order);
	});
	it('How Far It Scales', () => {
		const s = scale();
		expect(s.levels).toBe(19);
		expect(s.queryNodes).toBe(76);
		expect(s.updateNodes).toBe(19);
		expect(s.maxNode).toBeLessThan(4 * 200000);
		expect(s.maxNode).toBe(524285);
		expect(s.treeBytes).toBe(6400000);
		expect(s.arrayBytes).toBe(1600008);
		expect(s.totalBytes).toBe(8000008);
		expect(s.rows.map((r) => r.brute)).toEqual([1e6, 1e10, 4e10, 1e12]);
		expect(s.rows.map((r) => r.tree)).toEqual([46000, 7400000, 15600000, 86000000]);
	});
});
