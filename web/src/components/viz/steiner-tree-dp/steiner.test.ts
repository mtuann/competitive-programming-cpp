import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { ST_CODE, ST_EXAMPLE, ST_TERMS, stDef, stLines, stMessages, stResult } from './steiner';
import { closureDef, closureMst, numbers, stSteps, workedFrames } from './figures';

/** Brute force: every vertex set containing the terminals, MST (Kruskal) of the induced subgraph. */
function brute(g: GraphInput, terms: number[]): number {
	const edges = [...g.edges].sort((a, b) => a.w - b.w);
	let best = Infinity;
	for (let mask = 0; mask < 1 << g.n; mask++) {
		if (!terms.every((t) => (mask >> t) & 1)) continue;
		const p = [...Array(g.n).keys()];
		const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
		let cost = 0;
		let comps = mask.toString(2).replace(/0/g, '').length;
		for (const e of edges)
			if ((mask >> e.u) & 1 && (mask >> e.v) & 1 && f(e.u) !== f(e.v)) (p[f(e.u)] = f(e.v)), (cost += e.w), comps--;
		if (comps === 1) best = Math.min(best, cost);
	}
	return best;
}
function randomGraph(rand: () => number): GraphInput {
	const n = 1 + Math.floor(rand() * 8);
	const edges: { u: number; v: number; w: number }[] = [];
	const m = Math.floor(rand() * 13);
	for (let i = 0; i < m; i++) {
		const u = Math.floor(rand() * n);
		const v = Math.floor(rand() * n);
		if (u !== v) edges.push({ u, v, w: 1 + Math.floor(rand() * 9) });
	}
	return { n, directed: false, weighted: true, edges };
}

describe('Steiner tree DP', () => {
	it('code panel lines exist', () => {
		for (const [k, v] of Object.entries(stLines)) expect(v, k).toBeGreaterThan(0);
		expect(ST_CODE).toContain('long long solve(');
		expect(ST_CODE).toContain('vector<pair<int, int>> tree_edges()');
		expect(ST_CODE).not.toContain('int main');
	});
	it('matches a brute force on random graphs; the recovered edges connect the terminals at the optimal cost', () => {
		const rand = seeded(11);
		for (let t = 0; t < 400; t++) {
			const g = randomGraph(rand);
			const terms = [0, 1, 2].map(() => Math.floor(rand() * g.n));
			const r = stResult(g, terms);
			expect(r.cost).toBe(brute(g, terms));
			if (!Number.isFinite(r.cost)) continue;
			const p = [...Array(g.n).keys()];
			const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
			let cost = 0;
			for (const [u, v] of r.edges) {
				const w = Math.min(...g.edges.filter((e) => Math.min(e.u, e.v) === u - 1 && Math.max(e.u, e.v) === v - 1).map((e) => e.w));
				cost += w;
				p[f(u - 1)] = f(v - 1);
			}
			expect(cost).toBe(r.cost);
			for (const x of terms) expect(f(x)).toBe(f(terms[0]));
		}
	});
	it('worked example: the numbers printed on the page', () => {
		const r = stResult(ST_EXAMPLE, ST_TERMS);
		expect(r.cost).toBe(12);
		expect(r.root).toBe(1);
		expect(r.edges).toEqual([
			[1, 5],
			[2, 4],
			[3, 4],
			[4, 5],
		]);
		// rows {1}, {1,2}, {1,2,3} at vertices 1..6 (0-based columns)
		expect(r.dp[1]).toEqual([0, 7, 8, 4, 2, 9]);
		expect(r.dp[2]).toEqual([7, 0, 7, 4, 6, 9]);
		expect(r.dp[4]).toEqual([8, 7, 0, 4, 6, 2]);
		expect(r.dp[3]).toEqual([7, 7, 12, 8, 8, 14]);
		expect(r.dp[7]).toEqual([12, 12, 12, 12, 12, 14]);
		expect(r.split[3][3]).toBe(1); // dp[{1,2}][4] = dp[{1}][4] + dp[{2}][4] = 4 + 4
		expect(r.split[7][3]).toBe(5); // dp[{1,2,3}][4] = dp[{1,3}][4] + dp[{2}][4] = 8 + 4
		expect(r.dp[5][3]).toBe(8);
		expect(r.from[1][3]).toBe(4); // dp[{1}][4] comes from vertex 5
		const steps = stSteps();
		const s = steps[workedFrames().merge12];
		expect(s.args?.cnt).toBe(6); // the row {1,2} starts at ∞, so every merge value is an improvement
	});
	it('frames exist in page order', () => {
		const w = workedFrames();
		const order = [w.base, w.move1, w.merge12, w.move12, w.mergeAll, w.answer, w.tree];
		for (const x of order) expect(x).toBeGreaterThanOrEqual(0);
		for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
		expect(w.count).toBe(1 + 3 + 4 * 2 + 2); // base, 3 single rows, 4 merge+move pairs, answer, tree
	});
	it('closure MST counterexample: 14 against 12, and the union of its paths is 14 too', () => {
		const r = closureMst(ST_EXAMPLE, ST_TERMS);
		expect(r.weight).toBe(14);
		expect(r.unionCost).toBe(14);
		expect(r.pairs).toEqual([
			[1, 2, 7],
			[2, 3, 7],
		]);
		expect(r.dist[0][2]).toBe(8);
		const step = collect(closureDef.run(ST_EXAMPLE, {}), 5)[0];
		expect(step.args?.opt).toBe(12);
		expect(r.weight).toBeLessThanOrEqual(2 * 12);
	});
	it('numbers printed on the page', () => {
		const x = numbers();
		expect(x.merges3).toBe(6);
		expect(x.merges7).toBe(966);
		expect(x.merges10).toBe(28501);
		expect(x.merges15).toBe(7141686);
		expect(x.p6192Merge).toBe(2850100);
		expect(x.p3264Merge).toBe(28501000);
		expect(x.p6192Memory).toBe(1654784);
		expect(x.p3264Memory).toBe(4100096);
		expect(x.masks3).toBe('{1,2,3}');
	});
	it('messages exist in both languages; the visualizer runs on random input', () => {
		expect(Object.keys(stMessages.vi).sort()).toEqual(Object.keys(stMessages.en).sort());
		const rand = seeded(3);
		for (let t = 0; t < 50; t++) {
			const g = randomGraph(rand);
			const steps = collect(stDef.run(g, { t1: 0, t2: 1, t3: 2 }), 500);
			for (const s of steps) expect(Object.keys(stMessages.en)).toContain(s.msg);
		}
	});
});
