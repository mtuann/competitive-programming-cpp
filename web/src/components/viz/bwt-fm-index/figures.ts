/**
 * Figures and numbers of the BWT And FM-Index page (EN and VI import the same functions).
 * Step figures are steps of the three demos in bwt.ts, picked by message; figures.test.ts asserts every number
 * the page prints.
 */
import { collect } from '../kit/types';
import { bwtLfDemo, bwtMatrixDemo, bwtSearchDemo, bwtModel, LF_EXAMPLE, MATRIX_EXAMPLE, moveToFront, runs, SEARCH_EXAMPLE } from './bwt';

const idx = (msgs: string[], key: string) => msgs.map((m, i) => (m === key ? i : -1)).filter((i) => i >= 0);

/** The rotation matrix of aybabtu$: sorted, one L row (the wrapping row 2), the finished L. */
export function matrixSteps() {
	const s = collect(bwtMatrixDemo.run(MATRIX_EXAMPLE, 'en')).map((x) => x.msg);
	return { rotations: 0, sorted: idx(s, 'sorted')[0], wrap: idx(s, 'lrow.wrap')[0], row4: idx(s, 'lrow')[3], done: s.length - 1, count: s.length };
}

/** The LF walk of ub$yabta: the start, the first step, the step at k = 3, the end. */
export function lfSteps() {
	const st = collect(bwtLfDemo.run(LF_EXAMPLE, 'en'));
	const steps = st.map((x, i) => (x.msg === 'lf.step' ? i : -1)).filter((i) => i >= 0);
	return { start: 0, first: steps[0], mid: steps[3], done: st.length - 1, count: st.length };
}

/** Backward search of bab in aybabtu: one step per character, then the answer (the overview is the last step). */
export function searchSteps() {
	const s = collect(bwtSearchDemo.run(SEARCH_EXAMPLE, 'en')).map((x) => x.msg);
	const steps = idx(s, 'search.step');
	return { init: 0, b1: steps[0], a: steps[1], b2: steps[2], done: s.length - 1, count: s.length };
}

/** Compression examples: BWT, runs and move-to-front of a few texts. */
export function compression() {
	return ['banana', 'abracadabra', 'mississippi'].map((s) => {
		const L = bwtModel(s).L;
		return { s, L, runs: runs(L), len: L.length, mtf: moveToFront(L) };
	});
}

/** Memory and work of the FM-index on CSES Counting Patterns at the limits (n = 1e5 letters + '$', 27 codes). */
export function scale(n = 100001, sigma = 27, step = 32, total = 500000) {
	const occBytes = (Math.floor(n / step) + 1) * sigma * 4;
	const fullBytes = (n + 1) * sigma * 4;
	const searchWorst = 2 * total * step; // two occ per character, each scans up to `step` cells of L
	const saBytes = n * 4;
	const words = Math.floor(n / 64) + 1;
	const sampleBytes = Math.ceil(n / step) * 4 + words * 8 + (words + 1) * 4; // samples + mark bits + rank per word
	const sortLevels = Math.ceil(Math.log2(n));
	return { occBytes, fullBytes, searchWorst, saBytes, sampleBytes, sortLevels };
}
