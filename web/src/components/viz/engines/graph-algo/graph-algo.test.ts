import { describe, expect, it } from 'vitest';
import { collect } from '../../kit/types';
import { extractBlock, lineOf } from '../../kit/stepper/code';
import { seeded as rng } from '../../kit/stepper/rng';
import { autoLayout, bfsLayers, dagLayers, edgeBends } from './layout';
import { formatGraph, parseGraph, randomGraph } from './parse';
import { adjacency, type GraphAlgoDef, type GraphInput } from './types';
import { bfsDef, bfsLines } from './demos/bfs';
import { dijkstraDef, dijkstraLines } from './demos/dijkstra';
import { kruskalDef, kruskalLines } from './demos/kruskal';
import { topoDef, topoLines } from './demos/topo';

const defs: GraphAlgoDef[] = [bfsDef, dijkstraDef, kruskalDef, topoDef];
const run = (def: GraphAlgoDef, g: GraphInput, source = 0) => collect(def.run(g, { source }));
const finalResult = (def: GraphAlgoDef, g: GraphInput, source = 0) => {
	const steps = run(def, g, source);
	return steps[steps.length - 1].state.result as Record<string, number[] & number>;
};

describe('parseGraph', () => {
	const und = { directed: false, weighted: false };
	it('round-trips', () => {
		for (const def of defs) {
			const r = parseGraph(formatGraph(def.example), { directed: def.directed, weighted: def.weighted, weightRange: def.weightRange });
			expect(r.ok).toBe(true);
			if (r.ok) expect(r.graph).toEqual(def.example);
		}
	});
	it('rejects bad input with messages in both languages', () => {
		const bad = ['', '0-1 x', '0-0', '0-1 1-0', '0-12', 'n=99 0-1', Array.from({ length: 21 }, (_, i) => `${i % 10}-${(i + 1 + Math.floor(i / 10)) % 10}`).join(' ')];
		for (const t of bad) {
			const r = parseGraph(t, und);
			expect(r.ok, t).toBe(false);
			if (!r.ok) {
				expect(r.error('en').length).toBeGreaterThan(5);
				expect(r.error('vi')).not.toBe(r.error('en'));
			}
		}
		expect(parseGraph('0-1', { directed: false, weighted: true }).ok).toBe(false);
		expect(parseGraph('0-1:99', { directed: false, weighted: true }).ok).toBe(false);
		expect(parseGraph('0-1 1-0', { directed: true, weighted: false }).ok).toBe(true);
		const iso = parseGraph('n=6 0-1', und);
		expect(iso.ok && iso.graph.n).toBe(6);
		expect(iso.ok && formatGraph(iso.graph)).toBe('n=6 0-1');
	});
	it('reads and writes 1-based labels with base 1', () => {
		const opt = { directed: false, weighted: false, base: 1 as const };
		const r = parseGraph('1-2 2-3 n=5', opt);
		expect(r.ok && r.graph).toEqual({ n: 5, directed: false, weighted: false, edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }] });
		expect(r.ok && formatGraph(r.graph, 1)).toBe('n=5 1-2 2-3');
		for (const bad of ['0-1', '1-11', '1-1']) {
			const e = parseGraph(bad, opt);
			expect(e.ok, bad).toBe(false);
		}
		const range = parseGraph('0-1', opt);
		expect(!range.ok && range.error('en')).toContain('1..10');
		const empty = parseGraph('', opt);
		expect(!empty.ok && empty.error('en')).toContain('1-2 2-3');
		expect(parseGraph('1-10', opt).ok).toBe(true);
	});
});

describe('layout', () => {
	it('layers a DAG and detects cycles', () => {
		expect(dagLayers(topoDef.example)).not.toBeNull();
		expect(dagLayers({ n: 3, directed: true, weighted: false, edges: [{ u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 }] })).toBeNull();
		expect(bfsLayers(bfsDef.example, 0).map((l) => l.length)).toEqual([1, 2, 3, 2]);
	});
	it('positions stay in [0,1] and bends avoid nodes on random graphs', () => {
		const rand = rng(7);
		for (let t = 0; t < 40; t += 1) {
			const g = randomGraph(rand, { directed: t % 2 === 0, weighted: false });
			for (const mode of ['auto', 'bfs', 'circle'] as const) {
				const lay = autoLayout(g, mode, 0);
				expect(lay.pos).toHaveLength(g.n);
				for (const p of lay.pos) expect(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1).toBe(true);
				expect(lay.bends).toHaveLength(g.edges.length);
			}
		}
		// a straight edge 0-2 through node 1 gets bent
		const line = { n: 3, directed: false, weighted: false, edges: [{ u: 0, v: 2, w: 1 }] };
		expect(edgeBends(line, [{ x: 0, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }], 400, 200, 18)[0]).not.toBe(0);
	});
});

