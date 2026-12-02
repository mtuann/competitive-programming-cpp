import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import {
	EXAMPLE_NEXT,
	brentRun,
	fromList,
	floydDef,
	floydLines,
	floydMessages,
	floydRun,
	jumpLines,
	jumpMessages,
	jumpSteps,
	jumpTable,
	kthTrace,
	levelsFor,
	rhoOf,
	rhoShape,
	successorsOf,
	toGraph,
	walk,
} from './functional-graphs';
import { counterexample, cycleFinding, exercise, overview, queryOnGraph, scaling, workedSteps } from './figures';

/** A random 1-based successor array next[0..n] (next[0] = 0 unused), like the template's input. */
const randomNext = (rand: () => number, n: number) => fromList(Array.from({ length: n }, () => 1 + Math.floor(rand() * n)));

describe('functional graph model vs brute force', () => {
	it('jump table and k-th successor agree with walking', () => {
		const rand = seeded(7);
		for (let round = 0; round < 300; round++) {
			const n = 1 + Math.floor(rand() * 10);
			const next = randomNext(rand, n);
			const up = jumpTable(next, levelsFor(63n));
			for (let k = 0; k < 64; k++) {
				const x = 1 + Math.floor(rand() * n);
				expect(kthTrace(up, x, k).answer).toBe(walk(next, x, k));
			}
		}
	});
	it('Floyd, Brent and rho shape agree with the naive first repeat', () => {
		const rand = seeded(11);
		for (let round = 0; round < 300; round++) {
			const n = 1 + Math.floor(rand() * 12);
			const next = randomNext(rand, n);
			const shape = rhoShape(next);
			for (let x = 1; x <= n; x++) {
				const { mu, lambda } = rhoOf(next, x);
				const f = floydRun(next, x);
				expect([f.mu, f.lambda, f.entry]).toEqual([mu, lambda, walk(next, x, mu)]);
				const b = brentRun(next, x);
				expect([b.mu, b.lambda]).toEqual([mu, lambda]);
				expect([shape[x].tail, shape[x].cyc]).toEqual([mu, lambda]);
			}
		}
	});
	it('levels: bit length of the largest k', () => {
		expect(levelsFor(15n)).toBe(4);
		expect(levelsFor(16n)).toBe(5);
		expect(levelsFor(1000000000n)).toBe(30);
		expect(levelsFor(1000000000000000000n)).toBe(60);
	});
});

describe('visualizers', () => {
	it('jump table player: lines, messages, step count, answer', () => {
		for (const v of Object.values(jumpLines)) expect(v).toBeGreaterThan(0);
		const steps = collect(jumpSteps(EXAMPLE_NEXT, 8, 11, 'en'));
		expect(missingMessages(steps, jumpMessages)).toEqual([]);
		expect(Object.keys(jumpMessages.en).sort()).toEqual(Object.keys(jumpMessages.vi).sort());
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.at(-1)!.vars!.v).toBe(walk(EXAMPLE_NEXT, 8, 11));
		expect(steps.at(-1)!.vars!.v).toBe(7);
		expect(steps[0].state.colHeaders).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(steps[0].state.cells[0]).toEqual([2, 3, 4, 5, 6, 7, 3, 2]);
	});
	it('Floyd player: lines, messages, steps, result vs brute force on random graphs', () => {
		for (const v of Object.values(floydLines)) expect(v).toBeGreaterThan(0);
		expect(Object.keys(floydMessages.en).sort()).toEqual(Object.keys(floydMessages.vi).sort());
		const steps = collect(floydDef.run(floydDef.example, { start: 0 }));
		expect(missingMessages(steps, floydMessages)).toEqual([]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(floydDef.base).toBe(1);
		expect(steps[0].args).toMatchObject({ x0: 1, t: 2, h: 3 });
		expect(steps.at(-1)!.state.result).toEqual({ mu: 2, lambda: 5, entry: 3, calls: 24 });
		const rand = seeded(5);
		for (let round = 0; round < 50; round++) {
			const g = floydDef.random!(rand);
			const next = successorsOf(g)!;
			expect(floydDef.check!(g)).toBeNull();
			const x0 = Math.floor(rand() * g.n); // engine id; vertex x0 + 1
			const last = collect(floydDef.run(g, { start: x0 })).at(-1)!;
			expect(last.state.result).toMatchObject(rhoOf(next, x0 + 1));
		}
		expect(floydDef.check!({ n: 2, directed: true, weighted: false, edges: [{ u: 0, v: 1, w: 1 }] })).not.toBeNull();
		expect(successorsOf(toGraph(EXAMPLE_NEXT))).toEqual(EXAMPLE_NEXT);
	});
});

