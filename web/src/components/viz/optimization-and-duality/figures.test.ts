import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { lineOf, missingMessages } from '../kit/stepper/code';
import { NET, flowDualCode, flowDualDef, flowDualFrames, flowDualMessages, flowDualSteps, type FlowDualResult } from './flow-dual';
import { EXAMPLE, GAME_CODE, RPS_BONUS, formatGame, frac, gameMessages, gameSteps, parseGame, solveGame } from './game';
import { gameFrames, gameExampleSteps, triangleState } from './figures';
import type { GraphInput } from '../engines/graph-algo/types';

const resultOf = (g: GraphInput) => collect(flowDualSteps(g)).at(-1)!.state.result as unknown as FlowDualResult;

function bruteMinCut(g: GraphInput) {
	let best = Infinity;
	const n = g.n;
	for (let mask = 0; mask < 1 << n; mask++) {
		if (!(mask & 1) || mask & (1 << (n - 1))) continue;
		const cap = g.edges.reduce((s, e) => s + (mask & (1 << e.u) && !(mask & (1 << e.v)) ? e.w : 0), 0);
		best = Math.min(best, cap);
	}
	return best;
}

describe('max flow and its dual', () => {
	it('worked example: flow 5 = cut 5, unique cut {s, a}, b -> a carries 0', () => {
		const r = resultOf(NET);
		expect(r.flow).toBe(5);
		expect(r.cut).toBe(5);
		expect(r.side).toEqual([true, true, false, false, false]);
		expect(r.cutEdges).toEqual([1, 2, 3]);
		expect(r.backEdges).toEqual([6]);
		expect(r.f).toEqual([3, 2, 2, 1, 4, 4, 0]);
		expect(r.d).toEqual([0, 1, 1, 1, 0, 0, 0]);
		expect(r.z).toEqual([1, 1, 0, 0, 0]);
		expect(r.paths).toEqual(['s→1→t +1', 's→2→3→t +2', 's→1→2→3→t +2']);
		expect(bruteMinCut(NET)).toBe(5);
		const F = flowDualFrames();
		const S = collect(flowDualSteps(NET));
		expect(S[F.dual].msg).toBe('dual');
		expect(S[F.slack].msg).toBe('slackBack');
		expect(S[F.slack].args?.back).toBe('3→1');
		expect(missingMessages(S, flowDualMessages)).toEqual([]);
	});

	it('random networks: flow = brute-force min cut, the cut is dual feasible and complementary slackness holds', () => {
		let seed = 11;
		const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
		for (let it = 0; it < 400; it++) {
			const g = flowDualDef.random!(rand);
			const r = resultOf(g);
			expect(r.flow).toBe(bruteMinCut(g));
			expect(r.cut).toBe(r.flow);
			g.edges.forEach((e, id) => {
				expect(r.d[id] - r.z[e.u] + r.z[e.v]).toBeGreaterThanOrEqual(0);
				if (r.d[id] > 0) expect(r.f[id]).toBe(e.w);
				if (r.d[id] - r.z[e.u] + r.z[e.v] > 0) expect(r.f[id]).toBe(0);
			});
			expect(r.z[0] - r.z[g.n - 1]).toBe(1);
		}
	});

	it('guided exercise 1: a -> t with capacity 3 gives flow 6 and the cut {s}', () => {
		const g = { ...NET, edges: NET.edges.map((e, i) => (i === 3 ? { ...e, w: 3 } : e)) };
		const r = resultOf(g);
		expect(r.flow).toBe(6);
		expect(r.side).toEqual([true, false, false, false, false]);
		expect(r.cutEdges).toEqual([0, 1]);
		expect(bruteMinCut(g)).toBe(6);
	});

	it('code needles exist', () => {
		for (const needle of ['flow += pushed;', 'return flow;', 'vector<bool> min_cut_side(int s) {', 'if (e.cap > 0 && !side[e.to])'])
			expect(lineOf(flowDualCode, needle), needle).toBeGreaterThan(0);
	});
});

