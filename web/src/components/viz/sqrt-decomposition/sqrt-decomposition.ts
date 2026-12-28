/**
 * Sqrt decomposition with block lazy tags (templates/data-structures/sqrt-decomposition.cpp): a model that
 * mirrors the template line by line, and the array-pointers demo that steps through range add / set / sum.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/sqrt-decomposition.cpp?raw';
import { extractBlock, lineOf, parseIntList, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, Chip, Stat } from '../engines/array-pointers/types';

export const SQRT_CODE = extractBlock(template, 'struct SqrtRange');

export type OpType = 'add' | 'set' | 'sum';
/** A range operation on cells l..r (0-based, inclusive [l, r], as in the template). */
export interface Op {
	type: OpType;
	l: number;
	r: number;
	x: number;
}
export interface SqrtInput {
	a: number[];
	/** Block size; 0 = the default floor(sqrt(n)). */
	B: number;
	ops: Op[];
}

/** The worked example of the page (also edge case 2 of the generator, 1-based there). */
export const EXAMPLE_A = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
export const EXAMPLE_OPS: Op[] = [
	{ type: 'sum', l: 1, r: 7, x: 0 },
	{ type: 'add', l: 1, r: 7, x: 2 },
	{ type: 'set', l: 4, r: 9, x: 1 },
	{ type: 'add', l: 1, r: 9, x: 3 },
	{ type: 'sum', l: 0, r: 7, x: 0 },
];
export const MAX_N = 16;
export const MAX_OPS = 6;

export const defaultBlock = (n: number) => Math.max(1, Math.floor(Math.sqrt(n)));

/** Mirror of `struct SqrtRange`. `bug` switches on one of the mistakes the page shows. */
export class SqrtModel {
	n: number;
	B: number;
	nb: number;
	a: number[];
	sum: number[];
	add: number[];
	setv: number[];
	isSet: boolean[];
	constructor(
		init: number[],
		block = 0,
		readonly bug: 'none' | 'keepAdd' | 'noPush' = 'none',
	) {
		this.n = init.length;
		this.B = block > 0 ? block : defaultBlock(init.length);
		this.nb = Math.ceil(this.n / this.B);
		this.a = [...init];
		this.sum = Array(this.nb).fill(0);
		this.add = Array(this.nb).fill(0);
		this.setv = Array(this.nb).fill(0);
		this.isSet = Array(this.nb).fill(false);
		init.forEach((v, i) => (this.sum[Math.floor(i / this.B)] += v));
	}
	lo(b: number) {
		return b * this.B;
	}
	hi(b: number) {
		return Math.min(this.n, (b + 1) * this.B) - 1; // last cell of block b (inclusive)
	}
	len(b: number) {
		return this.hi(b) - this.lo(b) + 1;
	}
	block(i: number) {
		return Math.floor(i / this.B);
	}
	value(i: number) {
		const b = this.block(i);
		return (this.isSet[b] ? this.setv[b] : this.a[i]) + this.add[b];
	}
	hasTag(b: number) {
		return this.isSet[b] || this.add[b] !== 0;
	}
	push(b: number) {
		if (!this.hasTag(b)) return false;
		for (let i = this.lo(b); i <= this.hi(b); i++) this.a[i] = this.value(i);
		this.isSet[b] = false;
		this.add[b] = 0;
		return true;
	}
	/** The blocks an operation on [l, r] visits: partial ends (inclusive from..to) and the whole blocks between (l <= r). */
	plan(l: number, r: number) {
		const bl = this.block(l);
		const br = this.block(r);
		if (bl === br) return { parts: [{ b: bl, from: l, to: r }], whole: [] as number[] };
		const whole: number[] = [];
		for (let b = bl + 1; b < br; b++) whole.push(b);
		return {
			parts: [
				{ b: bl, from: l, to: this.hi(bl) },
				{ b: br, from: this.lo(br), to: r },
			],
			whole,
		};
	}
	wholeAdd(b: number, x: number) {
		this.add[b] += x;
		this.sum[b] += x * this.len(b);
	}
	wholeSet(b: number, x: number) {
		this.isSet[b] = true;
		this.setv[b] = x;
		if (this.bug !== 'keepAdd') this.add[b] = 0;
		this.sum[b] = x * this.len(b);
	}
	partAdd(b: number, from: number, to: number, x: number) {
		if (this.bug !== 'noPush') this.push(b);
		for (let i = from; i <= to; i++) this.a[i] += x;
		this.sum[b] += x * (to - from + 1);
	}
	partSet(b: number, from: number, to: number, x: number) {
		if (this.bug !== 'noPush') this.push(b);
		for (let i = from; i <= to; i++) {
			this.sum[b] += x - this.a[i];
			this.a[i] = x;
		}
	}
	partSum(b: number, from: number, to: number) {
		const cnt = to - from + 1;
		let s = 0;
		if (this.isSet[b]) s += this.setv[b] * cnt;
		else for (let i = from; i <= to; i++) s += this.a[i];
		return s + this.add[b] * cnt;
	}
	apply(op: Op): number | undefined {
		const { parts, whole } = this.plan(op.l, op.r);
		if (op.type === 'sum') {
			let s = 0;
			for (const p of parts) s += this.partSum(p.b, p.from, p.to);
			for (const b of whole) s += this.sum[b];
			return s;
		}
		for (const p of parts) (op.type === 'add' ? this.partAdd(p.b, p.from, p.to, op.x) : this.partSet(p.b, p.from, p.to, op.x));
		for (const b of whole) (op.type === 'add' ? this.wholeAdd(b, op.x) : this.wholeSet(b, op.x));
		return undefined;
	}
	values() {
		return Array.from({ length: this.n }, (_, i) => this.value(i));
	}
}

