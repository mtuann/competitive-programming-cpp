/** Page figures for Wavelet Tree: the worked example, the counterexample model and the guided-exercise answers. */
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import { buildModel, EXAMPLE, waveletDemo, type WaveletInput } from './wavelet';

export { waveletDemo, EXAMPLE };

export const stepsFor = (input: WaveletInput, lang: Lang = 'en') => stepsOf(waveletDemo, input, lang);

/** Step indices of the worked example (asserted in figures.test.ts). */
export function workedSteps() {
	const s = stepsFor(EXAMPLE);
	const idx = (msg: string, nth = 0) => s.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[nth];
	return { build: idx('build'), root: idx('root'), count1: idx('count', 0), right1: idx('goRight', 0), count2: idx('count', 1), left2: idx('goLeft', 0), count3: idx('count', 2), left3: idx('goLeft', 1), leaf: idx('leaf') };
}

/**
 * kth() as in the template, or with the bug of the page's counterexample: the range is not translated
 * when going down (l and r stay positions of a[]). Returns null when the range leaves the node.
 */
export function kthModel(a: number[], [l, r, k]: [number, number, number], bug: 'none' | 'noTranslate' = 'none'): number | null {
	const m = buildModel(a);
	let v = 1;
	for (;;) {
		const node = m.nodes.get(v);
		if (!node || l < 1 || r > node.seq.length || l > r) return null;
		if (node.lo === node.hi) return m.vals[node.lo];
		const ll = node.left[l - 1], lr = node.left[r], cnt = lr - ll;
		if (k <= cnt) {
			v = 2 * v;
			if (bug === 'none') (l = ll + 1), (r = lr);
		} else {
			(k -= cnt), (v = 2 * v + 1);
			if (bug === 'none') (l = l - ll), (r = r - lr);
		}
	}
}

export const COUNTER = { a: [1, 1, 2, 3, 1, 1], q: [3, 4, 1] as [number, number, number] };

/** Guided exercise inputs (answers asserted in the test). */
export const EXERCISES = {
	dup: { a: [3, 3, 3, 3], q: [2, 4, 2] as [number, number, number] },
	two: { a: [5, 1, 5, 1, 5, 1], q: [1, 6, 4] as [number, number, number] },
	whole: { a: [4, 9, 2, 7, 5, 8, 1, 6], q: [1, 8, 8] as [number, number, number] },
};

/** Memory model for How Far It Scales: ints of left[] in the tree, bits and counts in the matrix. */
export function memory(n: number, sigma: number) {
	let LOG = 1;
	while (1 << LOG <= sigma) LOG++;
	const levels = Math.ceil(Math.log2(sigma));
	const treeInts = n * levels + 2 * sigma; // left[] entries (one per element per level, plus one per node)
	const treeHeaders = 4 * sigma * 24; // 4 sigma vectors of 24 bytes each
	const matrixBytes = LOG * (Math.floor(n / 64) + 1) * 8 + LOG * (Math.floor(n / 64) + 2) * 4;
	return { levels, LOG, treeBytes: treeInts * 4 + treeHeaders, matrixBytes };
}
