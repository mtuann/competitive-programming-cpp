import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { randomGraph } from '../engines/graph-algo/parse';
import type { GraphInput } from '../engines/graph-algo/types';
import { dfsDef, dfsLines } from './dfs';
import { bfsAnswer, bfsFrames, bfsPageDef, bfsRun, cycle4, dfsAnswer, dfsRun, dfsTreeDepth, example } from './figures';

/** Recursive DFS preorder with neighbours in input order (the brute force of the iterative template). */
function recursiveOrder(g: GraphInput, s: number): number[] {
	const adj: number[][] = Array.from({ length: g.n }, () => []);
	for (const e of g.edges) adj[e.u].push(e.v), adj[e.v].push(e.u);
	const seen = Array(g.n).fill(false);
	const out: number[] = [];
	const go = (u: number) => {
		seen[u] = true;
		out.push(u);
		for (const v of adj[u]) if (!seen[v]) go(v);
	};
	go(s);
	return out;
}

describe('bfs-dfs figures', () => {
	it('worked example numbers printed on the page', () => {
		const f = bfsFrames();
		expect(f.count).toBe(28);
		const st = bfsRun();
		expect(st[f.layer1].state.panels[0]).toMatchObject({ items: [2, 3] });
		expect(st[f.fromOne].state.panels[0]).toMatchObject({ items: [3, 4, 5] });
		expect(st[f.seenFour].args).toEqual({ v: 5, dv: 2 });
		expect(st[f.sevenFound].state.panels[0]).toMatchObject({ items: [7, 8] });
		expect(st[f.last].state.panels[1]).toMatchObject({ colHeaders: [1, 2, 3, 4, 5, 6, 7, 8], rows: [[0, 1, 1, 2, 2, 2, 3, 3], [0, 1, 1, 2, 2, 3, 5, 6]] });
		expect(st[0].args).toEqual({ s: 1 });
		const a = bfsAnswer();
		expect(a.dist).toEqual([0, 1, 1, 2, 2, 2, 3, 3]);
		expect(a.parent).toEqual([0, 1, 1, 2, 2, 3, 5, 6]);
		expect(a.path).toEqual([1, 3, 6, 8]);
		const d = dfsAnswer();
		expect(d.order).toEqual([1, 2, 4, 5, 3, 6, 8, 7]);
		expect(d.skips).toBe(2);
		expect(d.count).toBe(12);
		const ds = dfsRun();
		expect(ds[ds.length - 1].args).toEqual({ order: '1 2 4 5 3 6 8 7' });
		expect(ds[1].args).toEqual({ u: 1, k: 1, list: '2, 3' });
		expect(dfsTreeDepth(example)).toEqual([0, 1, 3, 2, 2, 4, 6, 5]);
		expect(bfsPageDef.base).toBe(1);
		expect(dfsDef.base).toBe(1);
	});
	it('guided exercise checks (source 8, the 5-cycle)', () => {
		expect(bfsAnswer(example, 8, 1).dist).toEqual([3, 3, 2, 4, 2, 1, 1, 0]);
		const c5: GraphInput = { n: 5, directed: false, weighted: false, edges: [[1, 2], [2, 3], [3, 4], [4, 5], [1, 5]].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) };
		const st = bfsRun(c5, 1);
		const found = st.filter((x) => x.msg === 'found');
		expect(found[found.length - 1].args).toMatchObject({ u: 5, v: 4 });
		expect(bfsAnswer(c5, 1, 4).dist).toEqual([0, 1, 2, 2, 1]);
	});
	it('counterexample: DFS tree depth is not the distance', () => {
		expect(dfsTreeDepth(cycle4)[3]).toBe(3);
		expect(bfsAnswer(cycle4, 1, 4).dist[3]).toBe(1);
		expect(bfsAnswer(cycle4, 1, 4).path).toEqual([1, 4]);
	});
	it('DFS definition: order equals recursive preorder, messages, lines, step count', () => {
		for (const [k, v] of Object.entries(dfsLines)) expect(v, k).toBeGreaterThan(0);
		const rand = seeded(7);
		for (let t = 0; t < 200; t += 1) {
			const g = randomGraph(rand, { directed: false, weighted: false });
			const s = Math.floor(rand() * g.n);
			const st = dfsRun(g, s + 1);
			expect((st[st.length - 1].state.result as { order: number[] }).order).toEqual(recursiveOrder(g, s));
			expect(st[st.length - 1].args?.order).toBe(recursiveOrder(g, s).map((v) => v + 1).join(' '));
			expect(missingMessages(st, dfsDef.messages)).toEqual([]);
		}
		const st = dfsRun();
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
		expect(Object.keys(dfsDef.messages.en).sort()).toEqual(Object.keys(dfsDef.messages.vi).sort());
	});
});

describe('memory at the real limits (How Far It Scales)', () => {
	it('bytes printed on the page', () => {
		const n = 1e5, m = 2e5;
		expect(2 * m * 4).toBe(1_600_000); // adjacency entries
		expect(n * 24).toBe(2_400_000); // vector headers (24 bytes each)
		expect(3 * n * 4).toBe(1_200_000); // dist / parent / queue
		expect((1_600_000 + 2_400_000 + 1_200_000) / 1e6).toBeCloseTo(5.2, 5); // about 5 MB
	});
});
