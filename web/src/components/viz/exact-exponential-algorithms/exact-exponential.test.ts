import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { formatGraph, parseGraph } from '../engines/graph-algo/parse';
import type { GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { CN_EXAMPLE, TRI_ISO, bruteColoring, ckRow, cnLines, cnDef, independentCounts, modDef } from './chromatic';
import { BK_EXAMPLE, bkDef, bkLines, bkResult } from './bk';
import { branchTree, branchingNumber, leaves, numbers, workedFrames, cnSteps, bkSteps, largestN, hamPathsPIE, perfectMatchingsPIE } from './figures';

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u, v, w: 1 })) });
function randomGraph(rnd: () => number, n: number, p: number): GraphInput {
	const e: [number, number][] = [];
	for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rnd() < p) e.push([u, v]);
	return und(n, e);
}
const isClique = (g: GraphInput, s: number) => {
	for (let u = 0; u < g.n; u++)
		for (let v = u + 1; v < g.n; v++)
			if ((s >> u) & 1 && (s >> v) & 1 && !g.edges.some((e) => (e.u === u && e.v === v) || (e.u === v && e.v === u))) return false;
	return true;
};
const setText = (s: number, n: number) => {
	const xs = [...Array(n).keys()].filter((v) => (s >> v) & 1);
	return xs.length ? `{${xs.join(',')}}` : '∅';
};

describe('definitions', () => {
	for (const def of [cnDef, modDef, bkDef] as GraphAlgoDef[]) {
		it(`${def.key}: EN and VI keys match, every emitted message exists, the example round-trips`, () => {
			expect(Object.keys(def.messages.en).sort()).toEqual(Object.keys(def.messages.vi).sort());
			for (const s of collect(def.run(def.example, {}))) expect(def.messages.en[s.msg], s.msg).toBeTruthy();
			const r = parseGraph(formatGraph(def.example), { directed: def.directed, weighted: def.weighted });
			expect(r.ok).toBe(true);
		});
	}
	it('code lines exist', () => {
		for (const [k, v] of Object.entries({ ...cnLines, ...bkLines })) expect(v, k).toBeGreaterThan(0);
	});
	it('step counts of the examples are within 8..80', () => {
		const f = workedFrames();
		expect(f.cnCount).toBe(22);
		expect(f.bkCount).toBe(19);
	});
});

describe('chromatic number by inclusion-exclusion', () => {
	it('the worked example (Library Checker example_00)', () => {
		const cnt = independentCounts(CN_EXAMPLE);
		expect(cnt[31]).toBe(9);
		expect(cnt[0b11110]).toBe(7); // i(V - 0)
		expect(cnt[0b01000]).toBe(2); // i(V - N[0]) = i({3})
		const r1 = ckRow(CN_EXAMPLE, 1);
		const r2 = ckRow(CN_EXAMPLE, 2);
		const r3 = ckRow(CN_EXAMPLE, 3);
		expect(r1.terms.map(String)).toEqual(['-1', '10', '-33', '49', '-34', '9']);
		expect([r1.ck, r2.ck, r3.ck]).toEqual([0n, 0n, 18n]);
		expect(r3.terms.map(String)).toEqual(['-1', '40', '-381', '1219', '-1588', '729']);
		const s = cnSteps();
		expect(s[s.length - 1].state.result).toEqual({ chi: 3, ck: ['0', '0', '18'], iv: 9 });
		expect(bruteColoring(CN_EXAMPLE)).toEqual([0, 1, 1, 0, 2]);
		const f = workedFrames();
		expect([f.cnStart, f.cnZero1, f.cnZero2, f.cnFound].every((i) => i >= 0)).toBe(true);
		expect(f.cnTerm3).toBeGreaterThan(f.cnZero2);
	});
	it('c_k counts the k-tuples of independent sets covering V, and c_chi is a multiple of chi!', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 150; t++) {
			const n = 1 + Math.floor(rnd() * 5);
			const g = randomGraph(rnd, n, rnd());
			const ind: number[] = [];
			for (let s = 0; s < 1 << n; s++) if (g.edges.every((e) => !((s >> e.u) & 1 && (s >> e.v) & 1))) ind.push(s);
			const chi = Math.max(...bruteColoring(g)) + 1;
			for (let k = 1; k <= 3; k++) {
				let tuples = 0;
				const total = ind.length ** k;
				for (let code = 0; code < total; code++) {
					let u = 0;
					for (let c = code, i = 0; i < k; i++, c = Math.floor(c / ind.length)) u |= ind[c % ind.length];
					if (u === (1 << n) - 1) tuples++;
				}
				const { ck } = ckRow(g, k);
				expect(ck).toBe(BigInt(tuples));
				expect(ck > 0n).toBe(k >= chi);
				if (k === chi) {
					let f = 1n;
					for (let i = 2n; i <= BigInt(chi); i++) f *= i;
					expect(ck % f).toBe(0n);
				}
			}
		}
	});
	it('the visualizer agrees with brute force on random graphs', () => {
		const rnd = seeded(3);
		for (let t = 0; t < 60; t++) {
			const g = randomGraph(rnd, 1 + Math.floor(rnd() * 7), rnd());
			const steps = collect(cnDef.run(g, {}), 2000);
			const res = steps[steps.length - 1].state.result as { chi: number };
			const col = bruteColoring(g);
			expect(res.chi).toBe(Math.max(...col) + 1);
			for (const e of g.edges) expect(col[e.u]).not.toBe(col[e.v]);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
	});
	it('the modulus counterexample: c_3 = 42, 0 modulo 3', () => {
		const s = collect(modDef.run(TRI_ISO, {}));
		expect(s[0].state.result).toEqual({ ck: ['0', '0', '42', '900'], mod3: ['0', '0', '0', '0'] });
		expect(ckRow(TRI_ISO, 3).ck % 6n).toBe(0n);
		expect(ckRow(TRI_ISO, 3).ck % 7n).toBe(0n);
	});
});

