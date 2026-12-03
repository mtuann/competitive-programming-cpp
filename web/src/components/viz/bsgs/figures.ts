/**
 * Static figures and computed numbers of the BSGS / Discrete Log page (EN and VI share them).
 * Every number the page prints is computed here and asserted in bsgs.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, REDUCE_EXAMPLE, bsgsSteps, inverse, powMod, tableSize, trace } from './bsgs';

/** Overview: 2^x mod 29 written as a grid x = 6p + q (p = row, q = column); 10 sits at p = 3, q = 5. */
export function overview(lang: Lang): DpTableState {
	const { a, b, m } = EXAMPLE;
	const n = 6;
	const cells = Array.from({ length: 5 }, (_, p) => Array.from({ length: n }, (_, q) => powMod(a, p * n + q, m)));
	const marks: Record<string, Mark> = {};
	for (let q = 0; q < n; q++) marks[`0,${q}`] = 'visited';
	cells.forEach((row, p) => row.forEach((v, q) => v === b && (marks[`${p},${q}`] = 'done')));
	return {
		cells,
		rowHeaders: cells.map((_, p) => `p = ${p}`),
		colHeaders: Array.from({ length: n }, (_, q) => `q = ${q}`),
		corner: 'x = 6p + q',
		marks,
		title: lang === 'en' ? '2^x mod 29, one row per block of 6 exponents' : '2^x mod 29, mỗi hàng một khối 6 số mũ',
	};
}

export const exampleSteps = () => collect(bsgsSteps(EXAMPLE.a, EXAMPLE.b, EXAMPLE.m));
export const reduceSteps = () => collect(bsgsSteps(REDUCE_EXAMPLE.a, REDUCE_EXAMPLE.b, REDUCE_EXAMPLE.m));
/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const at = (msg: string, key?: string, v?: number) => s.findIndex((x) => x.msg === msg && (key === undefined || x.vars?.[key] === v));
	return {
		target: at('target'),
		babyDone: at('factor') - 1,
		factor: at('factor'),
		giant0: at('giant', 'p', 0),
		match: at('match'),
		done: s.length - 1,
		total: s.length,
	};
}
export function reduceIndex() {
	const s = reduceSteps();
	return { gcd: s.findIndex((x) => x.msg === 'gcd'), target: s.findIndex((x) => x.msg === 'target'), done: s.length - 1, total: s.length };
}

/** Counterexample: without an inverse, a^(pn) = b * a^q does not give a^(pn - q) = b. a = 2, b = 6, m = 8. */
export function counterexample(lang: Lang): DpTableState {
	const a = 2, b = 6, m = 8, n = 3;
	const left = Array.from({ length: n + 1 }, (_, q) => (b * powMod(a, q, m)) % m);
	const right = Array.from({ length: n + 1 }, (_, p) => powMod(a, p * n, m));
	const cells: (number | null)[][] = [left, right];
	const marks: Record<string, Mark> = { '0,2': 'bad', '1,1': 'bad' };
	return {
		cells,
		rowHeaders: [lang === 'en' ? 'b·a^q (q)' : 'b·a^q (q)', lang === 'en' ? 'a^(3p) (p)' : 'a^(3p) (p)'],
		colHeaders: ['0', '1', '2', '3'],
		corner: 'q / p',
		marks,
		title: lang === 'en' ? 'a = 2, b = 6, m = 8: a false match' : 'a = 2, b = 6, m = 8: một cặp khớp giả',
	};
}

/** Numbers of the page. */
export function numbers() {
	const t = trace(EXAMPLE.a, EXAMPLE.b, EXAMPLE.m);
	const r = trace(REDUCE_EXAMPLE.a, REDUCE_EXAMPLE.b, REDUCE_EXAMPLE.m);
	return {
		n29: t.n!,
		baby29: t.baby!,
		inv2: inverse(2, 29),
		factor29: t.factor!,
		giant29: t.giant!,
		matches29: t.matches!,
		answer29: t.answer,
		reduce: r.reduce,
		reduceTarget: r.target!,
		reduceMod: r.mod!,
		reduceRest: r.rest!,
		reduceAnswer: r.answer,
		/** sqrt-table sizes */
		n1e9: tableSize(1e9),
	};
}
