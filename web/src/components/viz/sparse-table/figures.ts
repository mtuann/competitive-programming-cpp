/**
 * Static figures of the Sparse Table page (EN and VI), computed from sparse-table.ts (the template's build and
 * query): the overview strip with the two overlapping blocks, the step figures (picked steps of the same
 * generator the visualizer plays), the sum counterexample, the gcd and Euler-tour examples. Numbers in the
 * prose are asserted by sparse-table.test.ts. Indices are 1-based (a[1..n], E[1..2n - 1]); strips are drawn with
 * indexBase 1, and their marks / brackets are positions (index - 1).
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { buildTable, query, sparseTable, ST_EXAMPLE } from './sparse-table';

const T = {
	en: { a: 'a', block: 'st[{k}][{i}] = {v}', range: 'the query range', both: 'covered by both blocks', ans: 'the answer', sum: 'sum of a block', twice: 'counted twice by sum', E: 'Euler tour E', D: 'depth D', rng: 'D[3..5]: minimum depth 1 at E[4] = 2' },
	vi: { a: 'a', block: 'st[{k}][{i}] = {v}', range: 'đoạn truy vấn', both: 'bị cả hai khối phủ', ans: 'đáp án', sum: 'tổng của một khối', twice: 'bị phép tổng đếm hai lần', E: 'Euler tour E', D: 'độ sâu D', rng: 'D[3..5]: độ sâu nhỏ nhất 1 tại E[4] = 2' },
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
		cell13: find((x) => x.msg === 'cell' && x.vars?.k === 1 && x.vars?.i === 3),
		cell15: find((x) => x.msg === 'cell' && x.vars?.k === 1 && x.vars?.i === 5),
		cell21: find((x) => x.msg === 'cell' && x.vars?.k === 2 && x.vars?.i === 1),
		built: find((x) => x.msg === 'built'),
		q26: find((x) => x.msg === 'query' && x.vars?.l === 2 && x.vars?.r === 6),
		q56: find((x) => x.msg === 'query.same' && x.vars?.l === 5),
		q13: find((x) => x.msg === 'query' && x.vars?.l === 1 && x.vars?.r === 3),
	};
}

/** F1: the query [2, 6] on the worked example as two overlapping blocks of length 4 over a[1..6]. */
export function overview(lang: Lang) {
	const t = T[lang];
	const a = ST_EXAMPLE.a;
	const tb = buildTable(a);
	const [l, r] = [2, 6];
	const q = query(tb, l, r);
	const at = (i: number) => i - 1; // index -> position in the strip
	const marks: Record<number, Mark | undefined> = {};
	for (let i = l; i <= r; i++) marks[at(i)] = 'range';
	for (let i = q.j; i <= l + (1 << q.k) - 1; i++) marks[at(i)] = 'visited';
	marks[a.indexOf(q.ans)] = 'done';
	return {
		strip: {
			values: [...a],
			indexBase: 1,
			marks,
			title: t.a,
			brackets: [
				{ from: at(l), to: at(l + (1 << q.k) - 1), label: fill(t.block, { k: q.k, i: l, v: q.left }) },
				{ from: at(q.j), to: at(r), label: fill(t.block, { k: q.k, i: q.j, v: q.right }) },
			],
		},
		legend: [
			{ mark: 'range' as Mark, label: t.range },
			{ mark: 'visited' as Mark, label: t.both },
			{ mark: 'done' as Mark, label: t.ans },
		],
	};
}

/** F4: the same two blocks with sum on a[1..5] = [5, 2, 7, 1, 3], query [1, 5]: the overlap is added twice. */
export function sumCounterexample(lang: Lang) {
	const t = T[lang];
	const a = [5, 2, 7, 1, 3];
	const s = (l: number, r: number) => a.slice(l - 1, r).reduce((x, y) => x + y, 0); // 1-based inclusive
	const marks: Record<number, Mark | undefined> = { 0: 'range', 4: 'range', 1: 'bad', 2: 'bad', 3: 'bad' };
	return {
		strip: {
			values: a,
			indexBase: 1,
			marks,
			title: t.a,
			brackets: [
				{ from: 0, to: 3, label: `${t.sum} = ${s(1, 4)}` },
				{ from: 1, to: 4, label: `${t.sum} = ${s(2, 5)}` },
			],
		},
		legend: [
			{ mark: 'range' as Mark, label: t.range },
			{ mark: 'bad' as Mark, label: t.twice },
		],
		trueSum: s(1, 5),
		formula: s(1, 4) + s(2, 5),
	};
}

/** Euler tour E[1..11] + depth D of the tree 1-2, 2-4, 2-5, 1-3, 3-6 (root 1), with the range D[first[4]..first[5]]. */
export const EULER = { E: [1, 2, 4, 2, 5, 2, 1, 3, 6, 3, 1], D: [0, 1, 2, 1, 2, 1, 0, 1, 2, 1, 0] };
export function eulerFigure(lang: Lang) {
	const t = T[lang];
	const first = (v: number) => EULER.E.indexOf(v) + 1; // 1-based position in E
	const l = first(4);
	const r = first(5);
	let best = l;
	for (let i = l; i <= r; i++) if (EULER.D[i - 1] < EULER.D[best - 1]) best = i;
	const marks: Record<number, Mark | undefined> = {};
	for (let i = l; i <= r; i++) marks[i - 1] = 'range';
	marks[best - 1] = 'done';
	return {
		E: { values: EULER.E, indexBase: 1, marks, title: t.E },
		D: { values: EULER.D, indexBase: 1, marks, title: t.D, caption: t.rng },
		l,
		r,
		best,
		lca: EULER.E[best - 1],
	};
}
