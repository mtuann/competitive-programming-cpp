/**
 * Static figures and tables of the C++ language page (EN and VI), computed from cpp-language.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { blocks, LIMIT_NS, limitsRow, SAMPLE, sci, sorted, unique } from './cpp-language';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		read: 'values after reading',
		sorted: 'values after sort',
		block: 'block',
		afterUnique: 'values after unique',
		kept: 'kept',
		noSort: 'unique without sort on',
		keptLegend: 'kept by unique (one per block)',
		tailLegend: 'after the returned end: unspecified',
		dupLegend: 'duplicate that survived',
		scattered: 'unsorted: equal values scattered',
		together: 'sorted: one block per value',
		yes: 'yes',
		no: 'no',
		barely: 'barely',
	},
	vi: {
		read: 'values sau khi đọc',
		sorted: 'values sau sort',
		block: 'khối',
		afterUnique: 'values sau unique',
		kept: 'giữ lại',
		noSort: 'unique không sort trên',
		keptLegend: 'được unique giữ lại (mỗi khối một phần tử)',
		tailLegend: 'sau vị trí trả về: không xác định',
		dupLegend: 'phần tử trùng còn sót',
		scattered: 'chưa sắp: giá trị trùng rải rác',
		together: 'đã sắp xếp: mỗi giá trị một khối',
		yes: 'có',
		no: 'không',
		barely: 'sát nút',
	},
} as const;

const blockMarks = (s: number[]): Marks => {
	const palette: Mark[] = ['visited', 'candidate', 'done', 'range'];
	const b = blocks(s);
	return Object.fromEntries(b.map((k, i) => [i, palette[(k - 1) % palette.length]]));
};

/** Overview: the same values unsorted (equal values scattered) and sorted (one block per value). */
export function overview(lang: Lang, a = SAMPLE) {
	const t = T[lang];
	const s = sorted(a);
	const order = [...new Set(s)];
	const palette: Mark[] = ['visited', 'candidate', 'done', 'range'];
	const markOf = (v: number) => palette[order.indexOf(v) % palette.length];
	return {
		before: { values: a, marks: Object.fromEntries(a.map((v, i) => [i, markOf(v)])), title: t.scattered },
		after: { values: s, marks: blockMarks(s), subs: blocks(s).map((k) => `${t.block} ${k}`), cellWidth: 58, title: t.together },
		blocks: order.length,
	};
}

export function readStrip(lang: Lang, a = SAMPLE) {
	return { values: a, title: T[lang].read };
}

export function sortStrip(lang: Lang, a = SAMPLE) {
	const t = T[lang];
	const s = sorted(a);
	return { values: s, subs: blocks(s).map((k) => `${t.block} ${k}`), cellWidth: 58, title: t.sorted };
}

/** After unique on the sorted array: kept prefix, unspecified tail, the returned end. */
export function uniqueStrip(lang: Lang, a = SAMPLE) {
	const t = T[lang];
	const { kept, end } = unique(sorted(a));
	const marks: Marks = {};
	for (let i = 0; i < a.length; i++) marks[i] = i < end ? 'done' : 'muted';
	return {
		values: [...kept, ...Array(a.length - end).fill('?')],
		marks,
		pointers: [{ at: end, label: 'unique_end' }],
		bracket: [0, end - 1] as [number, number],
		bracketLabel: t.kept,
		title: t.afterUnique,
		end,
	};
}

/** Counterexample: unique on the unsorted array keeps a duplicate. */
export function noSortStrip(lang: Lang, a = SAMPLE) {
	const t = T[lang];
	const { kept, end } = unique(a);
	const marks: Marks = {};
	const seen = new Set<number>();
	kept.forEach((v, i) => {
		marks[i] = seen.has(v) ? 'bad' : 'done';
		seen.add(v);
	});
	for (let i = end; i < a.length; i++) marks[i] = 'muted';
	return {
		values: [...kept, ...Array(a.length - end).fill('?')],
		marks,
		pointers: end < a.length ? [{ at: end, label: 'unique_end' }] : [],
		cellWidth: 66,
		title: `${t.noSort} ${a.join(' ')}`,
		end,
	};
}

export function legend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'done' as Mark, label: t.keptLegend },
		{ mark: 'muted' as Mark, label: t.tailLegend },
		{ mark: 'bad' as Mark, label: t.dupLegend },
	];
}

/** Rows of the limits table: brute n^2/2 and sort n log2 n, with "fits in 1 s" at 1e8 operations. */
export function limitsTable(lang: Lang) {
	const t = T[lang];
	const fit = (ops: number) => (ops < 3e7 ? t.yes : ops <= 1e8 ? t.barely : t.no);
	return LIMIT_NS.map((n) => {
		const r = limitsRow(n);
		return { n: n === 2e5 ? '2·10⁵' : sci(n), brute: sci(r.brute), bruteFits: fit(r.brute), sort: sci(r.sort, 1), sortFits: fit(r.sort) };
	});
}
