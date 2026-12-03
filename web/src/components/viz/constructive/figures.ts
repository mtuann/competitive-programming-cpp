/** Figures of the Constructive page: computed from the model, shared by the EN and VI pages. */
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, build, buildSteps, extrema, permFrame } from './build-permutation';

/** Step indices of the worked example (n = 7, a = 2, b = 1) used as static figures. */
export function figureSteps() {
	const steps = collect(buildSteps(EXAMPLE, 'en'));
	const idx = (msg: string, k = 0) => steps.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return {
		count: steps.length,
		check: idx('feasible'),
		tail: idx('tailFront'),
		peak1: idx('makesPeak', 0),
		valley: idx('makesValley', 0),
		peak2: idx('makesPeak', 1),
		end: steps.length - 1,
	};
}

/** The counterexample: the same core with the tail put on the wrong side (after the high core). */
export function wrongTail(lang: Lang): { frame: ApFrame; values: number[]; peaks: number; valleys: number } {
	const good = build(EXAMPLE)!;
	const m = EXAMPLE.a + EXAMPLE.b + 2;
	const core = good.slice(EXAMPLE.n - m);
	const tail = good.slice(0, EXAMPLE.n - m);
	const values = [...core, ...tail];
	const e = extrema(values);
	return {
		values,
		peaks: e.peaks.length,
		valleys: e.valleys.length,
		frame: permFrame(values, lang, { core: [0, m - 1], tail: [m, EXAMPLE.n - 1] }),
	};
}

/** How Far It Scales: the brute force tries n! permutations; the construction is one pass. */
export function limits() {
	const fact = (n: number) => Array.from({ length: n }, (_, i) => i + 1).reduce((p, v) => p * v, 1);
	return { f8: fact(8), f10: fact(10), f12: fact(12), f15: fact(15), f20: fact(20), ansBytes: 100_000 * 4 };
}
