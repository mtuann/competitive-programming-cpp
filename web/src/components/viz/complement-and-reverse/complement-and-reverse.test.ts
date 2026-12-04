import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, randInt } from '../kit/stepper/rng';
import { CODE, EXAMPLE, L, SAMPLE1, SAMPLE3, brute, daDemo, solve, solveNoRunningMax } from './destroying-array';
import { counterexample, figureSteps, limits, nearestExit, nearestExitBrute, overview, twoButtonsBackward, twoButtonsBfs, ubiquity, ubiquityBrute } from './figures';

describe('destroying array model', () => {
	it('code lines come from the real solution', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(CODE).toContain('for (int i = n; i >= 1; --i)');
	});

	it('demo contract', () => {
		checkDemoContract(expect, daDemo, { minSteps: 8, maxSteps: 80 });
	});

	it('reverse time equals the forward brute force on random inputs', () => {
		const rnd = seeded(7);
		for (let run = 0; run < 500; run++) {
			const n = randInt(rnd, 1, 8);
			const a = Array.from({ length: n }, () => randInt(rnd, 0, 9));
			const p = Array.from({ length: n }, (_, i) => i + 1);
			for (let i = n - 1; i > 0; i--) {
				const j = randInt(rnd, 0, i);
				[p[i], p[j]] = [p[j], p[i]];
			}
			expect(solve({ a, p })).toEqual(brute({ a, p }));
		}
	});

	it('samples and the numbers on the page', () => {
		expect(brute(SAMPLE1)).toEqual([5, 4, 3, 0]);
		expect(brute(EXAMPLE)).toEqual([6, 5, 5, 1, 0]);
		expect(brute(SAMPLE3)).toEqual([18, 16, 11, 8, 8, 6, 6, 0]);
		expect(solve(EXAMPLE)).toEqual([6, 5, 5, 1, 0]);
		// Wrong Reasoning: best = newest segment only
		expect(solveNoRunningMax(EXAMPLE)).toEqual([6, 3, 5, 1, 0]);
		const ov = overview('en');
		expect(ov.answers).toEqual([15, 6, 5, 5, 1, 0]);
		expect(ov.matrix.rows[2]).toEqual([1, '×', 3, '×', 5, 5]);
	});

	it('worked example steps', () => {
		const f = figureSteps();
		expect(f.count).toBe(21);
		const at = (k: number) => f.steps[k];
		expect(f.after.map((k) => at(k).vars!.x)).toEqual([1, 5, 3, 2]);
		expect(f.after.map((k) => at(k).vars!.best)).toEqual([1, 5, 5, 6]);
		expect(f.after.map((k) => at(k).args!.sum)).toEqual([1, 5, 3, 6]);
		expect(at(f.print).args!.answers).toBe('6 5 5 1 0');
		// unions in total on the example and on sample 3: always n - 1 once all are restored
		expect(f.steps.filter((s) => s.msg === 'uniteLeft' || s.msg === 'uniteRight').length).toBe(4);
		expect(figureSteps(SAMPLE3).steps.filter((s) => s.msg === 'uniteLeft' || s.msg === 'uniteRight').length).toBe(7);
		expect(figureSteps(SAMPLE1).steps.filter((s) => s.msg === 'bestUp').map((s) => s.vars!.x)).toEqual([2, 1, 4, 3]);
	});

	it('counterexample with a negative value', () => {
		const c = counterexample('en');
		expect(c.truth).toEqual([-5, 5, 0]);
		expect(c.runmax).toEqual([5, 5, 0]);
	});

	it('complement counting: Ubiquity', () => {
		for (let N = 1; N <= 5; N++) expect(ubiquity(N).right).toBe(ubiquityBrute(N));
		expect(ubiquity(2)).toEqual({ all: 100, no0: 81, no9: 81, neither: 64, wrong: -62, right: 2 });
		expect(ubiquity(3).right).toBe(54);
	});

	it('working backwards: Two Buttons', () => {
		for (let n = 1; n <= 30; n++) for (let m = 1; m <= 60; m++) expect(twoButtonsBackward(n, m).moves, `${n} ${m}`).toBe(twoButtonsBfs(n, m));
		expect(twoButtonsBackward(4, 6)).toEqual({ moves: 2, path: [6, 3] });
		expect(twoButtonsBackward(10, 1).moves).toBe(9);
		expect(twoButtonsBackward(3, 11)).toEqual({ moves: 3, path: [11, 12, 6, 3] });
	});

	it('multi-source BFS from the exits equals one BFS per cell', () => {
		const g = ['E..#', '.#..', '...E'];
		expect(nearestExit(g)).toEqual(nearestExitBrute(g));
		expect(nearestExit(g)).toEqual([
			[0, 1, 2, -1],
			[1, -1, 2, 1],
			[2, 2, 1, 0],
		]);
	});

	it('limits', () => {
		const l = limits();
		expect(l.bruteOps).toBe(1e10);
		expect(l.bytes).toBe(3_212_553);
		expect(l.maxSum).toBe(1e14);
	});
});
