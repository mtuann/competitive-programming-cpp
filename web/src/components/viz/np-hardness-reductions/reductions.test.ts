import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { seeded } from '../kit/stepper/rng';
import { parseGraph, formatGraph, randomGraph } from '../engines/graph-algo/parse';
import type { GraphAlgoDef, GraphInput } from '../engines/graph-algo/types';
import { CHAIN_NAMES, FORMULA, MIS_EXAMPLE, PICK, bruteMis, chainDef, misDef, misLines, misSteps, satIsDef, satToGraph } from './reductions';

const msgs = (def: GraphAlgoDef, g: GraphInput) => collect(def.run(g, {})).map((s) => s.msg);

describe('definitions', () => {
	for (const def of [chainDef, satIsDef, misDef]) {
		it(`${def.key}: EN and VI keys match, every emitted message exists, the example round-trips`, () => {
			expect(Object.keys(def.messages.en).sort()).toEqual(Object.keys(def.messages.vi).sort());
			for (const m of msgs(def, def.example)) expect(def.messages.en[m], m).toBeTruthy();
			const r = parseGraph(formatGraph(def.example), { directed: def.directed, weighted: def.weighted });
			expect(r.ok).toBe(true);
		});
	}
	it('code lines of the MIS panel exist', () => {
		for (const [k, v] of Object.entries(misLines)) expect(v, k).toBeGreaterThan(0);
	});
});

describe('numbers printed on the page', () => {
	it('the chain', () => {
		expect(CHAIN_NAMES.length).toBe(10);
		expect(chainDef.example.edges.length).toBe(9);
	});
	it('3-SAT -> independent set gadget', () => {
		const g = satToGraph(FORMULA);
		expect([g.n, g.tri.length, g.conflict.length]).toEqual([9, 9, 6]);
		const ex = satIsDef.example;
		expect(bruteMis(ex)).toBe(3);
		// PICK is independent and picks one literal per clause
		for (const e of ex.edges) expect(PICK.includes(e.u) && PICK.includes(e.v)).toBe(false);
		expect(PICK.map((v) => Math.floor(v / 3))).toEqual([0, 1, 2]);
		// satisfiable formulas <-> MIS = m, on random small formulas
		const rnd = seeded(11);
		for (let t = 0; t < 300; t++) {
			const vars = 1 + Math.floor(rnd() * 3);
			const f = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => [0, 1, 2].map(() => (1 + Math.floor(rnd() * vars)) * (rnd() < 0.5 ? 1 : -1)) as [number, number, number]);
			let sat = false;
			for (let a = 0; a < 1 << vars; a++) if (f.every((c) => c.some((l) => ((a >> (Math.abs(l) - 1)) & 1) === (l > 0 ? 1 : 0)))) sat = true;
			const s = satToGraph(f);
			const gi: GraphInput = { n: s.n, directed: false, weighted: false, edges: [...s.tri, ...s.conflict].map(([u, v]) => ({ u, v, w: 1 })) };
			expect(bruteMis(gi) === f.length).toBe(sat);
		}
	});
	it('the worked MIS run on example_01', () => {
		const steps = collect(misSteps(MIS_EXAMPLE));
		const last = steps.at(-1)!;
		expect(last.state.result).toEqual({ size: 3, set: [0, 3, 5], calls: 3 });
		expect(steps.map((s) => s.msg)).toEqual(['init', 'branch', 'take', 'rule1', 'leaf', 'skip', 'rule1', 'rule1', 'rule1', 'leaf', 'done']);
		expect(steps[1].args).toEqual({ v: 2, d: 4 });
	});
	it('guided exercise graphs', () => {
		const run = (s: string) => {
			const r = parseGraph(s, { directed: false, weighted: false });
			if (!r.ok) throw new Error(s);
			const st = collect(misSteps(r.graph));
			return { size: (st.at(-1)!.state.result as { size: number; calls: number }).size, calls: (st.at(-1)!.state.result as { calls: number }).calls, msgs: st.map((x) => x.msg) };
		};
		const c5 = run('0-1 1-2 2-3 3-4 4-0');
		expect([c5.size, c5.msgs.filter((m) => m === 'branch').length]).toEqual([2, 1]);
		const star = run('0-1 0-2 0-3 0-4 0-5');
		expect([star.size, star.calls]).toEqual([5, 1]);
		const pet = run('0-1 1-2 2-3 3-4 4-0 0-5 1-6 2-7 3-8 4-9 5-7 7-9 9-6 6-8 8-5');
		expect(pet.size).toBe(4);
		expect(pet.msgs).toContain('prune');
	});
	it('matches the brute force on random graphs, within 80 steps for n <= 8', () => {
		const rnd = seeded(7);
		for (let t = 0; t < 300; t++) {
			const g = randomGraph(rnd, { directed: false, weighted: false });
			const steps = collect(misSteps(g));
			expect((steps.at(-1)!.state.result as { size: number }).size).toBe(bruteMis(g));
			if (g.n <= 8) expect(steps.length).toBeLessThanOrEqual(80);
		}
	});
});
