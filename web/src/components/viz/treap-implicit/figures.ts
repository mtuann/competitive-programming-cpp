/**
 * Figures of the Implicit Treap page (EN and VI import the same functions). Every figure is a step of the visualizer's
 * generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, treapSteps, type TreapInput } from './model';

export { EXAMPLE };

/** The reverse example of the Lazy Reverse part: ABCDEF with fixed priorities, reverse [2, 5], then cut [1, 2]. */
export const REV_EXAMPLE: TreapInput = {
	s: 'ABCDEF',
	pr: [35, 80, 20, 64, 51, 12],
	ops: [
		{ t: 'r', l: 2, r: 5 },
		{ t: 'c', l: 1, r: 2 },
	],
};

export const runTreap = (input: TreapInput = EXAMPLE, lang: Lang = 'en') => collect(treapSteps(input, lang), 1000);

const findIn = (input: TreapInput, msg: string, args: Record<string, string | number> = {}, nth = 0) => {
	const st = runTreap(input);
	let seen = 0;
	for (let i = 0; i < st.length; i += 1) {
		const s = st[i];
		if (s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v)) {
			if (seen === nth) return i;
			seen += 1;
		}
	}
	throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
};

/** Step indices of the worked example (the CSES sample) and of the reverse example, in page order. */
export function frames() {
	return {
		count: runTreap().length,
		built: findIn(EXAMPLE, 'build'),
		split1: findIn(EXAMPLE, 'splitDone', {}, 0),
		split2: findIn(EXAMPLE, 'splitDone', {}, 1),
		merge1: findIn(EXAMPLE, 'merge', {}, 0),
		merged: findIn(EXAMPLE, 'mergeDone', {}, 0),
		op1: findIn(EXAMPLE, 'opDone', {}, 0),
		op2: findIn(EXAMPLE, 'opDone', {}, 1),
		revTag: findIn(REV_EXAMPLE, 'tag'),
		revDone: findIn(REV_EXAMPLE, 'opDone', {}, 0),
		revPush: findIn(REV_EXAMPLE, 'push'),
	};
}

export function resultOf(input: TreapInput) {
	const st = runTreap(input);
	return st[st.length - 1].state.result!;
}
