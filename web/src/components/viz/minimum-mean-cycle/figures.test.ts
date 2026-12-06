import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { parseGraph } from '../engines/graph-algo/parse';
import type { GraphInput } from '../engines/graph-algo/types';
import { karpLines } from './karp';
import { cyclesOfComplete, karp, karpDef, karpExample, karpFrames, karpRun, tableBytes } from './figures';

/** Brute force: smallest mean over all simple cycles, as [num, den] reduced, or null. */
function brute(g: GraphInput): [number, number] | null {
	let best: [number, number] | null = null;
	const on = Array(g.n).fill(false);
	const dfs = (s: number, u: number, sum: number, len: number) => {
		for (const e of g.edges) {
			if (e.u !== u || e.v < s) continue;
			if (e.v === s) {
				if (!best || (sum + e.w) * best[1] < best[0] * (len + 1)) best = [sum + e.w, len + 1];
			} else if (!on[e.v]) {
				on[e.v] = true;
				dfs(s, e.v, sum + e.w, len + 1);
				on[e.v] = false;
			}
		}
	};
	for (let s = 0; s < g.n; s += 1) {
		on[s] = true;
		dfs(s, s, 0, 0);
		on[s] = false;
	}
	if (!best) return null;
	const [a, b] = best as [number, number];
	const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
	const d = gcd(a, b) || 1;
	return [a / d, b / d];
}

const graph = (txt: string) => {
	const p = parseGraph(txt, { directed: true, weighted: true, weightRange: [-9, 20], base: 1 });
	if (!p.ok) throw new Error(txt);
	return p.graph;
};

