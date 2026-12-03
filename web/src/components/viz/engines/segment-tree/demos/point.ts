/**
 * Demo: recursive point update a[pos] = val (update of templates/data-structures/segment-tree-recursive-sum.cpp,
 * 1-based): walk from the root down to the leaf of pos, set it, then recompute every node on the way back up.
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, type Chip, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, cseg, legendOf, parseArray, parseInt1, randomArray, recShape, setCode } from './common';

export interface SetInput {
	/** a[1..n] in order. */
	a: number[];
	/** [position (1-based), new value] pairs, applied in order. */
	updates: [number, number][];
}

export const SET_CODE = setCode();
const line = lineFinder(SET_CODE);
export const SET_LINES = {
	head: line('void update(int v'),
	leafTest: line('if (tl == tr)'),
	leaf: line('t[v] = val;'),
	mid: line('int tm = (tl + tr) / 2;'),
	left: line('update(2 * v, tl, tm, pos, val);'),
	right: line('update(2 * v + 1, tm + 1, tr, pos, val);'),
	pull: line('t[v] = t[2 * v] + t[2 * v + 1];'),
};

export function* setRun({ a, updates }: SetInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const shape = recShape(n);
	const c = new SegCanvas(shape, {
		title: t.sumTree,
		interval: 'closed',
		legend: legendOf(lang, [
			['active', 'visit'],
			['visited', 'pathDown'],
			['done', 'path'],
		]),
	});
	const cur = [...a];
	for (const [id, v] of Object.entries(buildValues(shape, 'sum', cur))) c.values[Number(id)] = v;
	const stack: Chip[] = [];
	let focus = -1;
	const frame = (ptr?: number): StFrame =>
		c.frame({
			array: { title: t.array, values: cur, marks: focus > 0 ? { [focus - 1]: 'active' } : {} },
			pointers: ptr !== undefined ? { [ptr]: { text: `v=${ptr}`, mark: 'active' } } : {},
			edgeMarks: ptr !== undefined && ptr !== 1 ? { [ptr]: 'active' } : {},
			stack: { title: t.stack, items: stack },
			result: { values: { ...c.values }, array: [...cur] },
		});

	yield { state: frame(), line: SET_LINES.head, msg: 'start', args: { n } };
	let changed = 0;
	function* rec(v: number, tl: number, tr: number, pos: number, val: number): Generator<StStep> {
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		changed += 1;
		if (tl === tr) {
			const old = c.values[v];
			c.values[v] = val;
			cur[pos - 1] = val;
			c.mark(v, 'active');
			yield { state: frame(v), line: SET_LINES.leaf, msg: 'leaf', vars: { v, tl, tr }, args: { v, pos, old, val } };
			c.mark(v, 'done');
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		const goLeft = pos <= tm;
		c.mark(v, 'active');
		yield {
			state: frame(v),
			line: goLeft ? SET_LINES.left : SET_LINES.right,
			msg: goLeft ? 'left' : 'right',
			vars: { v, tl, tr, tm, pos },
			args: { v, seg: cseg(tl, tr), tm, pos, child: goLeft ? 2 * v : 2 * v + 1, half: goLeft ? cseg(tl, tm) : cseg(tm + 1, tr) },
		};
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		if (goLeft) yield* rec(2 * v, tl, tm, pos, val);
		else yield* rec(2 * v + 1, tm + 1, tr, pos, val);
		stack[stack.length - 1].mark = 'active';
		c.values[v] = Number(c.values[2 * v]) + Number(c.values[2 * v + 1]);
		c.mark(v, 'active');
		yield { state: frame(v), line: SET_LINES.pull, msg: 'pull', vars: { v, 't[v]': c.values[v] }, args: { v, seg: cseg(tl, tr), a: c.values[2 * v], b: c.values[2 * v + 1], s: c.values[v] } };
		c.mark(v, 'done');
		stack.pop();
	}
	for (const [pos, val] of updates) {
		c.clearMarks();
		focus = pos;
		changed = 0;
		yield { state: frame(), line: SET_LINES.head, msg: 'upd.start', args: { pos, val } };
		yield* rec(1, 1, n, pos, val);
		yield { state: frame(), line: SET_LINES.head, msg: 'upd.done', args: { pos, val, changed } };
		focus = -1;
	}
	c.clearMarks();
	yield { state: frame(), msg: 'end', args: { total: c.values[1] } };
}

export const setMessages: Messages = {
	en: {
		start: 'A sum tree over a[1..n], n = {n}. update(pos, val) sets a[pos] = val: only the nodes whose range contains pos are stale afterwards.',
		'upd.start': 'update({pos}, {val}): start at the root, node 1.',
		left: 'Node {v} owns {seg}; tm = {tm} and pos = {pos} ≤ tm, so pos lies in the left half {half}: go to node {child}.',
		right: 'Node {v} owns {seg}; tm = {tm} and pos = {pos} > tm, so pos lies in the right half {half}: go to node {child}.',
		leaf: 'Leaf {v} is a[{pos}]: t[{v}] = {val} (was {old}).',
		pull: 'Back at node {v} ({seg}): t[{v}] = {a} + {b} = {s}. The child we did not enter was not touched, we only read it.',
		'upd.done': 'update({pos}, {val}) done: {changed} nodes changed, one per level, O(log n).',
		end: 'All updates done. The root now holds the new total {total}.',
	},
	vi: {
		start: 'Cây tổng trên a[1..n], n = {n}. update(pos, val) gán a[pos] = val: sau đó chỉ những nút có đoạn chứa pos là bị cũ.',
		'upd.start': 'update({pos}, {val}): bắt đầu từ gốc, nút 1.',
		left: 'Nút {v} quản lý {seg}; tm = {tm} và pos = {pos} ≤ tm, nên pos thuộc nửa trái {half}: đi xuống nút {child}.',
		right: 'Nút {v} quản lý {seg}; tm = {tm} và pos = {pos} > tm, nên pos thuộc nửa phải {half}: đi xuống nút {child}.',
		leaf: 'Lá {v} là a[{pos}]: t[{v}] = {val} (trước đó là {old}).',
		pull: 'Quay lại nút {v} ({seg}): t[{v}] = {a} + {b} = {s}. Con không đi vào không bị đổi, ta chỉ đọc nó.',
		'upd.done': 'Xong update({pos}, {val}): {changed} nút thay đổi, mỗi tầng một nút, O(log n).',
		end: 'Xong mọi lần cập nhật. Gốc giờ giữ tổng mới {total}.',
	},
};

export function parseSetUpdates(raw: string, n: number): [number, number][] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 3) return null;
	const out: [number, number][] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		if (tok.length !== 2) return null;
		const pos = parseInt1(tok[0], 1, n);
		const val = parseInt1(tok[1], -99, 99);
		if (pos === null || val === null) return null;
		out.push([pos, val]);
	}
	return out;
}

