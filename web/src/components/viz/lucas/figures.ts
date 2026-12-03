/**
 * Static figures and computed numbers of the Lucas Theorem page (EN and VI share them).
 * Every number the page prints is computed here and asserted in lucas.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, ZERO_EXAMPLE, binomExact, lucas, lucasSteps, pascalMod } from './lucas';

/** Overview: Pascal's triangle mod 3, rows 0..8. Nonzero entries are exactly the k whose base-3 digits are <= those of n. */
export function overview(lang: Lang): DpTableState {
	const cells = pascalMod(9, 3);
	const marks: Record<string, Mark> = {};
	cells.forEach((row, n) => row.forEach((v, k) => v !== null && (marks[`${n},${k}`] = v === 0 ? 'muted' : 'done')));
	return {
		cells,
		rowHeaders: cells.map((_, n) => `n = ${n}`),
		colHeaders: cells.map((_, k) => String(k)),
		corner: 'n \\ k',
		marks,
		title: lang === 'en' ? 'C(n, k) mod 3' : 'C(n, k) mod 3',
	};
}

export const exampleSteps = () => collect(lucasSteps(EXAMPLE.n, EXAMPLE.k, EXAMPLE.p));
export const zeroSteps = () => collect(lucasSteps(ZERO_EXAMPLE.n, ZERO_EXAMPLE.k, ZERO_EXAMPLE.p));
export function stepIndex() {
	const s = exampleSteps();
	return { start: 0, d0: 1, d1: 2, d2: 3, d3: 4, done: s.length - 1, total: s.length, zero: zeroSteps().length - 1 };
}

/** Counterexample: the factorial formula with n >= p. C(10, 5) mod 5: every factorial is 0, the answer is 2. */
export function counterexample(lang: Lang): DpTableState {
	const f = (x: number) => Number(binomExact(x, 0) * [...Array(x)].reduce((a: bigint, _, i) => a * BigInt(i + 1), 1n) % 5n);
	const cells = [[f(10), f(5), f(5), 0, Number(binomExact(10, 5) % 5n)]];
	return {
		cells,
		rowHeaders: ['mod 5'],
		colHeaders: ['10!', '5!', '5!', lang === 'en' ? 'formula' : 'công thức', 'C(10,5)'],
		corner: '',
		marks: { '0,0': 'bad', '0,1': 'bad', '0,2': 'bad', '0,3': 'bad', '0,4': 'done' },
		title: lang === 'en' ? 'n!/(k!(n−k)!) breaks when n ≥ p' : 'n!/(k!(n−k)!) hỏng khi n ≥ p',
	};
}

/** Motivating problem: the pyramid of "BWRW" (B, W, R = 0, 1, 2) and the coefficients C(3, i) mod 3. */
export function pyramid(lang: Lang): DpTableState {
	const base = [0, 1, 2, 1];
	const rows: number[][] = [base];
	while (rows[rows.length - 1].length > 1) {
		const r = rows[rows.length - 1];
		rows.push(r.slice(1).map((y, i) => (6 - r[i] - y) % 3));
	}
	const N = base.length;
	const name = (c: number) => 'BWR'[c];
	const cells: (string | number | null)[][] = rows.map((r) => Array.from({ length: N }, (_, i) => (i < r.length ? name(r[i]) : null)));
	cells.push(Array.from({ length: N }, (_, i) => Number(binomExact(N - 1, i) % 3n)));
	const marks: Record<string, Mark> = { [`${rows.length - 1},0`]: 'done' };
	cells[cells.length - 1].forEach((v, i) => (marks[`${cells.length - 1},${i}`] = v === 0 ? 'muted' : 'visited'));
	return {
		cells,
		rowHeaders: [...rows.map((_, i) => (lang === 'en' ? `level ${i}` : `tầng ${i}`)), 'C(3, i) mod 3'],
		colHeaders: Array.from({ length: N }, (_, i) => `i = ${i}`),
		corner: '',
		marks,
		title: lang === 'en' ? 'BWRW: the top is R' : 'BWRW: đỉnh là R',
	};
}

export function numbers() {
	const t = lucas(EXAMPLE.n, EXAMPLE.k, EXAMPLE.p);
	const z = lucas(ZERO_EXAMPLE.n, ZERO_EXAMPLE.k, ZERO_EXAMPLE.p);
	return { nd: t.nd, kd: t.kd, terms: t.terms, partial: t.partial, answer: t.answer, zeroAt: z.zeroAt, zeroKd: z.kd, exact: binomExact(EXAMPLE.n, EXAMPLE.k) % 7n };
}
