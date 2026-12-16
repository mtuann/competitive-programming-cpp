import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { MINI, State, anneal, bruteOptimum, gap, greedy, hillClimb, neighbors, randomHill, score, type Instance } from './model';
import { SA_CODE, SA_EXAMPLE, saDemo } from './sa-demo';
import { deltaFigure, exampleRun, overview, restarts, stepIndex } from './figures';

const randomInstance = (rnd: () => number, D: number, K: number): Instance => ({
	c: Array.from({ length: K }, () => randInt(rnd, 0, 5)),
	s: Array.from({ length: D }, () => Array.from({ length: K }, () => randInt(rnd, 0, 20))),
});

/** The statement's greedy, literally: try each type, score the prefix from scratch, keep the best (first on ties). */
function greedyFromScratch(x: Instance): number[] {
	const t: number[] = [];
	for (let d = 0; d < x.s.length; d++) {
		let best = 0;
		let bv = -Infinity;
		for (let i = 0; i < x.c.length; i++) {
			const v = score({ c: x.c, s: x.s.slice(0, d + 1) }, [...t, i]);
			if (v > bv) (bv = v), (best = i);
		}
		t.push(best);
	}
	return t;
}

describe('the model against the definition', () => {
	it('change() keeps the satisfaction equal to a full recomputation', () => {
		const rnd = seeded(11);
		for (let tc = 0; tc < 200; tc++) {
			const D = randInt(rnd, 1, 12);
			const K = randInt(rnd, 1, 5);
			const x = randomInstance(rnd, D, K);
			const st = new State(x, Array.from({ length: D }, () => randInt(rnd, 0, K - 1)));
			for (let k = 0; k < 40; k++) {
				const before = st.score;
				const delta = st.change(randInt(rnd, 1, D), randInt(rnd, 0, K - 1));
				expect(st.score).toBe(score(x, st.t));
				expect(delta).toBe(st.score - before);
				for (let i = 0; i < K; i++) expect(st.daysOf[i]).toEqual([0, ...st.t.flatMap((v, d) => (v === i ? [d + 1] : [])), D + 1]);
			}
		}
	});

	it('the gap formula: days a+1..b-1 lose 1, 2, ..., b-a-1', () => {
		for (let a = 0; a < 10; a++)
			for (let b = a + 1; b < 14; b++) {
				let sum = 0;
				for (let d = a + 1; d < b; d++) sum += d - a;
				expect(gap(a, b)).toBe(sum);
			}
	});

	it('greedy = the statement greedy computed from scratch', () => {
		const rnd = seeded(12);
		for (let tc = 0; tc < 200; tc++) {
			const x = randomInstance(rnd, randInt(rnd, 1, 10), randInt(rnd, 1, 4));
			expect(greedy(x)).toEqual(greedyFromScratch(x));
		}
	});

	it('the annealing reports true scores and keeps the best schedule', () => {
		const rnd = seeded(13);
		for (let tc = 0; tc < 60; tc++) {
			const D = randInt(rnd, 2, 7);
			const x = randomInstance(rnd, D, randInt(rnd, 2, 3));
			const opt = bruteOptimum(x).score;
			let best = score(x, greedy(x));
			for (const r of anneal(x, greedy(x), { seed: tc + 1, t0: 10, t1: 0.5, iters: 300 })) {
				expect(r.score).toBe(score(x, r.t));
				expect(r.best).toBe(score(x, r.bestT));
				best = Math.max(best, r.score);
				expect(r.best).toBe(best);
				expect(r.best).toBeLessThanOrEqual(opt);
				if (r.delta >= 0 && r.kind !== 'same') expect(r.accepted).toBe(true);
				if (r.delta < 0) expect(r.accepted).toBe(r.u < Math.exp(r.delta / r.temp));
			}
		}
	});
});

