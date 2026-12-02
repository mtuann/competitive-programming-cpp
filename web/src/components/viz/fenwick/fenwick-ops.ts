/**
 * Model of the Fenwick page: the template's `struct Fenwick` (templates/data-structures/fenwick-point-prefix.cpp)
 * run on an array and a list of operations, drawn by the array-pointers engine. The responsibility range
 * (i − lowbit(i), i] of every bit[i] the loop touches is a bracket over the array row; the `bit` row below
 * carries the `idx` pointer. Operations use the template's 0-based inclusive public API: `?r` = sum_prefix(r)
 * (a[0..r]), `?l..r` = sum_range(l, r) (two prefix walks), `i+d` / `i-d` = add(i, ±d), `i=u` set (an add of
 * u − a[i]). Inside, every walk starts at the 1-based tree position idx = public index + 1. figures.ts picks steps for the page; the page's
 * figures and the interactive player use the same generator.
 *
 * The older bespoke FenwickViz.svelte (fenwick.ts) is kept as the GUIDE's reference implementation.
 */
import template from '../../../../../templates/data-structures/fenwick-point-prefix.cpp?raw';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApBracket, ApFrame } from '../engines/array-pointers/types';
import type { Mark } from '../kit/marks';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages, Step } from '../kit/types';

export const FW_CODE = extractBlock(template, 'struct Fenwick {');
export const L = lineTable(FW_CODE, {
	add: 'void add(int idx, long long delta) {',
	upShift: 'public 0-based index -> tree position',
	qShift: 'tree position: the prefix is',
	upLoop: 'for (; idx <= n; idx += idx & -idx) {',
	upBody: 'bit[idx] += delta;',
	qInit: 'long long result = 0;',
	qLoop: 'for (; idx > 0; idx -= idx & -idx) {',
	qBody: 'result += bit[idx];',
	qRet: 'return result;',
	range: 'return sum_prefix(r) - sum_prefix(l - 1);',
	ctor: 'explicit Fenwick(int n)',
});

export const lowbit = (x: number) => x & -x;
export const binary = (x: number) => x.toString(2);

/** bit[0..n] (bit[0] unused) of a 1-based array given as a[0..n-1], by n calls of add. */
export function buildBit(a: number[]): number[] {
	const n = a.length;
	const bit = new Array<number>(n + 1).fill(0);
	for (let i = 1; i <= n; i++) for (let k = i; k <= n; k += lowbit(k)) bit[k] += a[i - 1];
	return bit;
}

/** Indices visited by sum_prefix(r) (downwards) and add(i) (upwards). */
export function queryPath(r: number): number[] {
	const out: number[] = [];
	for (let k = r; k > 0; k -= lowbit(k)) out.push(k);
	return out;
}
export function updatePath(i: number, n: number): number[] {
	const out: number[] = [];
	for (let k = i; k <= n; k += lowbit(k)) out.push(k);
	return out;
}

export type Op = { kind: 'prefix'; r: number } | { kind: 'range'; l: number; r: number } | { kind: 'add'; i: number; d: number } | { kind: 'set'; i: number; u: number };
export interface FwInput {
	a: number[];
	ops: Op[];
}

export const EXAMPLE: FwInput = {
	a: [2, 1, 3, 4, 5, 1, 2, 6],
	ops: [
		{ kind: 'prefix', r: 6 },
		{ kind: 'add', i: 4, d: 3 },
		{ kind: 'prefix', r: 6 },
		{ kind: 'range', l: 2, r: 6 },
	],
};

export function opText(op: Op): string {
	switch (op.kind) {
		case 'prefix':
			return `?${op.r}`;
		case 'range':
			return `?${op.l}..${op.r}`;
		case 'add':
			return `${op.i}${op.d < 0 ? '-' : '+'}${Math.abs(op.d)}`;
		case 'set':
			return `${op.i}=${op.u}`;
	}
}

const text = {
	en: { a: 'a[0..n−1], bracket bit[p] = a[p − lowbit(p) .. p − 1]', bit: 'bit[1..n] (1-based tree positions)', cur: 'block being used now', used: 'block already used', covered: 'cells already summed', changed: 'changed cell', touched: 'bit[] cell touched' },
	vi: { a: 'a[0..n−1], ngoặc bit[p] = a[p − lowbit(p) .. p − 1]', bit: 'bit[1..n] (vị trí trong cây, từ 1)', cur: 'khối đang dùng', used: 'khối đã dùng', covered: 'ô đã được cộng', changed: 'ô vừa thay đổi', touched: 'ô bit[] đã đụng tới' },
} satisfies Record<Lang, Record<string, string>>;

