import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import type { GraphInput } from '../engines/graph-algo/types';
import { girth, girthBfs, girthDef, girthExample } from './girth';

/** Brute force: delete each edge, shortest path between its ends + 1. */
function brute(g: GraphInput): number {
	let best = Infinity;
	g.edges.forEach((e, skip) => {
		const adj: number[][] = Array.from({ length: g.n }, () => []);
		g.edges.forEach((f, i) => {
			if (i !== skip) adj[f.u].push(f.v), adj[f.v].push(f.u);
		});
		const d = Array(g.n).fill(-1);
		d[e.u] = 0;
		const q = [e.u];
		for (let h = 0; h < q.length; h += 1) for (const w of adj[q[h]]) if (d[w] === -1) (d[w] = d[q[h]] + 1), q.push(w);
		if (d[e.v] >= 0) best = Math.min(best, d[e.v] + 1);
	});
	return best;
}

describe('girth figures', () => {
	it('prints the numbers of the page for the sample', () => {
		const from1 = girthBfs(girthExample, 0);
		expect(from1.dist).toEqual([0, 1, 1, 2, 2]);
		expect(from1.found.map((f) => f.len)).toEqual([4, 5]);
		expect(from1.best).toBe(4);
		const from2 = girthBfs(girthExample, 1);
		expect(from2.best).toBe(3);
		expect(girth(girthExample)).toBe(3);
		const st = collect(girthDef.run(girthExample, { source: 0 }), 10);
		expect(st[0].args?.list).toBe('3–4: 1 + 2 + 1 = 4; 4–5: 2 + 2 + 1 = 5');
		expect(collect(girthDef.run(girthExample, { source: 1 }), 10)[0].args?.list).toBe('3–4: 2 + 1 + 1 = 4; 4–5: 1 + 1 + 1 = 3');
	});
	it('the minimum over all starts equals the brute force (random simple graphs)', () => {
		const rand = seeded(5);
		for (let round = 0; round < 500; round += 1) {
			const n = 2 + Math.floor(rand() * 7);
			const seen = new Set<string>();
			const edges = [];
			const m = Math.floor(rand() * 12);
			for (let i = 0; i < m; i += 1) {
				const u = Math.floor(rand() * n);
				const v = Math.floor(rand() * n);
				const k = `${Math.min(u, v)},${Math.max(u, v)}`;
				if (u === v || seen.has(k)) continue;
				seen.add(k);
				edges.push({ u, v, w: 1 });
			}
			const g: GraphInput = { n, directed: false, weighted: false, edges };
			expect(girth(g)).toBe(brute(g));
		}
	});
	it('EN and VI messages have the same keys', () => {
		expect(Object.keys(girthDef.messages.en)).toEqual(Object.keys(girthDef.messages.vi));
	});
});
