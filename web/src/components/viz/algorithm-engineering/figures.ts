/**
 * Static figures and numbers of the Algorithm Engineering page (EN and VI share them); asserted in hamming.test.ts.
 */
import { collect, type Lang } from '../kit/types';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, hammingSteps, legendItems } from './hamming';

export const exampleSteps = () => collect(hammingSteps(EXAMPLE));

export function legendOf(states: DpTableState[], lang: Lang) {
	const used = new Set<string>();
	for (const s of states) for (const m of Object.values(cellMarks(s))) used.add(m);
	return legendItems[lang].filter((it) => used.has(it.mark)).map((it) => ({ ...it }));
}
export const legendAt = (at: number, lang: Lang) => legendOf([exampleSteps().at(at)!.state], lang);

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const at = (i: number, j: number) => steps.findIndex((s) => s.state.active?.[0] === i && s.state.active?.[1] === j);
	const rowEnd = (i: number) => steps.findIndex((s) => s.msg === 'rowEnd' && s.vars?.i === i);
	return { start: 0, first: at(0, 1), newMin: at(0, 2), row0: rowEnd(0), best: at(1, 3), done: steps.length - 1, count: steps.length };
}

/** Overview: the finished distance matrix. */
export function overview(lang: Lang) {
	const steps = exampleSteps();
	const state = steps.at(-1)!.state;
	const caption =
		lang === 'en'
			? 'All 10 pairs of the CSES sample: cell (i, j) is the Hamming distance of strings i and j. The answer 1 is the green pair (1, 3). The algorithm is fixed: every cell above the diagonal is visited once. Algorithm engineering only changes what one cell costs: k = 6 character comparisons, or one xor and one popcount on packed words.'
			: 'Cả 10 cặp của ví dụ CSES: ô (i, j) là khoảng cách Hamming giữa xâu i và xâu j. Đáp án 1 là cặp màu xanh lá (1, 3). Thuật toán không đổi: mỗi ô phía trên đường chéo được thăm một lần. Kỹ thuật cài đặt chỉ thay đổi giá của một ô: k = 6 phép so sánh ký tự, hay một phép xor và một popcount trên các word đã nén.';
	return { state, caption };
}

/**
 * Timings measured for the page (CSES Hamming Distance, n = 2e4, k = 30, uniform random strings; an arm64 Mac,
 * arm64, Apple clang 21; best of 3 runs including input). Kept here so EN and VI print the same numbers.
 */
export const TIMINGS = {
	machine: 'Apple M4 (arm64), Apple clang 21',
	packedO2: 0.047,
	packedNoVec: 0.089,
	packedO0: 0.78,
	packedSan: 0.24,
	stringO2: 3.26,
	stringO0: 44.4,
};
