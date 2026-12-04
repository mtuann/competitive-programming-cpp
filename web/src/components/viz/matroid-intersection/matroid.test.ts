import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { bruteMax, buildExchange, certificate, EXAMPLE, isForest, isRainbow, LN, matroidDef, messages, rounds } from './matroid';
import type { GraphInput } from '../engines/graph-algo/types';
import { workedNumbers, workedSteps } from './figures';

describe('model', () => {
	it('finds a largest rainbow forest with a tight certificate on random graphs', () => {
		const rnd = seeded(5);
		for (let it = 0; it < 300; it++) {
			const g = matroidDef.random!(rnd);
			const R = rounds(g);
			const y = R.at(-1)!.y;
			expect(isForest(g, y) && isRainbow(g, y)).toBe(true);
			expect(y.length).toBe(bruteMax(g));
			const c = certificate(g);
			expect(c.r1 + c.r2).toBe(y.length);
			// sizes grow by one per round
			R.forEach((r, i) => expect(r.y.length).toBe(i));
		}
	});
});

describe('visualizer', () => {
	it('emits known messages, EN and VI keys match, code lines found', () => {
		const S = collect(matroidDef.run(EXAMPLE, {}));
		expect(missingMessages(S, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		for (const v of Object.values(LN)) expect(v).toBeGreaterThan(0);
		expect(S.length).toBeGreaterThanOrEqual(6);
		expect(S.length).toBeLessThanOrEqual(80);
	});
	it('runs on random inputs', () => {
		const rnd = seeded(9);
		for (let it = 0; it < 50; it++) {
			const S = collect(matroidDef.run(matroidDef.random!(rnd), {}));
			expect(missingMessages(S, messages)).toEqual([]);
			expect(S.at(-1)!.msg).toBe('done');
		}
	});
});

describe('numbers printed on the page', () => {
	it('worked example: greedy stops at 3, the last round needs a 5-node path', () => {
		const n = workedNumbers();
		expect(n.sizes).toEqual([0, 1, 2, 3, 4]);
		expect(n.paths).toEqual([[0], [1], [2], [5, 2, 4, 0, 3], null]);
		const w = workedSteps();
		expect([w.first, w.stuck, w.path, w.done, w.total]).toEqual([0, 6, 7, 9, 10]);
		const c = certificate(EXAMPLE);
		expect(c.size).toBe(4);
		expect([c.r1, c.r2]).toEqual([c.r1, 4 - c.r1]);
	});
});

describe('page claims', () => {
	const G = (n: number, es: [number, number, number][]): GraphInput => ({ n, directed: false, weighted: true, edges: es.map(([u, v, w]) => ({ u, v, w })) });
	it('worked example: round 4 has Z1 = {e5}, Z2 = {e3} and the 12 arcs of the table; the certificate is U = {}, 0 + 4', () => {
		const r4 = rounds(EXAMPLE)[3];
		expect([r4.y, r4.src, r4.dst]).toEqual([[0, 1, 2], [5], [3]]);
		const key = (a: [number, number][]) => a.map(([u, v]) => `${u}>${v}`).sort();
		expect(key(r4.arcs)).toEqual(key([[0, 3], [1, 3], [1, 4], [2, 4], [0, 5], [1, 5], [2, 5], [3, 0], [3, 1], [3, 2], [4, 0], [5, 2]]));
		const c = certificate(EXAMPLE);
		expect([c.U, c.r1, c.r2]).toEqual([[], 0, 4]);
	});
	it('guided exercise answers', () => {
		const ex2 = G(3, [[0, 1, 1], [0, 1, 2], [1, 2, 1]]);
		expect(rounds(ex2).map((r) => r.path)).toEqual([[0], [2, 0, 1], null]);
		const ex3 = certificate(G(3, [[0, 1, 1], [1, 2, 2], [0, 2, 3]]));
		expect([ex3.size, ex3.U, ex3.r1, ex3.r2]).toEqual([2, [0, 1, 2], 2, 0]);
		const ex4 = G(5, EXAMPLE.edges.map((e, i) => [e.u, e.v, i === 3 ? 2 : e.w] as [number, number, number]));
		expect(certificate(ex4).size).toBe(3);
		expect(bruteMax(ex4)).toBe(3);
	});
	it('counterexample: the path with a shortcut makes a cycle, the shortest path does not', () => {
		const g = G(4, [[0, 3, 2], [0, 1, 3], [1, 3, 1], [1, 2, 1], [0, 3, 3]]);
		const inSet = [false, true, true, false, false];
		const ex = buildExchange(inSet, (s) => isForest(g, s), (s) => isRainbow(g, s));
		expect(ex.src.flatMap((b, i) => (b ? [i] : []))).toEqual([3]);
		expect(ex.dst.flatMap((b, i) => (b ? [i] : []))).toEqual([0]);
		const has = (u: number, v: number) => ex.adj[u].includes(v);
		const toggle = (p: number[]) => [0, 1, 2, 3, 4].filter((i) => inSet[i] !== p.includes(i));
		const long = [3, 2, 4, 1, 0];
		expect(long.slice(1).every((v, t) => has(long[t], v))).toBe(true);
		expect(has(2, 0)).toBe(true); // the shortcut
		expect(toggle(long)).toEqual([0, 3, 4]);
		expect(isForest(g, toggle(long))).toBe(false);
		const short = [3, 2, 0];
		expect(short.slice(1).every((v, t) => has(short[t], v))).toBe(true);
		expect(toggle(short)).toEqual([0, 1, 3]);
		expect(isForest(g, toggle(short)) && isRainbow(g, toggle(short))).toBe(true);
	});
});
