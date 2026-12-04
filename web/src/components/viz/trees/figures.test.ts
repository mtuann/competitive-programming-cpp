import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { rootingDef, rootingLines, randomRelabelled, EXAMPLE } from './rooting';
import {
	diameterDef,
	diameterResult,
	eulerDef,
	rerootDef,
	eulerResult,
	idOrderMatrix,
	idOrderSizes,
	rerootResult,
	rootingFrames,
	rootingResult,
	rootingRun,
	subordinatesBrute,
} from './figures';

describe('trees figures', () => {
	it('worked example numbers printed on the page', () => {
		const r = rootingResult();
		expect(r.parent).toEqual([-1, 4, 0, 4, 0, 2, 2, 3]);
		expect(r.depth).toEqual([0, 2, 1, 2, 1, 2, 2, 3]);
		expect(r.order).toEqual([0, 2, 4, 5, 6, 1, 3, 7]);
		expect(r.sub).toEqual([8, 1, 3, 2, 4, 1, 1, 1]);
		expect(r.sub.map((s) => s - 1)).toEqual([7, 0, 2, 1, 3, 0, 0, 0]);
		const f = rootingFrames();
		expect(f.count).toBe(17);
		const st = rootingRun();
		// printed with the page's labels 1..8 (engine id + 1): root 1, vertex 5 is the parent of 2 and 4
		expect(st[f.popRoot].args).toMatchObject({ u: 1, list: '3, 5', d: 1 });
		expect(st[f.popFive].args).toMatchObject({ u: 5, list: '2, 4', d: 2 });
		expect(st[f.bfsDone].args).toMatchObject({ u: 8, i: 7 });
		expect(st[f.addFive].args).toEqual({ i: 2, v: 5, p: 1, sv: 4, sp: 5 });
		expect(r.parent.map((p) => p + 1)).toEqual([0, 5, 1, 5, 1, 3, 3, 4]);
		expect(r.order.map((v) => v + 1)).toEqual([1, 3, 5, 6, 7, 2, 4, 8]);
		const panels = st[f.last].state.panels;
		expect(panels[0]).toMatchObject({ values: [1, 3, 5, 6, 7, 2, 4, 8] });
		expect(panels[1]).toMatchObject({ colHeaders: [1, 2, 3, 4, 5, 6, 7, 8] });
		expect((panels[1] as { rows: unknown[][] }).rows[0]).toEqual([0, 5, 1, 5, 1, 3, 3, 4]);
		expect(rootingDef.base).toBe(1);
		expect(st[f.last].args).toMatchObject({ answer: '7 0 2 1 3 0 0 0' });
		// sum of depths = work of the brute force on this tree
		expect(r.depth.reduce((a, b) => a + b, 0)).toBe(13);
	});

	it('counterexample: the id-order loop', () => {
		expect(idOrderSizes(EXAMPLE)).toEqual([5, 1, 3, 2, 4, 1, 1, 1]);
		const m = idOrderMatrix('en');
		expect(Object.keys(m.marks)).toEqual(['1,0']);
		expect(m.colHeaders).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
	});

	it('going deeper numbers', () => {
		expect(diameterResult()).toEqual({ a: 7, b: 5, length: 5 }); // engine ids: a = 8, b = 6 on the page
		const ds = collect(diameterDef.run(EXAMPLE, {}), 2000);
		expect(ds[ds.length - 1].args).toEqual({ a: 8, b: 6, d: 5 });
		expect(ds.find((x) => x.msg === 'far1')?.args).toEqual({ s: 1, a: 8, d: 3 });
		const es = collect(eulerDef.run(EXAMPLE, {}), 2000);
		expect(es.find((x) => x.msg === 'exit' && x.args?.u === 5)?.args).toMatchObject({ tin: 4, tout: 7, su: 4 });
		const rs = collect(rerootDef.run(EXAMPLE, {}), 2000);
		expect(rs[0].args).toEqual({ r: 1, list: '1 5 4 8 2 3 7 6' });
		expect(rs.find((x) => x.msg === 'down' && x.args?.v === 5)?.args).toMatchObject({ u: 1, au: 13, av: 13 });
		const e = eulerResult();
		expect(e.tin).toEqual([0, 5, 1, 6, 4, 2, 3, 7]);
		expect(e.tout).toEqual([7, 5, 3, 7, 7, 2, 3, 7]);
		const all = rerootResult();
		expect(all).toEqual([13, 19, 15, 17, 13, 21, 21, 23]);
		// ans[v] = ans[parent] + n - 2 sub[v]
		const r = rootingResult();
		for (let v = 1; v < 8; v += 1) expect(all[v]).toBe(all[r.parent[v]] + 8 - 2 * r.sub[v]);
	});

	it('rooting definition matches the brute force on random relabelled trees', () => {
		const rand = seeded(7);
		for (let k = 0; k < 300; k += 1) {
			const t = randomRelabelled(rand);
			const st = collect(rootingDef.run(t, {}), 2000);
			const res = st[st.length - 1].state.result as unknown as { sub: number[]; parent: number[] };
			expect(res.sub.map((s) => s - 1)).toEqual(subordinatesBrute(t));
			expect(res.parent).toEqual(t.parent);
			expect(missingMessages(st, rootingDef.messages)).toEqual([]);
		}
	});

	it('code lines point into the template', () => {
		for (const v of Object.values(rootingLines)) expect(v).toBeGreaterThan(0);
		expect(rootingDef.code).toContain('t.sub[t.parent[v]] += t.sub[v];');
	});
});

