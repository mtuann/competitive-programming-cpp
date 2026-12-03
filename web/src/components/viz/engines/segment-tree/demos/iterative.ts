/**
 * Demos on the iterative bottom-up layout (templates/data-structures/segment-tree-iterative.cpp):
 * point update `set_value` and the half-open range query `query(l, r)`. Works for any n (not only powers
 * of two); then some inner nodes cover a wrapped set of leaves, drawn as `{..}`.
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, shapeOf, type Chip, type Mark, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, iterQueryCode, iterSetCode, legendOf, parseArray, parseInt1, randomArray, randomRange, seg } from './common';
import type { RangeInput } from './query';

/* ------------------------------------------------------------------ point update */

export interface UpdateInput {
	a: number[];
	/** [position, new value] pairs, applied in order. */
	updates: [number, number][];
}

export const ITER_SET_CODE = iterSetCode();
const setLine = lineFinder(ITER_SET_CODE);
export const ITER_SET_LINES = {
	shift: setLine('pos += n;'),
	leaf: setLine('tree[pos] = value;'),
	loop: setLine('for (pos >>= 1; pos > 0; pos >>= 1)'),
	pull: setLine('tree[pos] = tree[pos << 1] + tree[pos << 1 | 1];'),
};

export function* updateRun({ a, updates }: UpdateInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const shape = shapeOf(n, 'iterative');
	const c = new SegCanvas(shape, {
		title: t.iterTree,
		legend: legendOf(lang, [
			['active', 'visit'],
			['done', 'path'],
			['visited', 'sibling'],
		]),
	});
	const tree: number[] = Array(2 * n).fill(0);
	for (const [id, v] of Object.entries(buildValues(shape, 'sum', a))) tree[Number(id)] = v;
	const cur = [...a];
	const sync = () => tree.forEach((v, id) => id > 0 && (c.values[id] = v));
	let focus = -1;
	const frame = (ptr?: number): StFrame => {
		sync();
		return c.frame({
			array: { title: t.array, values: cur, marks: focus >= 0 ? { [focus]: 'active' } : {} },
			pointers: ptr !== undefined ? { [ptr]: { text: `pos=${ptr}`, mark: 'active' } } : {},
			result: { tree: [...tree], array: [...cur] },
		});
	};

	yield { state: frame(), line: ITER_SET_LINES.shift, msg: 'start', args: { size: 2 * n, last: 2 * n - 1 } };
	for (const [p, value] of updates) {
		c.clearMarks();
		focus = p;
		let pos = p + n;
		const old = tree[pos];
		tree[pos] = value;
		cur[p] = value;
		c.mark(pos, 'active', false);
		yield { state: frame(pos), line: ITER_SET_LINES.leaf, msg: 'leaf', vars: { pos, value }, args: { p, n, pos, old, value } };
		c.mark(pos, 'done', false);
		for (pos >>= 1; pos > 0; pos >>= 1) {
			const L = 2 * pos;
			const R = 2 * pos + 1;
			tree[pos] = tree[L] + tree[R];
			const fromLeft = c.marks[L] === 'done';
			c.mark(fromLeft ? R : L, 'visited', false);
			c.mark(fromLeft ? L : R, 'done');
			c.mark(pos, 'active', false);
			yield { state: frame(pos), line: ITER_SET_LINES.pull, msg: 'up', vars: { pos, 'tree[pos]': tree[pos] }, args: { pos, L, R, a: tree[L], b: tree[R], s: tree[pos] } };
			c.mark(fromLeft ? R : L, undefined, false);
			c.mark(pos, 'done', false);
		}
		focus = -1;
		const changed = Object.values(c.marks).filter((m) => m === 'done').length;
		yield { state: frame(), line: ITER_SET_LINES.loop, msg: 'upd.done', args: { p, value, changed } };
	}
	c.clearMarks();
	yield { state: frame(), msg: 'end', args: { total: tree[1] ?? '' } };
}

export const updateMessages: Messages = {
	en: {
		start: 'Iterative tree of size 2n = {size}: leaf i is node n + i, node v has children 2v and 2v + 1, node 0 is unused. Nodes 1..{last} are drawn; the number above-left is the node id.',
		leaf: 'set_value({p}, {value}): pos = {p} + {n} = {pos}. Overwrite the leaf: {old} → {value}.',
		up: 'pos >>= 1 → node {pos}: recompute tree[{pos}] = tree[{L}] + tree[{R}] = {a} + {b} = {s}. Its other child was not touched, we only read it.',
		'upd.done': 'pos reached 0: done. Only the {changed} nodes on the leaf-to-root path changed, O(log n).',
		end: 'All updates done. The root now holds the new total {total}.',
	},
	vi: {
		start: 'Cây lặp kích thước 2n = {size}: lá i là nút n + i, nút v có hai con 2v và 2v + 1, nút 0 không dùng. Hình vẽ các nút 1..{last}; số nhỏ phía trên bên trái là chỉ số nút.',
		leaf: 'set_value({p}, {value}): pos = {p} + {n} = {pos}. Ghi đè lá: {old} → {value}.',
		up: 'pos >>= 1 → nút {pos}: tính lại tree[{pos}] = tree[{L}] + tree[{R}] = {a} + {b} = {s}. Con còn lại không bị đổi, ta chỉ đọc nó.',
		'upd.done': 'pos về 0: xong. Chỉ {changed} nút trên đường từ lá lên gốc thay đổi, O(log n).',
		end: 'Xong mọi lần cập nhật. Gốc giờ giữ tổng mới {total}.',
	},
};

