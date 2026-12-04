import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { collect, format } from '../kit/types';
import { COMPOSITES, EXAMPLE_EDGES, EXAMPLE_N, PRIMES, bruteTrees, extractCode, kirchhoff, messages, randomGraph, spanningTrees, type Edge } from './kirchhoff';
import { LGV, firstMeet, lgvFigures, overviewTrees, stepFigures, steps, swapTails } from './figures';

const template = readFileSync(new URL('../../../../../templates/math/matrix-tree.cpp', import.meta.url), 'utf8');

function mulberry(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

describe('matrix-tree model', () => {
	test('worked example: 8 spanning trees, the numbers the page prints', () => {
		expect(bruteTrees(EXAMPLE_N, EXAMPLE_EDGES)).toBe(8);
		expect(spanningTrees(EXAMPLE_N, EXAMPLE_EDGES)).toHaveLength(8);
		expect(overviewTrees('en')).toHaveLength(8);
		const S = steps();
		expect(S).toHaveLength(13);
		expect(S.at(-1)!.vars!.det).toBe(8);
		const del = S.find((s) => s.msg === 'delete')!;
		expect(del.state.a).toEqual([
			[2, 12, 0],
			[12, 3, 12],
			[0, 12, 2],
		]);
		const piv = S.filter((s) => s.msg === 'pivot').map((s) => s.args!.pivot);
		expect(piv).toEqual([2, 9, 12]);
		const el = S.filter((s) => s.msg === 'eliminate');
		expect(el.map((s) => s.args!.f)).toEqual([6, 10]);
		expect(el.map((s) => s.args!.now)).toEqual(['[0, 9, 12]', '[0, 0, 12]']);
		const E = steps(10);
		expect(E.filter((s) => s.msg === 'euclid')).toHaveLength(7);
		expect(E.at(-1)!.vars!.det).toBe(8);
		const f = stepFigures('en');
		expect(f.euclid1.caption).toContain('9 = 4 · 2 + 1');
		expect(f.result.caption).toContain('det = 8 (mod 13)');
	});

	test('every message key exists in both languages and every line is found in the template code', () => {
		for (const mod of [...PRIMES, ...COMPOSITES]) {
			const code = extractCode(template, PRIMES.includes(mod));
			for (const s of collect(kirchhoff(EXAMPLE_N, EXAMPLE_EDGES, mod, code))) {
				expect(messages.en[s.msg], s.msg).toBeTruthy();
				expect(messages.vi[s.msg], s.msg).toBeTruthy();
				expect(format(messages.vi[s.msg], { ...(s.vars ?? {}), ...(s.args ?? {}) })).not.toMatch(/\{\w+\}/);
				if (s.state.reduced) expect(s.line, s.msg).toBeGreaterThan(0);
			}
		}
	});

	test('determinant = number of spanning trees mod m, on random multigraphs, prime and composite moduli', () => {
		const rand = mulberry(6178);
		for (let it = 0; it < 600; it++) {
			const g = it % 3 === 0 ? { n: 1 + Math.floor(rand() * 6), edges: [] as Edge[] } : randomGraph(rand);
			if (it % 3 === 0) for (let k = 0; k < 8; k++) g.edges.push([1 + Math.floor(rand() * g.n), 1 + Math.floor(rand() * g.n)]);
			const mods = [...PRIMES, ...COMPOSITES];
			const mod = mods[Math.floor(rand() * mods.length)];
			const S = collect(kirchhoff(g.n, g.edges, mod, ''));
			const det = S.at(-1)!.vars!.det as number;
			const loopsFree = g.edges.filter(([u, v]) => u !== v);
			expect(det, JSON.stringify({ g, mod })).toBe(bruteTrees(g.n, loopsFree) % mod);
		}
	});
});

describe('LGV figures', () => {
	test('paths are monotone, the disjoint pair is disjoint, the swap keeps the cells and exchanges the ends', () => {
		const mono = (p: number[][]) => p.every((c, k) => k === 0 || c[0] + c[1] === p[k - 1][0] + p[k - 1][1] + 1);
		for (const p of [LGV.disjointP, LGV.disjointQ, LGV.meetP, LGV.meetQ]) expect(mono(p)).toBe(true);
		expect(firstMeet(LGV.disjointP, LGV.disjointQ)).toBe(-1);
		expect(LGV.meetP[firstMeet(LGV.meetP, LGV.meetQ)]).toEqual([2, 3]);
		const [p2, q2] = swapTails(LGV.meetP, LGV.meetQ);
		expect(p2[0]).toEqual(LGV.A1);
		expect(p2.at(-1)).toEqual(LGV.B2);
		expect(q2.at(-1)).toEqual(LGV.B1);
		expect([...p2, ...q2].map(String).sort()).toEqual([...LGV.meetP, ...LGV.meetQ].map(String).sort());
		// swapping again at the same first meeting point gives the original pair back (an involution)
		expect(swapTails(p2, q2)).toEqual([LGV.meetP, LGV.meetQ]);
		const f = lgvFigures('vi');
		expect(f.meet.nodes.filter((nd) => nd.mark === 'bad')).toHaveLength(1);
	});
});
