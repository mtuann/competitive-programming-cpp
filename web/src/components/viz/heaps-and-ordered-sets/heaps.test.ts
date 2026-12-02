import { describe, expect, test } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bstDemo, bstWalk, buildBst, heapDemo, heapRun } from './tree-ops';
import { lightFigure, overview, trafficBrute, trafficLazyHeap, trafficLights, treeFigureSteps, TL_EXAMPLE } from './figures';

const isMaxHeap = (h: number[]) => h.every((v, i) => i === 0 || h[(i - 1) >> 1] >= v);

describe('demo contracts', () => {
	test('heap demo', () => checkDemoContract(expect, heapDemo, { minSteps: 6, maxSteps: 80 }));
	test('bst demo', () => checkDemoContract(expect, bstDemo, { minSteps: 3, maxSteps: 40 }));
	test('largest inputs stay within the step budget', () => {
		const big = { push: Array.from({ length: 15 }, (_, i) => i + 1), pops: 15 };
		expect(collect(heapDemo.run(big, 'en')).length).toBeLessThanOrEqual(400);
	});
});

describe('models', () => {
	test('heap = priority_queue order, invariant after every operation', () => {
		const rnd = seeded(11);
		for (let r = 0; r < 300; r++) {
			const push = Array.from({ length: randInt(rnd, 1, 15) }, () => randInt(rnd, -9, 9));
			const pops = randInt(rnd, 0, push.length);
			const { heap, popped, swaps } = heapRun({ push, pops });
			expect(isMaxHeap(heap)).toBe(true);
			const sorted = [...push].sort((a, b) => b - a);
			expect(popped).toEqual(sorted.slice(0, pops));
			expect([...heap].sort((a, b) => b - a)).toEqual(sorted.slice(pops));
			// sift-up / sift-down never exceed the height floor(log2 n)
			for (const s of swaps) expect(s).toBeLessThanOrEqual(Math.floor(Math.log2(push.length)));
		}
	});
	test('BST walk = lower_bound on the sorted values, depth <= height', () => {
		const rnd = seeded(5);
		for (let r = 0; r < 300; r++) {
			const vals = [...new Set(Array.from({ length: randInt(rnd, 1, 15) }, () => randInt(rnd, 0, 30)))].sort((a, b) => a - b);
			const x = randInt(rnd, -1, 32);
			const { ans, depth } = bstWalk({ values: vals, x });
			const want = vals.findIndex((v) => v >= x);
			expect(ans).toBe(want);
			expect(depth).toBeLessThanOrEqual(Math.floor(Math.log2(vals.length)) + 1);
			// in-order of the built tree is the sorted order
			const t = buildBst(vals);
			const order: number[] = [];
			const walk = (v: number) => {
				if (v < 0) return;
				walk(t.left[v]);
				order.push(vals[v]);
				walk(t.right[v]);
			};
			walk(t.root);
			expect(order).toEqual(vals);
		}
	});
	test('Traffic Lights: set + multiset = brute = lazy heap', () => {
		const rnd = seeded(9);
		for (let r = 0; r < 300; r++) {
			const x = randInt(rnd, 2, 30);
			const all = Array.from({ length: x - 1 }, (_, i) => i + 1).sort(() => rnd() - 0.5);
			const lights = all.slice(0, randInt(rnd, 1, x - 1));
			const want = trafficBrute(x, lights);
			expect(trafficLights(x, lights).map((s) => s.answer)).toEqual(want);
			expect(trafficLazyHeap(x, lights).answers).toEqual(want);
		}
	});
});