export function parseUpdates(raw: string, n: number): [number, number][] | null {
	const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 3) return null;
	const out: [number, number][] = [];
	for (const p of parts) {
		const tok = p.split(/[\s,]+/);
		if (tok.length !== 2) return null;
		const pos = parseInt1(tok[0], 0, n - 1);
		const val = parseInt1(tok[1], -99, 99);
		if (pos === null || val === null) return null;
		out.push([pos, val]);
	}
	return out;
}

export const updateDemo: EngineDemo<UpdateInput, StFrame> = {
	id: 'st-update',
	code: ITER_SET_CODE,
	messages: updateMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
		{ key: 'u', label: { en: 'Updates', vi: 'Cập nhật' }, hint: { en: '"pos value; ...", 1–3', vi: '"vị trí giá trị; ...", 1–3' } },
	],
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8], updates: [[2, 10], [5, -3]] },
	random: (rnd) => {
		const a = randomArray(rnd, 5, 10);
		const k = 1 + Math.floor(rnd() * 2);
		return { a, updates: Array.from({ length: k }, () => [Math.floor(rnd() * a.length), Math.floor(rnd() * 20)] as [number, number]) };
	},
	format: ({ a, updates }) => ({ a: a.join(' '), u: updates.map(([p, v]) => `${p} ${v}`).join('; ') }),
	parse: (raw) => {
		const a = parseArray(raw.a);
		if (!a.ok) return a;
		const updates = parseUpdates(raw.u ?? '', a.value.length);
		return updates ? { ok: true, value: { a: a.value, updates } } : { ok: false, error: 'pos' };
	},
	run: updateRun,
};

/* ------------------------------------------------------------------ range query [l, r) */

export const ITER_QUERY_CODE = iterQueryCode();
const qLine = lineFinder(ITER_QUERY_CODE);
export const ITER_QUERY_LINES = {
	loop: qLine('for (l += n, r += n; l < r; l >>= 1, r >>= 1)'),
	leftTest: qLine('if (l & 1)'),
	left: qLine('result += tree[l++];'),
	rightTest: qLine('if (r & 1)'),
	right: qLine('result += tree[--r];'),
	ret: qLine('return result;'),
};

export function* iterQueryRun({ a, l: l0, r: r0 }: RangeInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const shape = shapeOf(n, 'iterative');
	const c = new SegCanvas(shape, {
		title: t.iterTree,
		legend: legendOf(lang, [
			['range', 'remaining'],
			['done', 'used'],
		]),
	});
	const tree = buildValues(shape, 'sum', a);
	for (const [id, v] of Object.entries(tree)) c.values[Number(id)] = v;
	let l = l0;
	let r = r0;
	let shifted = false;
	let acc = 0;
	const used: number[] = [];
	const accItems: Chip[] = [];
	const frame = (): StFrame => {
		const marks: Record<number, Mark | undefined> = {};
		if (shifted) for (let v = l; v < r; v += 1) marks[v] = 'range';
		for (const u of used) marks[u] = 'done';
		const pointers: StFrame['pointers'] = {};
		if (shifted) {
			if (l === r && l < 2 * n) pointers[l] = { text: 'l = r', mark: 'active' };
			else {
				if (l < 2 * n) pointers[l] = { text: 'l', mark: 'active' };
				if (r < 2 * n) pointers[r] = { text: 'r', mark: 'candidate' };
			}
		}
		const covered = new Set(used.flatMap((u) => shape.byId.get(u)!.cover));
		return c.frame({
			marks,
			pointers,
			array: {
				title: t.array,
				values: a,
				marks: Object.fromEntries(a.map((_, i) => [i, covered.has(i) ? 'done' : i >= l0 && i < r0 ? 'range' : undefined])),
				bracket: { from: l0, to: r0 - 1, label: seg(l0, r0) },
			},
			acc: { title: `${t.answer} = ${acc}`, items: accItems },
			stats: [
				{ label: 'l', value: l, mark: 'active' },
				{ label: 'r', value: r, mark: 'candidate' },
			],
			result: { answer: acc, used: [...used] },
		});
	};
	const take = (v: number) => {
		acc += tree[v];
		used.push(v);
		accItems.push({ text: String(tree[v]), sub: `${v}`, mark: 'done' });
	};

	yield { state: frame(), line: ITER_QUERY_LINES.loop, msg: 'start', args: { l: l0, r: r0 } };
	l += n;
	r += n;
	shifted = true;
	yield { state: frame(), line: ITER_QUERY_LINES.loop, msg: 'shift', vars: { l, r }, args: { l, r, n } };
	while (l < r) {
		let moved = false;
		if (l & 1) {
			const v = l;
			take(v);
			l += 1;
			moved = true;
			yield { state: frame(), line: ITER_QUERY_LINES.left, msg: 'takeL', vars: { l, r, result: acc }, args: { v, val: tree[v], acc } };
		}
		if (r & 1) {
			r -= 1;
			take(r);
			moved = true;
			yield { state: frame(), line: ITER_QUERY_LINES.right, msg: 'takeR', vars: { l, r, result: acc }, args: { v: r, val: tree[r], acc } };
		}
		if (!moved) yield { state: frame(), line: ITER_QUERY_LINES.rightTest, msg: 'even', vars: { l, r }, args: { l, r } };
		l >>= 1;
		r >>= 1;
		yield { state: frame(), line: ITER_QUERY_LINES.loop, msg: l < r ? 'up' : 'stop', vars: { l, r }, args: { l, r } };
	}
	yield { state: frame(), line: ITER_QUERY_LINES.ret, msg: 'done', vars: { result: acc }, args: { lr: seg(l0, r0), acc, pieces: used.length } };
}

