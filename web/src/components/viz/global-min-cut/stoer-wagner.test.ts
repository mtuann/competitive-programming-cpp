import { describe, expect, it } from 'vitest';
import { format } from '../kit/types';
import { LEFTOVER } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { parseGraph, formatGraph } from '../engines/graph-algo/parse';
import type { GraphInput } from '../engines/graph-algo/types';
import { swAnswer, swCounter, swDef, swExample, swFrames, swIndexDef, swLines, swMessages, swSteps } from './stoer-wagner';

/** Every proper nonempty vertex subset; returns the smallest cut weight. */
function brute(g: GraphInput): number {
	let best = Infinity;
	for (let mask = 1; mask < (1 << g.n) - 1; mask += 2) {
		let c = 0;
		for (const e of g.edges) if (((mask >> e.u) & 1) !== ((mask >> e.v) & 1)) c += e.w;
		best = Math.min(best, c);
	}
	return best;
}

function cutOf(g: GraphInput, side1: number[]): number {
	const s = new Set(side1.map((v) => v - 1));
	return g.edges.reduce((acc, e) => acc + (s.has(e.u) !== s.has(e.v) ? e.w : 0), 0);
}

function randomInput(rand: () => number): GraphInput {
	const n = 2 + Math.floor(rand() * 7);
	const edges: GraphInput['edges'] = [];
	const seen = new Set<string>();
	for (let k = 0; k < 14; k += 1) {
		const u = Math.floor(rand() * n);
		const v = Math.floor(rand() * n);
		const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
		if (u === v || seen.has(key) || rand() < 0.3) continue;
		seen.add(key);
		edges.push({ u, v, w: Math.floor(rand() * 21) });
	}
	return { n, directed: false, weighted: true, edges };
}

describe('Stoer-Wagner visualizer', () => {
	it('finds the numbers printed on the page for the worked example', () => {
		const r = swAnswer(swExample);
		expect(r.best).toBe(4);
		expect(r.side).toEqual([3, 4, 7, 8]);
		// Cuts of the seven phases and the order of phase 1 (named on the page).
		expect(r.phases).toEqual([5, 7, 7, 4, 8, 7, 5]);
		expect(r.orders[0]).toEqual([1, 5, 2, 6, 3, 4, 7, 8]);
		expect(r.orders[1]).toEqual([1, 5, 2, 6, 3, 4, 7]);
		expect(brute(swExample)).toBe(4);
		const steps = swSteps();
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		const f = swFrames();
		expect(steps[f.cut1].msg).toBe('cutBest');
		expect(steps[f.best].msg).toBe('cutBest');
		expect((steps[f.best].args as Record<string, number>).cut).toBe(4);
	});

	it('index order fails on the counterexample, the real order does not', () => {
		expect(brute(swCounter)).toBe(1);
		expect(swAnswer(swCounter).best).toBe(1);
		const wrong = swAnswer(swCounter, true);
		expect(wrong.best).toBe(10);
		expect(wrong.orders[0]).toEqual([1, 2, 3, 4]);
		expect(swAnswer(swExample, true).best).toBe(5);
		expect(swSteps(swCounter, true).some((s) => s.msg === 'addIdx')).toBe(true);
	});

	it('agrees with brute force on random graphs, and the side has that cut weight', () => {
		const rand = seeded(2026);
		for (let it = 0; it < 400; it += 1) {
			const g = randomInput(rand);
			const r = swAnswer(g);
			expect(r.best).toBe(brute(g));
			expect(r.side.length).toBeGreaterThan(0);
			expect(r.side.length).toBeLessThan(g.n);
			expect(cutOf(g, r.side)).toBe(r.best);
		}
	});

	it('has complete message tables, code lines, and a parsable example', () => {
		expect(Object.keys(swMessages.en).sort()).toEqual(Object.keys(swMessages.vi).sort());
		for (const [k, line] of Object.entries(swLines)) expect(line, k).toBeGreaterThan(0);
		for (const def of [swDef, swIndexDef]) {
			const r = parseGraph(formatGraph(def.example, 1), { directed: false, weighted: true, weightRange: def.weightRange, base: 1 });
			expect(r.ok).toBe(true);
			for (const g of [def.example, swExample, swCounter])
				for (const s of [...def.run(g, {})])
					for (const lang of ['en', 'vi'] as const) {
						const tpl = (swMessages[lang] as Record<string, string>)[s.msg];
						expect(tpl, s.msg).toBeTruthy();
						expect(format(tpl, { ...s.vars, ...s.args })).not.toMatch(LEFTOVER);
					}
		}
	});
});
