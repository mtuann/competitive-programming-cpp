import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import type { GraphInput } from '../engines/graph-algo/types';
import {
	mcfDef,
	mcfExample,
	mcfFrames,
	mcfLines,
	mcfMessages,
	mcfSteps,
	residualAfterRound1,
	residualFigureDef,
	residualMessages,
	wrongFrames,
	wrongMessages,
	type McfResult,
} from './mcf';

const run = (g: GraphInput = mcfExample) => collect(mcfSteps(g), 5000);
const last = (g: GraphInput = mcfExample) => {
	const st = run(g);
	return st[st.length - 1].state.result as unknown as McfResult;
};

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

/** Brute force: every 0/1 flow on the edges (capacity 1); max flow value first, then min cost. */
function brute(g: GraphInput): { flow: number; cost: number } {
	const m = g.edges.length;
	let best = { flow: 0, cost: 0 };
	for (let mask = 0; mask < 1 << m; mask += 1) {
		const bal = Array(g.n).fill(0);
		let cost = 0;
		g.edges.forEach((e, i) => {
			if ((mask >> i) & 1) {
				bal[e.u] -= 1;
				bal[e.v] += 1;
				cost += e.w;
			}
		});
		let ok = true;
		for (let v = 1; v < g.n - 1; v += 1) if (bal[v] !== 0) ok = false;
		if (!ok) continue;
		const flow = bal[g.n - 1];
		if (flow < 0) continue;
		if (flow > best.flow || (flow === best.flow && cost < best.cost)) best = { flow, cost };
	}
	return best;
}

describe('min-cost flow (successive shortest paths) on the graph-algo engine', () => {
	it('code lines exist and messages match', () => {
		for (const v of Object.values(mcfLines)) expect(v).toBeGreaterThan(0);
		expect(Object.keys(mcfMessages.vi).sort()).toEqual(Object.keys(mcfMessages.en).sort());
		expect(Object.keys(wrongMessages.vi).sort()).toEqual(Object.keys(wrongMessages.en).sort());
		expect(Object.keys(residualMessages.vi).sort()).toEqual(Object.keys(residualMessages.en).sort());
		for (const s of run()) expect(mcfMessages.en).toHaveProperty(s.msg);
	});

	it('worked example: the numbers the page prints', () => {
		const r = last();
		expect(r.flow).toBe(2);
		expect(r.cost).toBe(8);
		expect(r).toMatchObject(brute(mcfExample));
		expect(r.paths).toEqual(['1→2→3→4 +1 $3', '1→3→2→4 +1 $5']);
		// round 1: d = 0, 1, 2, 3; round 2 (reduced costs): d = 0, 1, 1, 2, real cost of the path = 2 - 0 + 3 = 5
		expect(r.dists[0]).toEqual([0, 1, 2, 3]);
		expect(r.potentials[0]).toEqual([0, 1, 2, 3]);
		expect(r.dists[1]).toEqual([0, 1, 1, 2]);
		expect(r.potentials[1]).toEqual([0, 2, 3, 5]);
		// round 3: t unreachable
		expect(r.dists[2][3]).toBe(Infinity);
		// 1→2, 1→3, 2→3 (cancelled), 2→4, 3→4
		expect(r.flows).toEqual([1, 1, 0, 1, 1]);
		const f = mcfFrames();
		expect(f.start).toBe(0);
		expect(f.dij1).toBeLessThan(f.push1);
		expect(f.push1).toBeLessThan(f.dij2);
		expect(f.dij2).toBeLessThan(f.push2);
		expect(f.push2).toBeLessThan(f.done);
		expect(run().length).toBe(6);
	});

	it('counterexample: reverse arcs with +cost report 10 on the same flow', () => {
		const w = wrongFrames();
		expect(w.cost).toBe(10);
		expect(w.flows).toEqual([1, 1, 0, 1, 1]);
		expect(w.push2).toBeGreaterThan(0);
	});

	it('overview figure: residual arcs after round 1', () => {
		const { input } = residualAfterRound1();
		const st = collect(residualFigureDef.run(input, {}), 10);
		expect(st[0].state.result?.edges).toEqual(['1->3:3', '2->4:3', '2->1:-1', '3->2:-1', '4->3:-1']);
		// the path 1→3→2→4 costs 5 = the second path of the worked example
		expect(3 - 1 + 3).toBe(5);
	});

	it('random networks: equals a brute force over all 0/1 flows', () => {
		const rand = seeded(7);
		for (let k = 0; k < 300; k += 1) {
			const g = mcfDef.random!(rand);
			const r = last(g);
			expect(r, JSON.stringify(g)).toMatchObject(brute(g));
		}
	});
});
