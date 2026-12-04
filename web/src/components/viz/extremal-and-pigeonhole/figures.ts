/**
 * Static figures of the Extremal Principle And Pigeonhole page (EN and VI), all computed from model.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { DP_SAMPLE, EXTREMAL, PIGEON, boxes, firstCollision, isGood, prefixes, remainderRows, shortestGood, witnessSubset } from './model';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		boxesTitle: (n: number, m: number) => `${n} prefix sums P[0..${n - 1}] in ${m} remainder boxes`,
		boxesCaption: 'box r holds the indices j with P[j] mod m = r; two indices i < j in one box give a block a[i+1..j] whose sum is divisible by m',
		scanTitle: (upto: number, m: number) => `boxes after P[0..${upto}] (remainders mod ${m})`,
		collide: 'two prefixes in one box',
		single: 'one prefix so far',
		aTitle: 'the input a[1..n]',
		pTitle: (m: number) => `prefix sums P[0..n], remainder mod ${m} below`,
		block: (i: number, j: number, s: number) => `a[${i + 1}..${j}], sum ${s}`,
		extTitle: 'Interesting Subarray: good when max − min ≥ length',
		goodLong: (l: number, r: number, d: number) => `a[${l + 1}..${r + 1}]: max − min = ${d} ≥ ${r - l + 1}`,
		shortest: (l: number, r: number) => `the shortest good one: a[${l + 1}..${r + 1}]`,
		diffTitle: 'differences of neighbors, a[i+1] − a[i]',
		diffCaption: 'inside a good block whose ends are its max and min, the differences add up to at least the length, so one of them is at least 2',
		extreme: 'an end that is the max or the min',
		inner: 'inside the block',
		dpTitle: (k: number, m: number) => `remainders mod ${m} reached by non-empty subsets of the first ${k} items`,
		dpFinal: (pos: number[]) => `remainder 0 reached: the subset of positions ${pos.join(', ')}`,
		row: (k: number, x: number) => `item ${k}: ${x}`,
		newCell: 'new in this row',
		oldCell: 'reached before',
		zero: 'remainder 0: YES',
		inPlaceTitle: 'm = 6, one item a = 1, one array updated in place',
		inPlaceCaption: 's = 1 sets 2, then s = 2 sets 3, …, s = 5 sets 0: the single 1 was added six times',
		chain: 'set during the same item',
	},
	vi: {
		boxesTitle: (n: number, m: number) => `${n} tổng tiền tố P[0..${n - 1}] vào ${m} hộp số dư`,
		boxesCaption: 'hộp r chứa các chỉ số j có P[j] mod m = r; hai chỉ số i < j chung một hộp cho đoạn a[i+1..j] có tổng chia hết cho m',
		scanTitle: (upto: number, m: number) => `các hộp sau P[0..${upto}] (số dư mod ${m})`,
		collide: 'hai tiền tố chung một hộp',
		single: 'mới có một tiền tố',
		aTitle: 'dữ liệu vào a[1..n]',
		pTitle: (m: number) => `tổng tiền tố P[0..n], số dư mod ${m} ở dưới`,
		block: (i: number, j: number, s: number) => `a[${i + 1}..${j}], tổng ${s}`,
		extTitle: 'Interesting Subarray: tốt khi max − min ≥ độ dài',
		goodLong: (l: number, r: number, d: number) => `a[${l + 1}..${r + 1}]: max − min = ${d} ≥ ${r - l + 1}`,
		shortest: (l: number, r: number) => `đoạn tốt ngắn nhất: a[${l + 1}..${r + 1}]`,
		diffTitle: 'hiệu hai phần tử kề nhau, a[i+1] − a[i]',
		diffCaption: 'trong một đoạn tốt có hai đầu là max và min, tổng các hiệu ít nhất bằng độ dài, nên có một hiệu ít nhất là 2',
		extreme: 'đầu mút là max hoặc min',
		inner: 'bên trong đoạn',
		dpTitle: (k: number, m: number) => `các số dư mod ${m} mà tập con khác rỗng của ${k} phần tử đầu đạt được`,
		dpFinal: (pos: number[]) => `đạt số dư 0: tập con gồm các vị trí ${pos.join(', ')}`,
		row: (k: number, x: number) => `món ${k}: ${x}`,
		newCell: 'mới ở hàng này',
		oldCell: 'đã đạt trước đó',
		zero: 'số dư 0: YES',
		inPlaceTitle: 'm = 6, một phần tử a = 1, cập nhật tại chỗ trên một mảng',
		inPlaceCaption: 's = 1 bật 2, rồi s = 2 bật 3, …, s = 5 bật 0: một số 1 duy nhất bị cộng sáu lần',
		chain: 'bật trong cùng một phần tử',
	},
} as const;

function boxStrip(lang: Lang, upto: number, title: string, caption?: string) {
	const { a, m } = PIGEON;
	const b = boxes(a, m, upto);
	const marks: Marks = {};
	b.forEach((idx, r) => (marks[r] = idx.length >= 2 ? 'done' : idx.length === 1 ? 'visited' : undefined));
	return {
		values: b.map((idx) => (idx.length ? idx.map((j) => `P${j}`).join(' ') : '')),
		indexBase: 0,
		marks,
		title,
		caption,
		cellWidth: 70,
		minScale: 0.6,
	};
}

/** Overview: pigeonhole (all prefixes into boxes) and extremal (the shortest good subarray). */
export function overview(lang: Lang) {
	const t = T[lang];
	const { a, m } = PIGEON;
	const [l, r] = shortestGood(EXTREMAL)!;
	return {
		boxes: boxStrip(lang, a.length, t.boxesTitle(a.length + 1, m), t.boxesCaption),
		extremal: {
			values: EXTREMAL,
			indexBase: 1,
			marks: { [l]: 'done', [r]: 'done' } as Marks,
			box: { from: l, to: r, label: t.shortest(l, r), mark: 'done' as Mark },
			title: t.extTitle,
		},
		legend: [
			{ mark: 'done' as Mark, label: t.collide },
			{ mark: 'visited' as Mark, label: t.single },
		],
	};
}