/** Plain array: the brute force every number is checked against. */
export function bruteRun(a: number[], ops: Op[]) {
	const t = [...a];
	const sums: number[] = [];
	for (const o of ops) {
		if (o.type === 'sum') sums.push(t.slice(o.l, o.r + 1).reduce((x, y) => x + y, 0));
		else for (let i = o.l; i <= o.r; i++) t[i] = o.type === 'add' ? t[i] + o.x : o.x;
	}
	return { values: t, sums };
}

// ---- demo -------------------------------------------------------------------------------------------

const text = {
	en: {
		stored: 'a[i]: stored cells (blocks above)',
		value: 'true value: (set ? setv : a[i]) + add',
		blocks: 'blocks: sum, tags',
		none: 'no tag',
		cur: 'cell changed or read now',
		whole: 'whole block: only its sum and tags used',
		stale: 'stale cell (block has a set tag)',
		range: 'operation range [l, r]',
		touched: 'cells touched',
		tagged: 'blocks used whole',
		result: 'result',
		brute: 'brute force',
	},
	vi: {
		stored: 'a[i]: ô đang lưu (các khối ở trên)',
		value: 'giá trị thật: (set ? setv : a[i]) + add',
		blocks: 'các khối: tổng, nhãn',
		none: 'không nhãn',
		cur: 'ô đang được đổi hoặc đọc',
		whole: 'khối nguyên: chỉ dùng tổng và nhãn',
		stale: 'ô cũ (khối có nhãn gán)',
		range: 'đoạn thao tác [l, r]',
		touched: 'số ô đã chạm',
		tagged: 'số khối dùng nguyên',
		result: 'kết quả',
		brute: 'vét cạn',
	},
} satisfies Record<Lang, Record<string, string>>;

/** "block b1" / "blocks b1..b3" in the step messages. */
export function wholeText(whole: number[], lang: Lang) {
	if (!whole.length) return '';
	const span = whole.length === 1 ? `b${whole[0]}` : `b${whole[0]}..b${whole[whole.length - 1]}`;
	return lang === 'vi' ? `khối ${span}` : `${whole.length === 1 ? 'block' : 'blocks'} ${span}`;
}

export const opLabel = (o: Op) => (o.type === 'sum' ? `sum ${o.l} ${o.r}` : `${o.type} ${o.l} ${o.r} ${o.x}`);
const opBracket = (o: Op) => (o.type === 'add' ? `+${o.x}` : o.type === 'set' ? `=${o.x}` : 'sum');

export function tagText(m: SqrtModel, b: number, none: string) {
	const parts: string[] = [];
	if (m.isSet[b]) parts.push(`=${m.setv[b]}`);
	if (m.add[b] !== 0) parts.push(`${m.add[b] > 0 ? '+' : ''}${m.add[b]}`);
	return parts.length ? parts.join(' ') : none;
}

