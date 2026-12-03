import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import { eulerExample, eulerFrames, eulerMemory, factorial, eulerRoute, eulerRun, hierholzerDef, path3, twoTriangles } from './figures';
import { hierholzerLines, hierholzerMessages } from './hierholzer';

/** Exhaustive search: is there a closed walk from s using every edge once? */
function brute(g: GraphInput, s: number): boolean {
	const used = Array(g.edges.length).fill(false);
	const go = (v: number, left: number): boolean => {
		if (left === 0) return v === s;
		for (const [i, e] of g.edges.entries()) {
			if (used[i] || (e.u !== v && e.v !== v)) continue;
			used[i] = true;
			if (go(e.u === v ? e.v : e.u, left - 1)) return true;
			used[i] = false;
		}
		return false;
	};
	return go(s, g.edges.length);
}

function validCycle(g: GraphInput, route: number[], s: number) {
	expect(route.length).toBe(g.edges.length + 1);
	expect(route[0]).toBe(s + 1);
	expect(route.at(-1)).toBe(s + 1);
	const used = Array(g.edges.length).fill(false);
	for (let i = 0; i + 1 < route.length; i += 1) {
		const a = route[i] - 1, b = route[i + 1] - 1;
		const k = g.edges.findIndex((e, j) => !used[j] && ((e.u === a && e.v === b) || (e.u === b && e.v === a)));
		expect(k).toBeGreaterThanOrEqual(0);
		used[k] = true;
	}
}

describe('eulerian-path-cycle hierholzer', () => {
	it('worked example numbers printed on the page', () => {
		expect(eulerRoute()).toEqual([1, 2, 3, 5, 4, 2, 5, 6, 3, 1]);
		const f = eulerFrames();
		expect(f.count).toBe(21);
		expect(f.loopClosed).toBe(4);
		expect(f.detour).toBe(5);
		expect(f.detourBack).toBe(10);
		const st = eulerRun();
		expect(st[f.loopClosed].args).toEqual({ v: 1, left: 6 });
		expect(st[f.loopClosed].state.panels[0]).toMatchObject({ items: [1, 2, 3] });
		expect(st[f.detour].args).toEqual({ v: 3, to: 5, k: 0 });
		expect(st[f.detourBack].state.panels[0]).toMatchObject({ items: [1, 2, 3, 5, 4, 2, 5, 6, 3] });
		expect(st[f.last].state.panels[1]).toMatchObject({ values: [1, 3, 6, 5, 2, 4, 5, 3, 2, 1] });
		expect(st[f.last].args).toEqual({ k: 10, route: '1 2 3 5 4 2 5 6 3 1' });
		expect(st.filter((s) => s.msg === 'popEarly').length).toBe(1);
		expect(f.firstPops).toBe(11);
		expect(st[f.firstPops].state.panels[1]).toMatchObject({ values: [1, 3] });
	});
	it('counterexamples and exercise checks', () => {
		const t = eulerRun(twoTriangles);
		expect(t.at(-1)!.msg).toBe('fail');
		expect(t.at(-1)!.args).toEqual({ k: 4, want: 7, s: 1 });
		const p = eulerRun(path3);
		expect(p.length).toBe(1);
		expect(p[0].args).toEqual({ v: 1, d: 1 });
		// start at 5 on the example
		expect(eulerRoute(eulerExample, 5)).toEqual([5, 4, 2, 1, 3, 2, 5, 3, 6, 5]);
		// the example without edge 6-3 has odd degrees at 6 and 3
		const cut = { ...eulerExample, edges: eulerExample.edges.slice(0, 8) };
		expect(eulerRun(cut)[0].args).toEqual({ v: 3, d: 3 });
	});
	it('matches exhaustive search on random graphs', () => {
		const rand = seeded(11);
		for (let k = 0; k < 300; k += 1) {
			const g = hierholzerDef.random!(rand);
			if (k % 3 === 0) g.edges.push({ u: 0, v: 1 + Math.floor(rand() * (g.n - 1)), w: 1 }); // sometimes odd
			const s = Math.floor(rand() * g.n);
			const route = eulerRoute(g, s + 1);
			expect(route.length > 0).toBe(brute(g, s));
			if (route.length) validCycle(g, route, s);
		}
	});
	it('How Far It Scales numbers', () => {
		const mem = eulerMemory(1e5, 2e5);
		expect(mem.adj).toBe(5_600_024);
		expect(Math.round(mem.arrays / 1e5) / 10).toBe(1);
		expect(Math.round(mem.stacks / 1e5) / 10).toBe(1.6);
		expect(Math.round(mem.total / 1e5) / 10).toBe(8.2);
		expect(Math.round(eulerMemory(1e6, 2e6).total / 1e6)).toBe(82);
		expect(factorial(10)).toBe(3_628_800);
		expect(factorial(20)).toBeGreaterThan(2.4e18);
	});
	it('code lines, messages, step bounds', () => {
		for (const [k, line] of Object.entries(hierholzerLines)) expect(line, k).toBeGreaterThan(0);
		expect(missingMessages(eulerRun(), hierholzerMessages)).toEqual([]);
		expect(missingMessages(eulerRun(twoTriangles), hierholzerMessages)).toEqual([]);
		expect(hierholzerDef.base).toBe(1);
	});
});
