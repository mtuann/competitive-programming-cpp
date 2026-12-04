import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { secondBestDef, secondBestExample, secondBestLines, secondBestMessages, type SecondBestResult } from './second-best';

const run = (g: GraphInput = secondBestExample) => collect(secondBestDef.run(g, {}), 5000);
const res = (g?: GraphInput) => {
	const st = run(g);
	return st[st.length - 1].state.result as unknown as SecondBestResult;
};

/** Every spanning tree weight (enumeration over edge subsets). */
function treeWeights(g: GraphInput): number[] {
	const m = g.edges.length;
	const out: number[] = [];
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
			p[a] = b;
			s += g.edges[i].w;
		}
		if (ok) out.push(s);
	}
	return out;
}

describe('strict second-best MST player', () => {
	it('Luogu P4180 sample: MST 10, strict second best 11, plain maximum 10', () => {
		const r = res();
		expect(r.total).toBe(10);
		expect(r.best).toBe(11);
		expect(r.naive).toBe(10);
		// non-tree edges 3-4 (3) and 4-5 (6), in input order
		expect(r.cands).toEqual([
			{ id: 4, a: 3, b: 2, cand: 11 },
			{ id: 5, a: 4, b: 3, cand: 12 },
		]);
		const st = run();
		expect(st.map((s) => s.msg)).toEqual(['tree', 'path', 'tie', 'path', 'less', 'answer']);
		expect(st[1].args).toMatchObject({ path: '3-1-2-4', a: 3, b: '2' });
		expect(st[3].args).toMatchObject({ path: '4-2-1-3-5', a: 4, b: '3' });
	});
	it('the tie trap 1-2 (1), 2-3 (2), 1-3 (2), 3-4 (3), 2-4 (5): answer 7, plain maximum 6', () => {
		const g: GraphInput = { n: 4, directed: false, weighted: true, edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 2 }, { u: 0, v: 2, w: 2 }, { u: 2, v: 3, w: 3 }, { u: 1, v: 3, w: 5 }] };
		const r = res(g);
		expect([r.total, r.best, r.naive]).toEqual([6, 7, 6]);
	});
	it('matches enumeration of all spanning trees on random graphs', () => {
		const rand = seeded(77);
		for (let t = 0; t < 400; t += 1) {
			const n = randInt(rand, 1, 6);
			const edges: GraphInput['edges'] = [];
			for (let v = 1; v < n; v += 1) if (rand() < 0.85) edges.push({ u: randInt(rand, 0, v - 1), v, w: randInt(rand, 0, 4) });
			for (let k = randInt(rand, 0, 5); k > 0; k -= 1) edges.push({ u: randInt(rand, 0, n - 1), v: randInt(rand, 0, n - 1), w: randInt(rand, 0, 4) });
			const g: GraphInput = { n, directed: false, weighted: true, edges };
			const ws = treeWeights(g);
			const r = res(g);
			if (ws.length === 0) {
				expect(r.connected).toBe(false);
				continue;
			}
			const mn = Math.min(...ws);
			const above = ws.filter((x) => x > mn);
			expect(r.total).toBe(mn);
			expect(r.best).toBe(above.length ? Math.min(...above) : null);
			expect(run(g).length).toBeLessThanOrEqual(80);
		}
	});
	it('messages and code lines', () => {
		expect(Object.keys(secondBestMessages.en).sort()).toEqual(Object.keys(secondBestMessages.vi).sort());
		for (const s of run()) expect(secondBestMessages.en).toHaveProperty(s.msg);
		for (const v of Object.values(secondBestLines)) expect(v).toBeGreaterThan(0);
	});
});
