import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { pairings, postmanDef, postmanExample, postmanLines, postmanMessages, type PostmanResult } from './postman';

const run = (g: GraphInput = postmanExample) => collect(postmanDef.run(g, {}), 5000);
const res = (g?: GraphInput) => {
	const st = run(g);
	return st[st.length - 1].state.result as unknown as PostmanResult;
};

/** Shortest closed walk using every edge: Dijkstra on (vertex, used-edge set), from every start (no parity argument). */
function brute(g: GraphInput): number {
	const m = g.edges.length;
	if (m === 0) return 0;
	let best = Infinity;
	for (let s = 0; s < g.n; s += 1) {
		if (!g.edges.some((e) => e.u === s || e.v === s)) continue;
		const dist = new Map<string, number>([[`${s},0`, 0]]);
		const todo: [number, number, number][] = [[0, s, 0]];
		while (todo.length) {
			todo.sort((a, b) => a[0] - b[0]);
			const [d, v, mask] = todo.shift()!;
			if (d !== dist.get(`${v},${mask}`)) continue;
			g.edges.forEach((e, i) => {
				const to = e.u === v ? e.v : e.v === v ? e.u : -1;
				if (to < 0) return;
				const key = `${to},${mask | (1 << i)}`;
				if (d + e.w < (dist.get(key) ?? Infinity)) dist.set(key, d + e.w), todo.push([d + e.w, to, mask | (1 << i)]);
			});
		}
		best = Math.min(best, dist.get(`${s},${(1 << m) - 1}`) ?? Infinity);
	}
	return best === Infinity ? -1 : best;
}

describe('Chinese postman player', () => {
	it('worked example: odd 1, 2, 3, 4; pairings 4, 6, 6; answer 25 + 4 = 29', () => {
		const r = res();
		expect(r.total).toBe(25);
		expect(r.odd).toEqual([1, 2, 3, 4]);
		expect(r.costs).toEqual([4, 6, 6]); // {1,2}{3,4}, {1,3}{2,4}, {1,4}{2,3}
		expect(r.pairs).toEqual([[1, 2], [3, 4]]);
		expect(r.answer).toBe(29);
		expect(r.uses).toEqual([2, 1, 2, 1, 1]);
		expect(brute(postmanExample)).toBe(29);
		const st = run();
		expect(st.map((s) => s.msg)).toEqual(['odd', 'dist', 'pairing', 'pairing', 'pairing', 'best']);
		// the greedy pairing (closest pair 2-3 first, then 1-4) is the third one shown
		expect(st[4].args).toMatchObject({ pairs: '{1, 4} {2, 3}', cost: 6 });
	});
	it('UVa 10296 sample: 41', () => {
		const g: GraphInput = { n: 4, directed: false, weighted: true, edges: [{ u: 0, v: 1, w: 3 }, { u: 1, v: 2, w: 4 }, { u: 2, v: 3, w: 5 }, { u: 0, v: 3, w: 10 }, { u: 0, v: 2, w: 12 }] };
		expect(res(g).answer).toBe(41);
	});
	it('pairings: (k - 1)!! of them', () => {
		expect(pairings(2).length).toBe(1);
		expect(pairings(4).length).toBe(3);
		expect(pairings(6).length).toBe(15);
		expect(pairings(8).length).toBe(105);
	});
	it('matches the state-space search on random small graphs', () => {
		const rand = seeded(5);
		for (let t = 0; t < 300; t += 1) {
			const n = randInt(rand, 1, 6);
			const edges: GraphInput['edges'] = [];
			for (let k = randInt(rand, 0, 7); k > 0; k -= 1) {
				const u = edges.length && rand() < 0.7 ? edges[randInt(rand, 0, edges.length - 1)].v : randInt(rand, 0, n - 1);
				edges.push({ u, v: randInt(rand, 0, n - 1), w: randInt(rand, 0, 6) });
			}
			const g: GraphInput = { n, directed: false, weighted: true, edges };
			expect(res(g).answer).toBe(brute(g));
			expect(run(g).length).toBeLessThanOrEqual(80);
		}
	});
	it('messages and code lines', () => {
		expect(Object.keys(postmanMessages.en).sort()).toEqual(Object.keys(postmanMessages.vi).sort());
		for (const s of run()) expect(postmanMessages.en).toHaveProperty(s.msg);
		for (const v of Object.values(postmanLines)) expect(v).toBeGreaterThan(0);
	});
});
