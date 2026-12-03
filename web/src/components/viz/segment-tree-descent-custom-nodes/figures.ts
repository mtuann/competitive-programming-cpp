/**
 * Figures and numbers of the page Segment Tree: Descent and Custom Nodes (EN and VI import the same functions).
 * Every figure is the last step of a segment-tree engine demo: kth (prefix-sum descent, the motivating problem's
 * code) and descent (first index >= l with a[i] >= x). figures.test.ts asserts every number the page prints.
 */
import { stepsOf } from '../kit/stepper/demo';
import { descentDemo, type DescentInput } from '../engines/segment-tree/demos/descent';
import { bruteKth, kthDemo, type KthInput } from '../engines/segment-tree/demos/kth';
import { customNodes, leafNode, mergeSub, type SubNode } from '../segment-tree/figures';

export { customNodes, kthDemo, leafNode, mergeSub, descentDemo, type SubNode };

/** Overview: the 3rd one in the counts [1, 0, 1, 1, 0, 1, 0, 1] (the old page's example). */
export const OVERVIEW_KTH: KthInput = { a: [1, 0, 1, 1, 0, 1, 0, 1], k: 3 };

/** Motivating problem sample: x = [2, 6, 1, 4, 2], positions 3 1 3 1 1. */
export const SAMPLE_X = [2, 6, 1, 4, 2];
export const SAMPLE_P = [3, 1, 3, 1, 1];

/** The five kth calls of the sample: counts before the call, k, the index found and the printed value. */
export function sampleTrace() {
	const cnt = SAMPLE_X.map(() => 1);
	return SAMPLE_P.map((k) => {
		const before = [...cnt];
		const i = bruteKth(cnt, k);
		cnt[i - 1] = 0;
		return { counts: before, k, i, x: SAMPLE_X[i - 1] };
	});
}

/** Worked example figures: removal 1 (k = 3 on five ones) and removal 3 (k = 3 on [0, 1, 0, 1, 1]). */
export const STEP1: KthInput = { a: sampleTrace()[0].counts, k: 3 };
export const STEP3: KthInput = { a: sampleTrace()[2].counts, k: 3 };

/** Going Deeper: the max descent "first i ≥ 2 with a[i] ≥ 8" (the engine's default example). */
export const DESCENT_INPUT: DescentInput = descentDemo.example;

/** Numbers printed on the page. */
export function pageNumbers() {
	const kthLast = (inp: KthInput) => {
		const s = stepsOf(kthDemo, inp, 'en');
		const rights = s.filter((x) => x.msg === 'right').map((x) => x.args);
		return { answer: s.at(-1)!.state.result!.answer, visited: s.at(-1)!.args?.visited, rights };
	};
	const de = stepsOf(descentDemo, DESCENT_INPUT, 'en').at(-1)!;
	return {
		overview: kthLast(OVERVIEW_KTH),
		step1: kthLast(STEP1),
		step3: kthLast(STEP3),
		output: sampleTrace().map((r) => r.x),
		descent: { answer: de.state.result!.answer, visited: de.args?.visited },
	};
}
