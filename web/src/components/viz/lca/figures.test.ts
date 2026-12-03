import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { lcaMessages, lcaPageLines, randomRelabelled } from './lca';
import {
	EXAMPLE,
	bruteLca,
	cost,
	dist,
	kthOnPath,
	lcaFrames,
	lcaPageDef,
	lcaResult,
	lcaRun,
	logOf,
	memory,
	powersOf,
	stopAtEqualAnswers,
	stopAtEqualMatrix,
} from './figures';

const P = (v: number) => v - 1; // page label -> engine id

describe('lca page definition', () => {
	it('code lines exist and messages match', () => {
		for (const [k, v] of Object.entries(lcaPageLines)) expect(v, k).toBeGreaterThan(0);
		expect(Object.keys(lcaMessages.en).sort()).toEqual(Object.keys(lcaMessages.vi).sort());
		expect(missingMessages(lcaRun(), lcaMessages)).toEqual([]);
		expect(lcaPageDef.base).toBe(1);
	});

	it('random relabelled trees: every pair vs walking up', () => {
		const rand = seeded(7);
		for (let round = 0; round < 40; round += 1) {
			const t = randomRelabelled(rand);
			for (let a = 0; a < t.n; a += 1)
				for (let b = 0; b < t.n; b += 1) {
					const st = collect(lcaPageDef.run(t, { a, b }), 2000);
					expect(st.length).toBeLessThanOrEqual(80);
					expect(missingMessages(st, lcaMessages)).toEqual([]);
					expect((st[st.length - 1].state.result as { lca: number }).lca).toBe(bruteLca(t, a, b));
				}
		}
	});
});

