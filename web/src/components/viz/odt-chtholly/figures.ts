/**
 * Figures of the ODT / Chtholly page (EN and VI import the same functions). Every figure is a step of the visualizer's
 * generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, odtSteps, type OdtInput } from './model';

export { EXAMPLE };

export const runOdt = (input: OdtInput = EXAMPLE, lang: Lang = 'en') => collect(odtSteps(input, lang), 2000);

const find = (msg: string, nth = 0, input: OdtInput = EXAMPLE) => {
	const st = runOdt(input);
	let seen = 0;
	for (let i = 0; i < st.length; i += 1) {
		if (st[i].msg === msg) {
			if (seen === nth) return i;
			seen += 1;
		}
	}
	throw new Error(`no step ${msg} #${nth}`);
};

/** Step indices of the worked example (CF 896C sample 1), in page order. */
export function frames() {
	return {
		count: runOdt().length,
		build: find('build'),
		split1: find('splitCut', 0),
		split2: find('splitCut', 1),
		assign1: find('assign', 0),
		add1: find('add', 0),
		pow1: find('pow', 0),
		assign2: find('assign', 1),
		done: find('done'),
	};
}

export function resultOf(input: OdtInput = EXAMPLE) {
	const st = runOdt(input);
	return st[st.length - 1].state.result!;
}
