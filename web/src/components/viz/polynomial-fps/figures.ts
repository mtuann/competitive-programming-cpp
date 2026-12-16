/**
 * Static figures and printed numbers of the Polynomial / FPS page (EN and VI import the same functions).
 * Step figures are steps of inverseSteps (the template's fps_inv on 1 - x - x^2, n = 8) picked by message;
 * the overview, the counterexample and the Bostan-Mori table are hand-built dp-table states computed from
 * the model. figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { bostanMoriRounds, EXAMPLE, inverseSteps, messages, newtonTrace, signed, superscript, width } from './fps';

export const figSteps = (lang: Lang = 'en'): Step<DpTableState>[] => collect(inverseSteps(EXAMPLE.a, EXAMPLE.n, lang));

/** Indices of the step figures in figSteps(). */
export function stepIndex(S: Step<DpTableState>[] = figSteps()) {
	const at = (msg: string, m?: number) => S.findIndex((s) => s.msg === msg && (m === undefined || s.vars?.m === m));
	return {
		init: at('init'),
		new1: at('newb', 1),
		new2: at('newb', 2),
		ab4: at('ab', 4),
		new4: at('newb', 4),
	};
}

const cols = (w: number) => Array.from({ length: w }, (_, i) => (i === 0 ? '1' : i === 1 ? 'x' : `x${superscript(i)}`));
const rowMarks = (r: number, from: number, to: number, m: Mark): Record<string, Mark> => {
	const out: Record<string, Mark> = {};
	for (let c = from; c < to; c++) out[`${r},${c}`] = m;
	return out;
};

const T = {
	en: {
		ovCap: 'Newton doubling for 1 / (1 − x − x²): each row is B after one step. The green prefix is correct, and its length doubles: 1, 2, 4, 8 coefficients after 3 steps.',
		after: (m: number) => `B, correct mod x${superscript(m)}`,
		right: 'right: A mod x⁴', wrong: 'wrong: A mod x²', target: '1 / A',
		ceCap: 'Step m = 2 → 4 with A cut to its first m = 2 coefficients, 1 − x: B becomes the inverse of 1 − x (all ones), not of 1 − x − x².',
		bmCap: 'Bostan-Mori for [x¹⁰] 1 / (1 − x − x²): each round keeps the part of P(x)Q(−x) with the parity of k and halves k.',
		k: 'k', P: 'P', Q: 'Q',
	},
	vi: {
		ovCap: 'Nhân đôi Newton cho 1 / (1 − x − x²): mỗi hàng là B sau một bước. Tiền tố màu xanh lá là phần đúng, và độ dài của nó gấp đôi: 1, 2, 4, 8 hệ số sau 3 bước.',
		after: (m: number) => `B, đúng mod x${superscript(m)}`,
		right: 'đúng: A mod x⁴', wrong: 'sai: A mod x²', target: '1 / A',
		ceCap: 'Bước m = 2 → 4 khi A bị cắt còn m = 2 hệ số đầu, 1 − x: B thành nghịch đảo của 1 − x (toàn số 1), không phải của 1 − x − x².',
		bmCap: 'Bostan-Mori cho [x¹⁰] 1 / (1 − x − x²): mỗi vòng giữ phần của P(x)Q(−x) cùng tính chẵn lẻ với k rồi chia đôi k.',
		k: 'k', P: 'P', Q: 'Q',
	},
} as const;

/** Overview: B after each doubling (1, 2, 4, 8 correct coefficients). */
export function overview(lang: Lang): { state: DpTableState; caption: string } {
	const t = T[lang];
	const { b0, steps } = newtonTrace(EXAMPLE.a, EXAMPLE.n);
	const w = width(EXAMPLE.n);
	const rows = [[b0], ...steps.map((d) => d.bNew)];
	const lens = [1, ...steps.map((d) => 2 * d.m)];
	const cells = rows.map((r) => Array.from({ length: w }, (_, i) => (i < r.length ? signed(r[i]) : null)));
	let marks: Record<string, Mark> = {};
	lens.forEach((len, r) => {
		marks = { ...marks, ...rowMarks(r, 0, len, 'done') };
		if (r > 0) marks = { ...marks, ...rowMarks(r, lens[r - 1], len, 'active') };
	});
	return { state: { cells, rowHeaders: lens.map((m) => t.after(m)), colHeaders: cols(w), corner: '', marks }, caption: t.ovCap };
}

/** Counterexample: the step m = 2 -> 4 with A mod x^m instead of A mod x^(2m). */
export function counterexample(lang: Lang): DpTableState {
	const t = T[lang];
	const right = newtonTrace(EXAMPLE.a, 4).result;
	const wrong = newtonTrace(EXAMPLE.a, 4, 2).result;
	return {
		cells: [right.map(signed), wrong.map(signed)],
		rowHeaders: [t.right, t.wrong],
		colHeaders: cols(4),
		corner: '',
		marks: { ...rowMarks(0, 0, 4, 'done'), ...rowMarks(1, 0, 2, 'visited'), ...rowMarks(1, 2, 4, 'bad') },
	};
}
export const counterCaption = (lang: Lang) => T[lang].ceCap;

/** Bostan-Mori rounds for [x^10] 1 / (1 - x - x^2) = F_11 = 89. */
export const BM = { p: [1], q: [1, -1, -1], k: 10 };
export function bostanFigure(lang: Lang): { state: DpTableState; caption: string; answer: number; rounds: ReturnType<typeof bostanMoriRounds>['rounds'] } {
	const t = T[lang];
	const { rounds, answer } = bostanMoriRounds(BM.p, BM.q, BM.k);
	const fmt = (v: number[]) => v.map(signed).join(', ');
	return {
		state: {
			cells: rounds.map((r) => [r.k, fmt(r.p), fmt(r.q)]),
			rowHeaders: rounds.map((_, i) => String(i)),
			colHeaders: [t.k, t.P, t.Q],
			corner: '#',
			marks: { [`${rounds.length - 1},0`]: 'done', [`${rounds.length - 1},1`]: 'done', [`${rounds.length - 1},2`]: 'done' },
		},
		caption: t.bmCap,
		answer,
		rounds,
	};
}

/** Every array the worked example prints. */
export function example() {
	const { b0, steps, result } = newtonTrace(EXAMPLE.a, EXAMPLE.n);
	return { b0, steps: steps.map((d) => ({ m: d.m, ab: d.ab.map(signed), e: d.e.map(signed), bNew: d.bNew.map(signed) })), result: result.map(signed) };
}

/**
 * Numbers of How Far It Scales for the motivating problem (N = 500000). fps_inv's step m -> 2m makes two
 * convolutions whose results both have length 3m - 1 (b has m coefficients, f and e 2m), padded to 4m: 6 NTTs of length 4m.
 */
export function scale(N = 500000) {
	let butterflies = 0;
	let steps = 0;
	let maxLen = 0;
	for (let m = 1; m < N; m *= 2) {
		const L = 4 * m;
		butterflies += 6 * (L / 2) * Math.log2(L);
		steps += 1;
		maxLen = L;
	}
	const lastStep = 6 * (maxLen / 2) * Math.log2(maxLen);
	return {
		N,
		steps, // 19 doubling steps
		maxLen, // 2^20
		butterflies, // total butterflies (modular multiplications) of all NTTs
		lastStep,
		brute: (N * (N - 1)) / 2, // multiplications of the coefficient recurrence
		bytes: 6 * maxLen * 4, // about six int arrays of the largest length alive at once
	};
}

export { messages };