export const iterQueryMessages: Messages = {
	en: {
		start: 'query({l}, {r}) on the half-open range [{l}, {r}). No recursion: two pointers climb from the leaves.',
		shift: 'l += n, r += n: l = {l} is the first leaf inside, r = {r} the first leaf after the range. The shaded nodes [l, r) are what is still to be counted.',
		takeL: 'l = {v} is odd: it is a right child, so its parent would also cover elements left of the range. Take tree[{v}] = {val} alone and step l past it. Sum = {acc}.',
		takeR: 'r was odd: node r − 1 = {v} is a left child whose parent would reach past the range. Take tree[{v}] = {val} and move r onto it. Sum = {acc}.',
		even: 'l = {l} and r = {r} are both even: every node in [l, r) pairs up with its sibling, so nothing is taken on this level.',
		up: 'Go one level up: l = {l}, r = {r}. The parents of [l, r) cover exactly what is still missing.',
		stop: 'Go up: l = {l}, r = {r}, so l ≥ r and nothing is left to count.',
		done: 'Sum of {lr} = {acc}, from {pieces} nodes: at most one from each side per level, O(log n).',
	},
	vi: {
		start: 'query({l}, {r}) trên đoạn nửa mở [{l}, {r}). Không đệ quy: hai con trỏ leo lên từ các lá.',
		shift: 'l += n, r += n: l = {l} là lá đầu tiên trong đoạn, r = {r} là lá ngay sau đoạn. Các nút tô nền [l, r) là phần còn phải cộng.',
		takeL: 'l = {v} lẻ: nó là con phải, nên nút cha của nó sẽ chứa cả phần tử bên trái đoạn. Lấy riêng tree[{v}] = {val} rồi dời l qua nó. Tổng = {acc}.',
		takeR: 'r lẻ: nút r − 1 = {v} là con trái, nút cha của nó sẽ vượt ra ngoài đoạn. Lấy tree[{v}] = {val} và dời r về nó. Tổng = {acc}.',
		even: 'l = {l} và r = {r} đều chẵn: mỗi nút trong [l, r) đều đi cặp với nút anh em, nên tầng này không lấy nút nào.',
		up: 'Lên một tầng: l = {l}, r = {r}. Các nút cha của [l, r) phủ đúng phần còn thiếu.',
		stop: 'Lên một tầng: l = {l}, r = {r}, nên l ≥ r và không còn gì để cộng.',
		done: 'Tổng của {lr} = {acc}, ghép từ {pieces} nút: mỗi tầng tối đa một nút mỗi phía, O(log n).',
	},
};

export const iterQueryDemo: EngineDemo<RangeInput, StFrame> = {
	id: 'st-iter',
	code: ITER_QUERY_CODE,
	messages: iterQueryMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT },
		{ key: 'l', label: { en: 'l', vi: 'l' }, size: 'narrow' },
		{ key: 'r', label: { en: 'r (exclusive)', vi: 'r (không lấy)' }, size: 'narrow' },
	],
	example: { a: [5, 3, 7, 2, 6, 1, 4, 8], l: 1, r: 7 },
	random: (rnd) => {
		const a = randomArray(rnd, 5, 12);
		const [l, r] = randomRange(rnd, a.length);
		return { a, l, r };
	},
	format: ({ a, l, r }) => ({ a: a.join(' '), l: String(l), r: String(r) }),
	parse: (raw) => {
		const a = parseArray(raw.a);
		if (!a.ok) return a;
		const n = a.value.length;
		const l = parseInt1(raw.l, 0, n - 1);
		const r = parseInt1(raw.r, 1, n);
		if (l === null || r === null || l >= r) return { ok: false, error: 'intervalHalf' };
		return { ok: true, value: { a: a.value, l, r } };
	},
	run: iterQueryRun,
};