/** Step 1: the input and its prefix remainders. */
export function prefixStep(lang: Lang) {
	const t = T[lang];
	const { a, m } = PIGEON;
	const { P, rem } = prefixes(a, m);
	return {
		a: { values: a, indexBase: 1, title: t.aTitle },
		P: { values: P, indexBase: 0, subs: rem.map((x) => `≡ ${x}`), title: t.pTitle(m) },
	};
}

/** Steps 2-3: the boxes while scanning, up to the first collision. */
export function scanStep(lang: Lang, upto: number) {
	return boxStrip(lang, upto, T[lang].scanTitle(upto, PIGEON.m));
}

/** Step 3: the block between the two colliding prefixes. */
export function collisionStep(lang: Lang) {
	const t = T[lang];
	const { a, m } = PIGEON;
	const c = firstCollision(a, m)!;
	const { P, rem } = prefixes(a, m);
	const sum = P[c.j] - P[c.i];
	return {
		P: {
			values: P,
			indexBase: 0,
			subs: rem.map((x) => `≡ ${x}`),
			marks: { [c.i]: 'done', [c.j]: 'done' } as Marks,
			arcs: [{ from: c.i, to: c.j, mark: 'done' as Mark }],
			title: t.pTitle(m),
		},
		a: {
			values: a,
			indexBase: 1,
			box: { from: c.i, to: c.j - 1, label: t.block(c.i, c.j, sum), mark: 'done' as Mark },
			title: t.aTitle,
		},
		collision: c,
		sum,
	};
}

/** Part B: the remainder DP table after `upto` items of sample 3 (n < m). */
export function dpStep(lang: Lang, upto: number) {
	const t = T[lang];
	const { a, m } = DP_SAMPLE;
	const rows = remainderRows(a, m);
	const marks: Record<string, Mark | undefined> = {};
	for (let k = 0; k < upto; k++)
		for (let s = 0; s < m; s++) {
			if (!rows[k][s]) continue;
			const isNew = k === 0 || !rows[k - 1][s];
			marks[`${k},${s}`] = k === upto - 1 && s === 0 ? 'done' : isNew && k === upto - 1 ? 'active' : 'visited';
		}
	const last = upto === a.length && rows[upto - 1][0];
	return {
		rows: rows.map((row, k) => (k < upto ? row.map((v) => (v ? '✓' : '')) : row.map(() => ''))),
		rowHeaders: a.map((x, k) => t.row(k + 1, x)),
		colHeaders: Array.from({ length: m }, (_, s) => `${s}`),
		marks,
		title: last ? t.dpFinal(witnessSubset(a, m)!) : t.dpTitle(upto, m),
		minScale: 0.75,
	};
}

export function dpLegend(lang: Lang, final = false) {
	const t = T[lang];
	return final
		? [
				{ mark: 'done' as Mark, label: t.zero },
				{ mark: 'visited' as Mark, label: t.oldCell },
			]
		: [
				{ mark: 'active' as Mark, label: t.newCell },
				{ mark: 'visited' as Mark, label: t.oldCell },
			];
}

/** Part C, step 1: a good subarray that is not the shortest one. */
export function extremalLong(lang: Lang) {
	const t = T[lang];
	const l = 0;
	const r = 3;
	const part = EXTREMAL.slice(l, r + 1);
	const d = Math.max(...part) - Math.min(...part);
	if (!isGood(EXTREMAL, l, r)) throw new Error('figure data: a[1..4] must be good');
	return {
		values: EXTREMAL,
		indexBase: 1,
		marks: { 0: 'active', 3: 'active', 1: 'range', 2: 'range' } as Marks,
		box: { from: l, to: r, label: t.goodLong(l, r, d), mark: 'range' as Mark },
		title: t.extTitle,
		legend: [
			{ mark: 'active' as Mark, label: t.extreme },
			{ mark: 'range' as Mark, label: t.inner },
		],
	};
}

/** Part C, step 2: the differences inside the block; one of them is at least 2. */
export function extremalDiffs(lang: Lang) {
	const t = T[lang];
	const diffs = EXTREMAL.slice(1).map((x, i) => x - EXTREMAL[i]);
	const marks: Marks = {};
	diffs.forEach((d, i) => (marks[i] = i < 3 ? (Math.abs(d) >= 2 ? 'done' : 'range') : 'muted'));
	return { values: diffs, indexBase: 1, marks, title: t.diffTitle, caption: t.diffCaption, diffs };
}

/** Wrong Reasoning: the in-place DP on m = 6, a = [1]. */
export function inPlaceFigure(lang: Lang) {
	const t = T[lang];
	const m = 6;
	const marks: Marks = { 1: 'active' };
	for (let s = 2; s < m; s++) marks[s] = 'bad';
	marks[0] = 'bad';
	return {
		values: Array.from({ length: m }, () => '✓'),
		indexBase: 0,
		marks,
		arcs: [1, 2, 3, 4].map((s) => ({ from: s, to: s + 1, mark: 'bad' as Mark })).concat([{ from: 5, to: 0, mark: 'bad' as Mark }]),
		title: t.inPlaceTitle,
		caption: t.inPlaceCaption,
		legend: [{ mark: 'bad' as Mark, label: t.chain }],
	};
}
