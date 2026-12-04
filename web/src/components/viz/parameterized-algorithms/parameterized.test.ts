import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { VC_CODE, VC_EXAMPLE, vcDef, vcLines, vcMessages, vcResult, vcRun } from './vc-branch';
import { CC_CODE, CC_COLORS, CC_EXAMPLE, ccDef, ccLines, ccMessages } from './cc-path';
import { SPIDER, greedyDef, greedyMaxDegree, minCover, numbers, vcSteps, ccSteps, workedFrames } from './figures';

function brute(g: GraphInput): number {
	let best = g.n;
	for (let m = 0; m < 1 << g.n; m++) if (g.edges.every((e) => (m >> e.u) & 1 || (m >> e.v) & 1)) best = Math.min(best, m.toString(2).replace(/0/g, '').length);
	return best;
}
function randomGraph(rand: () => number): GraphInput {
	const n = 1 + Math.floor(rand() * 8);
	const edges: { u: number; v: number; w: number }[] = [];
	const m = n === 1 ? 0 : Math.floor(rand() * 13);
	for (let i = 0; i < m; i++) {
		const u = Math.floor(rand() * n);
		const v = Math.floor(rand() * n);
		if (u !== v) edges.push({ u, v, w: 1 });
	}
	return { n, directed: false, weighted: false, edges };
}

describe('vertex cover: kernel + bounded search tree', () => {
	it('code panel lines exist', () => {
		for (const [k, v] of Object.entries(vcLines)) expect(v, k).toBeGreaterThan(0);
		for (const [k, v] of Object.entries(ccLines)) expect(v, k).toBeGreaterThan(0);
		expect(VC_CODE).toContain('bool branch(');
		expect(CC_CODE).toContain('colorful_path');
	});
	it('matches a brute force on random graphs and returns valid covers', () => {
		const rand = seeded(7);
		for (let t = 0; t < 600; t++) {
			const g = randomGraph(rand);
			const k = Math.floor(rand() * (g.n + 1));
			const r = vcResult(g, k);
			const opt = brute(g);
			expect(r.cover !== null).toBe(opt <= k);
			if (r.cover) {
				expect(r.cover.length).toBeLessThanOrEqual(k);
				const s = new Set(r.cover.map((v) => v - 1));
				expect(g.edges.every((e) => s.has(e.u) || s.has(e.v))).toBe(true);
			}
		}
	});
	it('worked example: 1 forced, kernel keeps 3 edges, cover {1, 2, 6}, 8 steps', () => {
		const r = vcResult(VC_EXAMPLE, 3);
		expect(r.forced).toEqual([1]);
		expect(r.kernelEdges).toBe(3);
		expect(r.cover).toEqual([1, 2, 6]);
		expect(r.calls).toBe(4);
		expect(vcResult(VC_EXAMPLE, 2).cover).toBeNull();
		const w = workedFrames();
		expect(w.vcCount).toBe(8);
		expect([w.start, w.force, w.kernel, w.dead, w.found]).toEqual([0, 1, 2, 5, 7]);
		const s = vcSteps();
		expect(s[w.force].args).toMatchObject({ v: 1, d: 4, kold: 3, k: 2 });
		expect(s[w.kernel].args).toMatchObject({ m: 3, kk: 4, k: 2 });
		expect(s[w.dead].args).toMatchObject({ u: 6, v: 7 });
	});
	it('messages: same keys in both languages, every emitted key exists, 8-80 steps on the example', () => {
		expect(Object.keys(vcMessages.vi).sort()).toEqual(Object.keys(vcMessages.en).sort());
		expect(Object.keys(ccMessages.vi).sort()).toEqual(Object.keys(ccMessages.en).sort());
		const rand = seeded(3);
		for (let t = 0; t < 200; t++) {
			const g = randomGraph(rand);
			for (const st of vcRun(g, 1 + Math.floor(rand() * g.n))) expect(vcMessages.en).toHaveProperty(st.msg);
		}
		const steps = collect(vcDef.run(VC_EXAMPLE, { k: 2 }), 1000);
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
	});
});

describe('color coding frames', () => {
	it('finds the colorful path 1-6-5 on the example', () => {
		const c = ccSteps();
		const last = c[c.length - 1];
		expect(last.msg).toBe('found');
		expect(last.state.result).toEqual({ path: [1, 6, 5] });
		const w = workedFrames();
		expect([w.ccColors, w.ccPair, w.ccFound, w.ccCount]).toEqual([0, 3, 7, 8]);
		for (const st of c) expect(ccMessages.en).toHaveProperty(st.msg);
		expect(CC_COLORS).toEqual([0, 1, 0, 2, 1, 2]);
		expect(collect(ccDef.run(CC_EXAMPLE, {}), 100).length).toBe(c.length);
	});
});

describe('counterexample and numbers', () => {
	it('greedy max degree takes 4 vertices on the spider, the optimum is 3', () => {
		expect(greedyMaxDegree(SPIDER)).toEqual([1, 2, 4, 6]);
		expect(minCover(SPIDER)).toEqual([2, 4, 6]);
		expect(collect(greedyDef.run(SPIDER, {}), 10).length).toBe(1);
	});
	it('printed numbers', () => {
		const n = numbers();
		expect(n.p3.toFixed(3)).toBe('0.222');
		expect(n.eMinus3.toFixed(3)).toBe('0.050');
		expect(n.p10.toExponential(2)).toBe('3.63e-4');
		expect(n.eMinus10.toExponential(2)).toBe('4.54e-5');
		expect(n.trials3).toBe(278);
		expect(n.trials10).toBe(304307);
		expect(n.trialsExact10).toBe(38072);
		expect(n.leaves20).toBe(1048576);
		expect(n.calls20).toBe(2097151);
		expect(n.ccMemory).toBe(4100096);
	});
});
