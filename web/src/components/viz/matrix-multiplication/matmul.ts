/**
 * Model and visualizer steps of the Matrix Multiplication page (dp-table engine). One grid holds the three
 * matrices in the classic layout: B (m x p) top right, A (n x m) bottom left, C (n x p) bottom right, so that
 * C[i][j] sits in the row of A's row i and the column of B's column j. Two orders run the template's own lines:
 * 'ikj' = mat_mul (one row of accumulators, the inner loop walks a row of B), 'ijk' = mat_mul_naive (the inner
 * loop walks a column of B). Every value is exact (BigInt) modulo 998244353.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/matrix-multiplication.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

export const MOD = 998244353n;
export type Order = 'ikj' | 'ijk';
export type Mat = number[][];

export const CODE: Record<Order, string> = {
	ikj: extractBlock(template, 'Mat mat_mul(const Mat& A, const Mat& B)'),
	ijk: extractBlock(template, 'Mat mat_mul_naive(const Mat& A, const Mat& B)'),
};

/** Worked example: a 2 x 3 times 3 x 2 product, C = [[58, 64], [139, 154]]. */
export const EXAMPLE = {
	A: [
		[1, 2, 3],
		[4, 5, 6],
	] as Mat,
	B: [
		[7, 8],
		[9, 10],
		[11, 12],
	] as Mat,
};

/** Reference product (exact, mod MOD). */
export function product(A: Mat, B: Mat): Mat {
	return A.map((row) => B[0].map((_, j) => Number(row.reduce((s, a, k) => (s + BigInt(a) * BigInt(B[k][j])) % MOD, 0n))));
}

export const messages: Messages = {
	en: {
		row: 'Row i = {i} of C: the {p} accumulators acc[0..{pm}] start at 0.',
		add: 'k = {k}, j = {j}: acc[{j}] += A[{i}][{k}] · B[{k}][{j}] = {a} · {b}, so acc[{j}] = {v}. The inner loop walks row {k} of B from left to right.',
		reduce: 'k = {k}: 16 products were added since the last reduction, so every acc[j] is reduced modulo 998244353.',
		store: 'Row {i} is done: C[{i}][j] = acc[j] % MOD for every j, here {row}.',
		cell: 'C[{i}][{j}] += A[{i}][{k}] · B[{k}][{j}] = {a} · {b}, so C[{i}][{j}] = {v}. The inner loop walks column {j} of B from top to bottom.',
		done: 'C = A · B is complete: {n} · {m} · {p} = {cnt} products, one for every triple (i, k, j).',
	},
	vi: {
		row: 'Hàng i = {i} của C: {p} bộ cộng dồn acc[0..{pm}] bắt đầu từ 0.',
		add: 'k = {k}, j = {j}: acc[{j}] += A[{i}][{k}] · B[{k}][{j}] = {a} · {b}, nên acc[{j}] = {v}. Vòng lặp trong đi dọc hàng {k} của B từ trái sang phải.',
		reduce: 'k = {k}: đã cộng 16 tích kể từ lần rút gọn trước, nên mọi acc[j] được lấy modulo 998244353.',
		store: 'Hàng {i} xong: C[{i}][j] = acc[j] % MOD với mọi j, ở đây là {row}.',
		cell: 'C[{i}][{j}] += A[{i}][{k}] · B[{k}][{j}] = {a} · {b}, nên C[{i}][{j}] = {v}. Vòng lặp trong đi dọc cột {j} của B từ trên xuống dưới.',
		done: 'C = A · B đã xong: {n} · {m} · {p} = {cnt} phép nhân, mỗi bộ ba (i, k, j) một phép.',
	},
};

/** Grid geometry: B occupies rows 0..m-1, A and C rows m..m+n-1; A columns 0..m-1, B and C columns m..m+p-1. */
export function layout(A: Mat, B: Mat) {
	const n = A.length;
	const m = B.length;
	const p = B[0].length;
	const a = (i: number, k: number): [number, number] => [m + i, k];
	const b = (k: number, j: number): [number, number] => [k, m + j];
	const c = (i: number, j: number): [number, number] => [m + i, m + j];
	const rowHeaders = [...Array.from({ length: m }, (_, k) => `k=${k}`), ...Array.from({ length: n }, (_, i) => `i=${i}`)];
	const colHeaders = [...Array.from({ length: m }, (_, k) => `k=${k}`), ...Array.from({ length: p }, (_, j) => `j=${j}`)];
	return { n, m, p, a, b, c, rowHeaders, colHeaders };
}

/** The grid with A and B filled in, C given (null = not computed yet). */
export function grid(A: Mat, B: Mat, C: (number | null)[][]): (string | number | null)[][] {
	const { n, m, p } = layout(A, B);
	const g: (string | number | null)[][] = Array.from({ length: m + n }, () => Array(m + p).fill(''));
	for (let k = 0; k < m; k++) for (let j = 0; j < p; j++) g[k][m + j] = B[k][j];
	for (let i = 0; i < n; i++) {
		for (let k = 0; k < m; k++) g[m + i][k] = A[i][k];
		for (let j = 0; j < p; j++) g[m + i][m + j] = C[i][j];
	}
	return g;
}

const key = (c: [number, number]) => `${c[0]},${c[1]}`;

