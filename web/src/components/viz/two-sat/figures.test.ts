import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import * as F from './figures';
import { checkImplication, implicationGraph, messages, randomFormula, twoSatDef, twoSatLines, type Clause } from './twosat';

/** brute force over all assignments of the clauses behind an implication graph (edge pairs) */
function brute(g: ReturnType<typeof implicationGraph>) {
	const N = g.n / 2;
	const truth = (v: number, mask: number) => (v < N ? (mask >> v) & 1 : 1 - ((mask >> (v - N)) & 1));
	for (let mask = 0; mask < 1 << N; mask += 1) {
		// every implication u -> v must hold
		if (g.edges.every((e) => !truth(e.u, mask) || truth(e.v, mask))) return true;
	}
	return false;
}

describe('two-sat figures', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(twoSatLines)) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: numbers printed on the page', () => {
		expect(F.edgeText(F.WORKED)).toBe('5-2 6-1 1-3 7-5 3-5 1-7 2-4 8-6 4-2 6-8');
		const a = F.answer();
		expect(a.order).toEqual([4, 2, 5, 3, 7, 1, 8, 6]);
		expect(a.count).toBe(6);
		expect(a.comp.slice(1)).toEqual([2, 6, 4, 6, 5, 1, 3, 1]);
		expect(a.value).toEqual([0, 0, 1, 1, 1]);
		const f = F.frames();
		expect(f.count).toBe(36);
		expect([f.starts2, f.blocked]).toEqual([6, 6]);
		const st = F.run();
		expect(st[f.pass1Done].args).toMatchObject({ u: 6, k: 8 });
		expect(st[f.firstComp + 1].args).toMatchObject({ s: 1, c: 2 });
		expect(st[f.firstBlocked].args).toMatchObject({ u: 1, v: 6, d: 1 });
		expect(st[f.firstDecide].args).toMatchObject({ i: 1, ct: 2, cf: 5, val: 0 });
		expect(st[f.last].msg).toBe('done');
		expect(missingMessages(st, messages)).toEqual([]);
	});

	it('guided exercise answers', () => {
		const forced = F.answer(F.withClauses([[1, 1]]));
		expect(forced.value).toBeNull();
		expect(forced.comp[1]).toBe(forced.comp[5]);
		expect(F.answer(F.withClauses([], [[-3, -1]])).value).toEqual([0, 1, 1, 1, 1]);
		const plus = F.answer(F.withClauses([[1, 3]]));
		expect(plus.value).toEqual([0, 0, 1, 1, 1]);
		expect(plus.comp[3]).toBe(plus.comp[5]);
		expect(missingMessages(F.run(F.withClauses([[1, 1]])), messages)).toEqual([]);
	});

	it('random formulas: verdict matches a brute force, values satisfy every implication', () => {
		const rand = seeded(2026);
		for (let t = 0; t < 300; t += 1) {
			const g = randomFormula(rand);
			expect(checkImplication(g)).toBeNull();
			const st = collect(twoSatDef.run(g, {}), 2000);
			expect(st.length).toBeLessThanOrEqual(120);
			const a = F.answer(g);
			expect(a.value !== null).toBe(brute(g));
			if (a.value) {
				const N = g.n / 2;
				const truth = (v: number) => (v < N ? a.value![v + 1] : 1 - a.value![v - N + 1]);
				for (const e of g.edges) expect(Boolean(!truth(e.u) || truth(e.v))).toBe(true);
			}
		}
	});

	it('editor check rejects graphs that are not implication graphs', () => {
		const g = implicationGraph(2, [[[1, true], [2, true]] as Clause]);
		expect(checkImplication(g)).toBeNull();
		expect(checkImplication({ ...g, edges: g.edges.slice(0, 1) })).not.toBeNull();
		expect(checkImplication({ ...g, n: 3 })).not.toBeNull();
	});

	it('counterexample: one edge per clause misses the contradiction', () => {
		const c = F.counterexample();
		expect(c.both).toEqual([1, 1, 1, 1]);
		expect(c.sameOne).toEqual([false, false]);
		expect(c.values).toEqual([1, 1]);
		expect(c.broken).toEqual([[-1, -2]]);
	});

	it('memory at n = m = 10^5', () => {
		const m = F.memoryBytes();
		expect(Math.round(m.total / 1e5) / 10).toBe(14.7);
	});
});