describe('demo definitions', () => {
	it('en and vi messages match and every emitted key exists', () => {
		for (const def of defs) {
			expect(Object.keys(def.messages.vi).sort()).toEqual(Object.keys(def.messages.en).sort());
			const rand = rng(3);
			const inputs = [def.example, ...Array.from({ length: 10 }, () => (def.random ?? ((r: () => number) => randomGraph(r, def)))(rand))];
			for (const g of inputs) for (const s of run(def, g)) {
				expect(def.messages.en[s.msg], `${def.key}:${s.msg}`).toBeDefined();
				expect(s.line, `${def.key}:${s.msg}`).toBeGreaterThan(0);
				expect(s.state.nodes).toHaveLength(g.n);
				expect(s.state.edges).toHaveLength(g.edges.length);
			}
		}
	});
	it('code needles exist', () => {
		for (const t of [bfsLines, dijkstraLines, kruskalLines, topoLines]) for (const [k, v] of Object.entries(t)) expect(v, k).toBeGreaterThan(0);
		expect(lineOf('a\nb\nc', 'c')).toBe(3);
		expect(extractBlock('x\n    a\n      b\n    c\ny', 'a', 'c', true)).toBe('a\n  b\nc');
	});
	it('default examples have a readable number of steps', () => {
		for (const def of defs) {
			const n = run(def, def.example).length;
			expect(n, def.key).toBeGreaterThanOrEqual(8);
			expect(n, def.key).toBeLessThanOrEqual(80);
		}
	});
});

/* ---- brute forces */
function floyd(g: GraphInput, weighted: boolean): number[][] {
	const d = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j) => (i === j ? 0 : Infinity)));
	for (const e of g.edges) {
		const w = weighted ? e.w : 1;
		d[e.u][e.v] = Math.min(d[e.u][e.v], w);
		if (!g.directed) d[e.v][e.u] = Math.min(d[e.v][e.u], w);
	}
	for (let k = 0; k < g.n; k += 1) for (let i = 0; i < g.n; i += 1) for (let j = 0; j < g.n; j += 1) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
	return d;
}

describe('algorithms vs brute force', () => {
	it('BFS distances', () => {
		const rand = rng(11);
		for (let t = 0; t < 60; t += 1) {
			const g = randomGraph(rand, { directed: false, weighted: false });
			const s = t % g.n;
			const res = finalResult(bfsDef, g, s);
			expect(res.dist).toEqual(floyd(g, false)[s].map((x) => (Number.isFinite(x) ? x : -1)));
		}
	});
	it('Dijkstra distances (including stale entries)', () => {
		const rand = rng(12);
		let stale = 0;
		for (let t = 0; t < 80; t += 1) {
			const g = randomGraph(rand, { directed: true, weighted: true, weightRange: [0, 20], cyclic: t % 3 === 0 });
			const steps = run(dijkstraDef, g, 0);
			stale += steps.filter((s) => s.msg === 'stale').length;
			expect(steps[steps.length - 1].state.result!.dist).toEqual(floyd(g, true)[0]);
			// random inputs are never degenerate: the source reaches every node
			expect((steps[steps.length - 1].state.result!.dist as number[]).every(Number.isFinite)).toBe(true);
		}
		expect(stale).toBeGreaterThan(0);
		expect(run(dijkstraDef, dijkstraDef.example).some((s) => s.msg === 'stale')).toBe(true);
	});
	it('Dijkstra prints vertices 1..n like templates/graphs/dijkstra.cpp (source taken from the selector)', () => {
		expect(dijkstraDef.base).toBe(1);
		const steps = run(dijkstraDef, dijkstraDef.example, 2);
		expect(steps[0].args).toEqual({ s: 3 });
		const last = steps[steps.length - 1].state.panels[1];
		expect(last).toMatchObject({ colHeaders: [1, 2, 3, 4, 5, 6] });
		// from engine vertex 0 (printed 1): dist 0 3 1 4 7 8, parent 0 3 1 2 4 5 (0 = none), as the template's sample
		const s1 = run(dijkstraDef, dijkstraDef.example, 0);
		expect(s1[s1.length - 1].state.panels[1]).toMatchObject({ rows: [['0', '3', '1', '4', '7', '8'], [0, 3, 1, 2, 4, 5]] });
	});
	it('Kruskal total equals Prim', () => {
		const rand = rng(13);
		for (let t = 0; t < 60; t += 1) {
			const g = randomGraph(rand, { directed: false, weighted: true });
			const adj = adjacency(g);
			const inTree = Array(g.n).fill(false);
			const best = Array(g.n).fill(Infinity);
			best[0] = 0;
			let total = 0;
			for (let k = 0; k < g.n; k += 1) {
				let u = -1;
				for (let v = 0; v < g.n; v += 1) if (!inTree[v] && (u < 0 || best[v] < best[u])) u = v;
				inTree[u] = true;
				total += best[u];
				for (const a of adj[u]) if (!inTree[a.to]) best[a.to] = Math.min(best[a.to], a.w);
			}
			const res = finalResult(kruskalDef, g);
			expect(res.total).toBe(total);
			expect((res.taken as unknown as number[]).length).toBe(g.n - 1);
		}
	});
	it('Kahn order is topological, and a cycle is reported', () => {
		const rand = rng(14);
		for (let t = 0; t < 60; t += 1) {
			const cyclic = t % 4 === 0;
			const g = randomGraph(rand, { directed: true, weighted: false, cyclic });
			const steps = run(topoDef, g);
			const order = steps[steps.length - 1].state.result!.order as number[];
			const pos = new Map(order.map((v, i) => [v, i]));
			if (steps[steps.length - 1].msg === 'done') {
				expect(order.length).toBe(g.n);
				for (const e of g.edges) expect(pos.get(e.u)!).toBeLessThan(pos.get(e.v)!);
			} else {
				expect(dagLayers(g)).toBeNull();
			}
			if (cyclic) expect(steps[steps.length - 1].msg).toBe('cycle');
		}
	});
});
