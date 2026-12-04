/**
 * Figures and printed numbers of the Matroid Intersection page (EN and VI import the same functions).
 * Step indices are searched in the run, never typed by hand; matroid.test.ts asserts every number.
 */
import { collect } from '../kit/types';
import { EXAMPLE, matroidDef, rounds } from './matroid';

export { matroidDef, EXAMPLE };

const steps = () => collect(matroidDef.run(EXAMPLE, {}));

export function workedSteps() {
	const s = steps();
	const rs = s.flatMap((x, i) => (x.msg === 'round' ? [i] : []));
	return { first: rs[0], stuck: rs[3], path: s.findIndex((x) => x.msg === 'path'), done: s.length - 1, total: s.length };
}

export function workedNumbers() {
	const R = rounds(EXAMPLE);
	return { sizes: R.map((r) => r.y.length), paths: R.map((r) => r.path), arcs: R.map((r) => r.arcs.length) };
}
