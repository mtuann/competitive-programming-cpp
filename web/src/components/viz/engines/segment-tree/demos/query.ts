/**
 * Demos: recursive range query on a sum tree and on a min tree, showing the canonical decomposition
 * (query of templates/data-structures/segment-tree-recursive-sum.cpp and query_min of
 * templates/data-structures/segment-tree-min-max-descent.cpp; 1-based, inclusive [l, r]).
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, combine, identity, showNum, type Chip, type Op, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, cseg, legendOf, minQueryCode, parseArray, parseInt1, randomArray, randomRange1, recShape, sumQueryCode } from './common';

export interface RangeInput {
	/** a[1..n] in order. */
	a: number[];
	/** Inclusive 1-based range [l, r] (the iterative demo reads it as 0-based half-open [l, r)). */
	l: number;
	r: number;
}

export const SUM_QUERY_CODE = sumQueryCode();
export const MIN_QUERY_CODE = minQueryCode();

function linesOf(code: string, op: 'sum' | 'min') {
	const line = lineFinder(code);
	return {
		outTest: line('if (r < tl || tr < l)'),
		out: line(op === 'sum' ? 'return 0;' : 'return INF;'),
		inTest: line('if (l <= tl && tr <= r)'),
		full: line(op === 'sum' ? 'return t[v];' : 'return mn[v];'),
		mid: line('int tm = (tl + tr) / 2;'),
		combine: line(op === 'sum' ? 'return query(2 * v' : 'return min(query_min('),
	};
}
export const SUM_QUERY_LINES = linesOf(SUM_QUERY_CODE, 'sum');
export const MIN_QUERY_LINES = linesOf(MIN_QUERY_CODE, 'min');

