/**
 * Figures of the X-Fast / Y-Fast Tries page (EN and VI import the same functions). Every figure is a step of the
 * visualizer's generator (model.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, xfastSteps, type XFastInput } from './model';

export { EXAMPLE };

export const runXFast = (input: XFastInput = EXAMPLE, lang: Lang = 'en') => collect(xfastSteps(input, lang), 1000);

const findIn = (msg: string, args: Record<string, string | number> = {}, input: XFastInput = EXAMPLE) => {
	const st = runXFast(input);
	const i = st.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v || s.vars?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		count: runXFast().length,
		overview: findIn('opDone', { op: '+5' }),
		insProbe: findIn('probeMiss', { x: 5, mid: 2 }),
		insSide: findIn('side1', { x: 5 }),
		insPrefixes: findIn('prefixes', { x: 5 }),
		erase: findIn('drop', { x: 9 }),
		ngProbe: findIn('probeMiss', { x: 6, mid: 3 }),
		ngAnswer: findIn('ngStep', { x: 6 }),
		plAnswer: findIn('plStep', { x: 11 }),
	};
}