describe('numbers printed on the page', () => {
	test('heap example: push 5 9 2 7, pop once', () => {
		expect(heapRun({ push: [5, 9, 2, 7], pops: 0 }).heap).toEqual([9, 7, 2, 5]);
		const r = heapRun({ push: [5, 9, 2, 7], pops: 1 });
		expect(r.heap).toEqual([7, 5, 2]);
		expect(r.popped).toEqual([9]);
		expect(r.swaps).toEqual([0, 1, 0, 1, 1]);
		expect(treeFigureSteps()).toMatchObject({ upCmp7: 10, upStop7: 12, popMove: 13 });
	});
	test('BST example: lower_bound(5) in {1 3 4 6 7 8 10}', () => {
		expect(bstWalk({ values: [1, 3, 4, 6, 7, 8, 10], x: 5 })).toEqual({ path: [3, 1, 2], ans: 3, depth: 3 });
		expect(bstWalk({ values: [1, 3, 4, 6, 7, 8, 10], x: 11 }).ans).toBe(-1);
		expect(bstWalk({ values: [1, 3, 4, 6, 7, 8, 10], x: 7 })).toMatchObject({ path: [3, 5, 4], ans: 4 });
	});
	test('Traffic Lights sample and figures', () => {
		const s = trafficLights(TL_EXAMPLE.x, TL_EXAMPLE.lights);
		expect(s.map((t) => t.answer)).toEqual([5, 3, 3]);
		expect(s.map((t) => [t.a, t.b, t.erased, ...t.added])).toEqual([[0, 8, 8, 3, 5], [3, 8, 5, 3, 2], [0, 3, 3, 2, 1]]);
		expect(s.map((t) => t.gapsAfter)).toEqual([[3, 5], [2, 3, 3], [1, 2, 2, 3]]);
		expect(overview('en').strip.values).toEqual([0, 2, 3, 6, 8]);
		expect(lightFigure('en', 1).before.marks).toEqual({ 1: 'bad' });
		// equal gaps: x = 8, lights 4 2 6 -> 4, 4, 2 (erasing all copies of 4 would print 2 at the second light)
		expect(trafficLights(8, [4, 2, 6]).map((t) => t.answer)).toEqual([4, 4, 2]);
		const lazy = trafficLazyHeap(8, [3, 6, 2]);
		expect(lazy).toEqual({ answers: [5, 3, 3], inHeapSize: 4, deletedSize: 0 });
	});
	test('guided exercise and check yourself heaps', () => {
		expect(heapRun({ push: [1, 2, 3, 4, 5, 6, 7], pops: 0 })).toMatchObject({ heap: [7, 4, 6, 1, 3, 2, 5] });
		expect(heapRun({ push: [1, 2, 3, 4, 5, 6, 7], pops: 0 }).swaps[6]).toBe(2);
		expect(heapRun({ push: [3, 1, 4, 1, 5], pops: 0 })).toMatchObject({ heap: [5, 4, 3, 1, 1], swaps: [0, 0, 1, 0, 2] });
		// Huffman on 1 2 3 4: merges 3, 6, 10, total 19
		let w = [1, 2, 3, 4];
		let cost = 0;
		while (w.length > 1) {
			w.sort((a, b) => a - b);
			const m = w[0] + w[1];
			cost += m;
			w = [m, ...w.slice(2)];
		}
		expect(cost).toBe(19);
		// online lower median of 5 15 1 3
		const seen: number[] = [];
		const med = [5, 15, 1, 3].map((v) => {
			seen.push(v);
			const s = [...seen].sort((a, b) => a - b);
			return s[Math.floor((s.length - 1) / 2)];
		});
		expect(med).toEqual([5, 5, 5, 3]);
	});
	test('limits', () => {
		const rows = [1000, 10000, 200000, 1000000].map((n) => [(n * n * Math.log2(n)) / 2, 3 * n * Math.log2(n)]);
		expect(rows.map(([b, s]) => [Number(b.toPrecision(2)), Number(s.toPrecision(1))])).toEqual([[5e6, 3e4], [6.6e8, 4e5], [3.5e11, 1e7], [1e13, 6e7]]);
		// n = 2e5 lights: about 2 log2(2e5) ~ 35 tree steps per light for set + multiset operations
		expect(Math.ceil(Math.log2(200001))).toBe(18);
		// brute: n sorts of up to n + 2 values ~ n^2 log n
		expect(200000 * 200000).toBe(4e10);
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	const LIMIT = 256 * 1024 * 1024; // 256 MB memory limit, in bytes
	test('bytes printed on the page', () => {
		const block = 48; // 40-byte libstdc++ node in a 48-byte glibc malloc block
		const n = 2e5;
		expect((n + 2 + n + 1) * block).toBe(19_200_144); // Traffic Lights: set + multiset, about 19 MB
		expect((2 * n + 3) * block < LIMIT).toBe(true);
	});
});