describe('numbers printed on the page', () => {
	it('overview: tail 1 -> 2, entry 3, cycle 3..7 of length 5, vertex 8 has tail 2', () => {
		const o = overview('en');
		expect(o.tailOf1).toEqual([1, 2]);
		expect(o.entry).toBe(3);
		expect(o.nodes.map((v) => v.label)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(o.rho.map((r) => r.tail)).toEqual([2, 1, 0, 0, 0, 0, 0, 2]);
		expect(o.rho.map((r) => r.cyc)).toEqual([5, 5, 5, 5, 5, 5, 5, 5]);
		expect(o.rho.map((r) => r.tail + r.cyc)).toEqual([7, 6, 5, 5, 5, 5, 5, 7]);
		expect(overview('vi').legend.length).toBe(3);
	});
	it('worked example: table rows (columns 1..8) and the query 8, k = 11 -> 7 by jumps 1, 2, 8', () => {
		const w = workedSteps();
		expect(w.up).toEqual([
			[2, 3, 4, 5, 6, 7, 3, 2],
			[3, 4, 5, 6, 7, 3, 4, 3],
			[5, 6, 7, 3, 4, 5, 6, 5],
			[4, 5, 6, 7, 3, 4, 5, 4],
		]);
		expect(w.trace.jumps).toEqual([
			{ j: 0, from: 8, to: 2 },
			{ j: 1, from: 2, to: 4 },
			{ j: 3, from: 4, to: 7 },
		]);
		expect(w.trace.answer).toBe(7);
		expect([w.row1, w.full, w.query, w.last, w.steps]).toEqual([8, 25, 26, 31, 32]);
		expect(queryOnGraph('vi').edges.length).toBe(11);
	});
	it('Floyd and Brent from 1: meet at 6 after 5 rounds, mu = 2, lambda = 5', () => {
		const { floyd, brent } = cycleFinding();
		expect(floyd.phase1).toEqual([
			[2, 3],
			[3, 5],
			[4, 7],
			[5, 4],
			[6, 6],
		]);
		expect([floyd.meet, floyd.mu, floyd.lambda, floyd.entry, floyd.calls]).toEqual([6, 2, 5, 3, 24]);
		expect(floyd.phase2).toEqual([
			[1, 6],
			[2, 7],
			[3, 3],
		]);
		expect([brent.mu, brent.lambda, brent.calls]).toEqual([2, 5, 21]);
		expect(cycleFinding().meetStep).toBe(4);
	});
	it('counterexample: vertex-by-vertex order breaks up[2][1] (reads empty up[1][3], gets 0 instead of 5)', () => {
		const c = counterexample();
		expect(c.first).toEqual({ j: 2, v: 1, mid: 3, got: 0, val: 5 });
		expect(c.wrong.length).toBe(12);
		// Common Mistake 2: the query "1 4" (k = 4 = bit 2) reads up[2][1]: 0 instead of 5
		expect([c.cells[2][1], walk(EXAMPLE_NEXT, 1, 4)]).toEqual([0, 5]);
	});
	it('How Far It Scales', () => {
		const s = scaling();
		expect([s.levels, s.levels18]).toEqual([30, 60]);
		expect(s.bruteWalk).toBe(2e14);
		expect(s.bruteCycle).toBe(4e10);
		expect([s.build, s.query]).toEqual([6e6, 6e6]);
		expect([s.tableBytes, s.table18Bytes, s.table18LongBytes]).toEqual([24e6, 48e6, 96e6]);
		expect(s.cyclesBrute).toBe(4e10);
		expect(s.cf702).toEqual({ levels: 34, intBytes: 13.6e6, longBytes: 27.2e6 });
		expect([s.reducedLevels, s.q4Levels, s.q4Bytes]).toEqual([18, 40, 16e6]);
	});
	it('guided exercise answers', () => {
		const e = exercise();
		expect(e.up24).toBe(3);
		expect(e.q115.answer).toBe(6);
		expect(e.q115.jumps.map((s) => [s.j, s.from, s.to])).toEqual([
			[0, 1, 2],
			[1, 2, 4],
			[2, 4, 3],
			[3, 3, 6],
		]);
		expect(e.other.answer).toBe(3);
		expect(e.triUp).toEqual([
			[2, 3, 1, 4],
			[3, 1, 2, 4],
			[2, 3, 1, 4],
			[3, 1, 2, 4],
		]);
		expect([e.tri115.answer, e.tri115.jumps.length]).toEqual([1, 4]);
		expect(e.other.jumps.map((s) => s.j)).toEqual([0, 3]);
		expect(e.otherRho.map((r) => [r.tail, r.cyc])).toEqual([
			[0, 2],
			[0, 2],
			[0, 2],
			[0, 2],
			[1, 2],
		]);
	});
});