describe('lca figures: numbers printed on the page', () => {
	it('worked example', () => {
		const r = lcaResult();
		expect(r.logn).toBe(4);
		expect(r.order.map((v) => v + 1)).toEqual([1, 2, 3, 4, 9, 5, 6, 7, 11, 8, 10, 12]);
		expect(r.depth).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 2, 5, 3, 6]);
		expect(r.lca + 1).toBe(1);
		expect(r.dist).toBe(9);
		// up[k][12] for k = 0..3: 10, 8, 6, 1 (page labels)
		expect(r.up.map((row) => row[P(12)] + 1)).toEqual([10, 8, 4, 1]);
		const f = lcaFrames();
		expect(f.count).toBe(25);
		const st = lcaRun();
		expect(st[f.row1].args).toEqual({ k: 1, k1: 0, x: 12, mid: 10, to: 8 });
		expect(st[f.tableDone].args).toEqual({ k: 3, k1: 2, x: 12, mid: 4, to: 1 });
		expect(st.filter((s) => s.msg === 'lift').map((s) => s.args)).toEqual([
			{ k: 0, diff: 3, from: 12, to: 10, rest: 2 },
			{ k: 1, diff: 3, from: 10, to: 6, rest: 0 },
		]);
		expect(st.find((s) => s.msg === 'query')?.args).toEqual({ a: 12, b: 7, da: 6, db: 3, diff: 3 });
		expect(st[f.skip2].args).toEqual({ k: 2, a: 6, b: 7, x: 1 });
		expect(st[f.jump1].args).toEqual({ k: 1, a: 6, b: 7, x: 2, y: 3 });
		expect(st.filter((s) => s.msg === 'skip').map((s) => s.vars?.k)).toEqual([3, 2, 0]);
		expect(st[f.last].args).toEqual({ a: 2, b: 3, l: 1, da: 6, db: 3, dl: 0, dist: 9 });
		expect(f.bfsDone).toBe(12);
	});

	it('other queries and formulas', () => {
		expect(lcaResult(EXAMPLE, { a: P(12), b: P(9) }).lca + 1).toBe(2);
		expect(dist(EXAMPLE, P(12), P(9))).toBe(6);
		expect(lcaResult(EXAMPLE, { a: P(8), b: P(2) }).lca + 1).toBe(2);
		expect(lcaResult(EXAMPLE, { a: P(7), b: P(11) }).lca + 1).toBe(5);
		expect(lcaResult(EXAMPLE, { a: P(10), b: P(9) }).lca + 1).toBe(2);
		expect(lcaResult(EXAMPLE, { a: P(11), b: P(3) }).lca + 1).toBe(3);
		// guided exercise: lca(8, 2) ends with "equal" after lifting by 3
		const eq = collect(lcaPageDef.run(EXAMPLE, { a: P(8), b: P(2) }), 2000);
		expect(eq[eq.length - 1].msg).toBe('equal');
		expect(eq.find((s) => s.msg === 'query')?.args).toMatchObject({ diff: 3 });
		// k-th vertex on the path 12 -> 7 (path 12 10 8 6 4 2 1 3 5 7)
		expect(kthOnPath(EXAMPLE, P(12), P(7), 4) + 1).toBe(4);
		expect(kthOnPath(EXAMPLE, P(12), P(7), 7) + 1).toBe(3);
		expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => kthOnPath(EXAMPLE, P(12), P(7), k) + 1)).toEqual([12, 10, 8, 6, 4, 2, 1, 3, 5, 7]);
		// x on the path: dist(u, x) + dist(x, v) = dist(u, v)
		expect(dist(EXAMPLE, P(12), P(4)) + dist(EXAMPLE, P(4), P(7))).toBe(9);
		expect(dist(EXAMPLE, P(12), P(9)) + dist(EXAMPLE, P(9), P(7))).toBe(11);
		expect(powersOf(13)).toEqual([8, 4, 1]);
		expect(powersOf(3)).toEqual([2, 1]);
	});

	it('counterexample: stop at the first equal ancestor', () => {
		const m = stopAtEqualMatrix('en');
		expect(stopAtEqualAnswers()).toEqual({ wrongAnswer: 1, rightAnswer: 2 });
		expect(m.rows).toEqual([
			[1, 1, 1, 2],
			[1, 1, 1, 2],
		]);
		expect(m.colHeaders).toEqual(['k=3', 'k=2', 'k=1', 'k=0']);
	});

	it('how far it scales', () => {
		expect(logOf(200000)).toBe(18);
		expect(logOf(12)).toBe(4);
		const m = memory(200000);
		expect(m.upInts).toBe(14400072);
		expect(Math.round(m.total / 1e5) / 10).toBe(22.4);
		expect(m.tour).toBe(399999);
		expect(m.stLevels).toBe(19);
		expect(Math.round(m.sparse / 1e5) / 10).toBe(30.4);
		const c = cost(200000, 200000);
		expect(c.build).toBe(3600000);
		expect(c.perQuery).toBe(36);
		expect(c.queries).toBe(7200000);
		expect(c.bruteChain).toBe(4e10);
	});

	it('check yourself and the limits table', () => {
		const r = lcaResult();
		expect(r.up.map((row) => row[P(10)] + 1)).toEqual([8, 6, 2, 1]);
		// find the bug: the k loop from 0 upwards, after 12 is lifted to 6 (query 12, 7)
		let a = P(6);
		let b = P(7);
		for (let k = 0; k < r.logn; k += 1) if (r.up[k][a] !== r.up[k][b]) (a = r.up[k][a]), (b = r.up[k][b]);
		expect(r.up[0][a] + 1).toBe(2);
		// LCA under another root: the deepest of lca(u, v), lca(u, root), lca(v, root); here root 7, u = 12, v = 9
		const three = [
			[P(12), P(9)],
			[P(12), P(7)],
			[P(9), P(7)],
		].map(([x, y]) => lcaResult(EXAMPLE, { a: x, b: y }).lca);
		expect(three.map((v) => v + 1)).toEqual([2, 1, 1]);
		const deepest = three.reduce((x, y) => (r.depth[x] >= r.depth[y] ? x : y));
		expect(deepest + 1).toBe(2);
		// limits table: brute q * n on a chain vs n LOG + 2 q LOG
		const row = (n: number) => {
			const c = cost(n, n);
			return [c.LOG, c.bruteChain, c.build + c.queries];
		};
		expect(row(1e3)).toEqual([10, 1e6, 3e4]);
		expect(row(1e4)).toEqual([14, 1e8, 4.2e5]);
		expect(row(2e5)).toEqual([18, 4e10, 1.08e7]);
		expect(row(1e6)).toEqual([20, 1e12, 6e7]);
		expect(memory(1e6).upInts).toBe(80000080);
		expect(Math.round(memory(2e5).adj / 1e5) / 10).toBe(6.4);
	});
});
