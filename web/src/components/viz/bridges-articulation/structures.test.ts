import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { bctExample, bctGraphDef, bctTreeDef, blockCut, edgeBlocks, orient, orientDef, orientExample, orientedExample } from './structures';

function reachAll(n: number, arcs: [number, number][], from: number): boolean {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of arcs) adj[a].push(b);
	const seen = Array(n).fill(false);
	const st = [from];
	seen[from] = true;
	while (st.length) for (const w of adj[st.pop()!]) if (!seen[w]) (seen[w] = true), st.push(w);
	return seen.every(Boolean);
}

/** Components among the kept vertices (skipV = -1 keeps all). */
function comp(g: GraphInput, skipV: number): number[] {
	const p = Array.from({ length: g.n }, (_, i) => i);
	const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
	for (const e of g.edges) if (e.u !== skipV && e.v !== skipV) p[f(e.u)] = f(e.v);
	return p.map((_, v) => f(v));
}

function randomGraph(rand: () => number): GraphInput {
	const n = 2 + Math.floor(rand() * 6);
	const m = Math.floor(rand() * 12);
	const edges = [];
	for (let i = 0; i < m; i += 1) {
		const u = Math.floor(rand() * n);
		const v = Math.floor(rand() * n);
		if (u !== v) edges.push({ u, v, w: 1 });
	}
	return { n, directed: false, weighted: false, edges };
}

describe('strong orientation', () => {
	it('orients the example as the caption says and the result is strongly connected', () => {
		const o = orient(orientExample);
		expect(o.ok).toBe(true);
		const arcs = o.dir.map((d) => d!.map((x) => x + 1).join('>'));
		expect(arcs).toEqual(['1>2', '2>3', '3>1', '3>4', '4>5', '5>3', '5>6', '6>1']);
		expect(o.tree).toEqual([true, true, false, true, true, false, true, false]);
		const g = orientedExample();
		const fw = g.edges.map((e) => [e.u, e.v] as [number, number]);
		expect(reachAll(g.n, fw, 0) && reachAll(g.n, fw.map(([a, b]) => [b, a]), 0)).toBe(true);
		const st = collect(orientDef.run(orientDef.example, {}), 10);
		expect(st).toHaveLength(1);
		expect(orientDef.messages.en.done).toBeTruthy();
	});
	it("matches Robbins' theorem against all orientations on random small graphs", () => {
		const rand = seeded(7);
		for (let round = 0; round < 300; round += 1) {
			const g = randomGraph(rand);
			const m = g.edges.length;
			let exists = false;
			for (let mask = 0; mask < 1 << m && !exists; mask += 1) {
				const arcs = g.edges.map((e, i) => ((mask >> i) & 1 ? [e.v, e.u] : [e.u, e.v]) as [number, number]);
				exists = reachAll(g.n, arcs, 0) && reachAll(g.n, arcs.map(([a, b]) => [b, a]), 0);
			}
			const o = orient(g);
			expect(o.ok).toBe(exists);
			if (o.ok) {
				const arcs = o.dir.map((d) => d!);
				expect(reachAll(g.n, arcs, 0) && reachAll(g.n, arcs.map(([a, b]) => [b, a]), 0)).toBe(true);
			}
		}
	});
});

describe('block-cut tree', () => {
	it('builds the blocks, cut vertices and tree printed on the page', () => {
		const bc = blockCut(bctExample);
		expect(bc.blocks.map((b) => b.map((x) => x + 1))).toEqual([
			[6, 5],
			[5, 4, 3],
			[3, 2, 1],
		]);
		expect(bc.isCut.map((x, v) => (x ? v + 1 : 0)).filter(Boolean)).toEqual([3, 5]);
		expect(bc.tree.n).toBe(9);
		expect(bc.tree.edges).toHaveLength(8);
		expect(edgeBlocks(bctExample)).toEqual([2, 2, 2, 1, 1, 1, 0]);
		// the tree path 1 - 9 - 3 - 8 - 5 - 7 - 6 (printed labels)
		const adj: number[][] = Array.from({ length: 9 }, () => []);
		for (const e of bc.tree.edges) adj[e.u].push(e.v), adj[e.v].push(e.u);
		const par = Array(9).fill(-2);
		par[0] = -1;
		const q = [0];
		for (let h = 0; h < q.length; h += 1) for (const w of adj[q[h]]) if (par[w] === -2) (par[w] = q[h]), q.push(w);
		const path = [];
		for (let x = 5; x !== -1; x = par[x]) path.push(x + 1);
		expect(path.reverse()).toEqual([1, 9, 3, 8, 5, 7, 6]);
		expect(collect(bctGraphDef.run(bctExample, {}), 10)).toHaveLength(1);
		expect(collect(bctTreeDef.run(bctTreeDef.example, {}), 10)).toHaveLength(1);
		expect(bctTreeDef.positions).toHaveLength(9);
	});
	it('a vertex node lies on the tree path between a and b exactly when it separates them (random graphs)', () => {
		const rand = seeded(11);
		for (let round = 0; round < 300; round += 1) {
			const g = randomGraph(rand);
			const bc = blockCut(g);
			const N = bc.tree.n;
			const adj: number[][] = Array.from({ length: N }, () => []);
			for (const e of bc.tree.edges) adj[e.u].push(e.v), adj[e.v].push(e.u);
			const base = comp(g, -1);
			for (let a = 0; a < g.n; a += 1) {
				const par = Array(N).fill(-2);
				par[a] = -1;
				const q = [a];
				for (let h = 0; h < q.length; h += 1) for (const w of adj[q[h]]) if (par[w] === -2) (par[w] = q[h]), q.push(w);
				for (let b = 0; b < g.n; b += 1) {
					if (b === a || base[a] !== base[b]) continue;
					expect(par[b]).not.toBe(-2);
					const on = new Set<number>();
					for (let x = par[b]; x !== a; x = par[x]) on.add(x);
					for (let c = 0; c < g.n; c += 1) {
						if (c === a || c === b) continue;
						const cc = comp(g, c);
						expect(on.has(c)).toBe(cc[a] !== cc[b]);
					}
				}
			}
		}
	});
	it('EN and VI messages have the same keys', () => {
		for (const def of [orientDef, bctGraphDef, bctTreeDef]) expect(Object.keys(def.messages.en).sort()).toEqual(Object.keys(def.messages.vi).sort());
	});
});
