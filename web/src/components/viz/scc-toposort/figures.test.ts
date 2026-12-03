import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import * as F from './figures';
import { kosarajuLines, messages as kosarajuMessages, randomCyclic } from './kosaraju';
import { dpLines, dpMessages } from './dagdp';

const withEdges = (g: GraphInput, add: [number, number][] = [], drop: [number, number][] = []): GraphInput => ({
	...g,
	edges: [...g.edges.filter((e) => !drop.some(([a, b]) => e.u === a - 1 && e.v === b - 1)), ...add.map(([a, b]) => ({ u: a - 1, v: b - 1, w: 1 }))],
});

/** brute force: mutual reachability classes */
function brute(g: GraphInput) {
	const r = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j) => i === j));
	for (const e of g.edges) r[e.u][e.v] = true;
	for (let k = 0; k < g.n; k += 1) for (let i = 0; i < g.n; i += 1) for (let j = 0; j < g.n; j += 1) if (r[i][k] && r[k][j]) r[i][j] = true;
	return r;
}

describe('scc-toposort figures', () => {
	it('code panels find every line', () => {
		for (const [k, v] of Object.entries({ ...kosarajuLines, ...dpLines })) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: Kosaraju numbers printed on the page', () => {
		const a = F.kosarajuAnswer();
		expect(a.order).toEqual([8, 7, 5, 4, 3, 6, 2, 1]);
		expect(a.count).toBe(4);
		expect(a.comp.slice(1)).toEqual([1, 1, 1, 3, 3, 2, 4, 4]);
		const f = F.kosarajuFrames();
		expect(f.count).toBe(30);
		expect([f.starts2, f.assigns, f.blocked]).toEqual([4, 4, 4]);
		const st = F.kosarajuRun();
		expect(st[f.firstFinish].args).toMatchObject({ u: 8, k: 1 });
		expect(st[f.pass1Done].args).toMatchObject({ u: 1, k: 8 });
		expect(st[f.firstComp + 1].args).toMatchObject({ s: 6, c: 2 });
		expect(st[f.firstBlocked].args).toMatchObject({ u: 6, v: 2, d: 1 });
		const blocked = st.filter((s) => s.msg === 'blocked').map((s) => `${s.args!.v}->${s.args!.u}`);
		expect(blocked).toEqual(['2->6', '3->4', '5->7', '6->7']);
		expect(missingMessages(st, kosarajuMessages)).toEqual([]);
		expect(missingMessages(collect(F.dagDpDef.run(F.CONDENSED, {}), 100), dpMessages)).toEqual([]);
	});

	it('condensation, Kahn and DP of the worked example', () => {
		expect(F.CONDENSED.edges.map((e) => `${e.u + 1}->${e.v + 1}`)).toEqual(['1->2', '1->3', '3->4', '2->4']);
		expect(F.componentCoins()).toEqual([6, 9, 5, 5]);
		const k = F.kahnCondensedRun();
		expect(k.length).toBe(11);
		expect(k.at(-1)!.msg).toBe('done');
		expect(F.kahnLabels(F.CONDENSED)).toEqual([1, 2, 3, 4]);
		const dp = F.dagDpAnswer();
		expect(dp.best).toEqual([20, 14, 10, 5]);
		expect(dp.answer).toBe(20);
		expect(dp.pathLabels).toEqual([1, 2, 4]);
		// the {4, 5} route: components 1 -> 3 -> 4 gives 6 + 5 + 5
		expect(6 + 5 + 5).toBe(16);
	});

	it('Kahn: cycle figure and guided-exercise answers', () => {
		expect(F.kahnLabels(F.CYCLE_EXAMPLE)).toEqual([1]);
		const ex = F.kahnPageDef.example;
		expect(F.kahnLabels(ex)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		const st = collect(F.kahnPageDef.run(ex, {}), 2000);
		expect(st[1].args).toMatchObject({ list: '1, 2' });
		expect(F.kahnLabels(withEdges(ex, [[8, 1]]))).toEqual([2, 4, 6]);
	});

	it('guided exercise: changed examples', () => {
		expect(F.kosarajuAnswer(withEdges(F.EXAMPLE, [], [[3, 1]])).count).toBe(6);
		expect(F.kosarajuAnswer(withEdges(F.EXAMPLE, [[8, 1]])).count).toBe(1);
	});

	it('counterexample: pass 2 on the original graph merges everything', () => {
		expect(F.noReverseComps().slice(1)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
		const m = F.noReverseMatrix('en');
		expect(Object.keys(m.marks).length).toBe(5);
	});

	it('Kosaraju vs brute force, ids topological, on random cyclic graphs', () => {
		const rand = seeded(1683);
		for (let t = 0; t < 200; t += 1) {
			const g = randomCyclic(rand);
			const { comp, count } = F.kosarajuAnswer(g);
			const r = brute(g);
			for (let u = 0; u < g.n; u += 1) for (let v = 0; v < g.n; v += 1) expect(comp[u + 1] === comp[v + 1]).toBe(r[u][v] && r[v][u]);
			for (const e of g.edges) expect(comp[e.u + 1]).toBeLessThanOrEqual(comp[e.v + 1]);
			expect(Math.max(...comp)).toBe(count);
			const steps = F.kosarajuRun(g).length;
			expect(steps).toBeLessThanOrEqual(80);
		}
	});

	it('How Far It Scales numbers', () => {
		const mem = F.memoryBytes(100000, 200000);
		expect((mem.kosaraju / 1e6).toFixed(1)).toBe('8.1');
		expect((mem.kahn / 1e6).toFixed(1)).toBe('4.4');
		expect((mem.coin / 1e6).toFixed(1)).toBe('14.9');
		for (const [n, brute3, lin] of [
			[1e3, 3e6, 1.9e4],
			[1e4, 3e8, 1.9e5],
			[1e5, 3e10, 1.9e6],
			[1e6, 3e12, 1.9e7],
		]) {
			const m = 2 * n;
			expect(n * (n + m)).toBeCloseTo(brute3, -1);
			expect(5 * n + 7 * m).toBeCloseTo(lin, -1);
		}
		expect(20 * 2 ** 20).toBeGreaterThan(2e7);
		expect(1e5 * (1e5 + 2e5)).toBe(3e10);
		expect(1e5 * 1e9).toBe(1e14);
	});
});