export const sqrtLines = {
	add: lineOf(SQRT_CODE, 'void range_add('),
	set: lineOf(SQRT_CODE, 'void range_set('),
	sum: lineOf(SQRT_CODE, 'long long range_sum('),
	push: lineOf(SQRT_CODE, 'for (int i = lo(b); i <= hi(b); ++i) a[i] ='),
	partAdd: lineOf(SQRT_CODE, 'for (int i = from; i <= to; ++i) a[i] += x;'),
	partSet: lineOf(SQRT_CODE, 'sum[b] += x - a[i], a[i] = x;'),
	partSumSet: lineOf(SQRT_CODE, 'if (is_set[b]) { s += setv[b] * cnt; }'),
	partSum: lineOf(SQRT_CODE, 'else for (int i = from; i <= to; ++i) s += a[i];'),
	wholeAdd: lineOf(SQRT_CODE, '[&](int b) { add[b] += x'),
	wholeSet: lineOf(SQRT_CODE, '[&](int b) { is_set[b] = 1'),
	wholeSum: lineOf(SQRT_CODE, '[&](int b) { s += sum[b]; }'),
	ret: lineOf(SQRT_CODE, 'return s;'),
	ctor: lineOf(SQRT_CODE, 'explicit SqrtRange('),
};

interface Highlight {
	op?: Op;
	cells?: number[];
	whole?: number[];
	block?: number;
	result?: number;
	brute?: number;
	touched?: number;
	tagged?: number;
}

export function frameOf(m: SqrtModel, lang: Lang, h: Highlight = {}): ApFrame {
	const t = text[lang];
	const storedMarks: Record<number, Mark | undefined> = {};
	const valueMarks: Record<number, Mark | undefined> = {};
	for (let i = 0; i < m.n; i++) if (m.isSet[m.block(i)]) storedMarks[i] = 'muted';
	for (const b of h.whole ?? []) for (let i = m.lo(b); i <= m.hi(b); i++) valueMarks[i] = 'done';
	for (const i of h.cells ?? []) (storedMarks[i] = 'active'), (valueMarks[i] = 'active');
	const chips: Chip[] = Array.from({ length: m.nb }, (_, b) => ({
		text: `b${b}: ${m.sum[b]}`,
		sub: tagText(m, b, '·'),
		mark: b === h.block ? 'active' : (h.whole ?? []).includes(b) ? 'done' : m.hasTag(b) ? 'candidate' : undefined,
	}));
	const stats: Stat[] = [{ label: 'B', value: m.B }];
	if (h.op) stats.push({ label: 'op', value: opLabel(h.op) });
	if (h.touched !== undefined) stats.push({ label: t.touched, value: h.touched });
	if (h.tagged !== undefined) stats.push({ label: t.tagged, value: h.tagged });
	if (h.result !== undefined) stats.push({ label: t.result, value: h.result });
	if (h.brute !== undefined) stats.push({ label: t.brute, value: h.brute });
	const legend: { mark: Mark; label: string }[] = [];
	if (h.cells?.length) legend.push({ mark: 'active', label: t.cur });
	if (h.whole?.length) legend.push({ mark: 'done', label: t.whole });
	if (m.isSet.some(Boolean)) legend.push({ mark: 'muted', label: t.stale });
	return {
		rows: [
			{
				title: t.stored,
				values: [...m.a],
				marks: storedMarks,
				brackets: Array.from({ length: m.nb }, (_, b) => ({ from: m.lo(b), to: m.hi(b), label: `b${b}`, mark: b === h.block ? ('active' as Mark) : undefined })),
			},
			{
				title: t.value,
				values: m.values(),
				marks: valueMarks,
				brackets: h.op ? [{ from: h.op.l, to: h.op.r, label: opBracket(h.op), mark: 'range' as Mark }] : [],
			},
		],
		panels: [{ title: t.blocks, items: chips }],
		stats,
		legend,
	};
}

