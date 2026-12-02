import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import {
	EXAMPLE_NEXT,
	brentRun,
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

const randomNext = (rand: () => number, n: number) => Array.from({ length: n }, () => Math.floor(rand() * n));

describe('functional graph model vs brute force', () => {
	it('jump table and k-th successor agree with walking', () => {
		const rand = seeded(7);
		for (let round = 0; round < 300; round++) {
			const n = 1 + Math.floor(rand() * 10);
			const next = randomNext(rand, n);
			const up = jumpTable(next, levelsFor(63n));
			for (let k = 0; k < 64; k++) {
				const x = Math.floor(rand() * n);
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
			for (let x = 0; x < n; x++) {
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
		const steps = collect(jumpSteps(EXAMPLE_NEXT, 7, 11, 'en'));
		expect(missingMessages(steps, jumpMessages)).toEqual([]);
		expect(Object.keys(jumpMessages.en).sort()).toEqual(Object.keys(jumpMessages.vi).sort());
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.at(-1)!.vars!.v).toBe(walk(EXAMPLE_NEXT, 7, 11));
	});
	it('Floyd player: lines, messages, steps, result vs brute force on random graphs', () => {
		for (const v of Object.values(floydLines)) expect(v).toBeGreaterThan(0);
		expect(Object.keys(floydMessages.en).sort()).toEqual(Object.keys(floydMessages.vi).sort());
		const steps = collect(floydDef.run(floydDef.example, { start: 0 }));
		expect(missingMessages(steps, floydMessages)).toEqual([]);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.at(-1)!.state.result).toEqual({ mu: 2, lambda: 5, entry: 2, calls: 24 });
		const rand = seeded(5);
		for (let round = 0; round < 50; round++) {
			const g = floydDef.random!(rand);
			const next = successorsOf(g)!;
			expect(floydDef.check!(g)).toBeNull();
			const x0 = Math.floor(rand() * g.n);
			const last = collect(floydDef.run(g, { start: x0 })).at(-1)!;
			expect(last.state.result).toMatchObject(rhoOf(next, x0));
		}
		expect(floydDef.check!({ n: 2, directed: true, weighted: false, edges: [{ u: 0, v: 1, w: 1 }] })).not.toBeNull();
		expect(successorsOf(toGraph(EXAMPLE_NEXT))).toEqual(EXAMPLE_NEXT);
	});
});

describe('numbers printed on the page', () => {
	it('overview: tail 0 -> 1, entry 2, cycle 2..6 of length 5, vertex 7 has tail 2', () => {
		const o = overview('en');
		expect(o.tailOf0).toEqual([0, 1]);
		expect(o.entry).toBe(2);
		expect(o.rho.map((r) => r.tail)).toEqual([2, 1, 0, 0, 0, 0, 0, 2]);
		expect(o.rho.map((r) => r.cyc)).toEqual([5, 5, 5, 5, 5, 5, 5, 5]);
		expect(o.rho.map((r) => r.tail + r.cyc)).toEqual([7, 6, 5, 5, 5, 5, 5, 7]);
		expect(overview('vi').legend.length).toBe(3);
	});
	it('worked example: table rows and the query 7, k = 11 -> 6 by jumps 1, 2, 8', () => {
		const w = workedSteps();
		expect(w.up).toEqual([
			[1, 2, 3, 4, 5, 6, 2, 1],
			[2, 3, 4, 5, 6, 2, 3, 2],
			[4, 5, 6, 2, 3, 4, 5, 4],
			[3, 4, 5, 6, 2, 3, 4, 3],
		]);
		expect(w.trace.jumps).toEqual([
			{ j: 0, from: 7, to: 1 },
			{ j: 1, from: 1, to: 3 },
			{ j: 3, from: 3, to: 6 },
		]);
		expect(w.trace.answer).toBe(6);
		expect([w.row1, w.full, w.query, w.last, w.steps]).toEqual([8, 25, 26, 31, 32]);
		expect(queryOnGraph('vi').edges.length).toBe(11);
	});
	it('Floyd and Brent from 0: meet at 5 after 5 rounds, mu = 2, lambda = 5', () => {
		const { floyd, brent } = cycleFinding();
		expect(floyd.phase1).toEqual([
			[1, 2],
			[2, 4],
			[3, 6],
			[4, 3],
			[5, 5],
		]);
		expect([floyd.meet, floyd.mu, floyd.lambda, floyd.entry, floyd.calls]).toEqual([5, 2, 5, 2, 24]);
		expect(floyd.phase2).toEqual([
			[0, 5],
			[1, 6],
			[2, 2],
		]);
		expect([brent.mu, brent.lambda, brent.calls]).toEqual([2, 5, 21]);
		expect(cycleFinding().meetStep).toBe(4);
	});
	it('counterexample: vertex-by-vertex order breaks up[2][0] (reads empty up[1][2], gets 0 instead of 4)', () => {
		const c = counterexample();
		expect(c.first).toEqual({ j: 2, v: 0, mid: 2, got: 0, val: 4 });
		expect(c.wrong.length).toBe(12);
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
		expect(e.up23).toBe(2);
		expect(e.q015.answer).toBe(5);
		expect(e.q015.jumps.map((s) => [s.j, s.from, s.to])).toEqual([
			[0, 0, 1],
			[1, 1, 3],
			[2, 3, 2],
			[3, 2, 5],
		]);
		expect(e.other.answer).toBe(2);
		expect(e.triUp).toEqual([
			[1, 2, 0, 3],
			[2, 0, 1, 3],
			[1, 2, 0, 3],
			[2, 0, 1, 3],
		]);
		expect([e.tri015.answer, e.tri015.jumps.length]).toEqual([0, 4]);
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
