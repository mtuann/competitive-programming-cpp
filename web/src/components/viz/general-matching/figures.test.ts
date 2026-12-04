import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { blossomDef, blossomExample, blossomLines, blossomMessages, blossomRun, cexGraph, type BlossomResult } from './blossom';
import { blossomFrames, cexResult, exampleResult, exampleSteps, naiveResult } from './figures';
import type { GraphInput } from '../engines/graph-algo/types';

const res = (g: GraphInput, naive = false) => collect(blossomRun(g, naive)).at(-1)!.state.result as unknown as BlossomResult;

function brute(g: GraphInput): number {
	const n = g.n;
	const nb = Array(n).fill(0);
	for (const e of g.edges) if (e.u !== e.v) (nb[e.u] |= 1 << e.v), (nb[e.v] |= 1 << e.u);
	const dp = Array(1 << n).fill(0);
	for (let mask = 1; mask < 1 << n; mask += 1) {
		let v = 0;
		while (!((mask >> v) & 1)) v += 1;
		const rest = mask & (mask - 1);
		dp[mask] = dp[rest];
		for (let w = 0; w < n; w += 1) if ((rest >> w) & 1 && (nb[v] >> w) & 1) dp[mask] = Math.max(dp[mask], 1 + dp[rest & ~(1 << w)]);
	}
	return dp[(1 << n) - 1];
}

describe('general matching: blossom model', () => {
	it('finds the code lines', () => {
		for (const [k, v] of Object.entries(blossomLines)) expect(v, k).toBeGreaterThan(0);
	});
	it('runs the worked example as the page describes it', () => {
		const st = exampleSteps();
		const f = blossomFrames();
		expect(f.total).toBe(13);
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
		expect(missingMessages(st, blossomMessages)).toEqual([]);
		expect(Object.keys(blossomMessages.en).sort()).toEqual(Object.keys(blossomMessages.vi).sort());
		const r = exampleResult();
		expect(r.size).toBe(4);
		expect(r.blossoms).toBe(1);
		expect(r.match).toEqual([0, 6, 7, 8, 5, 4, 1, 2, 3]);
		expect(r.paths).toEqual(['2 – 1', '4 – 3', '6 – 5', '8 – 3 – 4 – 5 – 6 – 1 – 2 – 7']);
		expect(st[f.root7].args).toEqual({ r: 7 });
		expect(st[f.grow1].args).toEqual({ v: 7, u: 2, w: 1 });
		expect(st[f.grow1 + 1].args).toEqual({ v: 1, u: 3, w: 4 });
		expect(st[f.grow3].args).toEqual({ v: 1, u: 6, w: 5 });
		expect(st[f.blossom].args).toMatchObject({ v: 4, u: 5, b: 1, cycle: '4 – 3 – 1 – 6 – 5 – 4', added: '3, 6' });
		expect(st[f.augment].args).toMatchObject({ v: 3, u: 8, k: 4 });
		expect(st[f.blossom - 1].msg).toBe('grow');
		expect(st[f.augment - 1].msg).toBe('blossom');
		expect(brute(blossomExample)).toBe(4);
	});
	it('the counterexample: no shrinking gives 2, blossoms give 3', () => {
		expect(naiveResult().size).toBe(2);
		expect(cexResult().size).toBe(3);
		expect(brute(cexGraph)).toBe(3);
		expect(cexResult().match).toEqual([0, 2, 1, 6, 5, 4, 3]);
		const naive = collect(blossomRun(cexGraph, true));
		expect(naive.some((s) => s.msg === 'naiveSkip')).toBe(true);
		expect(missingMessages(naive, blossomMessages)).toEqual([]);
	});
	it('matches a brute force on random graphs', () => {
		const rnd = seeded(79);
		for (let it = 0; it < 400; it += 1) {
			const n = 1 + Math.floor(rnd() * 9);
			const edges = [];
			for (let u = 0; u < n; u += 1) for (let v = u + 1; v < n; v += 1) if (rnd() < 0.4) edges.push(rnd() < 0.5 ? { u, v, w: 1 } : { u: v, v: u, w: 1 });
			const g: GraphInput = { n, directed: false, weighted: false, edges };
			const r = res(g);
			expect(r.size).toBe(brute(g));
			for (let v = 1; v <= n; v += 1) if (r.match[v]) expect(r.match[r.match[v]]).toBe(v);
			expect(missingMessages(collect(blossomRun(g)), blossomMessages)).toEqual([]);
		}
	});
	it('guided exercise answers', () => {
		const g = (s: string): GraphInput => ({ n: Math.max(...s.split(/[ -]/).map(Number)), directed: false, weighted: false, edges: s.split(' ').map((p) => p.split('-').map(Number)).map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) });
		const ev = (s: string) => collect(blossomRun(g(s))).filter((x) => x.msg !== 'root');
		const e3 = ev('5-4 3-6 3-4 5-6 3-1 5-2 2-3 1-2');
		expect(e3.find((x) => x.msg === 'blossom')!.args).toMatchObject({ v: 2, u: 1, b: 4 });
		expect(res(g('5-4 3-6 3-4 5-6 3-1 5-2 2-3 1-2')).paths.at(-1)).toBe('6 – 3 – 1 – 2 – 5 – 4');
		const e4 = ev('1-2 2-3 3-1 3-4');
		expect(e4.find((x) => x.msg === 'blossom')!.args).toMatchObject({ v: 3, u: 1, b: 3 });
		expect(res(g('1-2 2-3 3-1 3-4'))).toMatchObject({ size: 2, paths: ['2 – 1', '4 – 3'] });
		const e5 = ev('1-2 2-3 3-4 4-5 5-1');
		expect(e5.find((x) => x.msg === 'blossom')!.args).toMatchObject({ v: 3, u: 2, b: 5 });
		expect(e5.at(-2)!.msg).toBe('fail');
		expect(res(g('1-2 2-3 3-4 4-5 5-1')).size).toBe(2);
	});
	it('definition is consistent', () => {
		expect(blossomDef.base).toBe(1);
		expect(blossomDef.positions?.length).toBe(8);
	});
});
