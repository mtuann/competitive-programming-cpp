import { describe, expect, it } from 'vitest';
import type { GraphInput } from '../engines/graph-algo/types';
import { ghAnswer, ghExample, ghFrames, ghStar, ghSteps, minCutSide, treeMinCut } from './gomory-hu';

/** Brute force: the lightest cut separating a and b (0-based), over all subsets. */
function bruteCut(g: GraphInput, a: number, b: number): number {
	let best = Infinity;
	for (let mask = 0; mask < 1 << g.n; mask += 1) {
		if (!((mask >> a) & 1) || (mask >> b) & 1) continue;
		const w = g.edges.reduce((s, e) => s + (((mask >> e.u) & 1) !== ((mask >> e.v) & 1) ? e.w : 0), 0);
		best = Math.min(best, w);
	}
	return best;
}

function subtree(parent: number[], v: number, n: number): Set<number> {
	const out = new Set<number>();
	for (let x = 1; x <= n; x += 1) {
		let y = x;
		while (y !== 0 && y !== v) y = parent[y];
		if (y === v) out.add(x);
	}
	return out;
}

function cutWeight(g: GraphInput, side: Set<number>): number {
	return g.edges.reduce((s, e) => s + (side.has(e.u + 1) !== side.has(e.v + 1) ? e.w : 0), 0);
}

function rnd(seed: number) {
	let x = seed;
	return () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
}

describe('gomory-hu viz', () => {
	it('builds the tree of the C++ demo on the worked example', () => {
		const r = ghAnswer(ghExample);
		expect(r.parent).toEqual([0, 0, 5, 1, 2, 3, 4]);
		expect(r.weight).toEqual([0, 0, 7, 8, 6, 6, 8]);
		expect(treeMinCut(r.parent, r.weight, 1, 6)).toBe(6);
	});

	it('figure indices point at the right steps', () => {
		const steps = ghSteps();
		const f = ghFrames();
		expect(f.flows.length).toBe(5);
		expect(steps[f.swap].msg).toBe('swap');
		expect(steps[f.last].msg).toBe('done');
		expect(steps.every((s) => s.line !== undefined)).toBe(true);
	});

	it('random graphs: path minima are min cuts and every tree edge is a real cut', () => {
		const r = rnd(7);
		for (let it = 0; it < 400; it += 1) {
			const n = 2 + Math.floor(r() * 5);
			const edges = [];
			for (let u = 0; u < n; u += 1)
				for (let v = u + 1; v < n; v += 1) if (r() < 0.6) edges.push({ u, v, w: Math.floor(r() * 5) });
			const g: GraphInput = { n, directed: false, weighted: true, edges };
			const t = ghAnswer(g);
			for (let a = 0; a < n; a += 1)
				for (let b = a + 1; b < n; b += 1) {
					expect(treeMinCut(t.parent, t.weight, a + 1, b + 1)).toBe(bruteCut(g, a, b));
					expect(minCutSide(g, a, b).flow).toBe(bruteCut(g, a, b));
				}
			for (let v = 2; v <= n; v += 1) expect(cutWeight(g, subtree(t.parent, v, n))).toBe(t.weight[v]);
		}
	});

	it('star counterexample: the short loop has right values but a wrong cut', () => {
		const good = ghAnswer(ghStar);
		expect(good.parent).toEqual([0, 0, 4, 4, 1]);
		const bad = ghAnswer(ghStar, true) as ReturnType<typeof ghAnswer> & { bad: { v: number; real: number; w: number } };
		expect(bad.parent).toEqual([0, 0, 1, 1, 1]);
		expect(bad.bad).toMatchObject({ v: 4, w: 1, real: 3 });
		for (let a = 1; a <= 4; a += 1)
			for (let b = a + 1; b <= 4; b += 1)
				expect(treeMinCut(bad.parent, bad.weight, a, b)).toBe(bruteCut(ghStar, a - 1, b - 1));
	});
});
