/**
 * Bit-parallelism (bitset subset sums): the model behind every figure, number and the visualizer of the page.
 * The generator mirrors subset_sums + add_copies of templates/dp/bitset-reachability-shift.cpp line by line
 * (bits engine): count the weights, then for each weight w with c copies the pieces 1, 2, 4, ... copies (the last
 * one smaller), each piece one shift-OR. Convention (as the template): bit x (bit 0 = least significant) means
 * "sum x is reachable", sums 0..max_sum with max_sum = the sum of the weights (component sizes sum to n).
 */
import template from '../../../../../templates/dp/bitset-reachability-shift.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { dedent, extractBlock, lineFinder } from '../kit/stepper/code';
import type { BitRow, BitsState } from '../engines/bits/bits';

/** Component sizes of the worked example: five pairs and one group of five, n = 15. */
export const EXAMPLE = [2, 2, 2, 2, 2, 5];
/** CSES 1706 sample: components {1, 2, 3, 5} and {4}. */
export const SAMPLE_SIZES = [4, 1];
/** Largest total the visualizer draws (bits 0..15 = the engine's 16 columns). */
export const MAX_TOTAL = 15;

export const CODE = `${dedent(extractBlock(template, 'void add_copies('))}\n\n${extractBlock(template, 'DynamicBitsetReachability subset_sums(')}`;
const line = lineFinder(CODE);
export const LINES = {
	count: line('cnt[s]++'),
	group: line('reach.add_copies(s, cnt[s])'),
	take: line('long long take = min(p, c);'),
	shift: line('or_shift_left(take * s);'),
	ret: line('return reach;'),
};

/** Pieces of binary splitting: c copies -> 1, 2, 4, ... copies, the last one = what is left (<= the next power). */
export function pieces(c: number): number[] {
	const out: number[] = [];
	for (let p = 1; c > 0; p *= 2) {
		const take = Math.min(p, c);
		out.push(take);
		c -= take;
	}
	return out;
}

/** The wrong split: powers 1, 2, 4, ... until they cover c, with no smaller last piece. */
export function powersOnly(c: number): number[] {
	const out: number[] = [];
	for (let p = 1, left = c; left > 0; p *= 2) {
		out.push(p);
		left -= p;
	}
	return out;
}

/** Subset sums as a set, by plain enumeration (the reference for tests). */
export function subsetSums(weights: number[], max = weights.reduce((a, b) => a + b, 0)): Set<number> {
	let r = new Set([0]);
	for (const w of weights) {
		const next = new Set(r);
		for (const x of r) if (x + w <= max) next.add(x + w);
		r = next;
	}
	return r;
}

/** Bitmask of a set of small sums (bit x = x in the set). */
export const maskOf = (s: Iterable<number>) => [...s].reduce((m, x) => m | (1 << x), 0);

/** CSES output: the bit string for k = 1..n. */
export function answer(weights: number[], n = weights.reduce((a, b) => a + b, 0)): string {
	const r = subsetSums(weights, n);
	let s = '';
	for (let k = 1; k <= n; k++) s += r.has(k) ? '1' : '0';
	return s;
}

/** Count of each value 1..max (cnt[w]). */
export function counts(weights: number[]): Map<number, number> {
	const m = new Map<number, number>();
	for (const w of [...weights].sort((a, b) => a - b)) m.set(w, (m.get(w) ?? 0) + 1);
	return m;
}

/** Every piece of subset_sums in order: weight w, copies taken, shift = take * w. */
export function plan(weights: number[]): { w: number; c: number; take: number; shift: number }[] {
	const out: { w: number; c: number; take: number; shift: number }[] = [];
	for (const [w, c] of counts(weights)) for (const take of pieces(c)) out.push({ w, c, take, shift: take * w });
	return out;
}

/* ------------------------------------------------------------------ numbers of How Far It Scales */

/** Largest k with 1 + 2 + ... + k <= n: the most distinct component sizes. */
export function maxDistinct(n: number): number {
	let k = 0;
	while (((k + 1) * (k + 2)) / 2 <= n) k++;
	return k;
}

/** Proven bound on the number of pieces: sum over j of the largest A with 2^(j-1) * A(A+1)/2 <= n. */
export function piecesBound(n: number): number {
	let total = 0;
	for (let j = 1; ; j++) {
		const c = 2 ** (j - 1);
		let a = 0;
		while ((c * (a + 1) * (a + 2)) / 2 <= n) a++;
		if (a === 0) return total;
		total += a;
	}
}

/** 64-bit words of a bitset with bits 0..n. */
export const words = (n: number) => Math.ceil((n + 1) / 64);

/** Number of shift-ORs of subset_sums for a multiset (= total pieces). */
export const shiftCount = (weights: number[]) => plan(weights).length;

/* ------------------------------------------------------------------ visualizer steps */