export function* sqrtRun({ a, B, ops }: SqrtInput, lang: Lang): Generator<Step<ApFrame>> {
	const m = new SqrtModel(a, B);
	const brute = bruteRun(a, []);
	const t = [...brute.values];
	yield { state: frameOf(m, lang), line: sqrtLines.ctor, msg: 'init', vars: { n: m.n, B: m.B, blocks: m.nb } };
	for (const op of ops) {
		const { parts, whole } = m.plan(op.l, op.r);
		let touched = 0;
		const line = op.type === 'add' ? sqrtLines.add : op.type === 'set' ? sqrtLines.set : sqrtLines.sum;
		yield {
			state: frameOf(m, lang, { op }),
			line,
			msg: parts.length === 1 ? 'op.one' : whole.length ? 'op' : 'op.two',
			vars: { l: op.l, r: op.r },
			args: { op: opLabel(op), bl: parts[0].b, br: parts[parts.length - 1].b, wb: wholeText(whole, lang), nw: whole.length },
		};
		let s = 0;
		for (const p of parts) {
			const cells = Array.from({ length: p.to - p.from + 1 }, (_, k) => p.from + k);
			if (op.type !== 'sum' && m.hasTag(p.b)) {
				const tags = tagText(m, p.b, '');
				m.push(p.b);
				touched += m.len(p.b);
				yield {
					state: frameOf(m, lang, { op, block: p.b, cells: Array.from({ length: m.len(p.b) }, (_, k) => m.lo(p.b) + k), touched }),
					line: sqrtLines.push,
					msg: 'push',
					vars: { b: p.b },
					args: { b: p.b, tags, len: m.len(p.b) },
				};
			}
			if (op.type === 'sum') {
				const ps = m.partSum(p.b, p.from, p.to);
				s += ps;
				const viaSet = m.isSet[p.b];
				if (!viaSet) touched += cells.length;
				yield {
					state: frameOf(m, lang, { op, block: p.b, cells, touched, result: s }),
					line: viaSet ? sqrtLines.partSumSet : sqrtLines.partSum,
					msg: viaSet ? 'partSum.set' : 'partSum',
					vars: { b: p.b, s },
					args: { b: p.b, from: p.from, to: p.to, ps, s, cnt: cells.length, setv: m.setv[p.b], add: m.add[p.b] },
				};
			} else {
				if (op.type === 'add') m.partAdd(p.b, p.from, p.to, op.x);
				else m.partSet(p.b, p.from, p.to, op.x);
				touched += cells.length;
				yield {
					state: frameOf(m, lang, { op, block: p.b, cells, touched }),
					line: op.type === 'add' ? sqrtLines.partAdd : sqrtLines.partSet,
					msg: op.type === 'add' ? 'partAdd' : 'partSet',
					vars: { b: p.b, 'sum[b]': m.sum[p.b] },
					args: { b: p.b, from: p.from, to: p.to, x: op.x, sum: m.sum[p.b] },
				};
			}
		}
		if (whole.length) {
			let ws = 0;
			for (const b of whole) {
				if (op.type === 'sum') ws += m.sum[b];
				else if (op.type === 'add') m.wholeAdd(b, op.x);
				else m.wholeSet(b, op.x);
			}
			s += ws;
			yield {
				state: frameOf(m, lang, { op, whole, touched, tagged: whole.length, result: op.type === 'sum' ? s : undefined }),
				line: op.type === 'add' ? sqrtLines.wholeAdd : op.type === 'set' ? sqrtLines.wholeSet : sqrtLines.wholeSum,
				msg: op.type === 'add' ? 'wholeAdd' : op.type === 'set' ? 'wholeSet' : 'wholeSum',
				vars: { blocks: whole.length },
				args: { wb: wholeText(whole, lang), nw: whole.length, x: op.x, ws, s, cells: whole.reduce((c, b) => c + m.len(b), 0) },
			};
		}
		if (op.type === 'sum') {
			const want = t.slice(op.l, op.r + 1).reduce((x, y) => x + y, 0);
			yield {
				state: frameOf(m, lang, { op, touched, tagged: whole.length, result: s, brute: want }),
				line: sqrtLines.ret,
				msg: 'result',
				vars: { s },
				args: { s, want, touched, nw: whole.length, len: op.r - op.l + 1 },
			};
		} else {
			for (let i = op.l; i <= op.r; i++) t[i] = op.type === 'add' ? t[i] + op.x : op.x;
		}
	}
	const ok = m.values().every((v, i) => v === t[i]);
	yield { state: frameOf(m, lang), msg: ok ? 'done' : 'mismatch', vars: { ops: ops.length }, args: { ops: ops.length } };
}