export function* rangeQueryRun({ a, l, r }: RangeInput, lang: Lang, op: 'sum' | 'min'): Generator<StStep> {
	const t = stLabels[lang];
	const L = op === 'sum' ? SUM_QUERY_LINES : MIN_QUERY_LINES;
	const shape = recShape(a.length);
	const c = new SegCanvas(shape, {
		title: op === 'sum' ? t.sumTree : t.minTree,
		interval: 'closed',
		legend: legendOf(lang, [
			['candidate', 'partial'],
			['done', 'used'],
			['muted', 'pruned'],
		]),
	});
	const vals = buildValues(shape, op, a);
	for (const [id, v] of Object.entries(vals)) c.values[Number(id)] = showNum(v);
	const name = op === 'sum' ? 't' : 'mn';
	let acc = identity(op as Op);
	const used: number[] = [];
	const accItems: Chip[] = [];
	const stack: Chip[] = [];
	const accTitle = () => `${t.answer} = ${showNum(acc)}`;
	let visited = 0;
	const frame = (cur?: number): StFrame =>
		c.frame({
			array: {
				title: t.array,
				values: a,
				marks: Object.fromEntries(a.map((_, i) => [i, i >= l - 1 && i < r ? (used.some((u) => shape.byId.get(u)!.cover.includes(i)) ? 'done' : 'range') : undefined])),
				bracket: { from: l - 1, to: r - 1, label: cseg(l, r) },
			},
			pointers: cur !== undefined ? { [cur]: { text: `v=${cur}`, mark: 'active' } } : {},
			edgeMarks: cur !== undefined && cur !== 1 ? { [cur]: 'active' } : {},
			acc: { title: accTitle(), items: accItems },
			stack: { title: t.stack, items: stack },
			stats: [
				{ label: 'l', value: l },
				{ label: 'r', value: r },
				{ label: lang === 'en' ? 'nodes visited' : 'số nút đã thăm', value: visited },
			],
			result: { answer: acc, used: [...used] },
		});

	const fn = op === 'sum' ? 'query' : 'query_min';
	yield { state: frame(), line: L.outTest, msg: 'start', args: { lr: cseg(l, r), fn } };

	function* rec(v: number, tl: number, tr: number): Generator<StStep> {
		visited += 1;
		const vars = { v, tl, tr, l, r };
		const args = { v, seg: cseg(tl, tr), lr: cseg(l, r), val: showNum(vals[v]), name };
		if (r < tl || tr < l) {
			c.mark(v, 'muted');
			stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
			yield { state: frame(v), line: L.out, msg: 'out', vars, args: { ...args, id: showNum(identity(op as Op)) } };
			stack.pop();
			return;
		}
		if (l <= tl && tr <= r) {
			acc = combine(op as Op, acc, vals[v]);
			used.push(v);
			accItems.push({ text: showNum(vals[v]), sub: `${v}: ${cseg(tl, tr)}`, mark: 'done' });
			c.mark(v, 'done');
			stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
			yield { state: frame(v), line: L.full, msg: 'full', vars, args: { ...args, acc: showNum(acc) } };
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		c.mark(v, 'candidate');
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		yield { state: frame(v), line: L.mid, msg: 'partial', vars: { ...vars, tm }, args };
		stack[stack.length - 1].mark = 'candidate';
		yield* rec(2 * v, tl, tm);
		yield* rec(2 * v + 1, tm + 1, tr);
		stack.pop();
	}
	yield* rec(1, 1, a.length);

	const perLevel = new Map<number, number>();
	for (const u of used) perLevel.set(shape.byId.get(u)!.depth, (perLevel.get(shape.byId.get(u)!.depth) ?? 0) + 1);
	yield {
		state: frame(),
		line: L.combine,
		msg: 'done',
		vars: { answer: showNum(acc) },
		args: { answer: showNum(acc), pieces: used.length, visited, most: Math.max(0, ...perLevel.values()), fn },
	};
}

const queryMessages = (opEn: string, opVi: string): Messages => ({
	en: {
		start: `{fn}(1, 1, n, l, r) on {lr}: walk down from the root. Each node is outside the range, inside it, or partly inside.`,
		out: `Node {v} owns {seg}, which misses {lr}: return {id} (the identity of ${opEn}) without going deeper.`,
		full: `Node {v} owns {seg}, fully inside {lr}: return {name}[{v}] = {val} as is. Answer so far: {acc}.`,
		partial: `Node {v} owns {seg}, partly inside {lr}: its value mixes in elements we must not count, so ask both children and combine with ${opEn}.`,
		done: `{fn} = {answer}. The range split into {pieces} fully covered nodes ({most} on the busiest level; never more than 2), and only {visited} nodes were visited: O(log n).`,
	},
	vi: {
		start: `{fn}(1, 1, n, l, r) trên {lr}: đi xuống từ gốc. Mỗi nút hoặc nằm ngoài đoạn, hoặc nằm trọn trong đoạn, hoặc giao một phần.`,
		out: `Nút {v} quản lý {seg}, không giao {lr}: trả về {id} (phần tử trung hòa của ${opVi}) và không đi sâu hơn.`,
		full: `Nút {v} quản lý {seg}, nằm trọn trong {lr}: trả về luôn {name}[{v}] = {val}. Kết quả tạm thời: {acc}.`,
		partial: `Nút {v} quản lý {seg}, chỉ giao một phần với {lr}: giá trị của nó lẫn cả phần tử không được tính, nên hỏi cả hai con rồi ghép bằng ${opVi}.`,
		done: `{fn} = {answer}. Đoạn được chia thành {pieces} nút nằm trọn (tầng nhiều nhất có {most} nút; không bao giờ quá 2), và chỉ thăm {visited} nút: O(log n).`,
	},
});

function parseRange(raw: Record<string, string>) {
	const a = parseArray(raw.a);
	if (!a.ok) return a;
	const n = a.value.length;
	const l = parseInt1(raw.l, 1, n);
	const r = parseInt1(raw.r, 1, n);
	if (l === null || r === null || l > r) return { ok: false as const, error: 'interval' };
	return { ok: true as const, value: { a: a.value, l, r } };
}

const rangeFields = [
	{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
	{ key: 'l', label: { en: 'l', vi: 'l' }, size: 'narrow' as const },
	{ key: 'r', label: { en: 'r', vi: 'r' }, size: 'narrow' as const },
];

const randomInput = (vlo: number, vhi: number) => (rnd: () => number): RangeInput => {
	const a = randomArray(rnd, 6, 12, vlo, vhi);
	const [l, r] = randomRange1(rnd, a.length);
	return { a, l, r };
};
const fmt = ({ a, l, r }: RangeInput) => ({ a: a.join(' '), l: String(l), r: String(r) });

export const sumQueryDemo: EngineDemo<RangeInput, StFrame> = {
	id: 'st-sum',
	code: SUM_QUERY_CODE,
	messages: queryMessages('+', '+'),
	errors: stErrors,
	fields: rangeFields,
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8], l: 2, r: 7 },
	random: randomInput(0, 9),
	format: fmt,
	parse: parseRange,
	run: (input, lang) => rangeQueryRun(input, lang, 'sum'),
};

export const minQueryDemo: EngineDemo<RangeInput, StFrame> = {
	id: 'st-min',
	code: MIN_QUERY_CODE,
	messages: queryMessages('min', 'min'),
	errors: stErrors,
	fields: rangeFields,
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8, 9, 0], l: 3, r: 9 },
	random: randomInput(-20, 40),
	format: fmt,
	parse: parseRange,
	run: (input, lang) => rangeQueryRun(input, lang, 'min'),
};