export function* matMulSteps(A: Mat, B: Mat, order: Order): Generator<Step<DpTableState>> {
	const L = layout(A, B);
	const { n, m, p } = L;
	const line = lineFinder(CODE[order]);
	const C: (number | null)[][] = Array.from({ length: n }, () => Array(p).fill(null));
	const done: [number, number][] = [];
	const base = (marks: Record<string, Mark>, active?: [number, number], reads: [number, number][] = []): DpTableState => ({
		cells: grid(A, B, C),
		rowHeaders: L.rowHeaders,
		colHeaders: L.colHeaders,
		corner: '',
		active: active ?? null,
		reads: reads.map((at) => ({ at })),
		arrows: [],
		path: [...done],
		marks,
	});
	if (order === 'ikj') {
		for (let i = 0; i < n; i++) {
			const acc = Array<bigint>(p).fill(0n);
			for (let j = 0; j < p; j++) C[i][j] = 0;
			const rowMarks: Record<string, Mark> = {};
			for (let j = 0; j < p; j++) rowMarks[key(L.c(i, j))] = 'range';
			yield { state: base(rowMarks), line: line('fill(acc.begin()'), msg: 'row', vars: { i }, args: { p, pm: p - 1 } };
			for (let k = 0; k < m; k++) {
				for (let j = 0; j < p; j++) {
					acc[j] += BigInt(A[i][k]) * BigInt(B[k][j]);
					C[i][j] = Number(acc[j]);
					const marks: Record<string, Mark> = {};
					for (let jj = 0; jj < p; jj++) if (jj !== j) marks[key(L.b(k, jj))] = 'range'; // the read cell keeps its read mark
					yield {
						state: base(marks, L.c(i, j), [L.a(i, k), L.b(k, j)]),
						line: line('acc[j] += x * b[j];'),
						msg: 'add',
						vars: { i, k, j, [`acc[${j}]`]: Number(acc[j]) },
						args: { a: A[i][k], b: B[k][j], v: Number(acc[j]) },
					};
				}
				if ((k & 15) === 15) {
					for (let j = 0; j < p; j++) {
						acc[j] %= MOD;
						C[i][j] = Number(acc[j]);
					}
					yield { state: base({}), line: line('acc[j] %= MOD;'), msg: 'reduce', vars: { i, k } };
				}
			}
			for (let j = 0; j < p; j++) {
				C[i][j] = Number(acc[j] % MOD);
				done.push(L.c(i, j));
			}
			yield { state: base({}), line: line('C[i][j] = acc[j] % MOD;'), msg: 'store', vars: { i }, args: { row: `[${C[i].join(', ')}]` } };
		}
	} else {
		for (let i = 0; i < n; i++)
			for (let j = 0; j < p; j++) {
				let s = 0n;
				C[i][j] = 0;
				for (let k = 0; k < m; k++) {
					s = (s + BigInt(A[i][k]) * BigInt(B[k][j])) % MOD;
					C[i][j] = Number(s);
					const marks: Record<string, Mark> = {};
					for (let kk = 0; kk < m; kk++) if (kk !== k) marks[key(L.b(kk, j))] = 'range';
					yield {
						state: base(marks, L.c(i, j), [L.a(i, k), L.b(k, j)]),
						line: line('C[i][j] = (C[i][j] + A[i][k] * B[k][j]) % MOD;'),
						msg: 'cell',
						vars: { i, j, k, [`C[${i}][${j}]`]: Number(s) },
						args: { a: A[i][k], b: B[k][j], v: Number(s) },
					};
				}
				done.push(L.c(i, j));
			}
	}
	yield { state: base({}), line: line('return C;'), msg: 'done', vars: {}, args: { n, m, p, cnt: n * m * p } };
}

/** Parse "1 2 3; 4 5 6 | 7 8; 9 10; 11 12": rows separated by ';', A and B by '|'. Null on bad input. */
export function parseInput(s: string, maxDim = 4, maxVal = 99): { A: Mat; B: Mat } | null {
	const parts = s.split('|');
	if (parts.length !== 2) return null;
	const mat = (t: string): Mat | null => {
		const rows = t
			.split(';')
			.map((r) => r.trim())
			.filter(Boolean)
			.map((r) => r.split(/[\s,]+/).filter(Boolean).map(Number));
		if (!rows.length || rows.length > maxDim) return null;
		const w = rows[0].length;
		if (!w || w > maxDim || rows.some((r) => r.length !== w || r.some((x) => !Number.isInteger(x) || x < 0 || x > maxVal))) return null;
		return rows;
	};
	const A = mat(parts[0]);
	const B = mat(parts[1]);
	if (!A || !B || A[0].length !== B.length) return null;
	return { A, B };
}
export const formatInput = (A: Mat, B: Mat) => `${A.map((r) => r.join(' ')).join('; ')} | ${B.map((r) => r.join(' ')).join('; ')}`;

/** Unsigned 64-bit simulation of the template's accumulator with a reduction every `period` products. */
export function lazyAccumulate(values: bigint[], period: number): bigint {
	const W = 1n << 64n;
	let acc = 0n;
	values.forEach((x, k) => {
		acc = (acc + x) % W;
		if (k % period === period - 1) acc %= MOD;
	});
	return acc % MOD;
}