/** Inclusive 0-based column range of the block of bit[k] (tree position k) over the 0-based array row: a[k − lowbit(k) .. k − 1]. */
const block = (k: number): ApBracket => ({ from: k - lowbit(k), to: k - 1, label: `bit[${k}]` });

/** Static frame with every block of an array of length n (the overview figure). */
export function blocksFrame(a: number[], lang: Lang): ApFrame {
	const bit = buildBit(a);
	const n = a.length;
	return {
		rows: [
			{ title: text[lang].a, values: [...a], indexBase: 0, brackets: Array.from({ length: n }, (_, k) => block(k + 1)) },
			{ title: text[lang].bit, values: bit.slice(1), indexBase: 1 },
		],
	};
}

interface View {
	idx?: number;
	used?: number[];
	covered?: [number, number] | null;
	changed?: number;
	mode: 'query' | 'update' | 'none';
	result?: number | string;
}

export function* fenwickSteps(input: FwInput, lang: Lang = 'en'): Generator<Step<ApFrame>> {
	const t = text[lang];
	const a = [0, ...input.a];
	const n = input.a.length;
	const bit = buildBit(input.a);

	const frame = (v: View): ApFrame => {
		const aMarks: Record<number, Mark | undefined> = {};
		const bMarks: Record<number, Mark | undefined> = {};
		const brackets: ApBracket[] = [];
		const used = v.used ?? [];
		if (v.covered) for (let p = v.covered[0]; p <= v.covered[1]; p++) aMarks[p - 1] = 'done';
		for (const k of used) {
			bMarks[k - 1] = k === v.idx ? 'active' : 'visited';
			brackets.push({ ...block(k), mark: k === v.idx ? 'active' : 'visited' });
		}
		if (v.mode === 'query' && v.idx && v.idx > 0 && used.includes(v.idx)) for (let p = v.idx - lowbit(v.idx) + 1; p <= v.idx; p++) aMarks[p - 1] = 'active';
		if (v.changed) aMarks[v.changed - 1] = 'active';
		const idxShown = v.idx !== undefined && v.idx >= 1 && v.idx <= n;
		return {
			rows: [
				{ title: t.a, values: a.slice(1), indexBase: 0, marks: aMarks, brackets },
				{ title: t.bit, values: bit.slice(1), indexBase: 1, marks: bMarks, pointers: idxShown ? [{ at: v.idx! - 1, label: 'idx', mark: 'active' }] : [] },
			],
			stats: [
				{ label: 'idx', value: v.idx === undefined ? '—' : `${v.idx} = ${binary(v.idx)}₂` },
				{ label: 'lowbit', value: v.idx ? lowbit(v.idx) : '—' },
				{ label: v.mode === 'update' ? 'delta' : 'result', value: v.result ?? '—' },
			],
			legend: [
				{ mark: 'active', label: v.mode === 'update' ? t.changed : t.cur },
				{ mark: 'visited', label: v.mode === 'update' ? t.touched : t.used },
				...(v.mode === 'query' ? [{ mark: 'done' as Mark, label: t.covered }] : []),
			],
		};
	};

	yield { state: frame({ mode: 'none' }), line: L.ctor, msg: 'init', vars: { n }, args: { n } };

	function* prefix(pub: number, op: string, part: '' | 'R' | 'L'): Generator<Step<ApFrame>, number> {
		const r = pub + 1; // tree position after ++idx
		let result = 0;
		const used: number[] = [];
		yield { state: frame({ mode: 'query', idx: r, result }), line: L.qShift, msg: `q.start${part}`, vars: { idx: r, result }, args: { op, r: pub, p: r } };
		for (let k = r; k > 0; k -= lowbit(k)) {
			used.push(k);
			result += bit[k];
			const next = k - lowbit(k);
			yield {
				state: frame({ mode: 'query', idx: k, used: [...used], covered: [next + 1, r], result }),
				line: L.qBody,
				msg: next > 0 ? 'q.add' : 'q.last',
				vars: { idx: k, 'idx & -idx': lowbit(k), [`bit[${k}]`]: bit[k], result },
				args: { op, k, kb: binary(k), low: lowbit(k), from: next, to: k - 1, bk: bit[k], result, next, r: pub },
			};
		}
		yield {
			state: frame({ mode: 'query', idx: 0, used: [...used], covered: r > 0 ? [1, r] : null, result }),
			line: L.qRet,
			msg: r > 0 ? `q.done${part}` : 'q.zero',
			vars: { result },
			args: { op, r: pub, len: r, result, count: used.length, path: used.join(', ') },
		};
		return result;
	}

	function* add(pub: number, d: number, op: string): Generator<Step<ApFrame>> {
		const i = pub + 1; // tree position after ++idx
		a[i] += d;
		const used: number[] = [];
		yield { state: frame({ mode: 'update', changed: i, result: d }), line: L.upShift, msg: 'u.start', vars: { idx: i, delta: d }, args: { op, i: pub, p: i, d, ai: a[i] } };
		for (let k = i; k <= n; k += lowbit(k)) {
			used.push(k);
			bit[k] += d;
			const next = k + lowbit(k);
			yield {
				state: frame({ mode: 'update', idx: k, used: [...used], changed: i, result: d }),
				line: L.upBody,
				msg: next <= n ? 'u.add' : 'u.last',
				vars: { idx: k, 'idx & -idx': lowbit(k), [`bit[${k}]`]: bit[k] },
				args: { op, i: pub, p: i, k, kb: binary(k), low: lowbit(k), from: k - lowbit(k), to: k - 1, bk: bit[k], d, next, n },
			};
		}
		yield {
			state: frame({ mode: 'update', used: [...used], changed: i, result: d }),
			line: L.upLoop,
			msg: 'u.done',
			vars: { delta: d },
			args: { op, i: pub, p: i, count: used.length, path: used.join(', ') },
		};
	}

	for (const o of input.ops) {
		const op = opText(o);
		if (o.kind === 'prefix') yield* prefix(o.r, op, '');
		else if (o.kind === 'range') {
			const right = yield* prefix(o.r, op, 'R');
			const left = yield* prefix(o.l - 1, op, 'L');
			yield {
				state: frame({ mode: 'query', covered: [o.l + 1, o.r + 1], result: right - left }),
				line: L.range,
				msg: 'r.done',
				vars: { [`sum_prefix(${o.r})`]: right, [`sum_prefix(${o.l - 1})`]: left, result: right - left },
				args: { op, l: o.l, r: o.r, lm: o.l - 1, right, left, result: right - left },
			};
		} else if (o.kind === 'add') yield* add(o.i, o.d, op);
		else {
			const d = o.u - a[o.i + 1];
			yield {
				state: frame({ mode: 'update', changed: o.i + 1, result: d }),
				line: L.add,
				msg: 'set',
				vars: { [`a[${o.i}]`]: a[o.i + 1], u: o.u, delta: d },
				args: { op, i: o.i, u: o.u, old: a[o.i + 1], d },
			};
			yield* add(o.i, d, op);
		}
	}
	yield { state: frame({ mode: 'none' }), msg: 'done', vars: { ops: input.ops.length }, args: { ops: input.ops.length } };
}

