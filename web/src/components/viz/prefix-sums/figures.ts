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
		inPrefR: 'counted in pref[r + 1]',
		inPrefL: 'counted in pref[l] (subtracted)',
		left: 'what is left: the answer',
		both: 'in both prefixes: cancels',
		only: 'only in pref[r + 1]: a[l..r]',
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
		inPrefR: 'được tính trong pref[r + 1]',
		inPrefL: 'được tính trong pref[l] (bị trừ đi)',
		left: 'phần còn lại: đáp án',
		both: 'nằm trong cả hai tiền tố: triệt tiêu',
		only: 'chỉ nằm trong pref[r + 1]: a[l..r]',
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

const fill = (from: number, to: number, mark: Mark, into: Marks = {}): Marks => {
	for (let i = from; i <= to; i++) into[i] = mark;
	return into;
};
const sum = (a: number[], l: number, r: number) => a.slice(l, r + 1).reduce((s, x) => s + x, 0);

/** Overview: the whole mechanism on a symbolic array, sum of a[l..r] = pref[r + 1] - pref[l] (0-based, inclusive). */
export function overview(lang: Lang, n = 8, l = 2, r = 5) {
	const t = T[lang];
	return {
		strip: {
			values: Array.from({ length: n }, (_, i) => `a${String(i).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])}`),
			marks: fill(r + 1, n - 1, 'muted', fill(l, r, 'done', fill(0, l - 1, 'bad'))),
			bracket: [0, r] as [number, number],
			bracketLabel: `pref[r + 1] = pref[${r + 1}]`,
			pointers: [
				{ at: l, label: `l = ${l}` },
				{ at: r, label: `r = ${r}` },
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

/** The worked example's query sum(l, r) = a[l..r] (0-based, inclusive) highlighted on the array. */
export function querySetup(lang: Lang, a = EXAMPLE_A, l = 2, r = 5) {
	const parts = a.slice(l, r + 1).join(' + ');
	return {
		values: a,
		marks: fill(l, r, 'range'),
		bracket: [l, r] as [number, number],
		bracketLabel: `${T[lang].query} sum(${l}, ${r}): ${parts} = ${sum(a, l, r)}`,
		title: 'a',
	};
}

/** The build loop at index i: a (done part, current cell, rest) and pref (known cells, the cell being written). */
export function buildStep(a = EXAMPLE_A, i = 4) {
	const pref = prefixSums(a);
	const aMarks = fill(i + 1, a.length - 1, 'muted', fill(0, i - 1, 'visited'));
	aMarks[i] = 'active';
	const pMarks = fill(i + 2, a.length, 'muted', fill(0, i, 'visited'));
	pMarks[i + 1] = 'active';
	return {
		a: { values: a, marks: aMarks, title: 'a' },
		pref: {
			values: pref.map((v, k) => (k <= i + 1 ? v : '?')),
			marks: pMarks,
			pointers: [{ at: i + 1, label: `${pref[i]} + ${a[i]} = ${pref[i + 1]}` }],
			title: 'pref',
		},
		/** Numbers used by the caption. */
		prev: pref[i],
		ai: a[i],
		value: pref[i + 1],
	};
}

/** The finished pref array. */
export function prefDone(lang: Lang, a = EXAMPLE_A) {
	const pref = prefixSums(a);
	return { values: pref, marks: fill(0, a.length, 'done'), title: `pref (${T[lang].len} = ${pref.length})` };
}

/** Rows of the build table: i, a[i], pref[i] + a[i] = pref[i+1]. */
export function buildRows(a = EXAMPLE_A) {
	const pref = prefixSums(a);
	return a.map((x, i) => ({ i, ai: x, before: pref[i], after: pref[i + 1] }));
}

/** The query sum(l, r) = a[l..r] as pref[r + 1] (visited), pref[l] (bad, subtracted) and the result (done). */
export function queryParts(lang: Lang, a = EXAMPLE_A, l = 2, r = 5) {
	const t = T[lang];
	const pref = prefixSums(a);
	const result = fill(r + 1, a.length - 1, 'muted', fill(l, r, 'done', fill(0, l - 1, 'muted')));
	return {
		prefR: { values: a, marks: fill(0, r, 'visited'), bracket: [0, r] as [number, number], bracketLabel: `pref[${r + 1}] = ${pref[r + 1]}`, title: 'a' },
		prefL: { values: a, marks: fill(0, l - 1, 'bad'), bracket: [0, l - 1] as [number, number], bracketLabel: `pref[${l}] = ${pref[l]}`, title: 'a' },
		result: {
			values: a,
			marks: result,
			bracket: [l, r] as [number, number],
			bracketLabel: `pref[${r + 1}] − pref[${l}] = ${pref[r + 1]} − ${pref[l]} = ${pref[r + 1] - pref[l]}`,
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

/** P[x][y] = sum of g[i][j] over i < x, j < y. */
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

/** The 2D worked example: the query rectangle, the table P with its four cells, and what each term covers. */
export function grid2D(lang: Lang, g = GRID, r1 = 1, c1 = 1, r2 = 2, c2 = 2) {
	const t = T[lang];
	const P = prefix2D(g);
	const idx = (k: number) => Array.from({ length: k }, (_, i) => i);
	const query: CellMarks = {};
	const regions: CellMarks = {};
	let brute = 0;
	const terms: number[] = [];
	for (let i = 0; i < g.length; i++)
		for (let j = 0; j < g[0].length; j++) {
			if (i >= r1 && i <= r2 && j >= c1 && j <= c2) {
				query[`${i},${j}`] = 'range';
				regions[`${i},${j}`] = 'done';
				brute += g[i][j];
				terms.push(g[i][j]);
			} else if (i <= r2 && j <= c2) regions[`${i},${j}`] = i < r1 && j < c1 ? 'candidate' : 'bad';
		}
	const A = P[r2 + 1][c2 + 1];
	const B = P[r1][c2 + 1];
	const C = P[r2 + 1][c1];
	const D = P[r1][c1];
	const colMarks: Record<number, Mark | undefined> = {};
	for (let j = c2 + 1; j < g[0].length; j++) colMarks[j] = 'muted';
	const rowMarks: Record<number, Mark | undefined> = {};
	for (let i = r2 + 1; i < g.length; i++) rowMarks[i] = 'muted';
	return {
		g: {
			rows: g,
			rowHeaders: idx(g.length),
			colHeaders: idx(g[0].length),
			marks: query,
			title: t.gQuery.replace('{r1}', String(r1)).replace('{r2}', String(r2)).replace('{c1}', String(c1)).replace('{c2}', String(c2)),
		},
		P: {
			rows: P,
			rowHeaders: idx(P.length),
			colHeaders: idx(P[0].length),
			marks: { [`${r2 + 1},${c2 + 1}`]: 'active', [`${r1},${c2 + 1}`]: 'bad', [`${r2 + 1},${c1}`]: 'bad', [`${r1},${c1}`]: 'candidate' } as CellMarks,
			rowMarks: { 0: 'muted' } as Record<number, Mark | undefined>,
			colMarks: { 0: 'muted' } as Record<number, Mark | undefined>,
			title: t.pCells,
		},
		regions: { rows: g, rowHeaders: idx(g.length), colHeaders: idx(g[0].length), marks: regions, colMarks, rowMarks, title: `${A} − ${B} − ${C} + ${D} = ${A - B - C + D}` },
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
