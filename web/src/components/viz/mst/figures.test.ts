import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { formatGraph, parseGraph } from '../engines/graph-algo/parse';
import type { GraphInput } from '../engines/graph-algo/types';
import { kruskalPageLines } from './kruskal';
import { primLines } from './prim';
import {
	cayley,
	denseNumbers,
	kruskalAnswer,
	kruskalPageDef,
	kruskalRun,
	memory,
	mstWeight,
	primAnswer,
	primDef,
	primRun,
	primSquareDef,
	sptSquareDef,
	squareCounterexample,
	workedFrames,
} from './figures';
import { mstExample, squareExample } from './example';

/** Brute force: the lightest set of n - 1 edges without a cycle (Infinity when disconnected). */
function brute(g: GraphInput): number {
	let best = Infinity;
	const m = g.edges.length;
	for (let mask = 0; mask < 1 << m; mask += 1) {
		const ids = [...Array(m).keys()].filter((i) => (mask >> i) & 1);
		if (ids.length !== g.n - 1) continue;
		const p = Array.from({ length: g.n }, (_, i) => i);
		const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
		let ok = true;
		let s = 0;
		for (const i of ids) {
			const a = f(g.edges[i].u);
			const b = f(g.edges[i].v);
			if (a === b) ok = false;
			p[b] = a;
			s += g.edges[i].w;
		}
		if (ok) best = Math.min(best, s);
	}
	return best;
}

function randomGraph(rand: () => number): GraphInput {
	const n = 1 + Math.floor(rand() * 6);
	const edges: GraphInput['edges'] = [];
	const seen = new Set<string>();
	const range = rand() < 0.4 ? 3 : 20;
	for (let k = 0; k < Math.floor(rand() * 10); k += 1) {
		const u = Math.floor(rand() * n);
		const v = Math.floor(rand() * n);
		const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
		if (u === v || seen.has(key)) continue;
		seen.add(key);
		edges.push({ u, v, w: Math.floor(rand() * (2 * range + 1)) - range });
	}
	return { n, directed: false, weighted: true, edges };
}

describe('worked example (7 vertices, 11 edges)', () => {
	it('Kruskal: frames, order of the taken edges, rejected edges, total 39', () => {
		const f = workedFrames();
		expect(f).toEqual({ sorted: 0, takeFourSix: 6, cut: 9, mergeBig: 10, rejectTwoThree: 12, full: 19, kruskalLast: 20, kruskalCount: 21, primLast: 23, primCount: 24 });
		const a = kruskalAnswer();
		expect(a.total).toBe(39);
		expect(a.edges).toEqual(['1-4 (5)', '3-5 (5)', '4-6 (6)', '1-2 (7)', '2-5 (7)', '5-7 (9)']);
		expect(a.ids).toEqual([2, 6, 8, 1, 5, 10]); // the template's sample output (input numbers)
		expect(a.rejected).toEqual(['2-3', '5-6', '2-4']);
		expect(a.considered).toBe(9); // 2 of the 11 edges are never read
		const st = kruskalRun();
		expect(st[f.mergeBig].args).toMatchObject({ ru: 1, rv: 3, a: 1, b: 3, total: 30 });
		expect(st[f.takeFourSix].args).toMatchObject({ total: 16 });
	});
	it('Prim from 1: join order, parent row, stale pops, same tree', () => {
		const p = primAnswer();
		expect(p.total).toBe(39);
		expect(p.order).toEqual([1, 4, 6, 2, 5, 3, 7]);
		expect(p.parent).toEqual([0, 1, 5, 1, 2, 4, 5]); // the template's sample output
		expect(p.stale).toBe(4);
		const st = primRun();
		// key[5] drops twice: 15 (from 4), 8 (from 6), 7 (from 2)
		const five = st.filter((s) => s.msg === 'relax' && s.args!.v === 5).map((s) => s.args!.w);
		expect(five).toEqual([15, 8, 7]);
		const tree = new Set(p.parent.map((q, v) => (q ? `${Math.min(q, v + 1)}-${Math.max(q, v + 1)}` : '')).filter(Boolean));
		expect(tree).toEqual(new Set(kruskalAnswer().edges.map((e) => e.split(' ')[0])));
		expect(brute(mstExample)).toBe(39);
	});
	it('the MST of the example is unique (every other spanning tree is heavier)', () => {
		let count = 0;
		const m = mstExample.edges.length;
		for (let mask = 0; mask < 1 << m; mask += 1) {
			const ids = [...Array(m).keys()].filter((i) => (mask >> i) & 1);
			if (ids.length !== 6) continue;
			const p = Array.from({ length: 7 }, (_, i) => i);
			const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
			let ok = true;
			let s = 0;
			for (const i of ids) {
				const a = f(mstExample.edges[i].u);
				const b = f(mstExample.edges[i].v);
				if (a === b) ok = false;
				p[b] = a;
				s += mstExample.edges[i].w;
			}
			if (ok && s === 39) count += 1;
		}
		expect(count).toBe(1);
	});
});

