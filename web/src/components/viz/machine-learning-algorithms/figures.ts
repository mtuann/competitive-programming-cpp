/**
 * Figures and printed numbers of the Machine Learning Algorithms page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import { collect } from '../kit/types';
import { K_EXAMPLE, K_STUCK, kmeansDemo, kmeansOptimum, lloydRun, novikoff, P_EXAMPLE, perceptronDemo, perceptronRun } from './ml';

export { kmeansDemo, perceptronDemo, K_EXAMPLE, K_STUCK, P_EXAMPLE };

/** The same rectangle in the other order: the first two points are the top corners' left and right ones. */
export const K_GOOD = { ...K_STUCK, pts: [K_STUCK.pts[0], K_STUCK.pts[2], K_STUCK.pts[1], K_STUCK.pts[3]] };

/** Step index of the perceptron frame right after update number u (u = 1, 2, ...). */
export function perceptronStepAfterUpdate(u: number, input = P_EXAMPLE) {
	const s = collect(perceptronDemo.run(input, 'en'));
	return s.findIndex((x) => x.msg === 'update' && (x.vars as Record<string, unknown>).updates === u);
}

/** The updates of the worked example and Novikoff's bound for the final separator. */
export function perceptronNumbers(input = P_EXAMPLE) {
	const r = perceptronRun(input);
	const ups = r.events.filter((e) => e.mistake).map((e) => ({ pass: e.pass, i: e.i, score: e.score, w: e.w, b: e.b }));
	return { ups, updates: r.updates, passes: r.passes, w: r.w, b: r.b, checks: r.events.length, nov: novikoff(input, r.w, r.b) };
}

/** Lloyd on the overview points and on the rectangle, with the optimum. */
export function kmeansNumbers() {
	const ex = lloydRun(K_EXAMPLE);
	const stuck = lloydRun(K_STUCK);
	const good = lloydRun(K_GOOD);
	const last = (r: ReturnType<typeof lloydRun>) => r.states[r.states.length - 1];
	return {
		ex: { rounds: ex.rounds, costs: ex.states.map((s) => s.cost), last: last(ex), opt: kmeansOptimum(K_EXAMPLE.pts, 3) },
		stuck: { rounds: stuck.rounds, cost: last(stuck).cost, opt: kmeansOptimum(K_STUCK.pts, 2) },
		good: { rounds: good.rounds, cost: last(good).cost },
	};
}
