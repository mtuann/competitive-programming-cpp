/**
 * Static figures of the prefix-sums page (EN and VI), computed from the same model as the visualizer,
 * so every number in a figure is computed, never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { EXAMPLE_A, prefixSums } from './prefix-sums';

type Marks = Record<number, Mark | undefined>;
type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		query: 'query',
		len: 'length n + 1',
		inPrefR: 'counted in pref[r]',
		inPrefL: 'counted in pref[l − 1] (subtracted)',
		left: 'what is left: the answer',
		both: 'in both prefixes: cancels',
		only: 'only in pref[r]: a[l..r]',
		after: 'after r: in neither',
		rem: 'remainder',
		alone: 'alone',
		cells: 'cells',
		withRem: 'pref, with remainder r = pref mod',
		gQuery: 'g, query rows {r1}..{r2} × cols {c1}..{c2}',
		pCells: 'P (the four cells used by the query)',
		rect: 'the query rectangle',
		once: 'removed once (top strip or left strip)',
		twice: 'removed twice, so added back once',
		never: 'never counted',
		build: 'build',
	},
	vi: {
		query: 'truy vấn',
		len: 'độ dài n + 1',
		inPrefR: 'được tính trong pref[r]',
		inPrefL: 'được tính trong pref[l − 1] (bị trừ đi)',
		left: 'phần còn lại: đáp án',
		both: 'nằm trong cả hai tiền tố: triệt tiêu',
		only: 'chỉ nằm trong pref[r]: a[l..r]',
		after: 'sau r: không thuộc tiền tố nào',
		rem: 'số dư',
		alone: 'đứng một mình',
		cells: 'ô',
		withRem: 'pref, kèm số dư r = pref mod',
		gQuery: 'g, truy vấn hàng {r1}..{r2} × cột {c1}..{c2}',
		pCells: 'P (bốn ô mà truy vấn dùng tới)',
		rect: 'hình chữ nhật cần truy vấn',
		once: 'bị trừ một lần (dải trên hoặc dải trái)',
		twice: 'bị trừ hai lần, nên cộng lại một lần',
		never: 'không bao giờ được tính',
		build: 'xây',
	},
} as const;

/**
 * Index convention of the page: a[1..n] and pref[0..n]. A strip of `a` is drawn with indexBase 1, so strip
 * cell p is a[p + 1]; `fill` and brackets below take 1-based array indices and convert once, through `at`.
 */
const at = (i: number) => i - 1;
const fill = (from: number, to: number, mark: Mark, into: Marks = {}): Marks => {
	for (let i = from; i <= to; i++) into[at(i)] = mark;
	return into;
};
/** a[l] + ... + a[r], 1-based inclusive (the JS array holds a[1] at position 0). */
const sum = (a: number[], l: number, r: number) => a.slice(l - 1, r).reduce((s, x) => s + x, 0);
const sub = (k: number) => String(k).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);

/** Overview: the whole mechanism on a symbolic array a[1..n], sum of a[l..r] = pref[r] - pref[l - 1]. */
export function overview(lang: Lang, n = 8, l = 3, r = 6) {
	const t = T[lang];
	return {
		strip: {
			values: Array.from({ length: n }, (_, p) => `a${sub(p + 1)}`),
			indexBase: 1,
			marks: fill(r + 1, n, 'muted', fill(l, r, 'done', fill(1, l - 1, 'bad'))),
			bracket: [at(1), at(r)] as [number, number],
			bracketLabel: `pref[r] = pref[${r}]`,
			pointers: [
				{ at: at(l), label: `l = ${l}` },
				{ at: at(r), label: `r = ${r}` },
			],
			title: 'a',
		},
		legend: [
			{ mark: 'bad' as Mark, label: t.both },
			{ mark: 'done' as Mark, label: t.only },
			{ mark: 'muted' as Mark, label: t.after },
		],
	};
}

/** The worked example's query sum(l, r) = a[l..r] (1-based, inclusive) highlighted on the array. */
export function querySetup(lang: Lang, a = EXAMPLE_A, l = 3, r = 6) {
	const parts = a.slice(l - 1, r).join(' + ');
	return {
		values: a,
		indexBase: 1,
		marks: fill(l, r, 'range'),
		bracket: [at(l), at(r)] as [number, number],
		bracketLabel: `${T[lang].query} sum(${l}, ${r}): ${parts} = ${sum(a, l, r)}`,
		title: 'a',
	};
}

