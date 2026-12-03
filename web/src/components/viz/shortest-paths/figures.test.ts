import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { formatGraph, parseGraph } from '../engines/graph-algo/parse';
import type { GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { bfLines } from './bellman-ford';
import { fwLines } from './floyd';
import { answer, bellmanFordDef, bellmanFordRun, counterexample, dijkstraRun, edgeListBytes, floydBytes, floydDef, floydRun, memory, settleOnceDef, workedFrames } from './figures';
import { fwExample, negExample, spExample } from './example';

/** Brute force: -Infinity for vertices a reachable negative cycle can reach, else Bellman-Ford over simple paths. */
function brute(g: GraphInput, s: number): number[] {
	const n = g.n;
	const reach = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
	for (const e of g.edges) reach[e.u][e.v] = true;
	for (let k = 0; k < n; k += 1) for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) if (reach[i][k] && reach[k][j]) reach[i][j] = true;
	// c is on a negative closed walk of at most n edges
	const negAt = (c: number) => {
		let d = Array(n).fill(Infinity);
		d[c] = 0;
		let best = 0;
		for (let r = 1; r <= n; r += 1) {
			const nd = [...d];
			for (const e of g.edges) if (d[e.u] + e.w < nd[e.v]) nd[e.v] = d[e.u] + e.w;
			d = nd;
			best = Math.min(best, d[c]);
		}
		return best < 0;
	};
	const best = Array(n).fill(Infinity);
	const on = Array(n).fill(false);
	const dfs = (u: number, len: number) => {
		best[u] = Math.min(best[u], len);
		on[u] = true;
		for (const e of g.edges) if (e.u === u && !on[e.v]) dfs(e.v, len + e.w);
		on[u] = false;
	};
	dfs(s, 0);
	const neg = [...Array(n).keys()].filter((c) => reach[s][c] && negAt(c));
	return best.map((b, v) => (neg.some((c) => reach[c][v]) ? -Infinity : b));
}

const defs: GraphAlgoDef[] = [bellmanFordDef, floydDef];

describe('shortest-paths figures (numbers printed on the page)', () => {
	it('worked example: Dijkstra frames', () => {
		const f = workedFrames();
		const d = dijkstraRun();
		expect(f.dijkstraCount).toBe(21);
		expect(d[f.firstPop].state.panels[0]).toMatchObject({ items: [{ key: 1, value: 'v=3' }, { key: 4, value: 'v=2' }] });
		expect(d[f.improveTwo].args).toMatchObject({ u: 3, v: 2, d: 1, w: 2, cand: 3, old: '4' });
		expect(d[f.stale].args).toEqual({ u: 2, d: 4, du: 3 });
		expect(d[f.lastRelax].args).toMatchObject({ u: 5, v: 6, d: 7, cand: 8, old: '9' });
		expect(d.filter((s) => s.msg === 'stale').length).toBe(4);
		expect(d.filter((s) => s.msg === 'pop').length).toBe(6);
		expect(answer(d)).toEqual({ dist: [0, 3, 1, 4, 7, 8], parent: [0, 3, 1, 2, 4, 5] });
		expect(f.firstPop < f.improveTwo && f.improveTwo < f.stale && f.stale < f.lastRelax).toBe(true);
	});
	it('worked example: Bellman-Ford on the same input', () => {
		const f = workedFrames();
		const b = bellmanFordRun();
		expect(f.bfCount).toBe(24);
		expect(b[f.bfStop].args).toEqual({ r: 2 });
		expect(b.filter((s) => s.msg === 'relax').length).toBe(7);
		expect(answer(b)).toEqual({ dist: [0, 3, 1, 4, 7, 8], parent: [0, 3, 1, 2, 4, 5] });
		// edges listed backwards: more rounds before nothing changes
		const rev = { ...spExample, edges: [...spExample.edges].reverse() };
		const r = bellmanFordRun(rev);
		expect((r[r.length - 1].state.result as { rounds: number }).rounds).toBe(5);
		expect(r.some((s) => s.msg === 'full')).toBe(true);
		expect(r.filter((s) => s.msg === 'relax').length).toBe(12);
	});
	it('counterexample: a negative edge', () => {
		const c = counterexample();
		expect(c.onceDist).toEqual([0, -5, 5, 3]);
		expect(c.truth).toEqual([0, -5, 5, -4]);
		expect(c.lazyDist).toEqual([0, -5, 5, -4]);
		expect(c.lazyExpansions).toBe(6);
	});
	it('Floyd-Warshall example equals templates/graphs/floyd-warshall.tests/1.out', () => {
		const st = floydRun();
		expect(st.length).toBe(14);
		expect(st.filter((s) => s.msg === 'improve').length).toBe(8);
		const res = st[st.length - 1].state.result as { dist: number[][] };
		expect(res.dist).toEqual([
			[0, 5, 8, 9],
			[6, 0, 3, 4],
			[3, 8, 0, 1],
			[2, 7, 10, 0],
		]);
		const k3 = st.find((s) => s.msg === 'improve' && s.args?.i === 1 && s.args?.j === 4);
		expect(k3?.args).toMatchObject({ k: 3, a: '8', b: '1', t: 9, old: '10' });
	});
	it('guided exercise checks', () => {
		const g = parseGraph('1-2:4 1-3:1 3-2:2 2-4:1 3-4:5 4-5:3 2-5:7 3-6:8 5-6:1', { directed: true, weighted: true, weightRange: [0, 20], base: 1 });
		expect(g.ok && formatGraph(g.graph, 1)).toBe(formatGraph(spExample, 1));
		expect(answer(dijkstraRun(spExample, 3)).dist).toEqual([null, 2, 0, 3, 6, 7]);
		const g2 = { ...spExample, edges: spExample.edges.map((e) => (e.u === 2 && e.v === 1 ? { ...e, w: 3 } : e)) };
		const r2 = dijkstraRun(g2);
		expect(answer(r2).parent[1]).toBe(1);
		expect(r2.some((s) => s.msg === 'stale' && s.args?.u === 2)).toBe(false);
		const g3 = { ...spExample, edges: [...spExample.edges, { u: 0, v: 5, w: 7 }] };
		const r3 = dijkstraRun(g3);
		expect(answer(r3).dist).toEqual([0, 3, 1, 4, 7, 7]);
		expect(r3.filter((s) => s.msg === 'stale').map((s) => [s.args?.d, s.args?.u])).toEqual([[4, 2], [6, 4], [10, 5]]);
		const path = (txt: string) => {
			const p = parseGraph(txt, { directed: true, weighted: true, weightRange: [-9, 20], base: 1 });
			if (!p.ok) throw new Error(txt);
			return bellmanFordRun(p.graph);
		};
		const fwd = path('1-2:1 2-3:1 3-4:1 4-5:1');
		expect(fwd.find((s) => s.msg === 'stop')?.args).toEqual({ r: 2 });
		const back = path('4-5:1 3-4:1 2-3:1 1-2:1');
		expect(back.some((s) => s.msg === 'full')).toBe(true);
		expect(back.filter((s) => s.msg === 'relax').length).toBe(4);
		const neg = path('1-2:1 2-3:-2 3-2:1 3-4:5');
		expect((neg[neg.length - 1].state.result as { dist: number[] }).dist).toEqual([0, -Infinity, -Infinity, -Infinity]);
	});
	it('How Far It Scales: memory at the limits', () => {
		expect(memory(100000, 200000)).toEqual({ adj: 5600024, dist: 800008, parent: 400004, heap: 3200016, total: 10000052 });
		expect(floydBytes(500)).toBe(2008008);
		expect(floydBytes(5000)).toBe(200080008);
		expect(floydBytes(2500)).toBe(50040008);
		expect(floydBytes(100000)).toBe(80001600008);
		expect(edgeListBytes(5000)).toBe(80000);
		expect(memory(2500, 5000).dist).toBe(20008);
	});
});