export const messages: Messages = {
	en: {
		count: 'Count equal sizes: {list}. The {items} items become {groups} groups.',
		group: 'Size s = {s}, count c = {c}: pieces of {pieces} (copies), one shift-OR each.',
		take: 'p = {p}, take = min(p, c) = {take}: this piece is {take} × {s}, so the shift is {shift}. Copies left after it: {left}.',
		shift: 'reach |= reach << {shift}: every reachable sum x also gives x + {shift}. New sums (purple): {added}. Reachable now: {now}.',
		shiftNone: 'reach |= reach << {shift}: no new sum, every x + {shift} was already reachable or above max_sum.',
		ret: 'Done after {shifts} shift-ORs (one per item would be {items}). Output for k = 1..{n}: {out}.',
	},
	vi: {
		count: 'Đếm các cỡ bằng nhau: {list}. {items} món thành {groups} nhóm.',
		group: 'Cỡ s = {s}, số lượng c = {c}: các phần {pieces} (số bản), mỗi phần một phép dịch-OR.',
		take: 'p = {p}, take = min(p, c) = {take}: phần này là {take} × {s}, nên phép dịch là {shift}. Số bản còn lại sau phần này: {left}.',
		shift: 'reach |= reach << {shift}: mỗi tổng x đạt được cho thêm x + {shift}. Tổng mới (tím): {added}. Hiện đạt được: {now}.',
		shiftNone: 'reach |= reach << {shift}: không có tổng mới, mọi x + {shift} đều đã đạt được hoặc vượt max_sum.',
		ret: 'Xong sau {shifts} phép dịch-OR (mỗi món một phép thì cần {items}). Kết quả cho k = 1..{n}: {out}.',
	},
};

const setList = (mask: number, width: number) => {
	const out: number[] = [];
	for (let x = 0; x < width; x++) if ((mask >> x) & 1) out.push(x);
	return out.join(', ');
};
const newBits = (before: number, after: number, width: number): Record<number, Mark> => {
	const m: Record<number, Mark> = {};
	for (let x = 0; x < width; x++) if (((after & ~before) >> x) & 1) m[x] = 'candidate';
	return m;
};

/** Rows of one shift-OR step: reach, reach << shift (cut to max), and the OR. */
export function shiftRows(before: number, shift: number, max: number): BitRow[] {
	const full = (1 << (max + 1)) - 1;
	const moved = (before << shift) & full;
	const after = before | moved;
	return [
		{ label: 'reach', value: before, note: '' },
		{ label: `reach << ${shift}`, value: moved, note: '' },
		{ label: 'reach | …', value: after, note: '', result: true, bitMarks: newBits(before, after, max + 1) },
	];
}

/** subset_sums(weights, max_sum = total) step by step. Needs total <= MAX_TOTAL. */
export function* bitsetSteps(weights: number[], code = CODE): Generator<Step<BitsState>> {
	const L = lineFinder(code);
	const max = weights.reduce((a, b) => a + b, 0);
	const width = max + 1;
	const cnt = counts(weights);
	const done: { shift: number; label: string }[] = [];
	const strip = (active = -1) => ({
		values: done.map((d) => d.shift),
		subs: done.map((d) => d.label),
		marks: active >= 0 ? { [active]: 'active' as Mark } : {},
	});
	let reach = 1;
	const list = [...cnt].map(([w, c]) => `cnt[${w}] = ${c}`).join(', ');
	yield {
		state: { width, weights: false, rows: [{ label: 'reach', value: reach, note: '' }] },
		line: L('cnt[s]++'),
		msg: 'count',
		vars: { max_sum: max },
		args: { list, items: weights.length, groups: cnt.size },
	};
	for (const [w, c0] of cnt) {
		const ps = pieces(c0);
		yield {
			state: { width, weights: false, rows: [{ label: 'reach', value: reach, note: '' }], strip: strip() },
			line: L('reach.add_copies(s, cnt[s])'),
			msg: 'group',
			vars: { s: w, c: c0 },
			args: { pieces: ps.join(' + ') },
		};
		let c = c0;
		for (let p = 1; c > 0; p *= 2) {
			const take = Math.min(p, c);
			const shift = take * w;
			yield {
				state: { width, weights: false, rows: [{ label: 'reach', value: reach, note: '' }], strip: strip() },
				line: L('long long take = min(p, c);'),
				msg: 'take',
				vars: { s: w, c, p, take },
				args: { shift, left: c - take },
			};
			const rows = shiftRows(reach, shift, max);
			const after = rows[2].value;
			done.push({ shift, label: `${take}×${w}` });
			yield {
				state: { width, weights: false, rows, strip: strip(done.length - 1) },
				line: L('or_shift_left(take * s);'),
				msg: after === reach ? 'shiftNone' : 'shift',
				vars: { s: w, c, p, take },
				args: { shift, added: setList(after & ~reach, width), now: setList(after, width) },
			};
			reach = after;
			c -= take;
		}
	}
	let out = '';
	for (let k = 1; k <= max; k++) out += (reach >> k) & 1 ? '1' : '0';
	yield {
		state: { width, weights: false, rows: [{ label: 'reach', value: reach, note: '', result: true }], strip: strip() },
		line: L('return reach;'),
		msg: 'ret',
		vars: { max_sum: max },
		args: { shifts: done.length, items: weights.length, n: max, out },
	};
}

/** Visualizer input: 1..15 positive integers with sum <= 15. */
export function parseSizes(s: string): number[] | null {
	const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (v.length < 1 || v.length > 15) return null;
	if (!v.every((x) => Number.isInteger(x) && x >= 1)) return null;
	if (v.reduce((a, b) => a + b, 0) > MAX_TOTAL) return null;
	return v;
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'visited', label: 'set bit: sum reachable' },
				{ mark: 'done', label: 'after the OR' },
				{ mark: 'candidate', label: 'new sums of this shift' },
				{ mark: 'active', label: 'current piece' },
			]
		: [
				{ mark: 'visited', label: 'bit bật: tổng đạt được' },
				{ mark: 'done', label: 'sau phép OR' },
				{ mark: 'candidate', label: 'tổng mới của phép dịch này' },
				{ mark: 'active', label: 'phần đang xét' },
			];
}