export const messages: Messages = {
	en: {
		init: 'n = {n}. bit[i] holds the sum of a over (i − lowbit(i), i], the block of length lowbit(i) that ends at i. The table is built by n calls of add.',
		'q.start': '{op}: sum_prefix({r}) = a[0] + … + a[{r}]. result = 0, and ++idx turns the 0-based {r} into the tree position idx = {p}.',
		'q.startR': '{op}: a range sum is sum_prefix(r) − sum_prefix(l − 1). First sum_prefix({r}): result = 0, ++idx gives idx = {p}.',
		'q.startL': '{op}: now sum_prefix({r}), the part to subtract; ++idx gives idx = {p}.',
		'q.add': 'idx = {k} = {kb}₂, lowbit = {low}: bit[{k}] = {bk} is the sum of a[{from}..{to}]. result = {result}. Remove the lowest 1: idx = {k} − {low} = {next}.',
		'q.last': 'idx = {k} = {kb}₂, lowbit = {low}: bit[{k}] = {bk} covers a[{from}..{to}]. result = {result}. idx − lowbit = 0: the blocks cover all of a[0..{r}].',
		'q.done': 'sum_prefix({r}) = {result}: {count} blocks (bit[{path}]) instead of {len} cells.',
		'q.doneR': 'sum_prefix({r}) = {result}, from bit[{path}].',
		'q.doneL': 'sum_prefix({r}) = {result}, from bit[{path}].',
		'q.zero': 'sum_prefix({r}): ++idx gives idx = 0, the empty prefix, so the result is 0 and the loop does not run.',
		'r.done': '{op}: sum_prefix({r}) − sum_prefix({lm}) = {right} − {left} = {result}, the sum of a[{l}..{r}].',
		set: '{op}: the tree can only add, so "set a[{i}] = {u}" becomes add({i}, {u} − {old}) = add({i}, {d}).',
		'u.start': '{op}: add({i}, {d}). a[{i}] is now {ai}; ++idx gives the tree position {p}, and every block that contains it must change by {d}.',
		'u.add': 'idx = {k} = {kb}₂: bit[{k}] covers a[{from}..{to}], which contains a[{i}]; bit[{k}] += {d} → {bk}. Add the lowest 1: idx = {k} + {low} = {next}.',
		'u.last': 'idx = {k} = {kb}₂: bit[{k}] covers a[{from}..{to}]; bit[{k}] += {d} → {bk}. idx + lowbit = {next} > n = {n}: stop.',
		'u.done': 'add({i}) touched {count} cells, bit[{path}]: exactly the blocks that contain a[{i}] (tree position {p}).',
		done: 'Done: {ops} operations, each walking at most ⌊log₂ n⌋ + 1 cells of bit.',
	},
	vi: {
		init: 'n = {n}. bit[i] giữ tổng của a trên (i − lowbit(i), i], khối độ dài lowbit(i) kết thúc ở i. Bảng được dựng bằng n lần gọi add.',
		'q.start': '{op}: sum_prefix({r}) = a[0] + … + a[{r}]. result = 0, và ++idx đổi chỉ số {r} (từ 0) thành vị trí trong cây idx = {p}.',
		'q.startR': '{op}: tổng đoạn là sum_prefix(r) − sum_prefix(l − 1). Trước hết sum_prefix({r}): result = 0, ++idx cho idx = {p}.',
		'q.startL': '{op}: giờ đến sum_prefix({r}), phần cần trừ đi; ++idx cho idx = {p}.',
		'q.add': 'idx = {k} = {kb}₂, lowbit = {low}: bit[{k}] = {bk} là tổng a[{from}..{to}]. result = {result}. Xóa bit 1 thấp nhất: idx = {k} − {low} = {next}.',
		'q.last': 'idx = {k} = {kb}₂, lowbit = {low}: bit[{k}] = {bk} phủ a[{from}..{to}]. result = {result}. idx − lowbit = 0: các khối đã phủ hết a[0..{r}].',
		'q.done': 'sum_prefix({r}) = {result}: {count} khối (bit[{path}]) thay vì {len} ô.',
		'q.doneR': 'sum_prefix({r}) = {result}, từ bit[{path}].',
		'q.doneL': 'sum_prefix({r}) = {result}, từ bit[{path}].',
		'q.zero': 'sum_prefix({r}): ++idx cho idx = 0, tiền tố rỗng, nên kết quả là 0 và vòng lặp không chạy.',
		'r.done': '{op}: sum_prefix({r}) − sum_prefix({lm}) = {right} − {left} = {result}, tổng của a[{l}..{r}].',
		set: '{op}: cây chỉ biết cộng, nên "gán a[{i}] = {u}" thành add({i}, {u} − {old}) = add({i}, {d}).',
		'u.start': '{op}: add({i}, {d}). a[{i}] giờ là {ai}; ++idx cho vị trí trong cây {p}, và mọi khối chứa nó phải thay đổi {d}.',
		'u.add': 'idx = {k} = {kb}₂: bit[{k}] phủ a[{from}..{to}], đoạn này chứa a[{i}]; bit[{k}] += {d} → {bk}. Cộng bit 1 thấp nhất: idx = {k} + {low} = {next}.',
		'u.last': 'idx = {k} = {kb}₂: bit[{k}] phủ a[{from}..{to}]; bit[{k}] += {d} → {bk}. idx + lowbit = {next} > n = {n}: dừng.',
		'u.done': 'add({i}) đã đụng tới {count} ô, bit[{path}]: đúng các khối chứa a[{i}] (vị trí {p} trong cây).',
		done: 'Xong: {ops} thao tác, mỗi thao tác đi qua tối đa ⌊log₂ n⌋ + 1 ô của bit.',
	},
};

