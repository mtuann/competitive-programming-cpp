/**
 * Figures of the DSU Rollback page (EN and VI import the same functions). Every figure is a step of the visualizer's
 * generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { dcSteps, EXAMPLE, type DcInput } from './model';

export { EXAMPLE };

export const runDc = (input: DcInput = EXAMPLE, lang: Lang = 'en') => collect(dcSteps(input, lang), 1000);

const find = (input: DcInput, msg: string, args: Record<string, string | number> = {}) => {
	const i = runDc(input).findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example (the CSES sample), in page order. */
export function frames() {
	return {
		count: runDc().length,
		/** the last of the five intervals (2-5) placed: the tree with all its edges */
		placed: find(EXAMPLE, 'place', { e: '2-5' }),
		/** root [0,4): 1-4 and 2-3 united */
		rootUnite: find(EXAMPLE, 'unite', { a: 2, b: 3 }),
		/** node [0,2): 3-5 joins {2,3} */
		leftUnite: find(EXAMPLE, 'unite', { a: 3, b: 5 }),
		/** leaf 1: 2-5 is already connected through 3 */
		leafSame: find(EXAMPLE, 'same', { a: 2, b: 5 }),
		/** leaving [0,2): 3-5 undone */
		leftRollback: find(EXAMPLE, 'rollback', { lo: 0, hi: 2 }),
		/** leaf 3: 1-2 joins everything, ans 1 */
		leaf3: find(EXAMPLE, 'leaf', { t: 3 }),
	};
}

export function resultOf(input: DcInput) {
	const st = runDc(input);
	return st[st.length - 1].state.result!;
}
