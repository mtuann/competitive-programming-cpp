import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages, lineOf } from '../kit/stepper/code';
import {
	CHEESE,
	CHVATAL,
	PHASE1,
	SIMPLEX_CODE,
	Simplex,
	blandTrace,
	dantzigTrace,
	formatLP,
	messages,
	parseLP,
	simplexSteps,
	solveLP,
	type LP,
} from './simplex';
import { cycleRows, overviewScene, stepIndex, workedSteps } from './figures';

/** Exact-enough brute force: every vertex of {Ax <= b, x >= 0} in 2 or 3 dimensions, plus a box for unboundedness. */
function brute(lp: LP, K = 1e5): { status: string; value: number } {
	const n = lp.c.length;
	const rows: number[][] = [];
	const rhs: number[] = [];
	lp.A.forEach((r, i) => (rows.push(r), rhs.push(lp.b[i])));
	for (let j = 0; j < n; j++) rows.push(Array.from({ length: n }, (_, k) => (k === j ? -1 : 0))), rhs.push(0);
	const run = (box: number) => {
		const R = [...rows, ...Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, k) => (k === j ? 1 : 0)))];
		const H = [...rhs, ...Array(n).fill(box)];
		let best = -Infinity;
		const pick: number[] = [];
		const rec = (start: number) => {
			if (pick.length === n) {
				const M = pick.map((i) => [...R[i], H[i]]);
				for (let c = 0; c < n; c++) {
					let p = -1;
					for (let i = c; i < n; i++) if (Math.abs(M[i][c]) > 1e-12) { p = i; break; }
					if (p === -1) return;
					[M[c], M[p]] = [M[p], M[c]];
					for (let i = 0; i < n; i++)
						if (i !== c) {
							const f = M[i][c] / M[c][c];
							for (let k = c; k <= n; k++) M[i][k] -= f * M[c][k];
						}
				}
				const x = M.map((row, i) => row[n] / row[i]);
				if (R.every((row, i) => row.reduce((s, a, j) => s + a * x[j], 0) <= H[i] + 1e-7)) best = Math.max(best, lp.c.reduce((s, c, j) => s + c * x[j], 0));
				return;
			}
			for (let i = start; i < R.length; i++) (pick.push(i), rec(i + 1), pick.pop());
		};
		rec(0);
		return best;
	};
	const v1 = run(K);
	if (v1 === -Infinity) return { status: 'INFEASIBLE', value: 0 };
	if (run(2 * K) > v1 + 1e-6) return { status: 'UNBOUNDED', value: 0 };
	return { status: 'OPTIMAL', value: v1 };
}

describe('simplex model (port of the template)', () => {
	it('solves the worked example and the demos like the template', () => {
		const r = solveLP(CHEESE);
		expect(r.status).toBe('OPTIMAL');
		expect(r.value).toBeCloseTo(920, 9);
		expect(r.x[0]).toBeCloseTo(200, 9);
		expect(r.x[1]).toBeCloseTo(100, 9);
		expect(-solveLP(PHASE1).value).toBeCloseTo(3, 9);
		expect(solveLP({ A: [[1], [-1]], b: [1, -2], c: [1] }).status).toBe('INFEASIBLE');
		expect(solveLP({ A: [[-1]], b: [0], c: [1] }).status).toBe('UNBOUNDED');
	});

	it('agrees with vertex enumeration on random small LPs', () => {
		let seed = 7;
		const rnd = (lo: number, hi: number) => {
			seed = (seed * 1103515245 + 12345) % 2147483648;
			return lo + (seed % (hi - lo + 1));
		};
		for (let it = 0; it < 1500; it++) {
			const n = rnd(1, 3);
			const m = rnd(1, 4);
			const lp: LP = {
				A: Array.from({ length: m }, () => Array.from({ length: n }, () => rnd(-3, 3))),
				b: Array.from({ length: m }, () => (rnd(0, 3) === 0 ? 0 : rnd(-4, 8))),
				c: Array.from({ length: n }, () => rnd(-3, 3)),
			};
			const want = brute(lp);
			const got = solveLP(lp);
			expect(got.status, formatLP(lp)).toBe(want.status);
			if (want.status === 'OPTIMAL') expect(got.value, formatLP(lp)).toBeCloseTo(want.value, 6);
		}
	});

	it("Dantzig's largest-coefficient rule cycles on Chvátal's example, Bland's rule does not", () => {
		const d = dantzigTrace(CHVATAL, 6);
		expect(d.map((p) => p.enter)).toEqual(['x1', 'x2', 'x3', 'x4', 's1', 's2']);
		expect(d.map((p) => p.leave)).toEqual(['s1', 's2', 'x1', 'x2', 'x3', 'x4']);
		expect(d.every((p) => p.z === 0)).toBe(true);
		expect([...d[5].basis].sort()).toEqual(['s1', 's2', 's3']); // back to the start
		const b = blandTrace(CHVATAL);
		expect(b.at(-1)!.z).toBeCloseTo(1, 9);
		expect(b.length).toBe(7);
		expect(new Simplex(CHVATAL).solve().value).toBeCloseTo(1, 9);
	});
});