export const errors: Messages = {
	en: { ...apErrors.en, ops: 'Operations (0-based, inclusive): ?r, ?l..r, i+d, i-d or i=u with 0 ≤ l ≤ r < n, 0 ≤ i < n, |d|, |u| ≤ 99; at most 8.' },
	vi: { ...apErrors.vi, ops: 'Thao tác (từ 0, đoạn đóng): ?r, ?l..r, i+d, i-d hoặc i=u với 0 ≤ l ≤ r < n, 0 ≤ i < n, |d|, |u| ≤ 99; tối đa 8 thao tác.' },
};

export function parseOps(raw: string, n: number): Op[] | null {
	const ops: Op[] = [];
	for (const tok of raw.split(/[\s,;]+/).filter(Boolean)) {
		let m: RegExpMatchArray | null;
		if ((m = tok.match(/^\?(\d+)\.\.(\d+)$/))) ops.push({ kind: 'range', l: +m[1], r: +m[2] });
		else if ((m = tok.match(/^\?(\d+)$/))) ops.push({ kind: 'prefix', r: +m[1] });
		else if ((m = tok.match(/^(\d+)([+-])(\d+)$/))) ops.push({ kind: 'add', i: +m[1], d: m[2] === '-' ? -m[3] : +m[3] });
		else if ((m = tok.match(/^(\d+)=(-?\d+)$/))) ops.push({ kind: 'set', i: +m[1], u: +m[2] });
		else return null;
	}
	if (ops.length > 8) return null;
	for (const o of ops) {
		if (o.kind === 'prefix' && !(o.r >= 0 && o.r < n)) return null;
		if (o.kind === 'range' && !(o.l >= 0 && o.l <= o.r && o.r < n)) return null;
		if ((o.kind === 'add' || o.kind === 'set') && !(o.i >= 0 && o.i < n)) return null;
		if (o.kind === 'add' && Math.abs(o.d) > 99) return null;
		if (o.kind === 'set' && Math.abs(o.u) > 99) return null;
	}
	return ops;
}

