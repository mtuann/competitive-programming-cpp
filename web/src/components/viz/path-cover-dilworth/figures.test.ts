import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import * as F from './figures';
import { isDag, messages, pathCoverLines, randomDag } from './path-cover';
import { dilworthLines, dilworthMessages, dilworthOf } from './dilworth';

const withEdges = (g: GraphInput, add: [number, number][] = [], drop: [number, number][] = []): GraphInput => ({
	...g,
	edges: [...g.edges.filter((e) => !drop.some(([a, b]) => e.u === a - 1 && e.v === b - 1)), ...add.map(([a, b]) => ({ u: a - 1, v: b - 1, w: 1 }))],
});

/** brute force: the most edges such that every vertex has at most one chosen out-edge and one chosen in-edge */
function bruteMinPaths(g: GraphInput): number {
	const out: number[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e) => out[e.u].push(e.v));
	const taken = Array(g.n).fill(false);
	const go = (u: number): number => {
		if (u === g.n) return 0;
		let best = go(u + 1);
		for (const v of out[u])
			if (!taken[v]) {
				taken[v] = true;
				best = Math.max(best, 1 + go(u + 1));
				taken[v] = false;
			}
		return best;
	};
	return g.n - go(0);
}
/** brute force: largest antichain of the reachability order over all subsets */
function bruteWidth(g: GraphInput): number {
	const less = dilworthOf(g).less;
	let best = 0;
	for (let mask = 1; mask < 1 << g.n; mask += 1) {
		const vs = Array.from({ length: g.n }, (_, v) => v).filter((v) => (mask >> v) & 1);
		if (vs.every((a) => vs.every((b) => !less[a][b]))) best = Math.max(best, vs.length);
	}
	return best;
}

