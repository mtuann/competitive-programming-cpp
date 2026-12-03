import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { bruteDyn, ceilLog2, DYN_LINES, dynDemo, EXAMPLE, nodeBound, parseDynOps, type DynOp } from './dyn-ops';
import { MERGE_LINES, mergeDemo } from './merge-demo';
import { exerciseNumbers, mergeSteps, pageNumbers, workedSteps } from './figures';

describe('dynamic segment tree visualizer (dyn-ops)', () => {
	it('contract: example in 8..80 steps', () => checkDemoContract(expect, dynDemo, { minSteps: 8, maxSteps: 80 }));
	it('every code line is found in the template', () => {
		for (const [k, v] of Object.entries(DYN_LINES)) expect(v, k).toBeGreaterThan(0);
		expect(dynDemo.code.startsWith('int add(int v, long long tl')).toBe(true);
	});
	it('answers equal a brute force; node count within the bounds', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 200; k += 1) {
			const N = 2 + Math.floor(rnd() * 15);
			const ops: DynOp[] = [];
			let adds = 0;
			for (let j = 0; j < 6; j += 1) {
				const l = 1 + Math.floor(rnd() * N);
				const r = l + Math.floor(rnd() * (N - l + 1));
				if (rnd() < 0.6) {
					ops.push({ kind: 'add', p: l, d: Math.floor(rnd() * 19) - 9 });
					adds += 1;
				} else ops.push({ kind: 'sum', l, r });
			}
			const res = stepsOf(dynDemo, { N, ops }, 'en').at(-1)!.state.result as { answers: number[]; nodes: number };
			expect(res.answers).toEqual(bruteDyn({ N, ops }));
			const h = ceilLog2(N);
			expect(res.nodes).toBeLessThanOrEqual(nodeBound(adds, h));
			expect(res.nodes).toBeLessThanOrEqual(adds === 0 ? 0 : 1 + adds * h);
			expect(res.nodes).toBeLessThanOrEqual(2 * N - 1);
		}
	});
	it('parse', () => {
		expect(parseDynOps('add 3 1; sum 2 12', 16)).toEqual([{ kind: 'add', p: 3, d: 1 }, { kind: 'sum', l: 2, r: 12 }]);
		expect(parseDynOps('add 17 1', 16)).toBeNull();
		expect(parseDynOps('sum 5 4', 16)).toBeNull();
		expect(parseDynOps('add 3', 16)).toBeNull();
	});
});

describe('segment tree merging visualizer (merge-demo)', () => {
	it('contract', () => checkDemoContract(expect, mergeDemo, { minSteps: 6, maxSteps: 80 }));
	it('every code line is found in the template', () => {
		for (const [k, v] of Object.entries(MERGE_LINES)) expect(v, k).toBeGreaterThan(0);
	});
	it('merged counts equal the multiset union; calls with two nodes = dropped nodes <= nodes of B', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 200; k += 1) {
			const m = 2 + Math.floor(rnd() * 15);
			const pick = () => Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => 1 + Math.floor(rnd() * m));
			const A = pick();
			const B = pick();
			const res = stepsOf(mergeDemo, { m, A, B }, 'en').at(-1)!.state.result as Record<string, number & number[]>;
			const want = Array(m).fill(0);
			for (const x of [...A, ...B]) want[x - 1] += 1;
			expect(res.counts).toEqual(want);
			expect(res.calls).toBe(res.dropped);
			expect(res.calls).toBeLessThanOrEqual(res.nodesB);
		}
	});
});

describe('numbers printed in the text', () => {
	it('worked example, merge example, scale', () => {
		const x = pageNumbers();
		expect(EXAMPLE.N).toBe(16);
		// add 3 creates 5 nodes (the whole path), add 11 creates 4 (shares the root), add 12 creates 1 (the leaf)
		expect(x.example.made).toEqual([5, 4, 1]);
		expect(x.example.total).toBe(10);
		expect(x.example.full).toBe(31);
		// sum 2 12 = 3: nodes #4 [3,4] and #7 [9,12] used, 6 existing nodes visited, 3 null children cut at once
		expect(x.example.answer).toBe(3);
		expect(x.example.pieces).toBe(2);
		expect(x.example.used).toEqual([4, 7]);
		expect(x.example.visited).toBe(6);
		expect(x.example.nulls).toBe(3);
		expect(x.example.steps).toBe(61);
		// merge {2, 5, 5} with {5, 7} over [1, 8]
		expect(x.merge).toMatchObject({ nodesA: 7, nodesB: 6, calls: 4, dropped: 4, counts: [0, 1, 0, 0, 3, 0, 1, 0] });
		// How Far It Scales: N = 1e9, 4e5 adds
		expect(x.scale.h).toBe(30);
		expect(x.scale.pathNodes).toBe(31);
		expect(x.scale.bound).toBe(5324287);
		expect(x.scale.simple).toBe(12000001);
		expect(x.scale.boundBytes).toBe(85188608);
		expect(x.scale.simpleBytes).toBe(192000032);
		expect(x.scale.fullNodes).toBe(1999999999);
		expect(x.scale.lomsatH).toBe(17);
		expect(x.scale.lomsatNodes).toBe(1800000);
		expect(x.scale.lomsatBytes).toBe(36000020);
	});
	it('How Far It Scales tables and Check Yourself', () => {
		expect(nodeBound(1e5, 30)).toBe(1531071);
		expect(((nodeBound(1e5, 30) + 1) * 16) / 1e6).toBeCloseTo(24.5, 1);
		expect(nodeBound(1e6, 30)).toBe(12048575);
		expect((nodeBound(1e6, 30) + 1) * 16).toBe(192777216);
		expect(((nodeBound(1e6, 30) + 1) * 12) / 1e6).toBeCloseTo(144.6, 1);
		// levels 0..18 full (2^19 - 1), 12 levels of 4e5
		expect(2 ** 19 - 1 + 12 * 400000).toBe(5324287);
		// node visits: (n + 2q) * 31 + 124 q
		const visits = (n: number, q: number) => (n + 2 * q) * 31 + 124 * q;
		expect(visits(1e3, 1e3)).toBe(217000);
		expect(visits(1e5, 1e5)).toBe(21700000);
		expect(visits(2e5, 2e5)).toBe(43400000);
		expect(ceilLog2(1e15)).toBe(50);
		expect(2e5 * 31).toBe(6.2e6);
	});
	it('guided exercise', () => {
		const x = exerciseNumbers();
		// add 1, add 16, sum 2 15: 5 + 4 nodes, answer 0, every one of the 9 nodes visited, 6 null children cut
		expect(x.e3).toEqual({ made: [5, 4], answer: 0, pieces: 0, visited: 9, total: 9, nulls: 6 });
		// add 5 2, add 5 -2, sum 1 16: the second add creates nothing, the nodes stay with sum 0
		expect(x.e4).toEqual({ made: [5, 0], answer: 0, pieces: 1, visited: 1, total: 5, nulls: 0 });
	});
	it('figure steps exist', () => {
		const w = workedSteps();
		expect(w.add3).toBeLessThan(w.add11);
		expect(w.add11).toBeLessThan(w.add12);
		expect(w.nullRight).toBeLessThan(w.query);
		const m = mergeSteps();
		expect(m.treeA).toBe(0);
		expect(m.treeB).toBe(1);
		expect(m.leaf).toBeLessThan(m.take);
		expect(m.take).toBeLessThan(m.done);
	});
});
