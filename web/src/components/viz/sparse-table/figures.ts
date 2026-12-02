/**
 * Static figures of the Sparse Table page (EN and VI), computed from sparse-table.ts (the template's build and
 * query): the overview strip with the two overlapping blocks, the step figures (picked steps of the same
 * generator the visualizer plays), the sum counterexample, the gcd and Euler-tour examples. Numbers in the
 * prose are asserted by figures.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { buildTable, query, sparseTable, ST_EXAMPLE } from './sparse-table';

const T = {
	en: { a: 'a', block: 'st[{k}][{i}] = {v}', range: 'the query range', both: 'covered by both blocks', ans: 'the answer', sum: 'sum of a block', twice: 'counted twice by sum', E: 'Euler tour E', D: 'depth D', rng: 'D[2..4]: minimum depth 1 at E[3] = 1' },
	vi: { a: 'a', block: 'st[{k}][{i}] = {v}', range: 'đoạn truy vấn', both: 'bị cả hai khối phủ', ans: 'đáp án', sum: 'tổng của một khối', twice: 'bị phép tổng đếm hai lần', E: 'Euler tour E', D: 'độ sâu D', rng: 'D[2..4]: độ sâu nhỏ nhất 1 tại E[3] = 1' },
} as const;
const fill = (s: string, v: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

/** All steps of the worked example (built once, shared by the step figures). */
export function workedSteps(lang: Lang): Step<DpTableState>[] {
	return collect(sparseTable(ST_EXAMPLE, lang));
}

/** Indices of the steps shown in the worked example. */
export function workedFigureSteps() {
	const s = workedSteps('en');
	const find = (p: (x: Step<DpTableState>) => boolean) => s.findIndex(p);
	return {
		total: s.length,
		row0: find((x) => x.msg === 'row0'),
		cell12: find((x) => x.msg === 'cell' && x.vars?.k === 1 && x.vars?.i === 2),
		cell14: find((x) => x.msg === 'cell' && x.vars?.k === 1 && x.vars?.i === 4),
		cell20: find((x) => x.msg === 'cell' && x.vars?.k === 2 && x.vars?.i === 0),
		built: find((x) => x.msg === 'built'),
		q15: find((x) => x.msg === 'query' && x.vars?.l === 1 && x.vars?.r === 5),
		q45: find((x) => x.msg === 'query.same' && x.vars?.l === 4),
		q02: find((x) => x.msg === 'query' && x.vars?.l === 0 && x.vars?.r === 2),
	};
}

/** F1: the query [1, 5] on the worked example as two overlapping blocks of length 4 over the array. */
export function overview(lang: Lang) {
	const t = T[lang];
	const a = ST_EXAMPLE.a;
	const tb = buildTable(a);
	const q = query(tb, 1, 5);
	const marks: Record<number, Mark | undefined> = {};
	for (let i = 1; i <= 5; i++) marks[i] = 'range';
	for (let i = q.j; i <= 1 + (1 << q.k) - 1; i++) marks[i] = 'visited';
	marks[a.indexOf(q.ans)] = 'done';
	return {
		strip: {
			values: [...a],
			marks,
			title: t.a,
			brackets: [
				{ from: 1, to: 1 + (1 << q.k) - 1, label: fill(t.block, { k: q.k, i: 1, v: q.left }) },
				{ from: q.j, to: 5, label: fill(t.block, { k: q.k, i: q.j, v: q.right }) },
			],
		},
		legend: [
			{ mark: 'range' as Mark, label: t.range },
			{ mark: 'visited' as Mark, label: t.both },
			{ mark: 'done' as Mark, label: t.ans },
		],
	};
}

/** F4: the same two blocks with sum on [5, 2, 7, 1, 3], query [0, 4]: the overlap is added twice. */
export function sumCounterexample(lang: Lang) {
	const t = T[lang];
	const a = [5, 2, 7, 1, 3];
	const s = (l: number, r: number) => a.slice(l, r + 1).reduce((x, y) => x + y, 0);
	const marks: Record<number, Mark | undefined> = { 0: 'range', 4: 'range', 1: 'bad', 2: 'bad', 3: 'bad' };
	return {
		strip: {
			values: a,
			marks,
			title: t.a,
			brackets: [
				{ from: 0, to: 3, label: `${t.sum} = ${s(0, 3)}` },
				{ from: 1, to: 4, label: `${t.sum} = ${s(1, 4)}` },
			],
		},
		legend: [
			{ mark: 'range' as Mark, label: t.range },
			{ mark: 'bad' as Mark, label: t.twice },
		],
		trueSum: s(0, 4),
		formula: s(0, 3) + s(1, 4),
	};
}

/** Euler tour + depth of the old page's tree, with the range D[first[3]..first[4]]. */
export const EULER = { E: [0, 1, 3, 1, 4, 1, 0, 2, 5, 2, 0], D: [0, 1, 2, 1, 2, 1, 0, 1, 2, 1, 0] };
export function eulerFigure(lang: Lang) {
	const t = T[lang];
	const first = (v: number) => EULER.E.indexOf(v);
	const l = first(3);
	const r = first(4);
	let best = l;
	for (let i = l; i <= r; i++) if (EULER.D[i] < EULER.D[best]) best = i;
	const marks: Record<number, Mark | undefined> = {};
	for (let i = l; i <= r; i++) marks[i] = 'range';
	marks[best] = 'done';
	return {
		E: { values: EULER.E, marks, title: t.E },
		D: { values: EULER.D, marks, title: t.D, caption: t.rng },
		l,
		r,
		lca: EULER.E[best],
	};
}
