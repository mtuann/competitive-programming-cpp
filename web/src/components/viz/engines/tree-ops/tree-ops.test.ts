import { describe, expect, it } from 'vitest';
import { collect } from '../../kit/types';
import { seeded as rng } from '../../kit/stepper/rng';
import { formatTree, parseTree, randomTree } from './parse';
import { depthsOf, neighboursOf, pathBetween, type TreeInput, type TreeOpsDef } from './types';
import { diameterDef, diameterLines } from './demos/diameter';
import { lcaDef, lcaLines } from './demos/lca';
import { rerootDef, rerootLines } from './demos/reroot';
import { subtreeDef, subtreeLines } from './demos/subtree';

const defs: TreeOpsDef[] = [subtreeDef, diameterDef, lcaDef, rerootDef];
const result = (def: TreeOpsDef, t: TreeInput, sel: Record<string, number> = {}) => {
	const steps = collect(def.run(t, sel));
	return steps[steps.length - 1].state.result as Record<string, unknown>;
};

/** Relabels a random tree so ids do not grow downwards (exercises the general code paths). */
function shuffled(t: TreeInput, rand: () => number): TreeInput {
	const perm = Array.from({ length: t.n }, (_, i) => i).sort(() => rand() - 0.5);
	const parent = Array(t.n).fill(-1);
	t.parent.forEach((p, v) => (parent[perm[v]] = p < 0 ? -1 : perm[p]));
	return { n: t.n, parent, root: perm[t.root] };
}
const trees = (seed: number, count = 40) => {
	const rand = rng(seed);
	return Array.from({ length: count }, (_, i) => (i % 2 ? shuffled(randomTree(rand, 1, 15), rand) : randomTree(rand, 1, 15)));
};
function allDist(t: TreeInput): number[][] {
	const nb = neighboursOf(t);
	return Array.from({ length: t.n }, (_, s) => {
		const d = Array(t.n).fill(-1);
		d[s] = 0;
		const q = [s];
		while (q.length) {
			const u = q.shift()!;
			for (const v of nb[u]) if (d[v] < 0) ((d[v] = d[u] + 1), q.push(v));
		}
		return d;
	});
}

describe('parseTree', () => {
	it('reads parent arrays and edge lists', () => {
		expect(parseTree('-1 0 0 1')).toEqual({ ok: true, tree: { n: 4, parent: [-1, 0, 0, 1], root: 0 } });
		expect(parseTree('p: 1 -1 1')).toEqual({ ok: true, tree: { n: 3, parent: [1, -1, 1], root: 1 } });
		const e = parseTree('0-1 2-0 1-3');
		expect(e.ok && e.tree.parent).toEqual([-1, 0, 0, 1]);
		for (const t of trees(5)) expect(parseTree(formatTree(t))).toEqual({ ok: true, tree: t });
	});
	it('reads and writes 1-based labels with base 1 (root parent 0)', () => {
		expect(parseTree('0 1 1 2', undefined, 1)).toEqual({ ok: true, tree: { n: 4, parent: [-1, 0, 0, 1], root: 0 } });
		const e = parseTree('1-2 3-1 2-4', undefined, 1);
		expect(e.ok && e.tree.parent).toEqual([-1, 0, 0, 1]);
		for (const t of trees(5)) expect(parseTree(formatTree(t, 1), undefined, 1)).toEqual({ ok: true, tree: t });
		expect(formatTree({ n: 3, parent: [-1, 0, 0], root: 0 }, 1)).toBe('0 1 1');
		for (const bad of ['-1 1 1', '0 0 1', '0 1 5', '0-1 1-2', '1-16']) expect(parseTree(bad, undefined, 1).ok, bad).toBe(false);
	});
	it('rejects non-trees with messages in both languages', () => {
		for (const bad of ['', '-1 -1', '-1 5', '1 2 0 -1 x', '-1 2 1', '0-1 1-2 2-0', '0-1 2-3 4-5 3-4 0-1', '0-1 2-3 1-2 4-4', '0-1 0-2 3-4 4-5 3-5', '0-20', Array(16).fill(0).map((_, i) => i - 1).join(' ')]) {
			const r = parseTree(bad);
			expect(r.ok, bad).toBe(false);
			if (!r.ok) expect(r.error('vi')).not.toBe(r.error('en'));
		}
	});
});

