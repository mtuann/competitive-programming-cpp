/** Figures and printed numbers of the Lagrange Interpolation page, shared by the EN and VI pages. */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, evaluate, lagrangeSteps } from './lagrange';

/** Step indices of the worked example used as static figures (ArrayPointersFrame step=...). */
export function figureSteps() {
	const steps = collect(lagrangeSteps(EXAMPLE, 'en'));
	const last = (msg: string) => steps.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0).at(-1)!;
	const nth = (pred: (m: string) => boolean, k: number) => steps.map((s, i) => (pred(s.msg) ? i : -1)).filter((i) => i >= 0)[k];
	const isTerm = (m: string) => m.startsWith('term');
	return {
		count: steps.length,
		pre: last('pre'),
		suf: last('suf'),
		term1: nth(isTerm, 1),
		term2: nth(isTerm, 2),
		end: steps.length - 1,
	};
}

/**
 * Overview: term i = 2 of the worked example. The numerator multiplies every factor (x - j) except
 * j = i: the left part is pre[i], the right part is suf[i + 1]. The denominator multiplies (i - j).
 */
export const OVERVIEW_I = 2;
export function overview(lang: Lang): ApFrame {
	const { y, x } = EXAMPLE;
	const d = y.length - 1;
	const i = OVERVIEW_I;
	const ev = evaluate(EXAMPLE);
	const t =
		lang === 'en'
			? { num: `x − j (x = ${x})`, den: `i − j (i = ${i})`, skip: 'skipped: j = i', pre: 'pre', suf: 'suf', left: 'j < i', right: 'j > i' }
			: { num: `x − j (x = ${x})`, den: `i − j (i = ${i})`, skip: 'bỏ qua: j = i', pre: 'pre', suf: 'suf', left: 'j < i', right: 'j > i' };
	const fac = y.map((_, j) => x - j);
	const den = y.map((_, j) => (j === i ? '·' : i - j));
	const marks = (left: Mark, right: Mark) => Object.fromEntries(y.map((_, j) => [j, j < i ? left : j > i ? right : 'bad'])) as Record<number, Mark>;
	return {
		rows: [
			{
				title: t.num,
				values: fac,
				marks: marks('visited', 'candidate'),
				brackets: [
					{ from: 0, to: i - 1, label: `${t.pre}[${i}] = ${ev.pre[i]}`, mark: 'visited' },
					{ from: i + 1, to: d, label: `${t.suf}[${i + 1}] = ${ev.suf[i + 1]}`, mark: 'candidate' },
				],
			},
			{ title: t.den, values: den, marks: marks('visited', 'candidate') },
		],
		legend: [
			{ mark: 'visited', label: t.left },
			{ mark: 'candidate', label: t.right },
			{ mark: 'bad', label: t.skip },
		],
	};
}

/** Numbers the page prints (asserted in lagrange.test.ts). */
export function pageNumbers() {
	const ev = evaluate(EXAMPLE);
	const d = 3;
	return {
		pre: ev.pre,
		suf: ev.suf,
		den: ev.den,
		terms: ev.terms,
		value: ev.value,
		// overview term i = 2: numerator 6 * 5 * 3, denominator 2 * 1 * (-1)
		ovNum: ev.pre[2] * ev.suf[3],
		ovDen: (2 - 0) * (2 - 1) * (2 - 3),
		d,
	};
}

/** Memory of lagrange_consecutive plus the caller's y array: y (d+1), pre (d+2), suf (d+2), ifact (d+1). */
export const cells = (d: number) => 4 * d + 6;
export const bytes = (d: number, cell = 8) => cells(d) * cell;
export const MB = (b: number) => b / 1e6;
