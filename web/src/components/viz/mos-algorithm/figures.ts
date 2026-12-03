/**
 * Figures of the Mo's Algorithm page (EN and VI import the same functions). Every figure is a step of the visualizer's
 * generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, moSteps, type MoInput } from './model';

export { EXAMPLE };

export const runMo = (input: MoInput = EXAMPLE, lang: Lang = 'en') => collect(moSteps(input, lang), 2000);

const find = (msg: string, args: Record<string, string | number> = {}, nth = 0, input: MoInput = EXAMPLE) => {
	const st = runMo(input);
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

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		count: runMo().length,
		sorted: find('sorted'),
		first: find('answer', {}, 0),
		second: find('answer', {}, 1),
		third: find('answer', {}, 2),
		fourth: find('answer', {}, 3),
		block1: find('answer', {}, 4),
		done: find('done'),
	};
}

export function resultOf(input: MoInput = EXAMPLE) {
	const st = runMo(input);
	return st[st.length - 1].state.result!;
}