describe('path-cover-dilworth figures', () => {
	it('code panels find every line', () => {
		for (const [k, v] of Object.entries({ ...pathCoverLines, ...dilworthLines })) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: Kuhn path cover numbers printed on the page', () => {
		const a = F.pathCoverAnswer();
		expect(a.paths).toEqual([
			[1, 2, 3],
			[4, 5, 6],
		]);
		expect(a.matched).toBe(4);
		expect(a.reroutes).toBe(1);
		expect(a.nxt.slice(1)).toEqual([2, 3, 0, 5, 6, 0]);
		expect(a.prv.slice(1)).toEqual([0, 1, 2, 0, 4, 5]);
		const f = F.pathCoverFrames();
		expect(f.count).toBe(21);
		expect([f.takes, f.fails, f.skips]).toEqual([3, 2, 1]);
		const st = F.pathCoverRun();
		expect(st[f.twoTaken].args).toMatchObject({ u: 2, v: 5, k: 2, p: 4 });
		expect(st[f.firstFail].args).toMatchObject({ u: 3 });
		expect(st[f.busy].args).toMatchObject({ u: 4, v: 5, w: 2 });
		expect(st[f.reroute].args).toMatchObject({ u: 4, v: 5, w: 2, x: 3, k: 3, p: 3 });
		expect(st[f.last].args).toMatchObject({ k: 4, n: 6, p: 2 });
		expect(missingMessages(st, messages)).toEqual([]);
		// overview: the split graph has 6 + 6 copies, 5 edges, 4 of them matched
		const sg = F.splitGraph('en');
		expect(sg.nodes.length).toBe(12);
		expect(sg.edges.filter((e) => e.mark === 'done').length).toBe(4);
	});

	it('counterexample: the greedy longest path needs 3 paths', () => {
		expect(F.greedyLongestPaths()).toEqual([[1, 2, 5, 6], [3], [4]]);
		expect(bruteMinPaths(F.EXAMPLE)).toBe(2);
	});

	it('Dilworth worked example and the X shape', () => {
		const d = F.dilworthAnswer();
		expect(d).toMatchObject({ width: 3, antichain: [2, 3, 4], pairs: 15, matched: 4 });
		expect(d.chains).toEqual([[1, 2, 7], [3, 6], [4, 5]]);
		const st = collect(F.dilworthDef.run(F.DW_DRAWN, {}));
		expect(st.length).toBe(4);
		expect(st[0].args).toMatchObject({ c: 15, m: 6 });
		expect(st[2].args).toMatchObject({ free: '5, 6, 7', zl: '2, 3, 4, 5, 6, 7', zr: '5, 6, 7' });
		expect(missingMessages(st, dilworthMessages)).toEqual([]);
		expect(F.DW_DRAWN.edges.length).toBe(8);
		const dw = F.dwNumbers();
		expect(dw.disjointPaths.length).toBe(4);
		expect(dw.width).toBe(3);
		expect(bruteWidth(F.DW_DAG)).toBe(3);
		expect(dw.levels.slice(1)).toEqual([1, 2, 1, 1, 3, 4, 4]);
		const x = F.xShapeNumbers();
		expect(x.disjointPaths.length).toBe(3);
		expect(x.width).toBe(2);
		expect(x.antichain).toEqual([4, 5]);
		// Mirsky on the path-cover example: longest chain 1 -> 2 -> 5 -> 6 has 4 vertices
		expect(Math.max(...F.mirskyLevels())).toBe(4);
	});

	it('guided exercise answers', () => {
		// 1. the first nested augment call happens in search 4 (stack 4, 2)
		const st = F.pathCoverRun();
		const firstBusy = st.findIndex((x) => x.msg === 'busy');
		expect(st[firstBusy].args).toMatchObject({ u: 4, w: 2 });
		// 2. drop 2 -> 3: 1 2 5 6, 3, 4
		expect(F.pathCoverAnswer(withEdges(F.EXAMPLE, [], [[2, 3]])).paths).toEqual([[1, 2, 5, 6], [3], [4]]);
		// mistake 2 input: 1->3, 1->4, 2->3, 2->4 gives 1 4 / 2 3
		const k22: GraphInput = { n: 4, directed: true, weighted: false, edges: [[1, 3], [1, 4], [2, 3], [2, 4]].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) };
		expect(F.pathCoverAnswer(k22).paths).toEqual([[1, 4], [2, 3]]);
		// Mirsky pitfall: 1 -> 2, 1 -> 3, isolated 4: level 1 = {1, 4}, width 3
		const fork: GraphInput = { n: 4, directed: true, weighted: false, edges: [[1, 2], [1, 3]].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) };
		expect(F.mirskyLevels(fork).slice(1)).toEqual([1, 2, 2, 1]);
		expect(dilworthOf(fork).width).toBe(3);
		// 2. add 3 -> 4: one path 1 2 3 4 5 6
		expect(F.pathCoverAnswer(withEdges(F.EXAMPLE, [[3, 4]])).paths).toEqual([[1, 2, 3, 4, 5, 6]]);
		// 3. edges listed 2 -> 3 before 2 -> 5: no re-route needed
		const swapped = withEdges(F.EXAMPLE, [[2, 5]], [[2, 5]]);
		const a = F.pathCoverAnswer(swapped);
		expect(a.reroutes).toBe(0);
		expect(a.paths.length).toBe(2);
	});

	it('random DAGs: the cover is minimum and valid; the width matches the brute force', () => {
		const rand = seeded(17);
		for (let t = 0; t < 200; t += 1) {
			const g = randomDag(rand);
			expect(isDag(g)).toBe(true);
			const st = F.pathCoverRun(g);
			expect(st.length).toBeLessThanOrEqual(80);
			expect(missingMessages(st, messages)).toEqual([]);
			const a = F.pathCoverAnswer(g);
			expect(a.paths.length).toBe(bruteMinPaths(g));
			const seen = new Set<number>();
			for (const p of a.paths) {
				p.forEach((v) => seen.add(v));
				for (let i = 0; i + 1 < p.length; i += 1) expect(g.edges.some((e) => e.u === p[i] - 1 && e.v === p[i + 1] - 1)).toBe(true);
			}
			expect(seen.size).toBe(g.n);
			expect(dilworthOf(g).width).toBe(bruteWidth(g));
		}
	});

	it('How Far It Scales numbers', () => {
		const s = F.scale();
		expect(s.p2764).toMatchObject({ kuhn: 922500, hk: 73485, bytes: 29436 });
		expect(s.d100).toMatchObject({ pairs: 4950, closureBytes: 6464, kuhn: 505000 });
		expect(s.d500).toMatchObject({ pairs: 124750, closureBytes: 32064, cadjBytes: 511024, boolMatrixBytes: 251001, closureWordOps: 2000000, kuhn: 62625000, hk: 2789495 });
		expect(s.d2000).toMatchObject({ closureBytes: 512256, cadjBytes: 8044024, closureWordOps: 128000000, kuhn: 4002000000, hk: 89397998 });
		expect(s.d10000).toMatchObject({ closureBytes: 12500000, cadjBytes: 199980000 });
		expect(s.bruteComplete8).toBe(40320);
		expect(s.table.map((r) => r.dag)).toEqual([2624, 922500, 10250000, 164000000]);
		expect(s.table.map((r) => r.closure)).toEqual([320, 1710000, 62750000, 4004000000]);
	});
});
