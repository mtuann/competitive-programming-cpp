/**
 * Static figures of the Reformulation page (EN and VI), computed from model.ts. Each helper returns kit props
 * (ArrayStrip or Matrix); figures.test.ts checks every number the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { SAMPLE1, solve } from './model';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		a: 'input a[1..7]',
		c: (cost: number) => `under each a[i]: a strictly increasing target c[i], cost ${cost}`,
		b: 'shifted b[i] = a[i] − i',
		d: (cost: number) => `under each b[i]: its non-decreasing target d[i] = c[i] − i, the same cost ${cost}`,
		shiftSub: (i: number) => `−${i}`,
		v: 'candidate values: the distinct b[i], sorted',
		row: (i: number, b: number) => `i=${i} (b=${b})`,
		table: (i: number) => (i === 1 ? 'row 1: |b[1] − v|' : `rows 1..${i}: dp = prefix min of the row above + |b[i] − v|`),
		final: (ans: number) => `last row: minimum ${ans}; green = one optimal choice per row`,
		fit: 'one optimal non-decreasing fit of b',
		target: (cost: number) => `target c[i] = fit + i (strictly increasing), cost ${cost}`,
		changed: 'value changes',
		kept: 'value kept',
		filled: 'row just filled',
		earlier: 'earlier rows',
		chosen: 'optimal choice',
	},
	vi: {
		a: 'đầu vào a[1..7]',
		c: (cost: number) => `dưới mỗi a[i]: dãy đích c[i] tăng ngặt, chi phí ${cost}`,
		b: 'dãy dịch b[i] = a[i] − i',
		d: (cost: number) => `dưới mỗi b[i]: dãy đích không giảm d[i] = c[i] − i, cùng chi phí ${cost}`,
		shiftSub: (i: number) => `−${i}`,
		v: 'giá trị ứng viên: các b[i] phân biệt, đã sắp xếp',
		row: (i: number, b: number) => `i=${i} (b=${b})`,
		table: (i: number) => (i === 1 ? 'hàng 1: |b[1] − v|' : `hàng 1..${i}: dp = min tiền tố của hàng trên + |b[i] − v|`),
		final: (ans: number) => `hàng cuối: nhỏ nhất ${ans}; ô xanh lá = một lựa chọn tối ưu ở mỗi hàng`,
		fit: 'một dãy không giảm tối ưu xấp xỉ b',
		target: (cost: number) => `dãy đích c[i] = dãy xấp xỉ + i (tăng ngặt), chi phí ${cost}`,
		changed: 'giá trị bị đổi',
		kept: 'giá trị giữ nguyên',
		filled: 'hàng vừa điền',
		earlier: 'các hàng trước',
		chosen: 'lựa chọn tối ưu',
	},
} as const;

const run = () => solve(SAMPLE1);

/** Overview: the original problem and the rewritten one, side by side, with equal costs. */
export function overview(lang: Lang) {
	const t = T[lang];
	const r = run();
	const changed = (x: number[], y: number[]): Marks => Object.fromEntries(x.map((v, i) => [i, v === y[i] ? 'done' : 'active'])) as Marks;
	return {
		original: { values: SAMPLE1, indexBase: 1, subs: r.target.map((c) => `→ ${c}`), marks: changed(SAMPLE1, r.target), title: t.a, caption: t.c(r.answer) },
		rewritten: { values: r.b, indexBase: 1, subs: r.fit.map((c) => `→ ${c}`), marks: changed(r.b, r.fit), title: t.b, caption: t.d(r.answer) },
		legend: [
			{ mark: 'active' as Mark, label: t.changed },
			{ mark: 'done' as Mark, label: t.kept },
		],
	};
}

/** Step 1: the shift. */
export function shiftStep(lang: Lang) {
	const t = T[lang];
	const r = run();
	return {
		a: { values: SAMPLE1, indexBase: 1, subs: SAMPLE1.map((_, i) => t.shiftSub(i + 1)), title: t.a },
		b: { values: r.b, indexBase: 1, title: t.b },
	};
}

/** Step 2: the candidate values. */
export function candidateStrip(lang: Lang) {
	const r = run();
	return { values: r.v, indexBase: 1, title: T[lang].v };
}

/** Steps 3-5: the DP table filled up to row `upto` (1-based); the last figure also marks the optimal path. */
export function dpTable(lang: Lang, upto: number) {
	const t = T[lang];
	const r = run();
	const n = r.b.length;
	const marks: Record<string, Mark | undefined> = {};
	const rowMarks: Record<number, Mark | undefined> = {};
	for (let i = 0; i < upto; i++) rowMarks[i] = i === upto - 1 && upto < n ? 'active' : 'visited';
	if (upto === n) r.fit.forEach((x, i) => (marks[`${i},${r.v.indexOf(x)}`] = 'done'));
	return {
		rows: r.rows.map((row, i) => (i < upto ? row : row.map(() => ''))),
		rowHeaders: r.b.map((b, i) => t.row(i + 1, b)),
		colHeaders: r.v.map((x) => `v=${x}`),
		marks,
		rowMarks,
		title: upto === n ? t.final(r.answer) : t.table(upto),
		minScale: 0.75,
	};
}

export function dpLegend(lang: Lang, final = false) {
	const t = T[lang];
	return final
		? [
				{ mark: 'visited' as Mark, label: t.earlier },
				{ mark: 'done' as Mark, label: t.chosen },
			]
		: [
				{ mark: 'active' as Mark, label: t.filled },
				{ mark: 'visited' as Mark, label: t.earlier },
			];
}

/** Step 6: back to the original problem. */
export function backStep(lang: Lang) {
	const t = T[lang];
	const r = run();
	return {
		fit: { values: r.fit, indexBase: 1, subs: r.fit.map((_, i) => `+${i + 1}`), title: t.fit },
		target: { values: r.target, indexBase: 1, subs: SAMPLE1.map((x, i) => `|${x} − ${r.target[i]}|`), title: t.target(r.answer) },
	};
}
