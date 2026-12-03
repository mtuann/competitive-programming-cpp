/**
 * Figures of the Tree Isomorphism page (EN and VI import the same functions). Every figure is a step of the
 * visualizer's generator (ahu.ts), found by what it shows; figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, isoSteps, TRAP_A, TRAP_B, TREE_A, TREE_C, type IsoInput } from './ahu';

export { EXAMPLE };
export const VS_C: IsoInput = { a: TREE_A, b: TREE_C };
/** The counterexample: a fresh dictionary for tree B (wrong YES), and the same pair with one shared dictionary (NO). */
export const TRAP_SEPARATE: IsoInput = { a: TRAP_A, b: TRAP_B, separate: true };
export const TRAP_SHARED: IsoInput = { a: TRAP_A, b: TRAP_B };

export const runIso = (input: IsoInput = EXAMPLE, lang: Lang = 'en') => collect(isoSteps(input, lang));

const find = (input: IsoInput, msg: string, args: Record<string, string | number> = {}) => {
	const i = runIso(input).findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		count: runIso().length,
		bfsA: find(EXAMPLE, 'bfs', { t: 'A' }),
		/** vertex 4 of A: (0) is new, id 1 */
		newA4: find(EXAMPLE, 'newId', { t: 'A', u: 4 }),
		/** root 1 of A: (0,1,2) is new, id 3 */
		rootA: find(EXAMPLE, 'newId', { t: 'A', u: 1 }),
		/** vertex 3 of B: (0,0) is already id 2 */
		reuseB3: find(EXAMPLE, 'oldId', { t: 'B', u: 3 }),
	};
}

/** Root id of a finished run (last step's result). */
export function resultOf(input: IsoInput) {
	const st = runIso(input);
	return st[st.length - 1].state.result!;
}