describe('Bron-Kerbosch', () => {
	it('the worked example: 4 maximal cliques, one dead end, 10 calls', () => {
		const r = bkResult(BK_EXAMPLE);
		expect(r.cliques).toEqual(['{0,1,2}', '{0,3,4}', '{1,5}', '{3,5}']);
		expect([r.calls, r.dead]).toEqual([10, 1]);
		const s = bkSteps();
		expect(s[0].args).toMatchObject({ u: 0, c: 4, cand: '{0,5}' });
		const f = workedFrames();
		expect(f.bkFirst).toBeGreaterThan(f.bkRoot);
		expect(f.bkDead).toBeGreaterThan(f.bkFirst);
	});
	it('reports exactly the maximal cliques on random graphs', () => {
		const rnd = seeded(5);
		for (let t = 0; t < 200; t++) {
			const n = 1 + Math.floor(rnd() * 8);
			const g = randomGraph(rnd, n, rnd());
			const want: string[] = [];
			for (let s = 1; s < 1 << n; s++) {
				if (!isClique(g, s)) continue;
				let maximal = true;
				for (let v = 0; v < n; v++) if (!((s >> v) & 1) && isClique(g, s | (1 << v))) maximal = false;
				if (maximal) want.push(setText(s, n));
			}
			expect([...bkResult(g).cliques].sort()).toEqual(want.sort());
		}
	});
});

describe('numbers', () => {
	it('branching numbers and bounds', () => {
		const x = numbers();
		expect(x.tau14).toBeCloseTo(1.3803, 4);
		expect(x.tau13).toBeCloseTo(1.4656, 4);
		expect(x.tau12).toBeCloseTo(1.618, 3);
		expect(x.tau11).toBeCloseTo(2, 6);
		expect(x.tau15).toBeCloseTo(1.3247, 4);
		expect(x.pow3n20).toBe(3486784401);
		expect(x.cn20).toBe(20971520);
		expect(x.mem20).toBe(16777216);
		expect(Math.round(x.mis40 / 1000)).toBe(397);
		expect(x.mm30).toBe(59049);
		expect(x.mm15).toBe(243);
		expect(x.mm128).toBeCloseTo(2.188e20, -17);
		expect(branchingNumber([1, 4]) ** 4).toBeCloseTo(branchingNumber([1, 4]) ** 3 + 1, 9);
		expect(leaves(12)).toBe(leaves(11) + leaves(8));
	});
	it('the branching-tree figure: 15 nodes, edge labels −1 and −4 only', () => {
		const t = branchTree('en').tree.nodes;
		expect(t.length).toBe(15);
		expect(new Set(t.filter((n) => n.edgeLabel).map((n) => n.edgeLabel))).toEqual(new Set(['−1', '−4']));
		expect(t.filter((n) => n.mark === 'muted').map((n) => n.label)).toEqual(['n−3', 'n−6', 'n−6', 'n−9', 'n−6', 'n−9', 'n−9', 'n−12']);
		expect(branchTree('vi').legend.length).toBe(3);
	});
});

