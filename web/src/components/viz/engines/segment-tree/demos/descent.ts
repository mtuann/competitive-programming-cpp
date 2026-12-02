/**
 * Demo: descent on a max tree, "first index i ≥ l with a[i] ≥ x". There is no descent template in
 * templates/ yet: the code panel is a sketch in the numbering of the recursive template (see common.ts).
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, shapeOf, type Chip, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, DESCENT_CODE, legendOf, parseArray, parseInt1, randomArray, seg } from './common';

export interface DescentInput {
	a: number[];
	x: number;
	/** Search starts at index l. */
	l: number;
}

const line = lineFinder(DESCENT_CODE);
export const DESCENT_LINES = {
	test: line('if (rx <= l || mx[v] < x)'),
	fail: line('return -1;'),
	leaf: line('return lx;'),
	left: line('int res = first_at_least(v * 2,'),
	right: line('res = first_at_least(v * 2 + 1'),
	ret: line('return res;'),
};

export function bruteFirstAtLeast(a: number[], x: number, l: number): number {
	for (let i = l; i < a.length; i += 1) if (a[i] >= x) return i;
	return -1;
}

export function* descentRun({ a, x, l }: DescentInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const shape = shapeOf(a.length, 'recursive');
	const c = new SegCanvas(shape, {
		title: t.maxTree,
		legend: legendOf(lang, [
			['candidate', 'partial'],
			['done', 'used'],
			['muted', 'pruned'],
		]),
	});
	const mx = buildValues(shape, 'max', a);
	for (const [id, v] of Object.entries(mx)) c.values[Number(id)] = v;
	const stack: Chip[] = [];
	let found = -1;
	let visited = 0;
	const frame = (cur?: number): StFrame =>
		c.frame({
			array: {
				title: t.array,
				values: a,
				marks: Object.fromEntries(a.map((_, i) => [i, i === found ? 'done' : i < l ? 'muted' : undefined])),
				bracket: { from: l, to: a.length - 1, label: `i ≥ ${l}` },
				pointers: found >= 0 ? [{ at: found, label: t.found, mark: 'done' }] : [],
			},
			pointers: cur !== undefined ? { [cur]: { text: `v=${cur}`, mark: 'active' } } : {},
			edgeMarks: cur !== undefined && cur !== 1 ? { [cur]: 'active' } : {},
			stack: { title: t.stack, items: stack },
			stats: [
				{ label: 'x', value: x },
				{ label: 'l', value: l },
				{ label: lang === 'en' ? 'nodes visited' : 'số nút đã thăm', value: visited },
			],
			result: { answer: found },
		});

	yield { state: frame(), line: DESCENT_LINES.test, msg: 'start', args: { x, l } };

	function* rec(v: number, lx: number, rx: number): Generator<StStep, number> {
		visited += 1;
		stack.push({ text: String(v), sub: seg(lx, rx), mark: 'active' });
		const args = { v, seg: seg(lx, rx), max: mx[v], x, l };
		const vars = { v, lx, rx, 'mx[v]': mx[v] };
		if (rx <= l || mx[v] < x) {
			c.mark(v, 'muted');
			yield { state: frame(v), line: DESCENT_LINES.fail, msg: rx <= l ? 'left' : 'small', vars, args };
			stack.pop();
			return -1;
		}
		if (rx - lx === 1) {
			found = lx;
			c.mark(v, 'done');
			yield { state: frame(v), line: DESCENT_LINES.leaf, msg: 'leaf', vars, args: { ...args, i: lx } };
			stack.pop();
			return lx;
		}
		const mid = Math.floor((lx + rx) / 2);
		c.mark(v, 'candidate');
		yield { state: frame(v), line: DESCENT_LINES.left, msg: 'down', vars: { ...vars, mid }, args: { ...args, left: 2 * v } };
		stack[stack.length - 1].mark = 'candidate';
		let res: number = yield* rec(2 * v, lx, mid);
		if (res === -1) {
			stack[stack.length - 1].mark = 'active';
			yield { state: frame(v), line: DESCENT_LINES.right, msg: 'right', vars: { ...vars, mid, res }, args: { ...args, right: 2 * v + 1 } };
			stack[stack.length - 1].mark = 'candidate';
			res = yield* rec(2 * v + 1, mid, rx);
		}
		if (res >= 0) c.mark(v, 'done');
		stack.pop();
		return res;
	}
	const ans: number = yield* rec(1, 0, a.length);
	yield { state: frame(), line: DESCENT_LINES.ret, msg: ans >= 0 ? 'done' : 'none', vars: { res: ans }, args: { i: ans, x, l, visited, ai: ans >= 0 ? a[ans] : '' } };
}

