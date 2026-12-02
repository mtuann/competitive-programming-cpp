/**
 * Demos: recursive range query on a sum tree and on a min tree, showing the canonical decomposition
 * (range_sum of templates/data-structures/segment-tree-lazy-range-add-sum.cpp; min = the same function
 * with + → min).
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, combine, identity, shapeOf, showNum, type Chip, type Op, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, legendOf, minQueryCode, parseArray, parseInt1, randomArray, randomRange, seg, sumQueryCode } from './common';

export interface RangeInput {
	a: number[];
	l: number;
	/** Half-open: one past the last index. */
	r: number;
}

export const SUM_QUERY_CODE = sumQueryCode();
export const MIN_QUERY_CODE = minQueryCode();

function linesOf(code: string, op: 'sum' | 'min') {
	const line = lineFinder(code);
	return {
		outTest: line('if (r <= lx || rx <= l)'),
		out: line(op === 'sum' ? 'return 0;' : 'return INF;'),
		inTest: line('if (l <= lx && rx <= r)'),
		full: line(op === 'sum' ? 'return sum[v];' : 'return mn[v];'),
		mid: line('int mx = (lx + rx) / 2;'),
		combine: line(op === 'sum' ? 'return range_sum(v * 2' : 'return min(range_min('),
	};
}
export const SUM_QUERY_LINES = linesOf(SUM_QUERY_CODE, 'sum');
export const MIN_QUERY_LINES = linesOf(MIN_QUERY_CODE, 'min');

export function* rangeQueryRun({ a, l, r }: RangeInput, lang: Lang, op: 'sum' | 'min'): Generator<StStep> {
	const t = stLabels[lang];
	const L = op === 'sum' ? SUM_QUERY_LINES : MIN_QUERY_LINES;
	const shape = shapeOf(a.length, 'recursive');
	const c = new SegCanvas(shape, {
		title: op === 'sum' ? t.sumTree : t.minTree,
		legend: legendOf(lang, [
			['candidate', 'partial'],
			['done', 'used'],
			['muted', 'pruned'],
		]),
	});
	const vals = buildValues(shape, op, a);
	for (const [id, v] of Object.entries(vals)) c.values[Number(id)] = showNum(v);
	const name = op === 'sum' ? 'sum' : 'mn';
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
				marks: Object.fromEntries(a.map((_, i) => [i, i >= l && i < r ? (used.some((u) => shape.byId.get(u)!.cover.includes(i)) ? 'done' : 'range') : undefined])),
				bracket: { from: l, to: r - 1, label: seg(l, r) },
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

	yield { state: frame(), line: L.outTest, msg: 'start', args: { lr: seg(l, r), fn: op === 'sum' ? 'range_sum' : 'range_min' } };

	function* rec(v: number, lx: number, rx: number): Generator<StStep> {
		visited += 1;
		const vars = { v, lx, rx, l, r };
		const args = { v, seg: seg(lx, rx), lr: seg(l, r), val: showNum(vals[v]), name };
		if (r <= lx || rx <= l) {
			c.mark(v, 'muted');
			stack.push({ text: String(v), sub: seg(lx, rx), mark: 'active' });
			yield { state: frame(v), line: L.out, msg: 'out', vars, args: { ...args, id: showNum(identity(op as Op)) } };
			stack.pop();
			return;
		}
		if (l <= lx && rx <= r) {
			acc = combine(op as Op, acc, vals[v]);
			used.push(v);
			accItems.push({ text: showNum(vals[v]), sub: `${v}: ${seg(lx, rx)}`, mark: 'done' });
			c.mark(v, 'done');
			stack.push({ text: String(v), sub: seg(lx, rx), mark: 'active' });
			yield { state: frame(v), line: L.full, msg: 'full', vars, args: { ...args, acc: showNum(acc) } };
			stack.pop();
			return;
		}
		const mx = Math.floor((lx + rx) / 2);
		c.mark(v, 'candidate');
		stack.push({ text: String(v), sub: seg(lx, rx), mark: 'active' });
		yield { state: frame(v), line: L.mid, msg: 'partial', vars: { ...vars, mx }, args };
		stack[stack.length - 1].mark = 'candidate';
		yield* rec(2 * v, lx, mx);
		yield* rec(2 * v + 1, mx, rx);
		stack.pop();
	}
	yield* rec(1, 0, a.length);

	const perLevel = new Map<number, number>();
	for (const u of used) perLevel.set(shape.byId.get(u)!.depth, (perLevel.get(shape.byId.get(u)!.depth) ?? 0) + 1);
	yield {
		state: frame(),
		line: L.combine,
		msg: 'done',
		vars: { answer: showNum(acc) },
		args: { answer: showNum(acc), pieces: used.length, visited, most: Math.max(0, ...perLevel.values()), fn: op === 'sum' ? 'range_sum' : 'range_min' },
	};
}

const queryMessages = (opEn: string, opVi: string): Messages => ({
	en: {
		start: `{fn}(1, 0, n, l, r) on {lr}: walk down from the root. Each node is outside the range, inside it, or partly inside.`,
		out: `Node {v} owns {seg}, which misses {lr}: return {id} (the identity of ${opEn}) without going deeper.`,
		full: `Node {v} owns {seg}, fully inside {lr}: return {name}[{v}] = {val} as is. Answer so far: {acc}.`,
		partial: `Node {v} owns {seg}, partly inside {lr}: its value mixes in elements we must not count, so ask both children and combine with ${opEn}.`,
		done: `{fn} = {answer}. The range split into {pieces} fully covered nodes ({most} on the busiest level; never more than 2), and only {visited} nodes were visited: O(log n).`,
	},
	vi: {
		start: `{fn}(1, 0, n, l, r) trên {lr}: đi xuống từ gốc. Mỗi nút hoặc nằm ngoài đoạn, hoặc nằm trọn trong đoạn, hoặc giao một phần.`,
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
	const l = parseInt1(raw.l, 0, n - 1);
	const r = parseInt1(raw.r, 1, n);
	if (l === null || r === null || l >= r) return { ok: false as const, error: 'interval' };
	return { ok: true as const, value: { a: a.value, l, r } };
}

const rangeFields = [
	{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
	{ key: 'l', label: { en: 'l', vi: 'l' }, size: 'narrow' as const },
	{ key: 'r', label: { en: 'r (exclusive)', vi: 'r (không lấy)' }, size: 'narrow' as const },
];

const randomInput = (vlo: number, vhi: number) => (rnd: () => number): RangeInput => {
	const a = randomArray(rnd, 6, 12, vlo, vhi);
	const [l, r] = randomRange(rnd, a.length);
	return { a, l, r };
};
const fmt = ({ a, l, r }: RangeInput) => ({ a: a.join(' '), l: String(l), r: String(r) });

export const sumQueryDemo: EngineDemo<RangeInput, StFrame> = {
	id: 'st-sum',
	code: SUM_QUERY_CODE,
	messages: queryMessages('+', '+'),
	errors: stErrors,
	fields: rangeFields,
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8], l: 1, r: 7 },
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
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8, 9, 0], l: 2, r: 9 },
	random: randomInput(-20, 40),
	format: fmt,
	parse: parseRange,
	run: (input, lang) => rangeQueryRun(input, lang, 'min'),
};