/** The build loop at index i (1-based): a (done part, current cell, rest) and pref (known cells, the cell being written). */
export function buildStep(a = EXAMPLE_A, i = 5) {
	const pref = prefixSums(a);
	const n = a.length;
	const aMarks = fill(i + 1, n, 'muted', fill(1, i - 1, 'visited'));
	aMarks[at(i)] = 'active';
	const pMarks: Marks = {};
	for (let k = 0; k <= n; k++) pMarks[k] = k < i ? 'visited' : k === i ? 'active' : 'muted';
	return {
		/** offset 1: a[k] is drawn exactly above pref[k]. */
		a: { values: a, indexBase: 1, offset: 1, marks: aMarks, title: 'a' },
		pref: {
			values: pref.map((v, k) => (k <= i ? v : '?')),
			marks: pMarks,
			pointers: [{ at: i, label: `${pref[i - 1]} + ${a[at(i)]} = ${pref[i]}` }],
			title: 'pref',
		},
		/** Numbers used by the caption. */
		prev: pref[i - 1],
		ai: a[at(i)],
		value: pref[i],
	};
}

/** The finished pref array. */
export function prefDone(lang: Lang, a = EXAMPLE_A) {
	const pref = prefixSums(a);
	const marks: Marks = {};
	for (let k = 0; k <= a.length; k++) marks[k] = 'done';
	return { values: pref, marks, title: `pref (${T[lang].len} = ${pref.length})` };
}

/** Rows of the build table: i (1-based), a[i], pref[i - 1] + a[i] = pref[i]. */
export function buildRows(a = EXAMPLE_A) {
	const pref = prefixSums(a);
	return a.map((x, p) => ({ i: p + 1, ai: x, before: pref[p], after: pref[p + 1] }));
}

/** The query sum(l, r) = a[l..r] as pref[r] (visited), pref[l - 1] (bad, subtracted) and the result (done). */
export function queryParts(lang: Lang, a = EXAMPLE_A, l = 3, r = 6) {
	const t = T[lang];
	const pref = prefixSums(a);
	const n = a.length;
	const result = fill(r + 1, n, 'muted', fill(l, r, 'done', fill(1, l - 1, 'muted')));
	return {
		prefR: { values: a, indexBase: 1, marks: fill(1, r, 'visited'), bracket: [at(1), at(r)] as [number, number], bracketLabel: `pref[${r}] = ${pref[r]}`, title: 'a' },
		prefL: { values: a, indexBase: 1, marks: fill(1, l - 1, 'bad'), bracket: [at(1), at(l - 1)] as [number, number], bracketLabel: `pref[${l - 1}] = ${pref[l - 1]}`, title: 'a' },
		result: {
			values: a,
			indexBase: 1,
			marks: result,
			bracket: [at(l), at(r)] as [number, number],
			bracketLabel: `pref[${r}] − pref[${l - 1}] = ${pref[r]} − ${pref[l - 1]} = ${pref[r] - pref[l - 1]}`,
			title: 'a',
		},
		legend: [
			{ mark: 'visited' as Mark, label: t.inPrefR },
			{ mark: 'bad' as Mark, label: t.inPrefL },
			{ mark: 'done' as Mark, label: t.left },
		],
		pref,
	};
}

/** Prefix sums with their remainders mod m; marks group equal remainders (largest groups first). */
export function remainders(lang: Lang, a = [3, 1, 4, 1, 5], m = 3) {
	const t = T[lang];
	const pref = prefixSums(a);
	const rem = pref.map((p) => ((p % m) + m) % m);
	const groups = new Map<number, number[]>();
	rem.forEach((x, i) => groups.set(x, [...(groups.get(x) ?? []), i]));
	const order = [...groups.entries()].sort((x, y) => y[1].length - x[1].length || x[0] - y[0]);
	const palette: Mark[] = ['done', 'candidate', 'visited'];
	const marks: Marks = {};
	const legend: { mark: Mark; label: string }[] = [];
	let p = 0;
	for (const [x, cells] of order) {
		const mark = cells.length === 1 ? 'muted' : palette[p++ % palette.length];
		for (const i of cells) marks[i] = mark;
		legend.push({ mark, label: `${t.rem} ${x} (${cells.length === 1 ? t.alone : `${cells.length} ${t.cells}`})` });
	}
	const pairs = order.reduce((s, [, cells]) => s + (cells.length * (cells.length - 1)) / 2, 0);
	return { strip: { values: pref, subs: rem.map((x) => `r = ${x}`), marks, title: `${t.withRem} ${m}` }, legend, pairs, rem, pref };
}

