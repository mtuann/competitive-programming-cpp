/**
 * Static figures and printed numbers of the Primality Testing page (EN and VI import the same functions).
 * Step figures are steps of mrSteps (the template's is_composite_witness + is_prime lines) on the worked
 * example 252601; the overview is a dp-table state built from chain(); the counterexample figure is the
 * last step of mrSteps on 3215031751. miller-rabin.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, chain, mrSteps, split } from './miller-rabin';

export const steps = (lang: Lang): Step<DpTableState>[] => collect(mrSteps(EXAMPLE, lang));

/** Indices of the step figures in steps(lang). */
export function stepIndex(S: Step<DpTableState>[]) {
	const pows = S.map((s, i) => (s.msg === 'pow' ? i : -1)).filter((i) => i >= 0);
	return {
		split: S.findIndex((s) => s.msg === 'split'),
		b2pow: pows[0],
		b2pass: S.findIndex((s) => s.msg === 'passR'),
		b3pow: pows[1],
		b3sq: S.map((s, i) => (s.msg === 'square' ? i : -1)).filter((i) => i >= 0).at(-1)!,
		witness: S.findIndex((s) => s.msg === 'witness'),
		end: S.length - 1,
	};
}

export function stepLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'value computed now' },
				{ mark: 'visited', label: 'value it squares' },
				{ mark: 'done', label: 'base passes (1 or n − 1)' },
				{ mark: 'bad', label: 'wrong square root of 1 / witness' },
			]
		: [
				{ mark: 'active', label: 'giá trị vừa tính' },
				{ mark: 'visited', label: 'giá trị được bình phương' },
				{ mark: 'done', label: 'cơ sở qua (1 hoặc n − 1)' },
				{ mark: 'bad', label: 'căn bậc hai sai của 1 / nhân chứng' },
			];
}

/** Overview: both bases' full chains up to a^(n-1); the last column is all the Fermat test sees. */
export function overview(lang: Lang) {
	const n = EXAMPLE;
	const { s } = split(n);
	const rows = [2n, 3n].map((a) => chain(n, a).map(String));
	const colHeaders = Array.from({ length: s + 1 }, (_, k) => (k === 0 ? 'a^d' : k === s ? 'a^(n−1)' : `a^${2 ** k}d`));
	const marks: Record<string, Mark> = { [`0,${s}`]: 'range', [`1,${s}`]: 'range', '0,1': 'done', '1,2': 'bad' };
	const state: DpTableState = { cells: rows, rowHeaders: ['a = 2', 'a = 3'], colHeaders, corner: 'a \\ x', marks };
	const legend: { mark: Mark; label: string }[] =
		lang === 'en'
			? [
					{ mark: 'range', label: 'Fermat test: only a^(n−1)' },
					{ mark: 'done', label: 'n − 1 reached: base passes' },
					{ mark: 'bad', label: 'square root of 1 that is not ±1' },
				]
			: [
					{ mark: 'range', label: 'phép thử Fermat: chỉ a^(n−1)' },
					{ mark: 'done', label: 'gặp n − 1: cơ sở qua' },
					{ mark: 'bad', label: 'căn bậc hai của 1 khác ±1' },
				];
	const caption =
		lang === 'en'
			? `n = ${n} = 41 · 61 · 101, n − 1 = ${split(n).d} · 2^${s}. Each cell is the square of the one to its left.`
			: `n = ${n} = 41 · 61 · 101, n − 1 = ${split(n).d} · 2^${s}. Mỗi ô là bình phương của ô bên trái.`;
	return { state, legend, caption };
}

/** Counterexample: 3215031751 = 151 · 751 · 28351 passes bases 2, 3, 5, 7; base 11 is the witness. */
export const COUNTER = 3215031751n;
export const counterSteps = (lang: Lang) => collect(mrSteps(COUNTER, lang));

/** Numbers printed in the text (asserted in miller-rabin.test.ts). */
export const NUM = {
	exD: split(EXAMPLE).d,
	exS: split(EXAMPLE).s,
	chain2: chain(EXAMPLE, 2n),
	chain3: chain(EXAMPLE, 3n),
};
