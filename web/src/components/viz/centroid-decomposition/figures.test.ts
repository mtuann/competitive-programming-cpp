import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { cdLines, cdMessages, randomRelabelled } from './centroid';
import { EXAMPLE, cdFrames, cdResult, cdRun, costs, entryLevels, entryVsCentroidMatrix, nearestMarked, pathTree, plan } from './figures';
import type { TreeInput } from '../engines/tree-ops/types';

const adjOf = (t: TreeInput) => {
	const adj: number[][] = Array.from({ length: t.n }, () => []);
	t.parent.forEach((p, v) => p >= 0 && (adj[p].push(v), adj[v].push(p)));
	return adj;
};

/** Ciel's rule: two equal letters always have a higher one (smaller level) on the path between them. */
function validPlan(t: TreeInput, level: number[]): boolean {
	const adj = adjOf(t);
	for (let a = 0; a < t.n; a += 1) {
		// DFS from a, tracking the minimum level strictly inside the path
		const stack: [number, number, number][] = [[a, -1, Infinity]];
		while (stack.length) {
			const [u, p, mn] = stack.pop()!;
			if (u !== a && level[u] === level[a] && !(mn < level[a])) return false;
			for (const v of adj[u]) if (v !== p) stack.push([v, u, u === a ? Infinity : Math.min(mn, level[u])]);
		}
	}
	return true;
}

describe('centroid page definition', () => {
	it('code lines exist and messages match', () => {
		for (const [k, v] of Object.entries(cdLines)) expect(v, k).toBeGreaterThan(0);
		expect(missingMessages(cdRun(), cdMessages)).toEqual([]);
	});

	it('random relabelled trees: valid plan, balanced pieces, few levels, bounded steps', () => {
		const rand = seeded(11);
		for (let round = 0; round < 300; round += 1) {
			const t = randomRelabelled(rand);
			const st = cdRun(t);
			expect(st.length).toBeLessThanOrEqual(80);
			expect(missingMessages(st, cdMessages)).toEqual([]);
			const r = cdResult(t);
			expect(validPlan(t, r.level)).toBe(true);
			for (const rd of r.rounds) for (const s of rd.pieces) expect(2 * s).toBeLessThanOrEqual(rd.total);
			expect(Math.max(...r.level)).toBeLessThanOrEqual(Math.floor(Math.log2(t.n)));
		}
	});
});

describe('centroid figures: numbers printed on the page', () => {
	it('worked example', () => {
		const r = cdResult();
		expect(plan(r.level)).toBe('C B A C D B C C B C D D C');
		expect(r.rounds[0]).toMatchObject({ entry: 0, total: 13, walk: [0, 1, 2], centroid: 2 });
		expect(r.rounds[0].pieces).toEqual([4, 6, 2]);
		expect(r.rounds.map((x) => x.centroid + 1)).toEqual([3, 9, 10, 6, 8, 12, 7, 4, 5, 2, 13, 1, 11]);
		expect(r.rounds[3]).toMatchObject({ entry: 3, total: 6, walk: [3, 5], centroid: 5 });
		expect(r.rounds[3].pieces).toEqual([2, 1, 2]);
		expect(r.rounds[9]).toMatchObject({ entry: 1, total: 4, walk: [1], centroid: 1 });
		expect(validPlan(EXAMPLE, r.level)).toBe(true);
		// Xenia-style query: mark 10, nearest marked from 12 is 6 away
		expect(nearestMarked(r, [9], 11)).toBe(6);
		expect(r.dist[9]).toEqual([2, 1, 0]);
		// centroid ancestors of 12 (levels 0..3) and the distances to them
		expect(r.anc[11].map((v) => v + 1)).toEqual([3, 6, 8, 12]);
		expect(r.dist[11]).toEqual([4, 2, 1, 0]);
		const f = cdFrames();
		expect(f.count).toBe(25);
		const st = cdRun();
		expect(st[f.sizes0].msg).toBe('sizes');
		expect(st[f.walk1].vars?.c).toBe(2);
		expect(st[f.found0].vars?.c).toBe(3);
		expect(st[f.sizes4].vars).toMatchObject({ entry: 4, total: 6 });
		expect(st[f.found6].vars?.c).toBe(6);
		// sizes from vertex 1 in the first round: sz[2] = 11, sz[3] = 9 (both > 6), sz[4] = 6, sz[9] = 2, sz[13] = 1
		const sub = st[f.sizes0].state.nodes.map((x) => x.sub);
		expect([sub[1], sub[2], sub[3], sub[8], sub[12]]).toEqual(['sz=11', 'sz=9', 'sz=6', 'sz=2', 'sz=1']);
	});

	it('counterexample and costs', () => {
		const m = entryVsCentroidMatrix('en');
		expect(m.rows[0].join('')).toBe('ABCDEFGHIJ');
		expect(m.rows[1].join('')).toBe('DCBCADCBCD');
		expect(Math.max(...cdResult(pathTree(10)).level)).toBe(3);
		expect(Math.max(...entryLevels(pathTree(10)))).toBe(9);
		const c5 = costs(100000);
		expect([c5.levels, c5.work, c5.ancDist, c5.headers, c5.adjTwice]).toEqual([17, 1700000, 13600000, 4800048, 6400032]);
		expect(Math.round(c5.arrays / 1e5) / 10).toBe(2.5);
		expect(Math.round(c5.total / 1e6)).toBe(27);
		const c2 = costs(200000);
		expect([c2.ancDist, c2.headers]).toEqual([28800000, 9600048]);
		expect(Math.round(c2.adjTwice / 1e5) / 10).toBe(12.8);
		expect(Math.round(c2.total / 1e6)).toBe(56);
		expect(costs(200000).levels).toBe(18);
	});
});