describe('minimum-mean-cycle figures (numbers printed on the page)', () => {
	it('worked example: table, maxima, answer, walk, cycle', () => {
		const r = karp(karpExample);
		expect(r.d).toEqual([
			[0, 0, 0, 0],
			[1, 1, 4, 0],
			[5, 1, 5, 3],
			[6, 4, 5, 3],
			[6, 4, 8, 5],
		]);
		expect(r.maxima).toEqual([[5, 3], [3, 2], [3, 1], [2, 1]]);
		expect([r.num, r.den, r.best + 1]).toEqual([3, 2, 2]);
		expect(r.walk.map((v) => v + 1)).toEqual([3, 4, 2, 4, 2]);
		expect(r.cycle.map((v) => v + 1)).toEqual([4, 2]);
		expect(brute(karpExample)).toEqual([3, 2]);
	});
	it('worked example: frames', () => {
		const f = karpFrames();
		const s = karpRun();
		expect(f.count).toBe(15);
		expect(f.start).toBe(0);
		expect(s[f.row2].args).toMatchObject({ k: 2, list: '5, 1, 5, 3' });
		expect(s[f.table].args).toMatchObject({ k: 4, list: '6, 4, 8, 5' });
		expect(s[f.vertex1].args).toMatchObject({ v: 1, fracs: '6/4, 5/3, 1/2, 0', max: '5/3' });
		expect(s[f.vertex2].args).toMatchObject({ v: 2, fracs: '4/4, 3/3, 3/2, 0', max: '3/2' });
		expect(s.find((x) => x.msg === 'vertex' && x.args?.v === 3)?.args).toMatchObject({ fracs: '8/4, 4/3, 3/2, 3', max: '3' });
		expect(s.find((x) => x.msg === 'vertex' && x.args?.v === 4)?.args).toMatchObject({ fracs: '5/4, 5/3, 2/2, 2', max: '2' });
		expect(s[f.best].args).toEqual({ mean: '3/2', v: 2 });
		expect(s.filter((x) => x.msg === 'back').map((x) => [x.args?.u, x.args?.v, x.args?.d])).toEqual([
			[4, 2, 4],
			[2, 4, 3],
			[4, 2, 1],
			[3, 4, 0],
		]);
		expect(s[f.last].args).toMatchObject({ walk: '3 → 4 → 2 → 4 → 2', x: 4, cyc: '4 → 2 → 4', sum: 3, len: 2, mean: '3/2' });
		expect(f.start < f.row2 && f.row2 < f.table && f.table < f.vertex1 && f.vertex1 < f.vertex2 && f.vertex2 < f.best && f.best < f.backLast).toBe(true);
	});
	it('cycles of the example and the binary-search check', () => {
		// cycles 1→2→3→1 (6/3), 2→4→2 (3/2), 2→3→4→2 (5/3)
		const w = (u: number, v: number) => karpExample.edges.find((e) => e.u === u - 1 && e.v === v - 1)!.w;
		expect(w(1, 2) + w(2, 3) + w(3, 1)).toBe(6);
		expect(w(2, 4) + w(4, 2)).toBe(3);
		expect(w(2, 3) + w(3, 4) + w(4, 2)).toBe(5);
		// lambda = 5/3: weights 3w - 5; lambda = 3/2: weights 2w - 3
		expect(3 * 3 - 2 * 5).toBe(-1);
		expect([2 * 6 - 3 * 3, 2 * 3 - 2 * 3, 2 * 5 - 3 * 3]).toEqual([3, 0, 1]);
	});
	it('guided exercise and counterexample answers', () => {
		const ex = '1-2:1 2-3:4 3-1:1 2-4:2 4-2:1 3-4:0';
		const g = graph(ex);
		expect(karp(g).num / karp(g).den).toBe(1.5);
		expect(karpRun(g).find((s) => s.msg === 'row' && s.args?.k === 3)?.args?.list).toBe('6, 4, 5, 3');
		const a = karp(graph('1-2:1 2-3:4 3-1:1 2-4:2 4-2:0 3-4:0'));
		expect([a.num, a.den]).toEqual([1, 1]);
		const b = karp(graph('1-2:1 2-3:4 3-1:1 4-2:1 3-4:0'));
		expect([b.num, b.den]).toEqual([5, 3]);
		const c = karp(graph('1-2:1 2-3:4 3-1:-6 2-4:2 4-2:1 3-4:0'));
		expect([c.num, c.den, c.cycle.length]).toEqual([-1, 3, 3]);
		// counterexample: vertex 1 alone, cycle 2 -> 3 -> 2 of weight 2 + 2 (mean 2); a table started only at vertex 1
		const cx = graph('2-3:2 3-2:2');
		const cg: GraphInput = { ...cx, n: 3 };
		expect([karp(cg).num, karp(cg).den]).toEqual([2, 1]);
		const n = 3;
		const d = Array.from({ length: n + 1 }, (_, k) => Array<number>(n).fill(Infinity));
		d[0][0] = 0;
		for (let k = 1; k <= n; k += 1) for (const e of cg.edges) if (d[k - 1][e.u] !== Infinity) d[k][e.v] = Math.min(d[k][e.v], d[k - 1][e.u] + e.w);
		expect(d[n].every((x) => x === Infinity)).toBe(true);
		// "at most k edges" on the example gives a wrong answer
		const m = karpExample.n;
		const dm = karp(karpExample).d.map((row) => [...row]);
		for (let k = 1; k <= m; k += 1) for (let v = 0; v < m; v += 1) dm[k][v] = Math.min(dm[k][v], dm[k - 1][v]);
		expect(dm[m]).toEqual([0, 0, 0, 0]);
	});
	it('How Far It Scales numbers', () => {
		expect(tableBytes(50)).toBe(8 * 51 * 51 + 24 * 52);
		expect(8 * 51 * 51).toBe(20808);
		expect(8 * 2501 * 2501).toBe(50040008);
		expect(8 * 3001 * 3001).toBe(72048008);
		expect(cyclesOfComplete(4)).toBe(20);
		expect(cyclesOfComplete(10)).toBe(1112073);
		expect(cyclesOfComplete(20)).toBeGreaterThan(1e17);
		expect(50 * 2500).toBe(125000);
		expect(3000 * 10000).toBe(3e7);
		expect(2500 * 5000).toBe(12500000);
		// binary search steps for UVa 11090: log2(2 W n^2), W = 1e7, n = 50
		expect(Math.ceil(Math.log2(2 * 1e7 * 50 * 50))).toBe(36);
	});
	it('random graphs: the run agrees with the brute force', () => {
		const rand = seeded(11);
		for (let t = 0; t < 400; t += 1) {
			const g = karpDef.random!(rand);
			const r = karp(g);
			const b = brute(g);
			expect(r.hasCycle).toBe(b !== null);
			if (!b) continue;
			expect([r.num, r.den]).toEqual(b);
			// the recovered cycle is closed and has the optimal mean
			let sum = 0;
			for (let j = 0; j < r.cycle.length; j += 1) {
				const u = r.cycle[j];
				const v = r.cycle[(j + 1) % r.cycle.length];
				sum += Math.min(...g.edges.filter((e) => e.u === u && e.v === v).map((e) => e.w));
			}
			expect(sum * r.den).toBe(r.num * r.cycle.length);
		}
	});
});

describe('engine contract of the Karp definition', () => {
	it('messages, lines, step counts', () => {
		expect(Object.keys(karpDef.messages.vi).sort()).toEqual(Object.keys(karpDef.messages.en).sort());
		for (const [k, v] of Object.entries(karpLines)) expect(v, k).toBeGreaterThan(0);
		const rand = seeded(5);
		for (let t = 0; t < 40; t += 1) {
			const g = t === 0 ? karpDef.example : karpDef.random!(rand);
			const steps = collect(karpDef.run(g, {}));
			expect(steps.length).toBeGreaterThanOrEqual(5);
			expect(steps.length).toBeLessThanOrEqual(80);
			for (const s of steps) {
				expect(karpDef.messages.en[s.msg as keyof typeof karpDef.messages.en], s.msg).toBeTruthy();
				expect(s.line ?? 1).toBeGreaterThan(0);
			}
		}
		// no cycle: a DAG ends with "none"
		const dag = collect(karpDef.run(graph('1-2:3 2-3:-4 1-3:1'), {}));
		expect(dag[dag.length - 1].msg).toBe('none');
	});
});
