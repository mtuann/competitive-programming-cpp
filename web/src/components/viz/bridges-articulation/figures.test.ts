import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { lowlinkAnswer, lowlinkDef, lowlinkFrames, lowlinkMemory, lowlinkMemoryLean, lowlinkRun, scaleRows } from './figures';
import { lowlinkLines, lowlinkMessages } from './lowlink';

/** Number of components among the kept vertices. */
function components(g: GraphInput, skipV: number, skipE: number): number {
	const p = Array.from({ length: g.n }, (_, i) => i);
	const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
	g.edges.forEach((e, i) => {
		if (i !== skipE && e.u !== skipV && e.v !== skipV) p[f(e.u)] = f(e.v);
	});
	let c = 0;
	for (let v = 0; v < g.n; v += 1) if (v !== skipV && f(v) === v) c += 1;
	return c;
}

function brute(g: GraphInput) {
	const base = components(g, -1, -1);
	const bridges = g.edges.map((_, i) => i).filter((i) => components(g, -1, i) > base);
	const cuts: number[] = [];
	for (let v = 0; v < g.n; v += 1) {
		const isolated = !g.edges.some((e) => e.u === v || e.v === v);
		if (components(g, v, -1) > base - (isolated ? 1 : 0)) cuts.push(v + 1);
	}
	return { bridges, cuts };
}

describe('bridges-articulation low-link', () => {
	it('worked example numbers printed on the page', () => {
		const a = lowlinkAnswer();
		// vertices 1..8
		expect(a.tin).toEqual([0, 5, 1, 3, 2, 6, 4, 7]);
		expect(a.low).toEqual([0, 5, 0, 3, 0, 5, 4, 5]);
		expect(a.bridges).toEqual([
			[4, 7],
			[5, 4],
			[3, 2],
		]);
		expect(a.cuts).toEqual([2, 3, 4, 5]);
		const f = lowlinkFrames();
		expect(f.count).toBe(28);
		for (const k of ['backEdge', 'leafBridge', 'chainBridge', 'equalCase', 'blockBridge', 'rootWait', 'root'] as const) expect(f[k]).toBeGreaterThan(0);
		expect(f.backEdge).toBeLessThan(f.leafBridge);
		expect(f.leafBridge).toBeLessThan(f.chainBridge);
		expect(f.chainBridge).toBeLessThan(f.equalCase);
		expect(f.equalCase).toBeLessThan(f.blockBridge);
		expect(f.blockBridge).toBeLessThan(f.rootWait);
		expect(f.rootWait).toBeLessThan(f.root);
		const st = lowlinkRun();
		expect(st[f.backEdge].args).toMatchObject({ tt: 0, tv: 2, lv: 0 });
		expect(st[f.leafBridge].args).toMatchObject({ lv: 4, tp: 3 });
		expect(st[f.chainBridge].args).toMatchObject({ lv: 3, tp: 2, lp: 0 });
		expect(st[f.equalCase].args).toMatchObject({ lv: 5, tp: 5 });
		expect(st[f.blockBridge].args).toMatchObject({ lv: 5, tp: 1, lp: 0 });
		expect(st[f.rootWait].args).toMatchObject({ lv: 0, tp: 0 });
		expect(st[f.root].args).toEqual({ r: 1, k: 1 });
		expect(st[f.last].args).toEqual({ b: '4–7, 5–4, 3–2', c: '2, 3, 4, 5' });
		expect(st.filter((s) => s.msg === 'parent').length).toBe(7);
		expect(st.filter((s) => s.msg === 'below').length).toBe(2);
	});
	it('guided exercise checks', () => {
		// a 4-cycle 1-2-3-4: no bridge, no cut
		const c4: GraphInput = { n: 4, directed: false, weighted: false, edges: [[0, 1], [1, 2], [2, 3], [3, 0]].map(([u, v]) => ({ u, v, w: 1 })) };
		expect(lowlinkAnswer(c4)).toMatchObject({ bridges: [], cuts: [] });
		// the example with the edge 4-7 replaced by 7-5 closing a triangle 5-4-7: 5 stays a cut? no
		const tri = { ...c4, n: 8, edges: [[1, 3], [3, 5], [5, 1], [3, 2], [2, 6], [6, 8], [8, 2], [5, 4], [4, 7], [7, 5]].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) };
		expect(lowlinkAnswer(tri)).toMatchObject({ bridges: [[3, 2]], cuts: [2, 3, 5] });
		// a path 1-2-3 with root 1: one child, only 2 is a cut vertex; star center 1: root rule
		const star = { ...c4, n: 4, edges: [[0, 1], [0, 2], [0, 3]].map(([u, v]) => ({ u, v, w: 1 })) };
		expect(lowlinkAnswer(star).cuts).toEqual([1]);
	});
	it('matches brute force on random graphs', () => {
		const rand = seeded(7);
		for (let k = 0; k < 300; k += 1) {
			const n = 1 + Math.floor(rand() * 8);
			const seen = new Set<string>();
			const edges: GraphInput['edges'] = [];
			for (let i = Math.floor(rand() * 12); i > 0; i -= 1) {
				const u = Math.floor(rand() * n), v = Math.floor(rand() * n);
				if (u === v || seen.has(`${Math.min(u, v)}-${Math.max(u, v)}`)) continue;
				seen.add(`${Math.min(u, v)}-${Math.max(u, v)}`);
				edges.push({ u, v, w: 1 });
			}
			const g: GraphInput = { n, directed: false, weighted: false, edges };
			const b = brute(g);
			const a = lowlinkAnswer(g);
			const ids = (lowlinkRun(g).at(-1)!.state.result as { bridges: number[] }).bridges;
			expect([...ids].sort((x, y) => x - y)).toEqual(b.bridges);
			expect(a.cuts).toEqual(b.cuts);
		}
	});
	it('How Far It Scales numbers', () => {
		const mem = lowlinkMemory(1e5, 2e5);
		expect(mem.adj).toBe(5_600_024); // 3.2 MB entries + 2.4 MB headers
		expect(mem.edges).toBe(1_600_000);
		expect(Math.round(mem.arrays / 1e5) / 10).toBe(2.5);
		expect(mem.stacks).toBe(1_200_000);
		expect(Math.round(mem.output / 1e5) / 10).toBe(6.4);
		expect(Math.round(mem.total / 1e5) / 10).toBe(17.3);
		expect(Math.round(lowlinkMemory(1e6, 2e6).total / 1e6)).toBe(173);
		expect(Math.round(lowlinkMemoryLean(1e6, 2e6) / 1e6)).toBe(101);
		expect(scaleRows().map((r) => [r.brute, r.lowlink])).toEqual([
			[6e6, 3e3],
			[6e8, 3e4],
			[6e10, 3e5],
			[6e12, 3e6],
		]);
	});
	it('code lines and messages', () => {
		for (const [k, line] of Object.entries(lowlinkLines)) expect(line, k).toBeGreaterThan(0);
		expect(missingMessages(lowlinkRun(), lowlinkMessages)).toEqual([]);
		expect(lowlinkDef.base).toBe(1);
	});
});
