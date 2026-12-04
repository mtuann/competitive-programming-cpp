import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { kspDemo, kspExample, kspFrames, kspLines, kspSample, kspSideStep, kspSteps, parseKsp, type KspInput, type KspResult } from './ksp';

const result = (inp: KspInput) => {
	const st = collect(kspSteps(inp), 1000);
	return st[st.length - 1].state.state.result as unknown as KspResult;
};

/** brute force: Dijkstra that pops every vertex up to k times; the pops of t are the k shortest walk lengths */
function brute(inp: KspInput): number[] {
	const adj: [number, number][][] = Array.from({ length: inp.n + 1 }, () => []);
	for (const e of inp.edges) adj[e.u].push([e.v, e.w]);
	const pops = Array(inp.n + 1).fill(0);
	const out: number[] = [];
	const pq: [number, number][] = [[0, inp.s]];
	while (pq.length && out.length < inp.k) {
		pq.sort((a, b) => a[0] - b[0]);
		const [d, v] = pq.shift()!;
		if (pops[v] >= inp.k) continue;
		pops[v] += 1;
		if (v === inp.t) out.push(d);
		for (const [to, w] of adj[v]) pq.push([d + w, to]);
	}
	return out;
}

/** "1→2→3" starts at s, ends at t, and every consecutive pair is joined by an edge */
function isWalk(inp: KspInput, text: string) {
	const vs = text.split('→').map(Number);
	if (vs[0] !== inp.s || vs[vs.length - 1] !== inp.t) return false;
	for (let i = 0; i + 1 < vs.length; i += 1) if (!inp.edges.some((e) => e.u === vs[i] && e.v === vs[i + 1])) return false;
	return true;
}

describe('k shortest walks demo', () => {
	it('contract and code lines', () => {
		checkDemoContract(expect, kspDemo, { minSteps: 8, maxSteps: 60 });
		for (const v of Object.values(kspLines)) expect(v).toBeGreaterThan(0);
	});

	it('worked example: the numbers the page prints', () => {
		const r = result(kspExample);
		expect(r.d.slice(1)).toEqual([5, 4, 3, 2, 0]);
		expect(r.next.slice(1)).toEqual([2, 3, 4, 5, 0]); // the tree 1→2→3→4→5
		// sidetracks in input order: 1→3 +1, 2→4 +1, 3→5 +2, 4→2 +3 (tree edges null)
		expect(r.delta).toEqual([null, 1, null, 1, null, 2, null, 3]);
		expect(r.heaps).toEqual({ 1: [1, 1, 2, 3], 2: [1, 2, 3], 3: [2, 3], 4: [3], 5: [] });
		expect(r.lengths).toEqual([5, 6, 6, 7, 8, 8, 9, 9]); // also asserted by the template test
		expect(r.walks).toEqual([
			'1→2→3→4→5',
			'1→3→4→5',
			'1→2→4→5',
			'1→2→3→5',
			'1→2→3→4→2→3→4→5',
			'1→3→5',
			'1→2→4→2→3→4→5',
			'1→3→4→2→3→4→5',
		]);
		expect(r.pushes).toBe(10);
		const f = kspFrames();
		expect(f).toEqual({ start: 0, settleLast: 5, side: 6, heapLast: 11, first: 12, pop1: 13, pop2: 14, pop4: 16, end: 20, count: 21 });
		const st = collect(kspSteps(kspExample), 100);
		// the queue after walk 1 holds the root of H[1]: 5 + 1 = 6
		const q1 = st[f.first].state.state.panels[0] as { items: { key: number }[] };
		expect(q1.items.map((x) => x.key)).toEqual([6]);
		// after walk 2 (1→3, +1): heap child 2→4 (6) and H[3]'s root 3→5 (6 + 2 = 8)
		const q2 = st[f.pop1].state.state.panels[1] as { items: { key: number; value: string }[] };
		expect(q2.items.map((x) => `${x.key} ${x.value}`)).toEqual(['6 2→4', '8 1→3, 3→5']);
	});

	it('every walk is a real walk, lengths match the brute force (300 random inputs)', () => {
		const rnd = seeded(4321);
		for (let it = 0; it < 300; it += 1) {
			const inp = kspDemo.random(rnd);
			inp.k = 1 + Math.floor(rnd() * 12);
			inp.s = 1 + Math.floor(rnd() * inp.n);
			inp.t = 1 + Math.floor(rnd() * inp.n);
			const r = result(inp);
			expect(r.lengths).toEqual(brute(inp));
			for (const w of r.walks) expect(isWalk(inp, w)).toBe(true);
		}
	});

	it('counterexample: the judge sample has a sidetrack of cost 0', () => {
		const r = result(kspSample);
		expect(r.d.slice(1)).toEqual([2, 1, 1, 0]);
		expect(r.delta).toEqual([null, 1, null, 0, null]); // 1→3 is a sidetrack with delta 0
		expect(r.lengths).toEqual([2, 2, 3]);
		expect(kspSideStep(kspSample)).toBe(5);
	});

	it('unreachable t, s = t, parallel edges', () => {
		expect(result({ n: 3, s: 1, t: 3, k: 3, edges: [{ u: 2, v: 1, w: 1 }] }).lengths).toEqual([]);
		expect(result({ n: 1, s: 1, t: 1, k: 4, edges: [{ u: 1, v: 1, w: 3 }] }).lengths).toEqual([0, 3, 6, 9]);
		const par = { n: 2, s: 1, t: 2, k: 4, edges: [0, 1, 2].map(() => ({ u: 1, v: 2, w: 5 })) };
		expect(result(par).lengths).toEqual([5, 5, 5]);
		expect(parseKsp({ n: '2', s: '1', t: '3', k: '1', edges: '' }).ok).toBe(false);
	});
});
