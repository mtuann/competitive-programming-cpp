/**
 * Static figures and printed numbers of the 2D Range Queries page (EN and VI import the same functions).
 * Every number the page prints is computed here and asserted in figures.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import {
	blockOf,
	downPath,
	EXAMPLE_OPS_TEXT,
	EXAMPLE_TEXT,
	forestQueries,
	maxDown,
	maxNode,
	maxUp,
	mergeSortTreeValues,
	parseForest,
	tableBytes,
	upPath,
} from './fenwick2d';

export const exampleSteps = () => collect(forestQueries(parseForest(EXAMPLE_TEXT, EXAMPLE_OPS_TEXT)!));

/** Indices of the worked-example steps shown as figures (found by message, not typed). */
export function workedSteps() {
	const steps = exampleSteps();
	const find = (pred: (k: number) => boolean) => steps.findIndex((_, k) => pred(k));
	const firstAskDone = find((k) => steps[k].msg === 'ask.done');
	const firstTerm = find((k) => steps[k].msg === 'term.done');
	const flipDone = find((k) => steps[k].msg === 'flip.done');
	const lastRead = (from: number) => {
		let k = from;
		while (steps[k + 1]?.msg === 'sum.read') k++;
		return k;
	};
	const firstRead = find((k) => steps[k].msg === 'sum.read');
	return {
		built: find((k) => steps[k].msg === 'build.full'),
		read2: lastRead(firstRead), // second read of sum(3, 4)
		term1: firstTerm,
		answer1: firstAskDone,
		write4: flipDone - 1,
		answer2: steps.length - 1,
		count: steps.length,
	};
}

const T = {
	en: {
		over: 'rows 1..{r} × columns 1..{c}: each cell shows the bit cell whose block holds it',
		up: 'bit cells that add({r}, {c}, d) writes',
		blocks: 'blocks of',
		cell: 'the updated cell ({r}, {c}), also bit[{r}][{c}]',
		others: 'other bit cells whose block contains ({r}, {c})',
	},
	vi: {
		over: 'hàng 1..{r} × cột 1..{c}: mỗi ô ghi ô bit có khối chứa nó',
		up: 'các ô bit mà add({r}, {c}, d) ghi vào',
		blocks: 'khối của',
		cell: 'ô được cập nhật ({r}, {c}), cũng là bit[{r}][{c}]',
		others: 'các ô bit khác có khối chứa ({r}, {c})',
	},
};
const fill = (s: string, v: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** Overview: sum(7, 6) on an 8 × 8 grid is glued from popcount(7) × popcount(6) = 3 × 2 blocks. */
export const OVERVIEW = { n: 8, r: 7, c: 6, ur: 3, uc: 5 };
export function overviewMatrix(lang: Lang) {
	const { n, r, c } = OVERVIEW;
	const rowsPath = downPath(r);
	const colsPath = downPath(c);
	const rows: string[][] = Array.from({ length: n }, () => Array<string>(n).fill(''));
	const marks: Record<string, Mark | undefined> = {};
	rowsPath.forEach((i, bi) =>
		colsPath.forEach((j, bj) => {
			const b = blockOf(i, j);
			for (let y = b.r1; y <= b.r2; y++)
				for (let x = b.c1; x <= b.c2; x++) {
					rows[y - 1][x - 1] = `${i},${j}`;
					marks[`${y - 1},${x - 1}`] = (bi + bj) % 2 ? 'candidate' : 'visited';
				}
		}),
	);
	const heads = Array.from({ length: n }, (_, k) => k + 1);
	const names = (parity: number) =>
		rowsPath.flatMap((i, bi) => colsPath.filter((_, bj) => (bi + bj) % 2 === parity).map((j) => `bit[${i}][${j}]`)).join(', ');
	return {
		matrix: { rows, rowHeaders: heads, colHeaders: heads, marks, cellWidth: 34, cellHeight: 28, minScale: 0.8, caption: fill(T[lang].over, { r, c }) },
		legend: [
			{ mark: 'visited' as Mark, label: `${T[lang].blocks} ${names(0)}` },
			{ mark: 'candidate' as Mark, label: `${T[lang].blocks} ${names(1)}` },
		],
		blocks: rowsPath.length * colsPath.length,
		terms: rowsPath.flatMap((i) => colsPath.map((j) => `bit[${i}][${j}]`)),
	};
}

/** The cells an update writes on the same 8 × 8 grid: (up path of the row) × (up path of the column). */
export function updateMatrix(lang: Lang) {
	const { n, ur, uc } = OVERVIEW;
	const rp = upPath(ur, n);
	const cp = upPath(uc, n);
	const rows: string[][] = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (rp.includes(y + 1) && cp.includes(x + 1) ? `${y + 1},${x + 1}` : '')));
	const marks: Record<string, Mark | undefined> = { [`${ur - 1},${uc - 1}`]: 'active' };
	for (const i of rp) for (const j of cp) if (!(i === ur && j === uc)) marks[`${i - 1},${j - 1}`] = 'visited';
	const heads = Array.from({ length: n }, (_, k) => k + 1);
	return {
		matrix: { rows, rowHeaders: heads, colHeaders: heads, marks, cellWidth: 34, cellHeight: 28, minScale: 0.8, caption: fill(T[lang].up, { r: ur, c: uc }) },
		legend: [
			{ mark: 'active' as Mark, label: fill(T[lang].cell, { r: ur, c: uc }) },
			{ mark: 'visited' as Mark, label: fill(T[lang].others, { r: ur, c: uc }) },
		],
		writes: rp.length * cp.length,
		rowsPath: rp,
		colsPath: cp,
	};
}