export const setDemo: EngineDemo<SetInput, StFrame> = {
	id: 'st-set',
	code: SET_CODE,
	messages: setMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a[1..n]', vi: 'Mảng a[1..n]' }, hint: ARRAY_HINT },
		{ key: 'u', label: { en: 'Updates', vi: 'Cập nhật' }, hint: { en: '"pos value; ...", 1–3', vi: '"vị trí giá trị; ...", 1–3' } },
	],
	example: { a: [5, 3, 7, 2, 6, 1], updates: [[4, 10]] },
	random: (rnd) => {
		const a = randomArray(rnd, 5, 10);
		const k = 1 + Math.floor(rnd() * 2);
		return { a, updates: Array.from({ length: k }, () => [1 + Math.floor(rnd() * a.length), Math.floor(rnd() * 20)] as [number, number]) };
	},
	format: ({ a, updates }) => ({ a: a.join(' '), u: updates.map(([p, v]) => `${p} ${v}`).join('; ') }),
	parse: (raw) => {
		const a = parseArray(raw.a);
		if (!a.ok) return a;
		const updates = parseSetUpdates(raw.u ?? '', a.value.length);
		return updates ? { ok: true, value: { a: a.value, updates } } : { ok: false, error: 'pos1' };
	},
	run: setRun,
};