export const sqrtMessages: Messages = {
	en: {
		init: 'n = {n} cells in blocks of B = {B}: {blocks} blocks. Each block stores the sum of its cells; no tags yet.',
		op: '{op}: blocks b{bl} and b{br} are handled cell by cell, {wb} ({nw}) lie fully inside and are handled whole.',
		'op.two': '{op}: two partial blocks b{bl} and b{br}, no whole block in between.',
		'op.one': '{op}: the range lies inside block b{bl}, so it is handled cell by cell.',
		push: 'Block b{b} has tags ({tags}). Write them into its {len} cells first (push), so single cells can be changed.',
		partAdd: 'Add {x} to cells {from}..{to} of b{b} one by one; sum[b{b}] = {sum}.',
		partSet: 'Set cells {from}..{to} of b{b} to {x}, fixing sum[b{b}] by the differences: {sum}.',
		partSum: 'Read cells {from}..{to} of b{b} through the tags: {ps}. Running sum s = {s}.',
		'partSum.set': 'Block b{b} is all set to {setv} (add {add}): the {cnt} cells sum to {ps} without reading them. s = {s}.',
		wholeAdd: 'Whole {wb}: add[b] += {x} and sum[b] += {x} × length. {cells} cells change, none is touched.',
		wholeSet: 'Whole {wb}: set tag = {x}, add tag cleared, sum = {x} × length. {cells} cells change, none is touched.',
		wholeSum: 'Whole {wb}: add the stored sums, {ws}. s = {s}.',
		result: 'Answer {s} (brute force: {want}). {touched} cells and {nw} block sums were read for a range of {len} cells.',
		done: 'All {ops} operations done. Every true value matches the plain array.',
		mismatch: 'All {ops} operations done, but some true value differs from the plain array.',
	},
	vi: {
		init: 'n = {n} ô chia thành các khối B = {B}: {blocks} khối. Mỗi khối lưu tổng các ô của nó; chưa có nhãn nào.',
		op: '{op}: khối b{bl} và b{br} được xử lý từng ô, {wb} ({nw} khối) nằm trọn trong đoạn và được dùng nguyên.',
		'op.two': '{op}: hai khối lẻ b{bl} và b{br}, không có khối nguyên nào ở giữa.',
		'op.one': '{op}: đoạn nằm trọn trong khối b{bl}, nên được xử lý từng ô.',
		push: 'Khối b{b} đang có nhãn ({tags}). Trước hết ghi nhãn xuống {len} ô của nó (đẩy nhãn), để có thể đổi từng ô.',
		partAdd: 'Cộng {x} vào từng ô {from}..{to} của b{b}; sum[b{b}] = {sum}.',
		partSet: 'Gán {x} cho các ô {from}..{to} của b{b}, sửa sum[b{b}] theo phần chênh lệch: {sum}.',
		partSum: 'Đọc các ô {from}..{to} của b{b} qua nhãn: {ps}. Tổng tạm s = {s}.',
		'partSum.set': 'Khối b{b} đã được gán toàn bộ bằng {setv} (cộng {add}): {cnt} ô có tổng {ps} mà không cần đọc. s = {s}.',
		wholeAdd: 'Dùng nguyên {wb}: add[b] += {x} và sum[b] += {x} × độ dài. {cells} ô đổi giá trị mà không ô nào bị chạm.',
		wholeSet: 'Dùng nguyên {wb}: nhãn gán = {x}, xóa nhãn cộng, sum = {x} × độ dài. {cells} ô đổi giá trị mà không ô nào bị chạm.',
		wholeSum: 'Dùng nguyên {wb}: cộng các tổng đã lưu, {ws}. s = {s}.',
		result: 'Đáp án {s} (vét cạn: {want}). Đã đọc {touched} ô và {nw} tổng khối cho một đoạn {len} ô.',
		done: 'Xong cả {ops} thao tác. Mọi giá trị thật khớp với mảng thông thường.',
		mismatch: 'Xong cả {ops} thao tác, nhưng có giá trị thật khác mảng thông thường.',
	},
};

