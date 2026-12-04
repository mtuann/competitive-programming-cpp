/**
 * Static figures of the hub page "When You Are Stuck" (EN and VI), computed from model.ts. Each helper
 * returns ArrayStrip props; figures.test.ts checks every number the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { byClass, EXAMPLE_A, fixOne, prefix, remainders } from './model';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		a: 'array a[1..n], n = 6',
		P: 'prefix sums P[0..n] (P[0] = 0)',
		r: 'remainders P[j] mod 6',
		raw: 'C++ P[j] % 6 (keeps the sign)',
		scan: (j: number, rem: number, added: number, total: number) => `j = ${j}, remainder ${rem}: +${added}, total ${total}`,
		cls: (rem: number, c: number, pairs: number) => `class ${rem}: ${c} prefixes, ${pairs} pair${pairs === 1 ? '' : 's'}`,
		classes: 'one color per remainder class',
		current: 'fixed right index j',
		same: 'earlier index with the same remainder',
		other: 'other earlier index',
		later: 'not read yet',
		big: 'class 1 (3 prefixes → 3 pairs)',
		zero: 'class 0 (2 prefixes → 1 pair)',
		single: 'class of size 1 (no pair)',
	},
	vi: {
		a: 'mảng a[1..n], n = 6',
		P: 'tổng tiền tố P[0..n] (P[0] = 0)',
		r: 'số dư P[j] mod 6',
		raw: 'C++ P[j] % 6 (giữ dấu)',
		scan: (j: number, rem: number, added: number, total: number) => `j = ${j}, số dư ${rem}: +${added}, tổng ${total}`,
		cls: (rem: number, c: number, pairs: number) => `lớp ${rem}: ${c} tiền tố, ${pairs} cặp`,
		classes: 'mỗi lớp số dư một màu',
		current: 'chỉ số phải j đang cố định',
		same: 'chỉ số trước có cùng số dư',
		other: 'chỉ số trước khác số dư',
		later: 'chưa đọc',
		big: 'lớp 1 (3 tiền tố → 3 cặp)',
		zero: 'lớp 0 (2 tiền tố → 1 cặp)',
		single: 'lớp chỉ có 1 phần tử (không có cặp)',
	},
} as const;

/** Step 1: the input and its prefix sums. */
export function inputAndPrefix(lang: Lang, a = EXAMPLE_A) {
	const t = T[lang];
	return {
		a: { values: a, indexBase: 1, title: t.a },
		P: { values: prefix(a), indexBase: 0, title: t.P },
	};
}

/** Step 2: the remainders, colored by class; the raw C++ remainders below for comparison. */
export function remainderStrip(lang: Lang, a = EXAMPLE_A) {
	const t = T[lang];
	const r = remainders(a);
	const raw = remainders(a, true);
	const marks: Marks = {};
	r.forEach((x, i) => (marks[i] = classMark(x, r)));
	const rawMarks: Marks = {};
	raw.forEach((x, i) => (rawMarks[i] = x !== r[i] ? 'bad' : undefined));
	return {
		rem: { values: r, indexBase: 0, marks, title: t.r },
		raw: { values: raw, indexBase: 0, marks: rawMarks, title: t.raw },
	};
}

function classMark(x: number, r: number[]): Mark | undefined {
	const size = r.filter((y) => y === x).length;
	if (size === 1) return 'muted';
	return x === 0 ? 'done' : 'candidate';
}

export function classLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'candidate' as Mark, label: t.big },
		{ mark: 'done' as Mark, label: t.zero },
		{ mark: 'muted' as Mark, label: t.single },
	];
}

/** Step 3/4: the fix-one-variable scan after fixing right index j (1..n). */
export function scanAt(lang: Lang, j: number, a = EXAMPLE_A) {
	const t = T[lang];
	const r = remainders(a);
	const row = fixOne(a)[j - 1];
	const marks: Marks = {};
	for (let i = 0; i < r.length; i++) {
		if (i === j) marks[i] = 'active';
		else if (i < j) marks[i] = r[i] === r[j] ? 'done' : 'visited';
		else marks[i] = 'muted';
	}
	return {
		values: r,
		indexBase: 0,
		marks,
		pointers: [{ at: j, label: 'j' }],
		arcs: r.map((x, i) => ({ i, x })).filter(({ i, x }) => i < j && x === r[j]).map(({ i }) => ({ from: i, to: j })),
		title: t.scan(j, row.rem, row.added, row.total),
		row,
	};
}

export function scanLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'active' as Mark, label: t.current },
		{ mark: 'done' as Mark, label: t.same },
		{ mark: 'visited' as Mark, label: t.other },
		{ mark: 'muted' as Mark, label: t.later },
	];
}

/** Step 5: contribution by class: each class of size c gives c(c-1)/2 pairs. */
export function classStrip(lang: Lang, a = EXAMPLE_A) {
	const t = T[lang];
	const r = remainders(a);
	const marks: Marks = {};
	r.forEach((x, i) => (marks[i] = classMark(x, r)));
	const classes = byClass(a);
	return {
		values: r,
		indexBase: 0,
		marks,
		arcs: classes.flatMap((c) => c.members.slice(1).map((m, k) => ({ from: c.members[k], to: m }))),
		title: t.classes,
		caption: classes.filter((c) => c.pairs > 0).map((c) => t.cls(c.rem, c.members.length, c.pairs)).join('; '),
		classes,
	};
}
