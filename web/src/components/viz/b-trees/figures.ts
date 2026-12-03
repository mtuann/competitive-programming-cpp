/**
 * Figures of the B-Trees page (EN and VI import the same functions). Every figure is a step of the visualizer's
 * generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, btreeSteps, type BTreeInput } from './model';

export { EXAMPLE };

export const runBTree = (input: BTreeInput = EXAMPLE, lang: Lang = 'en') => collect(btreeSteps(input, lang), 1000);

const findIn = (msg: string, args: Record<string, string | number> = {}, input: BTreeInput = EXAMPLE) => {
	const st = runBTree(input);
	const i = st.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v || s.vars?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		count: runBTree().length,
		overview: findIn('opDone', { op: '+90' }),
		rootSplit: findIn('rootSplit', { m: 20 }),
		splitChild: findIn('splitChild', { m: 40 }),
		grow: findIn('rootSplit', { m: 40 }),
		case2c: findIn('case2c', { x: 40 }),
		shrink: findIn('shrink'),
		borrow: findIn('borrowR', { s: 20 }),
		merge: findIn('mergeR', { s: 30 }),
		case2a: findIn('case2a', { x: 60 }),
	};
}
