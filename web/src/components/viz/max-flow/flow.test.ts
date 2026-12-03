import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { randomGraph } from '../engines/graph-algo/parse';
import { flowDef, flowExample, flowFrames, flowLines, flowMessages, flowSteps, noReverseFigureDef, residualAfterPhase1, residualFigureDef, residualMessages, type FlowResult } from './flow';
import type { GraphInput } from '../engines/graph-algo/types';

const run = (g: GraphInput = flowExample) => collect(flowSteps(g), 5000);
const last = (g: GraphInput = flowExample) => {
	const st = run(g);
	return st[st.length - 1].state.result as unknown as FlowResult;
};

/** brute-force min s-t cut (s = 0, t = n - 1) over all vertex sets */
function bruteCut(g: GraphInput) {
	let best = Infinity;
	for (let mask = 0; mask < 1 << g.n; mask += 1) {
		if (!(mask & 1) || (mask >> (g.n - 1)) & 1) continue;
		let c = 0;
		for (const e of g.edges) if ((mask >> e.u) & 1 && !((mask >> e.v) & 1)) c += e.w;
		best = Math.min(best, c);
	}
	return best;
}

function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}

describe('max flow (Dinic) on the graph-algo engine', () => {
	it('code lines exist and messages match', () => {
		for (const v of Object.values(flowLines)) expect(v).toBeGreaterThan(0);
		expect(Object.keys(flowMessages.vi).sort()).toEqual(Object.keys(flowMessages.en).sort());
		expect(Object.keys(residualMessages.vi).sort()).toEqual(Object.keys(residualMessages.en).sort());
		for (const s of run()) expect(flowMessages.en).toHaveProperty(s.msg);
	});

	it('worked example: the numbers the page prints', () => {
		const r = last();
		expect(r.flow).toBe(3);
		expect(r.flow).toBe(bruteCut(flowExample));
		expect(r.phases).toBe(2);
		expect(r.paths).toEqual(['1→2→4→6 +2', '1→5→4→2→3→6 +1']);
		expect(r.side).toEqual([true, false, false, false, true, false]);
		expect(r.cut).toBe(3);
		expect(r.cutEdges.map((i) => `${flowExample.edges[i].u + 1}->${flowExample.edges[i].v + 1}`)).toEqual(['1->2', '5->4']);
		// final flows: 1→2 2, 1→5 1, 2→4 1, 2→3 1, 3→6 1, 4→6 2, 5→4 1
		expect(r.flows).toEqual([2, 1, 1, 1, 1, 2, 1]);
		const st = run();
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
		const f = flowFrames();
		expect(f.start).toBe(0);
		expect(f.levels1).toBeLessThan(f.push1);
		expect(f.push1).toBeLessThan(f.levels2);
		expect(f.levels2).toBeLessThan(f.push2);
		expect(f.push2).toBeLessThan(f.cut);
		// levels of the two phases
		expect(st[f.levels1].state.nodes.map((n) => n.sub)).toEqual(['s L=0', 'L=1', 'L=2', 'L=2', 'L=1', 't L=3']);
		expect(st[f.levels2].state.nodes.map((n) => n.sub)).toEqual(['s L=0', 'L=3', 'L=4', 'L=2', 'L=1', 't L=5']);
		expect(st[f.push2].args).toMatchObject({ rev: '4→2', fwd: '2→4', b: 1, flow: 3 });
	});

	it('residual figures', () => {
		const withRev = residualAfterPhase1(true).input.edges.map((e) => `${e.u + 1}->${e.v + 1}:${e.w}`);
		expect(withRev).toEqual(['2->1:2', '1->5:3', '4->2:2', '2->3:1', '3->6:3', '6->4:2', '5->4:1']);
		const noRev = residualAfterPhase1(false).input.edges.map((e) => `${e.u + 1}->${e.v + 1}:${e.w}`);
		expect(noRev).toEqual(['1->5:3', '2->3:1', '3->6:3', '5->4:1']);
		const a = collect(residualFigureDef.run(residualFigureDef.example, {}), 10);
		expect(a.length).toBe(1);
		const b = collect(noReverseFigureDef.run(noReverseFigureDef.example, {}), 10)[0];
		expect(b.state.nodes.map((n) => n.mark)).toEqual(['visited', 'muted', 'muted', 'visited', 'visited', 'muted']);
	});

	it('random networks: flow = brute-force min cut, the side is a cut of that capacity', () => {
		const rand = seeded(7);
		for (let it = 0; it < 300; it += 1) {
			const g = it % 2 ? flowDef.random!(rand) : randomGraph(rand, { directed: true, weighted: true });
			const r = last(g);
			expect(r.flow).toBe(bruteCut(g));
			expect(r.cut).toBe(r.flow);
			expect(r.side[0]).toBe(true);
			expect(r.side[g.n - 1]).toBe(false);
		}
	});
});