describe('numbers printed in the guided exercise, Check Yourself and Going Deeper', () => {
	const C5 = und(5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]);
	it('c_k of the exercise graphs', () => {
		expect(ckRow(C5, 2).ck).toBe(0n);
		expect(ckRow(C5, 3).ck).toBe(60n);
		expect(ckRow(und(4, [[0, 1], [1, 2], [2, 3]]), 1).ck).toBe(0n);
		expect(ckRow(und(4, [[0, 1], [1, 2], [2, 3]]), 2).ck).toBe(2n);
		expect(ckRow(und(3, [[0, 1], [1, 2], [0, 2]]), 3).ck).toBe(6n);
		// nonempty sets and distinct sets give the same count at k = chi
		const cnt = independentCounts(C5);
		let nonempty = 0n;
		let distinct = 0n;
		for (let S = 0; S < 32; S++) {
			const i = BigInt(cnt[S]);
			let sz = 0;
			for (let x = S; x; x &= x - 1) sz++;
			const sg = (5 - sz) % 2 ? -1n : 1n;
			nonempty += sg * (i - 1n) ** 3n;
			distinct += sg * i * (i - 1n) * (i - 2n);
		}
		expect([nonempty, distinct]).toEqual([60n, 60n]);
	});
	it('the buggy recurrence of Check Yourself 2 answers 1 on a single edge', () => {
		const adj = [2, 1];
		const cnt = [1, 0, 0, 0];
		for (let S = 1; S < 4; S++) {
			const v = S & 1 ? 0 : 1;
			cnt[S] = cnt[S & (S - 1)] + cnt[S & ~adj[v]];
		}
		expect(cnt).toEqual([1, 1, 1, 2]);
		expect(cnt[3] - cnt[1] - cnt[2] + cnt[0]).toBe(1);
	});
	it('Bron-Kerbosch on the 5-cycle: five edges, no dead end, root branches on {0,2,3}', () => {
		const r = bkResult(C5);
		expect(r.cliques.length).toBe(5);
		expect(r.dead).toBe(0);
		expect(collect(bkDef.run(C5, {}))[0].args).toMatchObject({ u: 0, cand: '{0,2,3}' });
	});
	it('bases, limits and bounds', () => {
		expect(branchingNumber([1, 3, 3])).toBeCloseTo(1.6956, 4);
		expect([3, 2, 1.4656, 3 ** (1 / 3), Math.SQRT2, 1.3803, 1.2201].map(largestN)).toEqual([16, 26, 48, 50, 53, 57, 92]);
		expect(4 * 3 ** 12).toBe(2125764);
		expect(2 ** 20 * 20 * 8).toBe(160 * 2 ** 20);
		expect(3 ** 3).toBe(27);
	});
	it('Hamiltonian paths and perfect matchings by inclusion-exclusion match brute force', () => {
		const rnd = seeded(9);
		const perms = (n: number): number[][] => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
		for (let t = 0; t < 80; t++) {
			const n = 1 + Math.floor(rnd() * 6);
			const e: [number, number][] = [];
			for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rnd() < 0.5) e.push([u, v]);
			const has = (a: number, b: number) => e.some(([u, v]) => (u === a && v === b) || (u === b && v === a));
			const hp = perms(n).filter((p) => p.every((x, i) => i === 0 || has(p[i - 1], x))).length;
			expect(hamPathsPIE(n, e)).toBe(hp);
			if (n % 2 === 0) {
				let pm = 0;
				const k = n / 2;
				const rec = (start: number, chosen: [number, number][]) => {
					if (chosen.length === k) {
						if (new Set(chosen.flat()).size === n) pm++;
						return;
					}
					for (let i = start; i < e.length; i++) rec(i + 1, [...chosen, e[i]]);
				};
				rec(0, []);
				expect(perfectMatchingsPIE(n, e)).toBe(pm);
			}
		}
	});
});
