import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import { CODE, EXAMPLE, formatInstance, messages, parseInstance, Q, solve, wheelsDp, type Instance } from './wheels';
import { scaling, selfLoopCheck, speedrun, stepIndex, sushi, thresholds, workedNumbers, workedSteps } from './figures';

/** Value iteration on the Bellman equation itself (no self-loop algebra), in floating point. */
function valueIteration(inst: Instance): number[] {
	const { m, wheels } = inst;
	const e = Array(m + 1).fill(0);
	for (let x = m - 1; x >= 0; x--) {
		let cur = 0;
		for (let it = 0; it < 200000; it++) {
			let best = Infinity;
			for (const w of wheels) {
				let v = w.cost;
				for (const f of w.faces) {
					const y = Math.min(x + f, m);
					v += (y === x ? cur : e[y]) / w.faces.length;
				}
				best = Math.min(best, v);
			}
			if (Math.abs(best - cur) < 1e-12) { cur = best; break; }
			cur = best;
		}
		e[x] = cur;
	}
	return e;
}

describe('expected value DP model', () => {
	it('matches value iteration on random small instances', () => {
		let seed = 12345;
		const rnd = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % k);
		for (let t = 0; t < 300; t++) {
			const m = 1 + rnd(8);
			const W = 1 + rnd(3);
			const wheels = Array.from({ length: W }, () => {
				const faces = Array.from({ length: 1 + rnd(4) }, () => (rnd(3) === 0 ? 0 : 1 + rnd(m)));
				if (!faces.some((f) => f > 0)) faces[0] = 1;
				if (faces.filter((f) => f === 0).length / faces.length > 0.8) faces[0] = 1;
				return { cost: 1 + rnd(9), faces };
			});
			const inst = { m, wheels };
			const exact = solve(inst).e.map((q) => q.value());
			const vi = valueIteration(inst);
			exact.forEach((v, x) => expect(v).toBeCloseTo(vi[x], 8));
			const steps = collect(wheelsDp(inst));
			expect(steps.length).toBe(1 + m * (W + 1) + 1);
			expect(steps.length).toBeLessThanOrEqual(80);
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(steps.at(-1)!.args?.v).toBe(solve(inst).e[0].toString());
		}
	});
	it('generator: steps and code lines of the worked example', () => {
		const s = workedSteps('en');
		expect(s.length).toBe(14);
		for (const st of s) expect(st.line).toBeGreaterThan(0);
		expect(missingMessages(s, messages)).toEqual([]);
		expect(CODE).toContain('double v = rest / (1 - stay);');
		const ix = stepIndex();
		expect(s[ix.a3].args).toMatchObject({ x: 3, w: 'A', stay: '0', rest: '1', v: '1' });
		expect(s[ix.b1].args).toMatchObject({ x: 1, w: 'B', stay: '1/2', rest: '1', v: '2' });
		expect(s[ix.best1].args).toMatchObject({ x: 1, all: '9/4, 2', v: '2', w: 'B' });
		expect(s[ix.best0].args).toMatchObject({ x: 0, all: '11/4, 3', v: '11/4', w: 'A' });
		expect(s[ix.done].args).toMatchObject({ v: '11/4', dec: '2.7500', policy: 'A B A A' });
	});
	it('parses input', () => {
		expect(parseInstance('4; 1 1 2; 1 0 3')).toEqual(EXAMPLE);
		expect(formatInstance(EXAMPLE)).toBe('4; 1 1 2; 1 0 3');
		expect(parseInstance('4; 1 0 0')).toBeNull(); // no positive face
		expect(parseInstance('9; 1 1')).toBeNull(); // M too large
		expect(parseInstance('4; 1 5')).toBeNull(); // face above M
		expect(parseInstance('4')).toBeNull();
	});
});

describe('printed numbers', () => {
	it('worked example', () => {
		const w = workedNumbers();
		expect(w.e).toEqual(['11/4', '2', '3/2', '1', '0']);
		expect(w.eA.slice(0, 4)).toEqual(['11/4', '9/4', '3/2', '1']);
		expect(w.eB.slice(0, 4)).toEqual(['3', '2', '2', '2']);
		expect(w.policy).toBe('A B A A');
		expect([w.answer, w.alwaysA, w.alwaysB]).toEqual(['11/4', '23/8', '4']);
	});
	it('speedrun', () => {
		const s = speedrun();
		expect(s.rows).toEqual([
			{ x: '4', F: '5', cont: '4' },
			{ x: '6', F: '11/2', cont: '5' },
			{ x: '16/3', F: '16/3', cont: '14/3' },
		]);
		expect(s.alwaysContinue).toBe('16/3');
	});
	it('thresholds', () => {
		const t = thresholds();
		expect(t.V).toEqual(['7/2', '17/4', '14/3']);
		expect(t.paidCheck).toBe('3');
	});
	it('scaling', () => {
		const s = scaling();
		expect(s.rounds).toBe(2292);
		expect(s.dp100).toBe(1e6);
		expect(s.rows.map((r) => r.dp)).toEqual([1e6, 1e7, 1e8]);
		expect(s.memoryBytes).toBe(40808);
	});
	it('check yourself', () => {
		expect(selfLoopCheck()).toEqual({ e1: '6', e0: '12', wrong0: '8/3' });
		expect(sushi([1, 1, 1])).toBeCloseTo(5.5, 12);
		expect(sushi([3])).toBeCloseTo(3, 12);
		expect(sushi([1, 2])).toBeCloseTo(4.5, 12);
		expect(sushi([1, 3, 2, 3, 3, 2, 3, 2, 1, 3])).toBeCloseTo(54.48064457488221, 9);
		expect(new Q(6, 4).toString()).toBe('3/2');
	});
	it('check yourself 1: a die until the total is at least 3', () => {
		const E: Q[] = [new Q(0), new Q(0), new Q(0), new Q(0), new Q(0), new Q(0), new Q(0), new Q(0), new Q(0)];
		for (let x = 2; x >= 0; x--) {
			let v = new Q(1);
			for (let f = 1; f <= 6; f++) v = v.add(new Q(1, 6).mul(E[x + f]));
			E[x] = v;
		}
		expect([E[2], E[1], E[0]].map(String)).toEqual(['1', '7/6', '49/36']);
	});
	it('guided exercise', () => {
		const r2 = solve(parseInstance('4; 1 1 2; 2 0 3')!);
		expect(r2.e[0].toString()).toBe('23/8');
		expect(r2.best).toEqual([0, 0, 0, 0]);
		expect(solve(parseInstance('3; 1 0 1')!).e.map(String)).toEqual(['6', '4', '2', '0']);
		const r4 = solve(parseInstance('2; 1 0 0 1; 4 2')!);
		expect(r4.e.map(String)).toEqual(['4', '3', '0']);
		expect(r4.best).toEqual([1, 0]);
		expect(r4.per[0][0]!.toString()).toBe('6');
	});
});