describe('zero-sum games', () => {
	it('the page examples, exactly', () => {
		const g = solveGame(EXAMPLE);
		expect(frac(g.value)).toBe('1/7');
		expect(g.p.map(frac)).toEqual(['3/7', '4/7']);
		expect(g.q.map(frac)).toEqual(['0', '5/7', '2/7']);
		expect(frac(g.K)).toBe('3');
		const r = solveGame(RPS_BONUS);
		expect(frac(r.value)).toBe('20/81');
		expect(r.p.map(frac)).toEqual(['4/9', '22/81', '23/81']);
		expect(r.q.map(frac)).toEqual(['4/9', '23/81', '22/81']);
		const rps = solveGame([[0, -1, 1], [1, 0, -1], [-1, 1, 0]]);
		expect(frac(rps.value)).toBe('0');
		expect(rps.p.map(frac)).toEqual(['1/3', '1/3', '1/3']);
		expect(frac(solveGame([[1, 5], [3, 4]]).value)).toBe('3');
	});

	it('every result carries its certificate (random games)', () => {
		let seed = 5;
		const rnd = (lo: number, hi: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), lo + (seed % (hi - lo + 1)));
		for (let it = 0; it < 2000; it++) {
			const m = rnd(1, 5);
			const n = rnd(1, 5);
			const a = Array.from({ length: m }, () => Array.from({ length: n }, () => rnd(-9, 9)));
			const g = solveGame(a);
			expect(g.p.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 9);
			expect(g.q.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 9);
			for (const x of [...g.p, ...g.q]) expect(x).toBeGreaterThan(-1e-12);
			for (let j = 0; j < n; j++) expect(a.reduce((s, row, i) => s + g.p[i] * row[j], 0)).toBeGreaterThan(g.value - 1e-9);
			for (let i = 0; i < m; i++) expect(a[i].reduce((s, x, j) => s + x * g.q[j], 0)).toBeLessThan(g.value + 1e-9);
		}
	});

	it('steps and printed numbers', () => {
		const S = gameExampleSteps();
		const W = gameFrames(S);
		expect(S.map((s) => s.msg)).toEqual(['matrix', 'shift', 'lp', 'dual', 'rowcheck', 'colcheck', 'slack']);
		expect(S[W.lp].args).toMatchObject({ S: '7/22', q: '0, 5/7, 2/7', v: '1/7' });
		expect(S[W.dual].args?.p).toBe('3/7, 4/7');
		expect(S[W.rowcheck].state.cells[2]).toEqual(['2/7', '1/7', '1/7', '']);
		expect(S[W.colcheck].state.cells.map((r) => r[3])).toEqual(['1/7', '1/7', '']);
		expect(S[W.slack].args?.zero).toBe('q1 = 0');
		expect(S[W.slack].state.marks?.['2,0']).toBe('bad');
		expect(missingMessages(S, gameMessages)).toEqual([]);
		expect(missingMessages(collect(gameSteps([[0, -1, 1], [1, 0, -1], [-1, 1, 0]])), gameMessages)).toEqual([]);
		for (const needle of ['ld K = 1 - lo;', 'lp.run();', 'GameResult res{1 / S - K', 'res.q[lp.B[i]] = lp.D[i][n] / S;', 'res.p[lp.N[j] - n] = lp.D[m][j] / S;', 'return res;'])
			expect(lineOf(GAME_CODE, needle), needle).toBeGreaterThan(0);
		expect(triangleState('en').cells[0][3]).toBe('3/2');
	});

	it('parses and rejects inputs', () => {
		expect(parseGame(formatGame(EXAMPLE))).toEqual(EXAMPLE);
		expect(parseGame('1 2; 3')).toBeNull();
		expect(parseGame('1 2 3 4 5')).toBeNull();
		expect(parseGame('100')).toBeNull();
		expect(parseGame('1;2;3;4;5')).toBeNull();
		expect(parseGame('')).toBeNull();
	});
});
