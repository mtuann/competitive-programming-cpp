import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bruteCost, EXAMPLE, HUFF_CODE, huffman, huffmanDemo, huffmanSteps, L } from './huffman';
import { CHAIN, chainTrees, fibonacciDepth, memoryAtLimits, OVERVIEW, overviewTree, scaleRows, SHANNON, shannonFano, TIES, tieTrees, workedNumbers, workedSteps } from './figures';

const depthOf = (w: number[]) => Math.max(...huffman(w).codes.map((c) => c.length));

describe('Huffman demo (build_huffman_codes)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, huffmanDemo, { minSteps: 2, maxSteps: 25 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
		expect(HUFF_CODE).toContain('res.cost += wa + wb;');
	});
	it('matches the subset DP and gives a prefix-free code of the same cost', () => {
		const r = seeded(7);
		for (let k = 0; k < 400; k++) {
			const w = Array.from({ length: randInt(r, 1, 8) }, () => randInt(r, 1, k % 2 ? 3 : 40));
			const run = huffman(w);
			expect(run.cost).toBe(bruteCost(w));
			if (w.length > 1) {
				expect(w.reduce((s, x, i) => s + x * run.codes[i].length, 0)).toBe(run.cost);
				const s = [...run.codes].sort();
				for (let i = 0; i + 1 < s.length; i++) expect(s[i + 1].startsWith(s[i])).toBe(false);
			}
		}
	});
});

describe('page numbers', () => {
	it('worked example (45 13 12 16 9 5)', () => {
		const n = workedNumbers();
		expect(n.merges).toEqual([14, 25, 30, 55, 100]);
		expect(n.cost).toBe(224);
		expect(n.codes).toEqual(['0', '101', '100', '111', '1101', '1100']);
		expect(n.weighted).toBe(224);
		expect(n.fixed).toBe(300);
		expect(n.total).toBe(100);
		const s = workedSteps();
		expect(s).toEqual({ total: 13, init: 0, pop1: 1, merge1: 2, merge3: 6, last: 10, codes: 11, done: 12 });
		const steps = collect(huffmanSteps(EXAMPLE));
		expect(steps[s.merge1].state.stats.cost).toBe(14);
		expect(steps[s.merge3].state.stats.cost).toBe(69);
		expect(steps[s.merge3].state.heap.map((h) => h.weight)).toEqual([25, 30, 45]);
		expect(steps[s.last].state.stats.cost).toBe(224);
	});
	it('motivating sample and overview: 8 = 2 + 3 + 3 costs 13', () => {
		expect(huffman(OVERVIEW).cost).toBe(13);
		expect(bruteCost(OVERVIEW)).toBe(13);
		const o = overviewTree('en');
		expect(o.cost).toBe(13);
		expect(o.depth).toEqual([2, 2, 1]);
	});
	it('ties: 1 1 2 2', () => {
		const t = tieTrees();
		expect(t.template.cost).toBe(12);
		expect(t.leavesFirst.cost).toBe(12);
		expect(t.template.depth).toEqual([3, 3, 2, 1]);
		expect(t.leavesFirst.depth).toEqual([2, 2, 2, 2]);
		expect(huffman(TIES).codes.map((c) => c.length)).toEqual([3, 3, 2, 1]);
	});
	it('counterexample: the chain costs 9, Huffman 8', () => {
		const c = chainTrees();
		expect(c.chain.cost).toBe(9);
		expect(c.huffman.cost).toBe(8);
		expect(bruteCost(CHAIN)).toBe(8);
	});
	it('Shannon-Fano 89 vs Huffman 87', () => {
		const len = shannonFano(SHANNON);
		expect(SHANNON.reduce((s, x, i) => s + x * len[i], 0)).toBe(89);
		expect(huffman(SHANNON).cost).toBe(87);
		expect(bruteCost(SHANNON)).toBe(87);
	});
	it('depth: never deeper than the Fibonacci construction; 42 for a total of 1e9, 68 for 2e14', () => {
		// exhaustive: every multiset of positive weights with total W <= 22, the deepest Huffman tree
		const parts = (W: number, max: number): number[][] => (W === 0 ? [[]] : Array.from({ length: Math.min(W, max) }, (_, k) => k + 1).flatMap((x) => parts(W - x, x).map((p) => [x, ...p])));
		for (let W = 2; W <= 22; W++) {
			let deepest = 0;
			for (const p of parts(W, W)) if (p.length > 1) deepest = Math.max(deepest, depthOf(p));
			expect(deepest).toBeLessThanOrEqual(fibonacciDepth(W).depth);
		}
		expect(fibonacciDepth(1e9).depth).toBe(42);
		expect(fibonacciDepth(8).depth).toBe(4);
		expect(fibonacciDepth(8).weights).toEqual([1, 1, 1, 2, 3]);
		expect(fibonacciDepth(2e14).depth).toBe(68);
		expect(depthOf(fibonacciDepth(1e9).weights)).toBe(fibonacciDepth(1e9).depth);
	});
	it('How Far It Scales and memory', () => {
		const rows = scaleRows();
		expect(rows[0].subsets).toBe(59049);
		expect(rows[1].subsets).toBe(14348907);
		expect(rows[2].subsets).toBe(3486784401);
		expect(rows[3].heap).toBe(3521928);
		const m = memoryAtLimits();
		expect(m.stickHeap).toBe(1_600_000);
		expect(m.templateChildren).toBe(3_199_992);
		expect(m.templateHeap).toBe(3_200_000);
		expect(m.codeObjects).toBe(6_400_000);
		expect(m.maxCost).toBe(3.6e15);
	});
});