describe('engine contract of the page definitions', () => {
	it('messages, lines, step counts', () => {
		for (const def of [...defs, settleOnceDef]) expect(Object.keys(def.messages.vi).sort()).toEqual(Object.keys(def.messages.en).sort());
		for (const t of [bfLines, fwLines]) for (const [k, v] of Object.entries(t)) expect(v, k).toBeGreaterThan(0);
		const rand = seeded(5);
		for (const def of defs) {
			const n = collect(def.run(def.example, { source: 0 })).length;
			expect(n).toBeGreaterThanOrEqual(8);
			expect(n).toBeLessThanOrEqual(80);
			for (let t = 0; t < 30; t += 1) {
				const g = t === 0 ? def.example : def.random!(rand);
				expect(parseGraph(formatGraph(g, 1), { directed: true, weighted: true, weightRange: def.weightRange, base: 1 }).ok).toBe(true);
				for (const s of collect(def.run(g, { source: 0 }), 5000)) {
					expect(def.messages.en[s.msg], `${def.key}:${s.msg}`).toBeDefined();
					expect(s.line, `${def.key}:${s.msg}`).toBeGreaterThan(0);
					expect(s.state.nodes).toHaveLength(g.n);
				}
			}
		}
		expect(collect(settleOnceDef.run(negExample, { source: 0 })).every((s) => settleOnceDef.messages.en[s.msg])).toBe(true);
	});
	it('Bellman-Ford (with -inf marks) and Floyd-Warshall match a brute force on random graphs', () => {
		const rand = seeded(9);
		let negSeen = 0;
		for (let t = 0; t < 300; t += 1) {
			const n = 2 + Math.floor(rand() * 5);
			const edges: GraphInput['edges'] = [];
			const seen = new Set<string>();
			for (let k = 0; k < 2 + Math.floor(rand() * 8); k += 1) {
				const u = Math.floor(rand() * n);
				const v = Math.floor(rand() * n);
				if (u === v || seen.has(`${u}>${v}`)) continue;
				seen.add(`${u}>${v}`);
				edges.push({ u, v, w: Math.floor(rand() * 15) - 4 });
			}
			const g: GraphInput = { n, directed: true, weighted: true, edges };
			const s = Math.floor(rand() * n);
			const want = brute(g, s);
			const st = collect(bellmanFordDef.run(g, { source: s }), 5000);
			const res = st[st.length - 1].state.result as { dist: number[]; negativeCycle: boolean };
			expect(res.dist).toEqual(want);
			expect(res.negativeCycle).toBe(want.some((d) => d === -Infinity));
			if (res.negativeCycle) negSeen += 1;
			if (!want.some((d) => d === -Infinity)) {
				const fw = collect(floydDef.run(g, {}), 5000);
				const fr = fw[fw.length - 1].state.result as { dist: number[][]; negativeCycle: boolean };
				if (!fr.negativeCycle) expect(fr.dist[s]).toEqual(want);
			}
		}
		expect(negSeen).toBeGreaterThan(3);
		expect(fwExample.n).toBe(4);
	});
});