export const fenwickDemo: EngineDemo<FwInput, ApFrame> = {
	id: 'fenwick',
	code: FW_CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'Array a[0..n−1]', vi: 'Mảng a[0..n−1]' }, hint: { en: '1–16 integers in -99..99', vi: '1–16 số nguyên trong -99..99' } },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '?r, ?l..r, i+d, i=u (0-based)', vi: '?r, ?l..r, i+d, i=u (từ 0)' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 16);
		const a = Array.from({ length: n }, () => randInt(rnd, 0, 9));
		const ops: Op[] = [];
		const count = randInt(rnd, 2, 4);
		for (let k = 0; k < count; k++) {
			const kind = randInt(rnd, 0, 2);
			if (kind === 0) ops.push({ kind: 'prefix', r: randInt(rnd, 0, n - 1) });
			else if (kind === 1) ops.push({ kind: 'add', i: randInt(rnd, 0, n - 1), d: randInt(rnd, 1, 9) });
			else {
				const l = randInt(rnd, 0, n - 1);
				ops.push({ kind: 'range', l, r: randInt(rnd, l, n - 1) });
			}
		}
		return { a, ops };
	},
	format: (input) => ({ a: input.a.join(' '), ops: input.ops.map(opText).join(' ') }),
	parse: (raw): ParseResult<FwInput> => {
		const nums = (raw.a ?? '').split(/[\s,;]+/).filter(Boolean);
		if (nums.length === 0) return { ok: false, error: 'empty' };
		if (nums.length > 16) return { ok: false, error: 'count' };
		const a = nums.map(Number);
		if (a.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
		if (a.some((v) => Math.abs(v) > 99)) return { ok: false, error: 'range' };
		const ops = parseOps(raw.ops ?? '', a.length);
		if (!ops) return { ok: false, error: 'ops' };
		return { ok: true, value: { a, ops } };
	},
	run: (input, lang) => fenwickSteps(input, lang),
};