describe('counterexample and numbers', () => {
	it('square: MST 3, shortest-path tree from 1 weighs 4', () => {
		const c = squareCounterexample();
		expect(c.mst).toBe(3);
		expect(c.mstParent).toEqual([0, 1, 2, 3]);
		expect(c.spt).toBe(4);
		expect(c.sptParent).toEqual([0, 1, 2, 1]);
		expect(c.sptDist).toEqual([0, 1, 2, 2]);
		expect(mstWeight(squareExample)).toBe(3);
		// maximum spanning tree of the worked example: Kruskal on negated weights
		const neg = { ...mstExample, edges: mstExample.edges.map((e) => ({ ...e, w: -e.w })) };
		const a = kruskalAnswer(neg);
		expect(-a.total).toBe(59);
		expect(a.edges.map((e) => e.split(' ')[0])).toEqual(['4-5', '6-7', '2-4', '5-7', '2-3', '1-2']);
		expect(a.rejected).toEqual(['5-6']);
	});
	it('memory at the limits, Cayley count', () => {
		expect(memory()).toEqual({ roads: 3200000, dsu: 800008, kruskal: 4000008, adj: 8800024, prim: 13300053, templateKruskal: 10800004 });
		expect(cayley(12)).toBe(61917364224);
		expect(cayley(4)).toBe(16);
		expect(denseNumbers()).toEqual({ edges: 12497500, edgeBytes: 199960000, primSteps: 25000000, primBytes: 45009 });
	});
});

describe('engine contract and brute force', () => {
	it('messages, lines, step counts', () => {
		for (const def of [kruskalPageDef, primDef, sptSquareDef]) expect(Object.keys(def.messages.vi).sort()).toEqual(Object.keys(def.messages.en).sort());
		for (const t of [kruskalPageLines, primLines]) for (const [k, v] of Object.entries(t)) expect(v, k).toBeGreaterThan(0);
		for (const def of [kruskalPageDef, primDef]) {
			const n = collect(def.run(def.example, { source: 0 })).length;
			expect(n).toBeGreaterThanOrEqual(8);
			expect(n).toBeLessThanOrEqual(80);
		}
		const rand = seeded(3);
		for (let t = 0; t < 300; t += 1) {
			const g = t === 0 ? mstExample : randomGraph(rand);
			if (g.edges.length) expect(parseGraph(formatGraph(g, 1), { directed: false, weighted: true, weightRange: kruskalPageDef.weightRange, base: 1 }).ok, formatGraph(g, 1)).toBe(true);
			for (const def of [kruskalPageDef, primDef, primSquareDef, sptSquareDef]) {
				for (const s of collect(def.run(g, { source: 0 }), 5000)) {
					expect(def.messages.en[s.msg], `${def.key}:${s.msg}`).toBeDefined();
					expect(s.line, `${def.key}:${s.msg}`).toBeGreaterThan(0);
					expect(s.state.nodes).toHaveLength(g.n);
				}
			}
		}
	});
	it('Kruskal and Prim match the brute force (ties, negative weights, disconnected)', () => {
		const rand = seeded(11);
		let disconnected = 0;
		for (let t = 0; t < 400; t += 1) {
			const g = randomGraph(rand);
			const b = brute(g);
			const k = kruskalRun(g);
			const kr = k[k.length - 1].state.result as { total: number; connected: boolean };
			const p = primRun(g);
			const pr = p[p.length - 1].state.result as { total: number; connected: boolean };
			expect(kr.connected).toBe(b !== Infinity);
			expect(pr.connected).toBe(b !== Infinity);
			if (b === Infinity) {
				disconnected += 1;
				expect(kr.total).toBe(mstWeight(g)); // minimum spanning forest
				continue;
			}
			expect(kr.total).toBe(b);
			expect(pr.total).toBe(b);
		}
		expect(disconnected).toBeGreaterThan(20);
	});
});
