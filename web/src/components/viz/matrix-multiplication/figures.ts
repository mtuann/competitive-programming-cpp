/**
 * Static figures and printed numbers of the Matrix Multiplication page (EN and VI import the same functions).
 * Step figures are steps of matMulSteps on the worked example, picked by message and indices;
 * the overview is a hand-built state of the same grid; scale() feeds How Far It Scales.
 * matmul.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, grid, layout, matMulSteps, product, type Order } from './matmul';

export const steps = (order: Order = 'ikj'): Step<DpTableState>[] => collect(matMulSteps(EXAMPLE.A, EXAMPLE.B, order));

/** Indices of the step figures. */
export function stepIndex(S: Step<DpTableState>[], order: Order = 'ikj'): Record<string, number> {
	const find = (msg: string, pred: (s: Step<DpTableState>) => boolean = () => true) => S.findIndex((s) => s.msg === msg && pred(s));
	if (order === 'ikj')
		return {
			first: find('add', (s) => s.vars?.k === 0 && s.vars?.j === 0),
			k0: find('add', (s) => s.vars?.i === 0 && s.vars?.k === 0 && s.vars?.j === 1),
			k2: find('add', (s) => s.vars?.i === 0 && s.vars?.k === 2 && s.vars?.j === 1),
			row0: find('store', (s) => s.vars?.i === 0),
			end: S.length - 1,
		};
	return { c11: find('cell', (s) => s.vars?.i === 1 && s.vars?.j === 1 && s.vars?.k === 2), end: S.length - 1 };
}

export function legend(lang: Lang) {
	return lang === 'en'
		? [
				{ mark: 'active' as Mark, label: 'entry of C being updated' },
				{ mark: 'visited' as Mark, label: 'A[i][k] and B[k][j] it reads' },
				{ mark: 'range' as Mark, label: 'part of B the inner loop walks' },
				{ mark: 'done' as Mark, label: 'final entry of C' },
			]
		: [
				{ mark: 'active' as Mark, label: 'phần tử của C đang cập nhật' },
				{ mark: 'visited' as Mark, label: 'A[i][k] và B[k][j] được đọc' },
				{ mark: 'range' as Mark, label: 'phần của B mà vòng lặp trong đi qua' },
				{ mark: 'done' as Mark, label: 'phần tử cuối cùng của C' },
			];
}

/** Overview: C[1][1] = row 1 of A times column 1 of B = 4·8 + 5·10 + 6·12 = 154. */
export function overview(lang: Lang): { state: DpTableState; caption: string; legend: { mark: Mark; label: string }[] } {
	const { A, B } = EXAMPLE;
	const L = layout(A, B);
	const C = product(A, B);
	const marks: Record<string, Mark> = {};
	for (let k = 0; k < L.m; k++) {
		marks[`${L.a(1, k)[0]},${L.a(1, k)[1]}`] = 'range';
		marks[`${L.b(k, 1)[0]},${L.b(k, 1)[1]}`] = 'range';
	}
	const state: DpTableState = {
		cells: grid(A, B, C),
		rowHeaders: L.rowHeaders,
		colHeaders: L.colHeaders,
		corner: '',
		active: L.c(1, 1),
		arrows: [],
		marks,
	};
	const caption = {
		en: 'B (3 × 2) top right, A (2 × 3) bottom left, C = A · B (2 × 2) bottom right. Each entry of C is a row of A times a column of B: C[1][1] = 4·8 + 5·10 + 6·12 = 32 + 50 + 72 = 154. Four entries, three products each: 12 multiplications.',
		vi: 'B (3 × 2) ở trên bên phải, A (2 × 3) ở dưới bên trái, C = A · B (2 × 2) ở dưới bên phải. Mỗi phần tử của C là một hàng của A nhân với một cột của B: C[1][1] = 4·8 + 5·10 + 6·12 = 32 + 50 + 72 = 154. Bốn phần tử, mỗi phần tử ba tích: 12 phép nhân.',
	}[lang];
	const legendItems =
		lang === 'en'
			? [
					{ mark: 'range' as Mark, label: 'row 1 of A, column 1 of B' },
					{ mark: 'active' as Mark, label: 'C[1][1], their dot product' },
				]
			: [
					{ mark: 'range' as Mark, label: 'hàng 1 của A, cột 1 của B' },
					{ mark: 'active' as Mark, label: 'C[1][1], tích vô hướng của chúng' },
				];
	return { state, caption, legend: legendItems };
}

/** How Far It Scales: multiply-adds and bytes of three n x n long long matrices (payload only). */
export function scale() {
	return [250, 500, 1000, 1024, 2000].map((n) => ({ n, products: n ** 3, bytes3: 3 * n * n * 8 }));
}

/** Largest number of products (each at most (MOD-1)^2) that fit in an unsigned 64-bit accumulator holding < MOD. */
export function safeProducts(mod: bigint): bigint {
	return ((1n << 64n) - 1n - (mod - 1n)) / ((mod - 1n) * (mod - 1n));
}