/** Numbers of How Far It Scales (CSES Forest Queries II: n = 1000, q = 2e5) and of the variants. */
export function scaleNumbers() {
	const n = 1000;
	const q = 200000;
	const down = maxDown(n); // most iterations of one prefix loop
	const up = maxUp(n);
	const queryReads = 4 * down * down;
	const updateWrites = up * up;
	const table = tableBytes(n, n, 8); // (n + 1)^2 long long
	const rowHeaders = (n + 1) * 24; // one std::vector header per row (libstdc++, 64-bit)
	const solutionBytes = 2 * (table + rowHeaders); // bit + the 0/1 grid copy, both long long
	const mstN = 200000;
	const mstValues = mergeSortTreeValues(mstN);
	const mstNodes = maxNode(mstN);
	return {
		n,
		q,
		down,
		up,
		queryReads,
		updateWrites,
		worstOps: q * queryReads,
		bruteOps: q * n * n,
		buildOps: 3 * n * n,
		addBuildOps: n * n * up * up,
		table,
		tableInt: tableBytes(n, n, 4),
		rowHeaders,
		solutionBytes,
		grid5000: tableBytes(5000, 5000, 8),
		grid5000Int: tableBytes(5000, 5000, 4),
		grid1e4: tableBytes(10000, 10000, 8),
		// merge-sort tree on n = 2e5 ints
		mstN,
		mstValues,
		mstValueBytes: mstValues * 4,
		mstHeaders: 4 * mstN * 24,
		// 2D segment tree, 4n x 4m long long nodes at n = m = 1000
		seg2dBytes: 4 * n * 4 * n * 8,
		seg2dIterBytes: 2 * n * 2 * n * 8,
		mstNodes,
		// the limits table: grid side -> (max prefix-loop length, Fenwick reads for q questions, brute cells)
		limits: [100, 1000, 5000].map((side) => ({ side, down: maxDown(side), fenwick: q * 4 * maxDown(side) ** 2, brute: q * side * side, bytes: tableBytes(side, side, 8) })),
		rangeAddBytes: 4 * tableBytes(n, n, 8),
	};
}