describe('helpers', () => {
	it('pathBetween matches BFS distances', () => {
		for (const t of trees(6)) {
			const d = allDist(t);
			for (let a = 0; a < t.n; a += 1)
				for (let b = 0; b < t.n; b += 1) {
					const p = pathBetween(t, a, b);
					expect(p.nodes.length - 1).toBe(d[a][b]);
					expect(p.edges.length).toBe(d[a][b]);
				}
		}
	});
});

describe('demo definitions', () => {
	it('messages match, every emitted key exists, lines are set', () => {
		for (const def of defs) {
			expect(Object.keys(def.messages.vi).sort()).toEqual(Object.keys(def.messages.en).sort());
			for (const t of [def.example, ...trees(8, 12)])
				for (const s of collect(def.run(t, { a: t.n - 1, b: 0 }))) {
					expect(def.messages.en[s.msg], `${def.key}:${s.msg}`).toBeDefined();
					expect(s.line, `${def.key}:${s.msg}`).toBeGreaterThan(0);
					expect(s.state.nodes).toHaveLength(t.n);
				}
		}
		for (const tbl of [subtreeLines, diameterLines, lcaLines, rerootLines]) for (const [k, v] of Object.entries(tbl)) expect(v, k).toBeGreaterThan(0);
	});
	it('default examples have a readable number of steps', () => {
		for (const def of defs) {
			const sel = Object.fromEntries((def.selectors ?? []).map((s) => [s.id, s.default ?? 0]));
			const n = collect(def.run(def.example, sel)).length;
			expect(n, def.key).toBeGreaterThanOrEqual(8);
			expect(n, def.key).toBeLessThanOrEqual(80);
		}
	});
});

describe('algorithms vs brute force', () => {
	it('subtree sizes and tin/tout', () => {
		for (const t of trees(21)) {
			const r = result(subtreeDef, t) as { sz: number[]; tin: number[]; tout: number[] };
			const d = depthsOf(t);
			for (let v = 0; v < t.n; v += 1) {
				// brute: count nodes whose ancestor chain contains v
				let count = 0;
				for (let x = 0; x < t.n; x += 1) {
					let y = x;
					while (y >= 0 && y !== v) y = t.parent[y];
					if (y === v) {
						count += 1;
						expect(r.tin[x] >= r.tin[v] && r.tin[x] <= r.tout[v]).toBe(true);
					}
				}
				expect(r.sz[v]).toBe(count);
				expect(r.tout[v] - r.tin[v] + 1).toBe(count);
				expect(d[v]).toBeGreaterThanOrEqual(0);
			}
		}
	});
	it('diameter', () => {
		for (const t of trees(22)) {
			const d = allDist(t);
			const r = result(diameterDef, t) as { a: number; b: number; length: number };
			expect(r.length).toBe(Math.max(...d.flat()));
			expect(d[r.a][r.b]).toBe(r.length);
		}
	});
	it('LCA for every pair', () => {
		for (const t of trees(23, 16)) {
			const dep = depthsOf(t);
			for (let a = 0; a < t.n; a += 1)
				for (let b = 0; b < t.n; b += 1) {
					let x = a;
					let y = b;
					while (dep[x] > dep[y]) x = t.parent[x];
					while (dep[y] > dep[x]) y = t.parent[y];
					while (x !== y) ((x = t.parent[x]), (y = t.parent[y]));
					expect((result(lcaDef, t, { a, b }) as { lca: number }).lca, `${formatTree(t)} ${a} ${b}`).toBe(x);
				}
		}
	});
	it('rerooting sum of distances', () => {
		for (const t of trees(24)) {
			const d = allDist(t);
			const r = result(rerootDef, t) as { all: number[] };
			expect(r.all).toEqual(d.map((row) => row.reduce((s, x) => s + x, 0)));
		}
	});
});
