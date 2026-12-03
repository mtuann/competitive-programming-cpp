/**
 * Static figures and printed numbers of the Möbius page (EN and VI import the same functions).
 * Step figures are steps of mobiusSteps (the template's sieve, multiples loop and sum) on the worked example
 * 2 3 4 6 9 12; the overview (gcd of every pair) and the gcd-layer figure are built from the model.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, format, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { choose2, divisibleCounts, EXAMPLE, exactLayers, gcdTable, messages, mobiusSteps } from './mobius';

export const steps = (): Step<DpTableState>[] => collect(mobiusSteps(EXAMPLE));

/** Indices of the step figures. */
export function stepIndex(S: Step<DpTableState>[] = steps()) {
	const find = (msg: string, key: string, v: number) => S.findIndex((s) => s.msg === msg && Number(s.args?.[key] ?? s.vars?.[key]) === v);
	const sumAt = (d: number) => S.findIndex((s) => ['sum', 'skipMu', 'skipPairs'].includes(s.msg) && Number(s.args?.d) === d);
	return {
		freq: 0,
		sieve2: find('prime', 'i', 2),
		sieve3: find('prime', 'i', 3),
		cnt2: find('cnt', 'd', 2),
		sum4: sumAt(4),
		sum6: sumAt(6),
		end: S.length - 1,
	};
}

export const caption = (S: Step<DpTableState>[], k: number, lang: Lang) => format(messages[lang][S[k].msg], { ...(S[k].vars ?? {}), ...(S[k].args ?? {}) });

/** Overview: gcd of every pair of the worked example (upper triangle), coprime pairs green, the pair 6, 12 purple. */
export function overview(lang: Lang) {
	const rows = gcdTable(EXAMPLE);
	const marks: Record<string, Mark> = {};
	EXAMPLE.forEach((a, i) =>
		EXAMPLE.forEach((b, j) => {
			if (j <= i) return;
			if (rows[i][j] === 1) marks[`${i},${j}`] = 'done';
			if (a === 6 && b === 12) marks[`${i},${j}`] = 'candidate';
		}),
	);
	const caption = {
		en: 'gcd of every pair i < j of 2, 3, 4, 6, 9, 12: 15 pairs, 4 of them coprime (green). Instead of computing 15 gcds, the page counts pairs by the divisors of their gcd: the pair 6, 12 (gcd 6, purple) is under d = 1, 2, 3 and 6.',
		vi: 'gcd của mọi cặp i < j của 2, 3, 4, 6, 9, 12: 15 cặp, 4 cặp nguyên tố cùng nhau (xanh lá). Thay vì tính 15 gcd, trang này đếm các cặp theo ước của gcd: cặp 6, 12 (gcd 6, tím) nằm dưới d = 1, 2, 3 và 6.',
	}[lang];
	return { rows, rowHeaders: EXAMPLE, colHeaders: EXAMPLE, marks, caption };
}

/** Exact gcd layers of the worked example: C(cnt[g], 2) minus the exact counts of the multiples of g. */
export function layers(lang: Lang): { state: DpTableState; caption: string } {
	const max = Math.max(...EXAMPLE);
	const cnt = divisibleCounts(EXAMPLE, max);
	const ex = exactLayers(EXAMPLE);
	const cells = [
		Array.from({ length: max }, (_, c) => choose2(cnt[c + 1])),
		Array.from({ length: max }, (_, c) => ex[c + 1]),
	];
	const reads = [2, 3, 4, 6].map((k) => ({ at: [1, k - 1] as const }));
	const parts = `${ex[2]} + ${ex[3]} + ${ex[4]} + ${ex[6]}`;
	const caption = {
		en: `Without μ: process g from ${max} down. exact[g] = C(cnt[g], 2) minus exact[2g], exact[3g], …; exact[1] = ${choose2(cnt[1])} − (${parts}) = ${ex[1]}, the coprime pairs. The row also gives every other gcd: ${ex[2]} pairs with gcd 2, ${ex[3]} with gcd 3, ${ex[4]} with gcd 4, ${ex[6]} with gcd 6.`,
		vi: `Không dùng μ: xét g từ ${max} xuống. exact[g] = C(cnt[g], 2) trừ exact[2g], exact[3g], …; exact[1] = ${choose2(cnt[1])} − (${parts}) = ${ex[1]}, chính là số cặp nguyên tố cùng nhau. Hàng này còn cho mọi gcd khác: ${ex[2]} cặp có gcd 2, ${ex[3]} cặp gcd 3, ${ex[4]} cặp gcd 4, ${ex[6]} cặp gcd 6.`,
	}[lang];
	return {
		state: { cells, rowHeaders: ['C(cnt[g], 2)', 'exact[g]'], colHeaders: Array.from({ length: max }, (_, c) => c + 1), corner: 'g', active: [1, 0], reads },
		caption,
	};
}
