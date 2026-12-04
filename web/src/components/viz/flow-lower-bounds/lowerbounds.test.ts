import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { lbDemo, lbExample, lbFrames, lbInfeasible, lbLines, lbSteps, type LbInput, type LbResult } from './lowerbounds';

const result = (inp: LbInput) => {
	const st = collect(lbSteps(inp), 1000);
	return st[st.length - 1].state.state.result as unknown as LbResult;
};

/** brute force: does some integral l <= f <= c balance every vertex? */
function brute(inp: LbInput): boolean {
	const f = inp.edges.map((e) => e.l);
	const rec = (k: number): boolean => {
		if (k === inp.edges.length) {
			const net = Array(inp.n + 1).fill(0);
			inp.edges.forEach((e, i) => ((net[e.u] += f[i]), (net[e.v] -= f[i])));
			return net.every((x) => x === 0);
		}
		for (f[k] = inp.edges[k].l; f[k] <= inp.edges[k].c; f[k] += 1) if (rec(k + 1)) return true;
		return false;
	};
	return rec(0);
}

describe('flow with lower bounds demo', () => {
	it('contract and code lines', () => {
		checkDemoContract(expect, lbDemo, { minSteps: 8, maxSteps: 40 });
		for (const v of Object.values(lbLines)) expect(v).toBeGreaterThan(0);
	});

	it('worked example: the numbers the page prints', () => {
		const r = result(lbExample);
		expect(r.feasible).toBe(true);
		expect(r.bal.slice(1)).toEqual([-1, 1, 1, -1]);
		expect(r.need).toBe(2);
		expect(r.paths).toEqual(['SS→3→4→TT +1', 'SS→2→3→4→1→TT +1']);
		expect(r.flows).toEqual([1, 2, 3, 2, 1, 1]); // the sample output
		const f = lbFrames();
		expect(f.start).toBe(0);
		expect(f.lower1).toBe(1);
		expect(f.lowerLast).toBe(6);
		expect(f.aux).toBe(7);
		expect(f.push1).toBe(8);
		expect(f.push2).toBe(9);
		expect(f.recover).toBe(10);
		const st = collect(lbSteps(lbExample), 100);
		expect(st.length).toBe(11);
		// balances after the first pre-sent edge 1->2
		expect((st[f.lower1].state.state.panels[0] as { values: number[] }).values).toEqual([-1, 1, 0, 0]);
	});

	it('infeasible sample: A = {2, 3}, lower bounds in 3 > capacities out 2', () => {
		const r = result(lbInfeasible);
		expect(r.feasible).toBe(false);
		expect(r.flow).toBe(1);
		expect(r.need).toBe(2);
		expect(r.A).toEqual([2, 3]);
		expect(r.lin).toBe(3);
		expect(r.cout).toBe(2);
	});

	it('guided exercise answers', () => {
		const tri = result({ n: 3, edges: [{ u: 1, v: 2, l: 1, c: 3 }, { u: 2, v: 3, l: 1, c: 3 }, { u: 3, v: 1, l: 1, c: 3 }] });
		expect(tri.need).toBe(0);
		expect(tri.flows).toEqual([1, 1, 1]);
		const one = result({ n: 3, edges: [{ u: 1, v: 2, l: 2, c: 5 }, { u: 2, v: 3, l: 0, c: 2 }, { u: 3, v: 1, l: 0, c: 9 }] });
		expect(one.bal.slice(1)).toEqual([-2, 2, 0]);
		expect(one.paths).toEqual(['SS→2→3→1→TT +2']);
		expect(one.flows).toEqual([2, 2, 2]);
		const no = result({ n: 2, edges: [{ u: 1, v: 2, l: 1, c: 1 }] });
		expect(no.feasible).toBe(false);
		expect(no.A).toEqual([2]);
		expect([no.lin, no.cout]).toEqual([1, 0]);
		// Check Yourself 1
		const cy = result({ n: 3, edges: [{ u: 1, v: 2, l: 2, c: 4 }, { u: 2, v: 3, l: 0, c: 5 }, { u: 3, v: 1, l: 1, c: 3 }, { u: 2, v: 1, l: 0, c: 1 }] });
		expect(cy.bal.slice(1)).toEqual([-1, 2, -1]);
		expect(cy.flows).toEqual([2, 1, 1, 1]);
	});

	it('random networks: verdict = brute force; flows valid; Hoffman set violated', () => {
		const rnd = seeded(11);
		for (let it = 0; it < 400; it += 1) {
			const inp = it % 2 ? lbDemo.random(rnd) : randomSmall(rnd);
			const r = result(inp);
			expect(r.feasible).toBe(brute(inp));
			if (r.feasible) {
				const net = Array(inp.n + 1).fill(0);
				inp.edges.forEach((e, i) => {
					expect(r.flows[i]).toBeGreaterThanOrEqual(e.l);
					expect(r.flows[i]).toBeLessThanOrEqual(e.c);
					net[e.u] += r.flows[i];
					net[e.v] -= r.flows[i];
				});
				expect(net.every((x) => x === 0)).toBe(true);
			} else {
				expect(r.lin).toBeGreaterThan(r.cout);
				expect(r.need - r.flow).toBe(r.lin - r.cout); // need - cut = l(into A) - c(out of A)
			}
		}
	});
});

function randomSmall(rnd: () => number): LbInput {
	const n = 1 + Math.floor(rnd() * 4);
	const m = Math.floor(rnd() * 6);
	const edges = Array.from({ length: m }, () => {
		const l = Math.floor(rnd() * 3);
		return { u: 1 + Math.floor(rnd() * n), v: 1 + Math.floor(rnd() * n), l, c: l + Math.floor(rnd() * 3) };
	});
	return { n, edges };
}