describe('the numbers of the page', () => {
	it('overview: greedy 21, hill climbing 29 (strict local optimum), annealing 37 = optimum', () => {
		const o = overview('en');
		expect(o.totals).toEqual({ greedy: 21, hill: 29, anneal: 37, opt: 37 });
		expect(o.schedules[0]).toEqual([1, 2, 0, 2, 1, 1, 0, 2]);
		expect(o.schedules[1]).toEqual([1, 2, 0, 2, 1, 2, 0, 1]);
		expect(o.schedules[2]).toEqual(o.schedules[3]);
		expect(o.schedules[3]).toEqual([1, 2, 1, 2, 0, 1, 2, 1]);
		// every neighbor of the hill-climbing schedule is strictly worse (37 neighbors, the best one is 29 - 4)
		const h = hillClimb(MINI, greedy(MINI));
		const ds = [...neighbors(MINI, h.t)].map((u) => score(MINI, u) - h.score);
		expect(ds.length).toBe(37);
		expect(Math.max(...ds)).toBe(-4);
		expect(h.moves).toBe(1);
	});

	it('delta figure: day 3 from type 1 to type 2', () => {
		expect(deltaFigure('en').parts).toEqual({ s: 3, p: -36, q: 12, total: -21, before: 21, after: 0 });
	});

	it('the example run and its step figures', () => {
		const r = exampleRun();
		expect(r.steps.length).toBe(42);
		expect([r.best, r.current]).toEqual([37, 37]);
		expect(stepIndex()).toEqual({ total: 42, start: 0, firstUp: 1, firstReject: 2, firstWorse: 16, optimum: 27, done: 41 });
		const run = [...anneal(MINI, greedy(MINI), SA_EXAMPLE)];
		expect(run.filter((x) => x.delta < 0 && x.accepted).length).toBe(1);
		expect(run.slice(1, 15).every((x) => !x.accepted && x.score === 29)).toBe(true);
		const w = run[15];
		expect([w.kind, w.at, w.delta, w.score, Number(w.temp.toFixed(2)), Number(w.prob.toFixed(3)), Number(w.u.toFixed(3))]).toEqual(['swap', [6, 7], -4, 25, 3.25, 0.292, 0.277]);
		expect([run[22].delta, run[22].score, run[26].delta, run[26].score]).toEqual([9, 34, 3, 37]);
		expect(Number(run[1].temp.toFixed(2))).toBe(9.28);
		expect(run.length - 27).toBe(13);
		expect(Number(run[27].temp.toFixed(2))).toBe(1.32);
		expect(run.slice(27).every((x) => x.delta >= 0 || !x.accepted)).toBe(true);
		expect(Number(run[1].prob.toFixed(3))).toBe(0.044);
	});

	it('restarts, random hill climbing and annealing on the small instance', { timeout: 30_000 }, () => {
		expect(restarts(100, 1)).toEqual({ hits: expect.any(Number), best: 37, worst: expect.any(Number) });
		const r = restarts(100, 1);
		expect(r.hits).toBe(RESTART_HITS);
		expect(r.worst).toBe(RESTART_WORST);
		const g = greedy(MINI);
		const h = hillClimb(MINI, g).t;
		let hillG = 0;
		let hillH = 0;
		let sa40 = 0;
		let sa2000 = 0;
		for (let seed = 1; seed <= 500; seed++) {
			if ([...randomHill(MINI, g, seed, 2000)].at(-1)!.best === 37) hillG++;
			if ([...randomHill(MINI, h, seed, 2000)].at(-1)!.best === 37) hillH++;
			if ([...anneal(MINI, g, { ...SA_EXAMPLE, seed })].at(-1)!.best === 37) sa40++;
			if ([...anneal(MINI, g, { ...SA_EXAMPLE, seed, iters: 2000 })].at(-1)!.best === 37) sa2000++;
		}
		expect([hillG, hillH, sa40, sa2000]).toEqual([280, 0, 84, 500]);
	});

	it('guided exercise answers: too cold, too hot, seed 2', () => {
		const g = greedy(MINI);
		const last = (o: Partial<typeof SA_EXAMPLE>) => [...anneal(MINI, g, { ...SA_EXAMPLE, ...o })].at(-1)!;
		expect(last({ t0: 0.01, t1: 0.01 }).best).toBe(29);
		const hot = last({ t0: 1000, t1: 1000 });
		expect([hot.score, hot.best]).toEqual([-92, 29]);
		const s2 = last({ seed: 2 });
		expect([s2.score, s2.best]).toEqual([34, 37]);
		// acceptance chances quoted in Check 1 and Check Yourself 1
		expect(Number(Math.exp(-1).toFixed(3))).toBe(0.368);
		expect(Number(Math.exp(-0.1).toFixed(3))).toBe(0.905);
		expect(Math.round(50 / Math.LN2)).toBe(72);
	});

	it('page arithmetic: before-you-start gap, sample day 1, search-space sizes', () => {
		expect(2 * gap(3, 8)).toBe(20);
		expect(19771 - (1459 - 86)).toBe(18398);
		expect(Number((26 ** 5 / 1e7).toFixed(2))).toBe(1.19);
		expect(Math.floor(365 * Math.log10(26))).toBe(516);
		expect(3 ** 8).toBe(6561);
		expect(365 * 26 * 8).toBe(75920);
	});
});

const RESTART_HITS = 70;
const RESTART_WORST = 22;

describe('annealing demo', () => {
	it('satisfies the engine contract', () => {
		checkDemoContract(expect, saDemo, { minSteps: 10, maxSteps: 80 });
	});
	it('the code panel is the solution loop', () => {
		const lines = SA_CODE.split('\n');
		expect(lines[0]).toBe('State st(greedy());');
		expect(lines.at(-1)).toBe('for (int d = 1; d <= D; ++d) printf("%d\\n", best_t[d] + 1);');
		expect(SA_CODE).toContain('if (!sa.accept((double)(st.score - before))) st.change(d, old);');
	});
	it('every run ends with its best, never below the greedy start', () => {
		const rnd = seeded(3);
		for (let k = 0; k < 40; k++) {
			const o = saDemo.random(rnd);
			const steps = stepsOf(saDemo, o, 'en');
			expect(steps.length).toBe(o.iters + 2);
			expect(Number(steps.at(-1)!.vars!.best)).toBeGreaterThanOrEqual(21);
			expect(steps.at(-1)!.msg).toBe('done');
		}
	});
});
