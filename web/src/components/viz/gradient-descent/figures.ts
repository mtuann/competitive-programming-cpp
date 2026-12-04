/**
 * Figures and printed numbers of the Gradient Descent page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import { collect } from '../kit/types';
import { BC_EXAMPLE, bcDemo, bcRun, exactCircle, GD_EXAMPLE, gdDemo, gdRun, lossModel, maxDist } from './gd';

export { bcDemo, gdDemo, BC_EXAMPLE, GD_EXAMPLE };

/** Inputs of the guided exercise (the same data, other steps). */
export const GD_ZIGZAG = { ...GD_EXAMPLE, alpha: 0.45 };
export const GD_DIVERGE = { ...GD_EXAMPLE, alpha: 0.5 };
export const GD_SLOW = { ...GD_EXAMPLE, alpha: 0.05 };

/** Step index of the frame after epoch k of a gd run. */
export function gdStepAfter(k: number, input = GD_EXAMPLE) {
	const s = collect(gdDemo.run(input, 'en'));
	return s.findIndex((x) => (x.vars as Record<string, unknown> | undefined)?.epoch === k);
}

/** The constants and iterates of the worked example. */
export function workedNumbers() {
	const m = lossModel(GD_EXAMPLE.pts);
	const path = gdRun(GD_EXAMPLE.pts, GD_EXAMPLE.alpha, GD_EXAMPLE.epochs);
	const R2 = m.opt![0] ** 2 + m.opt![1] ** 2;
	const Js = m.J(m.opt![0], m.opt![1]);
	const at = (k: number) => ({ w: path[k][0], b: path[k][1], J: m.J(path[k][0], path[k][1]) });
	return { L: m.L, mu: m.mu, kappa: m.L / m.mu, two: 2 / m.L, inv: 1 / m.L, opt: m.opt!, Js, J0: m.J(0, 0), R2, at };
}

/** Badoiu-Clarkson on the overview points. */
export function bcNumbers() {
	const { centers } = bcRun(BC_EXAMPLE.pts, BC_EXAMPLE.rounds);
	const opt = exactCircle(BC_EXAMPLE.pts);
	const R = centers.map((c) => maxDist(BC_EXAMPLE.pts, c));
	return { opt, R, last: R[R.length - 1], centers };
}
