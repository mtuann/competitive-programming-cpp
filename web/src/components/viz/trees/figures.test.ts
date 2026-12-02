import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { rootingDef, rootingLines, randomRelabelled, EXAMPLE } from './rooting';
import {
	diameterResult,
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
		expect(st[f.popZero].args).toMatchObject({ list: '2, 4', d: 1 });
		expect(st[f.popFour].args).toMatchObject({ list: '1, 3', d: 2 });
		expect(st[f.bfsDone].args).toMatchObject({ u: 7, i: 7 });
		expect(st[f.addFour].args).toEqual({ i: 2, v: 4, p: 0, sv: 4, sp: 5 });
		expect(st[f.last].args).toMatchObject({ answer: '7 0 2 1 3 0 0 0' });
		// sum of depths = work of the brute force on this tree
		expect(r.depth.reduce((a, b) => a + b, 0)).toBe(13);
	});

	it('counterexample: the id-order loop', () => {
		expect(idOrderSizes(EXAMPLE)).toEqual([5, 1, 3, 2, 4, 1, 1, 1]);
		const m = idOrderMatrix('en');
		expect(Object.keys(m.marks)).toEqual(['1,0']);
	});

	it('going deeper numbers', () => {
		expect(diameterResult()).toEqual({ a: 7, b: 5, length: 5 });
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