describe('trees: centers and LCA distance', () => {
	it('numbers printed in Going Deeper', async () => {
		const { centers, lcaDistance } = await import('./figures');
		// engine ids; the page prints id + 1: centers 1 and 5, dist(8, 2) through 5, dist(8, 6) = 5 through 1
		expect(centers()).toEqual({ ecc: [3, 4, 4, 4, 3, 5, 5, 5], radius: 3, centers: [0, 4] });
		expect(lcaDistance(7, 1)).toEqual({ lca: 4, dist: 3 });
		expect(lcaDistance(7, 5)).toEqual({ lca: 0, dist: 5 });
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const n = 2e5;
		expect(2 * (n - 1) * 4).toBe(1_599_992); // adjacency entries: 1.6 MB
		expect(24 * n).toBe(4_800_000); // vector headers: 4.8 MB
		expect(4 * n * 4).toBe(3_200_000); // parent, depth, order, sub: 3.2 MB
		expect(Math.round((1_599_992 + 4_800_000 + 3_200_000) / 1e6)).toBe(10); // about 10 MB
		expect([50 * n, 100 * n]).toEqual([10_000_000, 20_000_000]); // recursive DFS on a chain: 10-20 MB of stack
	});
});

describe('Prüfer code (Going Deeper)', () => {
	it('encode and decode numbers printed on the page', async () => {
		const { exampleEdges, pruferEncodeTrace, pruferDecodeTrace, pruferMatrix } = await import('./figures');
		const edges = exampleEdges();
		expect(edges.length).toBe(7);
		const enc = pruferEncodeTrace(8, edges);
		expect(enc.code).toEqual([5, 3, 3, 1, 5, 4]);
		expect(enc.steps.map((s) => s.leaf)).toEqual([2, 6, 7, 3, 1, 5]);
		expect(enc.last).toEqual([4, 8]);
		// the degree fact: v occurs deg(v) - 1 times
		const deg = enc.steps[0].deg;
		expect(deg).toEqual([0, 2, 1, 3, 2, 3, 1, 1, 1]);
		for (let v = 1; v <= 8; v += 1) expect(enc.code.filter((x) => x === v).length).toBe(deg[v] - 1);
		const dec = pruferDecodeTrace(enc.code);
		expect(dec.edges).toEqual([[2, 5], [6, 3], [7, 3], [3, 1], [1, 5], [5, 4], [4, 8]]);
		const norm = (e: [number, number][]) => e.map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)).sort();
		expect(norm(dec.edges)).toEqual(norm(edges));
		// encoder and decoder see the same degrees at every step
		expect(dec.steps.map((s) => s.deg.slice(1))).toEqual(enc.steps.map((s) => s.deg.slice(1)));
		// CSES 1134 sample
		expect(norm(pruferDecodeTrace([2, 2, 4]).edges)).toEqual(['1-2', '2-3', '2-4', '4-5']);
		for (const lang of ['en', 'vi'] as const)
			for (const mode of ['encode', 'decode'] as const) {
				const m = pruferMatrix(lang, mode);
				expect(m.rows.length).toBe(7);
				expect(m.rowHeaders.length).toBe(7);
				expect(m.rows[0]).toEqual([2, '1*', 3, 2, 3, 1, 1, 1]);
				expect(m.rows[3]).toEqual([2, '·', '1*', 2, 2, '·', '·', 1]);
				expect(m.rows[6]).toEqual(['·', '·', '·', 1, '·', '·', '·', 1]);
				expect(Object.entries(m.marks).filter(([, k]) => k === 'active').length).toBe(6);
			}
		expect(pruferMatrix('en', 'encode').rowHeaders[0]).toBe('1: leaf 2, write 5');
		expect(pruferMatrix('en', 'decode').rowHeaders[6]).toBe('last: edge 4–8');
	});

	it('Cayley and the degree formula for n <= 6 (all codes)', async () => {
		const { pruferDecodeTrace, pruferEncodeTrace } = await import('./figures');
		for (let n = 3; n <= 6; n += 1) {
			const seen = new Set<string>();
			const total = n ** (n - 2);
			for (let id = 0; id < total; id += 1) {
				const code = Array.from({ length: n - 2 }, (_, i) => (Math.floor(id / n ** i) % n) + 1);
				const e = pruferDecodeTrace(code).edges;
				expect(pruferEncodeTrace(n, e).code).toEqual(code);
				seen.add(e.map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)).sort().join(','));
			}
			expect(seen.size).toBe(total);
		}
	});
});