export const descentMessages: Messages = {
	en: {
		start: 'Find the first index i ≥ {l} with a[i] ≥ {x}. Each node stores the max of its range, so one comparison tells whether the answer can be inside.',
		left: 'Node {v} owns {seg}, which ends before l = {l}: nothing there may be returned, so skip it.',
		small: 'Node {v} owns {seg} with max {max} < {x}: no element there is ≥ {x}, so skip the whole subtree.',
		leaf: 'Leaf {v} = a[{i}] passed the test: a[{i}] ≥ {x}. Return {i}.',
		down: 'Node {v} owns {seg} with max {max} ≥ {x}: an answer may be inside. Try the left child {left} first, since we want the smallest index.',
		right: 'The left child of {v} has no answer, so go right to node {right}.',
		done: 'Answer: index {i} (a[{i}] = {ai}). Only {visited} of the 2n − 1 nodes were visited: every pruned subtree is skipped with one comparison, O(log n).',
		none: 'No index i ≥ {l} has a[i] ≥ {x}: the answer is -1 ({visited} nodes visited).',
	},
	vi: {
		start: 'Tìm chỉ số i ≥ {l} nhỏ nhất có a[i] ≥ {x}. Mỗi nút lưu max của đoạn nó quản lý, nên một phép so sánh là biết đáp án có thể nằm trong đó hay không.',
		left: 'Nút {v} quản lý {seg}, kết thúc trước l = {l}: không được trả về phần tử nào ở đó, nên bỏ qua.',
		small: 'Nút {v} quản lý {seg} có max {max} < {x}: không phần tử nào ở đó ≥ {x}, nên bỏ qua cả cây con.',
		leaf: 'Lá {v} = a[{i}] thỏa điều kiện: a[{i}] ≥ {x}. Trả về {i}.',
		down: 'Nút {v} quản lý {seg} có max {max} ≥ {x}: đáp án có thể nằm trong đó. Thử con trái {left} trước, vì ta cần chỉ số nhỏ nhất.',
		right: 'Con trái của {v} không có đáp án, nên sang phải tới nút {right}.',
		done: 'Đáp án: chỉ số {i} (a[{i}] = {ai}). Chỉ thăm {visited} trong 2n − 1 nút: mỗi cây con bị cắt chỉ tốn một phép so sánh, O(log n).',
		none: 'Không có chỉ số i ≥ {l} nào có a[i] ≥ {x}: đáp án là -1 (đã thăm {visited} nút).',
	},
};

export const descentDemo: EngineDemo<DescentInput, StFrame> = {
	id: 'st-descent',
	code: DESCENT_CODE,
	messages: descentMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
		{ key: 'x', label: { en: 'x', vi: 'x' }, size: 'narrow' },
		{ key: 'l', label: { en: 'from l', vi: 'từ l' }, size: 'narrow' },
	],
	example: { a: [5, 3, 7, 2, 6, 1, 9, 4], x: 8, l: 1 },
	random: (rnd) => {
		const a = randomArray(rnd, 6, 12, 0, 20);
		return { a, x: Math.floor(rnd() * 22), l: Math.floor(rnd() * Math.ceil(a.length / 2)) };
	},
	format: ({ a, x, l }) => ({ a: a.join(' '), x: String(x), l: String(l) }),
	parse: (raw) => {
		const a = parseArray(raw.a);
		if (!a.ok) return a;
		const x = parseInt1(raw.x, -99, 99);
		if (x === null) return { ok: false, error: 'x' };
		const l = parseInt1(raw.l, 0, a.value.length - 1);
		if (l === null) return { ok: false, error: 'start' };
		return { ok: true, value: { a: a.value, x, l } };
	},
	run: descentRun,
};