describe('visualizer steps', () => {
	it('walks the worked example in 8 steps with the vertices of the text', () => {
		const S = collect(simplexSteps(CHEESE));
		expect(S.map((s) => s.msg)).toEqual(['init', 'enter', 'ratio', 'pivot', 'enter', 'ratio', 'pivot', 'optimal']);
		expect(S[3].args).toMatchObject({ v: 'x1', leave: 's1', x: '200, 0', z: '640' });
		expect(S[5].args).toMatchObject({ v: 'x2', t: '100', leave: 's2' });
		expect(S[7].args).toMatchObject({ z: '920', x: '200, 100', pivots: 2 });
		expect(S[2].args).toMatchObject({ t: '200', leave: 's1' });
		expect(missingMessages(S, messages)).toEqual([]);
	});

	it('runs phase 1 on the second demo and every status on small inputs', () => {
		const S = collect(simplexSteps(PHASE1));
		expect(S[1].msg).toBe('phase1');
		expect(S.some((s) => s.msg === 'phase1Done')).toBe(true);
		expect(S.at(-1)!.msg).toBe('optimal');
		expect(S.at(-1)!.args?.z).toBe('-3');
		expect(collect(simplexSteps({ A: [[1], [-1]], b: [1, -2], c: [1] })).at(-1)!.msg).toBe('infeasible');
		expect(collect(simplexSteps({ A: [[-1]], b: [0], c: [1] })).at(-1)!.msg).toBe('unbounded');
		expect(missingMessages(S, messages)).toEqual([]);
	});

	it('guided exercise answers', () => {
		const run = (t: string) => collect(simplexSteps(parseLP(t)!));
		const a = run('3 2; 1 1 <= 4; 1 0 <= 2; 0 1 <= 3');
		expect(a.at(-1)!.args).toMatchObject({ z: '10', x: '2, 2', pivots: 2 });
		expect(a.filter((s) => s.msg === 'pivot').map((s) => s.args?.leave)).toEqual(['s2', 's1']);
		const b = run('1 1; 1 0 <= 0; 1 1 <= 2');
		expect(b.map((s) => s.msg)).toContain('pivotSame');
		expect(b.at(-1)!.args).toMatchObject({ z: '2', x: '0, 2' });
		const c = run('1 1; 1 -1 <= 1');
		expect(c.at(-1)!.msg).toBe('unbounded');
		expect(c.at(-1)!.args?.v).toBe('x2');
		const d = run('-1 -2; -1 -1 <= -2; 1 0 <= 1');
		expect(d.at(-1)!.args).toMatchObject({ z: '-3', x: '1, 1' });
		// mistakes: percentages not divided by 100; the >= row not negated
		expect(solveLP({ A: [[50, 0], [50, 50], [0, 50]], b: [100, 150, 100], c: [3.2, 2.8] }).value).toBeCloseTo(9.2, 9);
		expect(solveLP({ A: [[1, 1], [1, 0]], b: [2, 1], c: [-1, -2] }).value).toBeCloseTo(0, 9);
		expect(solveLP({ A: [[-1, -1], [1, 0]], b: [-2, 1], c: [1, 2] }).status).toBe('UNBOUNDED');
		expect(solveLP({ A: [[2, 2]], b: [3], c: [1, 1] }).value).toBeCloseTo(1.5, 9);
		// dual prices from the final z row (slack columns): y = (0.8, 5.6, 0)
		const S = collect(simplexSteps(CHEESE)).at(-1)!.state;
		expect(S.colHeaders).toEqual(['s1', 's2', 'b']);
		expect(S.cells[3]).toEqual(['0.8', '5.6', '920']);
	});

	it('every code needle exists', () => {
		for (const needle of ['LPResult solve()', 'pivot(r, n);', 'if (s == -1) return true;', 'if (r == -1) return false;', 'pivot(r, s);', 'return {LPStatus::OPTIMAL', 'return {LPStatus::INFEASIBLE', 'if (B[i] == -1)'])
			expect(lineOf(SIMPLEX_CODE, needle), needle).toBeGreaterThan(0);
	});

	it('parses and rejects inputs', () => {
		expect(parseLP(formatLP(CHEESE))).toEqual(CHEESE);
		expect(parseLP('1 2; 1 1 <= 3')).toEqual({ A: [[1, 1]], b: [3], c: [1, 2] });
		expect(parseLP('1 2 3 4; 1 1 1 1 <= 3')).toBeNull();
		expect(parseLP('1 2; 1 <= 3')).toBeNull();
		expect(parseLP('1 2')).toBeNull();
		expect(parseLP('1 2; 1 1 >= 3')).toBeNull();
	});
});

describe('figures', () => {
	it('step indices and printed numbers', () => {
		const W = stepIndex();
		const S = workedSteps();
		expect(S[W.firstRatio].msg).toBe('ratio');
		expect(S[W.firstPivot].args?.z).toBe('640');
		expect(S[W.secondRatio].args?.t).toBe('100');
		expect(S[W.final].args?.z).toBe('920');
		const sc = overviewScene('en');
		expect(sc.polygons![0].pts).toEqual([
			[0, 0],
			[200, 0],
			[200, 100],
			[100, 200],
			[0, 200],
		]);
		const rows = cycleRows('en');
		expect(rows.cells.length).toBe(6);
	});
});