/** P[i][j] = sum of g[x][y] over 1 <= x <= i, 1 <= y <= j (the JS grid holds g[1][1] at [0][0]). */
export function prefix2D(g: number[][]): number[][] {
	const n = g.length;
	const m = n ? g[0].length : 0;
	const P = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
	for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) P[i + 1][j + 1] = g[i][j] + P[i][j + 1] + P[i + 1][j] - P[i][j];
	return P;
}

export const GRID = [
	[3, 1, 4, 1],
	[5, 9, 2, 6],
	[5, 3, 5, 8],
];

/** The 2D worked example (1-based rows and columns, inclusive): the query rectangle, the table P with its four cells, and what each term covers. */
export function grid2D(lang: Lang, g = GRID, r1 = 2, c1 = 2, r2 = 3, c2 = 3) {
	const t = T[lang];
	const P = prefix2D(g);
	const n = g.length;
	const m = g[0].length;
	const from = (base: number, k: number) => Array.from({ length: k }, (_, i) => i + base);
	const key = (i: number, j: number) => `${i - 1},${j - 1}`; // 1-based cell (i, j) -> matrix position
	const query: CellMarks = {};
	const regions: CellMarks = {};
	let brute = 0;
	const terms: number[] = [];
	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= m; j++) {
			if (i >= r1 && i <= r2 && j >= c1 && j <= c2) {
				query[key(i, j)] = 'range';
				regions[key(i, j)] = 'done';
				brute += g[i - 1][j - 1];
				terms.push(g[i - 1][j - 1]);
			} else if (i <= r2 && j <= c2) regions[key(i, j)] = i < r1 && j < c1 ? 'candidate' : 'bad';
		}
	const A = P[r2][c2];
	const B = P[r1 - 1][c2];
	const C = P[r2][c1 - 1];
	const D = P[r1 - 1][c1 - 1];
	const colMarks: Record<number, Mark | undefined> = {};
	for (let j = c2 + 1; j <= m; j++) colMarks[j - 1] = 'muted';
	const rowMarks: Record<number, Mark | undefined> = {};
	for (let i = r2 + 1; i <= n; i++) rowMarks[i - 1] = 'muted';
	return {
		g: {
			rows: g,
			rowHeaders: from(1, n),
			colHeaders: from(1, m),
			marks: query,
			title: t.gQuery.replace('{r1}', String(r1)).replace('{r2}', String(r2)).replace('{c1}', String(c1)).replace('{c2}', String(c2)),
		},
		P: {
			rows: P,
			rowHeaders: from(0, P.length),
			colHeaders: from(0, P[0].length),
			marks: { [`${r2},${c2}`]: 'active', [`${r1 - 1},${c2}`]: 'bad', [`${r2},${c1 - 1}`]: 'bad', [`${r1 - 1},${c1 - 1}`]: 'candidate' } as CellMarks,
			rowMarks: { 0: 'muted' } as Record<number, Mark | undefined>,
			colMarks: { 0: 'muted' } as Record<number, Mark | undefined>,
			title: t.pCells,
		},
		regions: { rows: g, rowHeaders: from(1, n), colHeaders: from(1, m), marks: regions, colMarks, rowMarks, title: `${A} − ${B} − ${C} + ${D} = ${A - B - C + D}` },
		legend: [
			{ mark: 'done' as Mark, label: t.rect },
			{ mark: 'bad' as Mark, label: t.once },
			{ mark: 'candidate' as Mark, label: t.twice },
			{ mark: 'muted' as Mark, label: t.never },
		],
		A,
		B,
		C,
		D,
		brute,
		terms,
	};
}