export const sqrtErrors: Messages = {
	en: {
		...apErrors.en,
		B: `B must be 0 (meaning floor(sqrt(n))) or a whole number from 1 to n.`,
		ops: 'Write each operation as "add l r x", "set l r x" or "sum l r", separated by ";".',
		opRange: 'An operation needs 0 ≤ l ≤ r < n (0-based, inclusive: cells l..r) and |x| ≤ 99.',
		opCount: `Give 1 to ${MAX_OPS} operations, so the picture stays readable.`,
	},
	vi: {
		...apErrors.vi,
		B: 'B phải là 0 (nghĩa là floor(sqrt(n))) hoặc một số nguyên từ 1 đến n.',
		ops: 'Viết mỗi thao tác dạng "add l r x", "set l r x" hoặc "sum l r", cách nhau bởi ";".',
		opRange: 'Mỗi thao tác cần 0 ≤ l ≤ r < n (đánh số từ 0, đoạn đóng: các ô l..r) và |x| ≤ 99.',
		opCount: `Nhập từ 1 đến ${MAX_OPS} thao tác để hình vẽ còn dễ đọc.`,
	},
};

export function formatOps(ops: Op[]) {
	return ops.map(opLabel).join('; ');
}

export function parseOps(raw: string, n: number): ParseResult<Op[]> {
	const parts = raw
		.split(/[;\n]+/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (parts.length < 1 || parts.length > MAX_OPS) return { ok: false, error: 'opCount' };
	const ops: Op[] = [];
	for (const p of parts) {
		const [word, ...rest] = p.split(/[\s,]+/);
		const nums = rest.map(Number);
		const type = word?.toLowerCase();
		if ((type !== 'add' && type !== 'set' && type !== 'sum') || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'ops' };
		if (nums.length !== (type === 'sum' ? 2 : 3)) return { ok: false, error: 'ops' };
		const [l, r, x = 0] = nums;
		if (l < 0 || r < l || r >= n || Math.abs(x) > 99) return { ok: false, error: 'opRange' };
		ops.push({ type, l, r, x });
	}
	return { ok: true, value: ops };
}

export const sqrtDemo: EngineDemo<SqrtInput, ApFrame> = {
	id: 'sqrt',
	code: SQRT_CODE,
	messages: sqrtMessages,
	errors: sqrtErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: `1–${MAX_N} integers in -99..99`, vi: `1–${MAX_N} số nguyên trong -99..99` } },
		{ key: 'B', label: { en: 'Block size B (0 = √n)', vi: 'Kích thước khối B (0 = √n)' }, size: 'narrow' },
		{
			key: 'ops',
			label: { en: 'Operations on [l, r], 0-based, inclusive', vi: 'Các thao tác trên đoạn đóng [l, r], đánh số từ 0' },
			hint: { en: 'add l r x; set l r x; sum l r', vi: 'add l r x; set l r x; sum l r' },
		},
	],
	example: { a: EXAMPLE_A, B: 0, ops: EXAMPLE_OPS },
	random: (rnd) => {
		const n = randInt(rnd, 6, 12);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 9));
		const ops: Op[] = Array.from({ length: randInt(rnd, 3, MAX_OPS) }, () => {
			const l = randInt(rnd, 0, n - 1);
			const r = randInt(rnd, l, n - 1);
			const type = (['add', 'set', 'sum'] as const)[randInt(rnd, 0, 2)];
			return { type, l, r, x: type === 'sum' ? 0 : randInt(rnd, 1, 9) };
		});
		return { a, B: 0, ops };
	},
	format: ({ a, B, ops }) => ({ a: a.join(' '), B: String(B), ops: formatOps(ops) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: -99, max: 99, maxCount: MAX_N });
		if (!a.ok) return a;
		const B = Number((raw.B ?? '').trim() || '0');
		if (!Number.isInteger(B) || B < 0 || B > a.value.length) return { ok: false, error: 'B' };
		const ops = parseOps(raw.ops ?? '', a.value.length);
		if (!ops.ok) return ops;
		return { ok: true, value: { a: a.value, B, ops: ops.value } };
	},
	run: (input, lang) => sqrtRun(input, lang),
};
