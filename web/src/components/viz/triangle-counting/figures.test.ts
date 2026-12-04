import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { randomGraph } from '../engines/graph-algo/parse';
import * as F from './figures';
import { EXAMPLE, L, enumerate, messages, orient, triangleSteps } from './triangles';
import type { GraphInput } from '../engines/graph-algo/types';

function bruteTriangles(g: GraphInput) {
	const A = Array.from({ length: g.n }, () => Array(g.n).fill(false));
	for (const e of g.edges) A[e.u][e.v] = A[e.v][e.u] = true;
	let t = 0;
	for (let a = 0; a < g.n; a += 1) for (let b = a + 1; b < g.n; b += 1) for (let c = b + 1; c < g.n; c += 1) if (A[a][b] && A[a][c] && A[b][c]) t += 1;
	return t;
}

describe('triangle-counting figures', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: numbers printed on the page', () => {
		const st = F.run();
		const f = F.frames();
		expect(f).toMatchObject({ count: 23, markA1: 1, firstHit: 3, firstMiss: 4, hub: 11, last: 22, hits: 4, misses: 2 });
		expect(st[0].args).toMatchObject({ degs: '1:2 2:3 3:5 4:3 5:3 6:2', maxOut: 2, bound: '4.2', top: 3 });
		expect(orient(EXAMPLE).out).toEqual([[], [2, 3], [3, 4], [], [3, 5], [3], [3, 5]]);
		const e = enumerate(EXAMPLE);
		expect(e.tri).toEqual([
			[1, 2, 3],
			[2, 4, 3],
			[4, 5, 3],
			[6, 5, 3],
		]);
		expect([e.checks, e.maxOut, e.m]).toEqual([6, 2, 9]);
		expect(st[f.last].state.result).toMatchObject({ triangles: 4, checks: 6 });
		expect(st[f.firstMiss].args).toMatchObject({ a: 1, b: 2, c: 4 });
		expect(missingMessages(st, messages)).toEqual([]);
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
	});

	it('random graphs: the player finds every triangle once', () => {
		const rand = seeded(442);
		for (let it = 0; it < 300; it += 1) {
			const g = randomGraph(rand, { directed: false, weighted: false });
			const st = collect(triangleSteps(g));
			const res = st[st.length - 1].state.result as { triangles: number; found: string[] };
			expect(res.triangles).toBe(bruteTriangles(g));
			expect(new Set(res.found).size).toBe(res.found.length);
			expect(missingMessages(st, messages)).toEqual([]);
			const o = orient(g);
			for (const out of o.out) expect(out.length * out.length).toBeLessThanOrEqual(2 * g.edges.length);
		}
	});

	it('counterexample: orientation by id', () => {
		const byId = F.checksFor(7, F.HUB_EDGES, 'id');
		const byDeg = F.checksFor(7, F.HUB_EDGES, 'degree');
		expect([byId.checks, byId.viaHub, byId.triangles, byId.maxOut]).toEqual([15, 9, 4, 3]);
		expect([byDeg.checks, byDeg.viaHub, byDeg.triangles, byDeg.maxOut]).toEqual([4, 0, 4, 2]);
		expect(F.hubChecks(100000, 50000)).toBe(2499950000);
		expect(F.hubChecks(7, 4)).toBe(9);
	});

	it('4-cycles: wedge counting equals the brute force', () => {
		expect(F.count4(5, F.K23_EDGES)).toEqual({ total: 3, perTop: { 5: { 4: 3 } } });
		const rand = seeded(973);
		for (let it = 0; it < 300; it += 1) {
			const n = 2 + Math.floor(rand() * 7);
			const edges: [number, number][] = [];
			for (let u = 1; u <= n; u += 1) for (let v = u + 1; v <= n; v += 1) if (rand() < 0.5) edges.push([u, v]);
			expect(F.count4(n, edges).total).toBe(F.count4Brute(n, edges));
		}
	});

	it('degeneracy peeling of the example', () => {
		expect(F.peel(6, F.EXAMPLE_EDGES)).toEqual({ order: [1, 2, 4, 3, 5, 6], atRemoval: [2, 2, 2, 2, 1, 0], k: 2 });
	});

	it('How Far It Scales', () => {
		expect(F.bounds(100000).out).toBe(447);
		expect(Math.round(F.bounds(100000).checks / 1e6)).toBe(45);
		expect(F.memoryBytes().total).toBe(4900037);
	});
});
