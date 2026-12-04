/**
 * Merge sort with inversion counting, for the array-pointers engine: runs `merge_count` of
 * templates/foundations/merge-sort-inversions.cpp step by step (split, merge comparisons, tails, copy back).
 * Ranges are half-open [lo, hi), mid = lo + (hi - lo) / 2, ties take the left value first (as the template).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/foundations/merge-sort-inversions.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const MS_CODE = extractBlock(template, 'long long merge_count(');

export interface MsInput {
	a: number[];
}

/** One merge: the range, the inversions inside each half, the cross inversions, the merged values. */
export interface MsMerge {
	lo: number;
	mid: number;
	hi: number;
	left: number;
	right: number;
	cross: number;
	after: number[];
}

/** Pure trace of the template: inversions, comparisons, every merge in the order it finishes. */
export function trace(input: MsInput): { inversions: number; comparisons: number; merges: MsMerge[]; sorted: number[] } {
	const a = [...input.a];
	const tmp = new Array<number>(a.length).fill(0);
	const merges: MsMerge[] = [];
	let comparisons = 0;
	const rec = (lo: number, hi: number): number => {
		if (hi - lo <= 1) return 0;
		const mid = lo + Math.floor((hi - lo) / 2);
		const left = rec(lo, mid);
		const right = rec(mid, hi);
		let i = lo,
			j = mid,
			k = lo,
			cross = 0;
		while (i < mid && j < hi) {
			comparisons++;
			if (a[j] < a[i]) {
				cross += mid - i;
				tmp[k++] = a[j++];
			} else tmp[k++] = a[i++];
		}
		while (i < mid) tmp[k++] = a[i++];
		while (j < hi) tmp[k++] = a[j++];
		for (k = lo; k < hi; k++) a[k] = tmp[k];
		merges.push({ lo, mid, hi, left, right, cross, after: a.slice(lo, hi) });
		return left + right + cross;
	};
	const inversions = rec(0, a.length);
	return { inversions, comparisons, merges, sorted: a };
}

/** O(n^2) definition, for tests and the overview figure. */
export function countPairs(a: number[]): number {
	let c = 0;
	for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++;
	return c;
}

const text = {
	en: { a: 'array a', tmp: 'tmp (merged so far)', left: 'left half', right: 'right half', out: 'outside [lo, hi)', jumped: 'values a[j] jumps over', taken: 'already merged', merged: 'merged', inv: 'inversions', range: 'range', cmp: 'comparisons', sorted: 'sorted' },
	vi: { a: 'mảng a', tmp: 'tmp (đã trộn)', left: 'nửa trái', right: 'nửa phải', out: 'ngoài [lo, hi)', jumped: 'các giá trị a[j] nhảy qua', taken: 'đã trộn', merged: 'đã trộn', inv: 'nghịch thế', range: 'đoạn', cmp: 'phép so sánh', sorted: 'đã sắp xếp' },
} satisfies Record<Lang, Record<string, string>>;

export function* mergeSortSteps({ a: a0 }: MsInput, lang: Lang, code = MS_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const a = [...a0];
	const n = a.length;
	const tmp: (number | null)[] = new Array(n).fill(null);
	const line = lineFinder(code);
	const L = {
		base: line('if (hi - lo <= 1) return 0;'),
		split: line('int mid = lo + (hi - lo) / 2;'),
		cmp: line('if (a[j] < a[i]) {'),
		right: line('inv += mid - i;'),
		left: line('tmp[k++] = a[i++];'),
		tailL: line('while (i < mid) tmp'),
		tailR: line('while (j < hi) tmp'),
		copy: line('for (k = lo; k < hi; ++k)'),
		ret: line('return inv;'),
	};
	let total = 0,
		cmp = 0;

	interface View {
		lo: number;
		hi: number;
		mid?: number;
		i?: number;
		j?: number;
		k?: number;
		jumped?: [number, number];
		taken?: number;
		sortedRange?: boolean;
		done?: boolean;
	}
	const frame = (v: View): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		const tmarks: Record<number, Mark | undefined> = {};
		for (let x = 0; x < n; x++) if (x < v.lo || x >= v.hi) marks[x] = 'muted';
		const pointers: { at: number; label: string; mark?: Mark }[] = [];
		const brackets: { from: number; to: number; label?: string; mark?: Mark }[] = [];
		if (v.done) {
			for (let x = 0; x < n; x++) marks[x] = 'done';
		} else if (v.sortedRange) {
			for (let x = v.lo; x < v.hi; x++) marks[x] = 'done';
			brackets.push({ from: v.lo, to: v.hi - 1, label: t.sorted });
		} else if (v.mid !== undefined) {
			const { mid } = v;
			for (let x = v.lo; x < mid; x++) marks[x] = v.i !== undefined && x < v.i ? 'muted' : 'visited';
			for (let x = mid; x < v.hi; x++) marks[x] = v.j !== undefined && x < v.j ? 'muted' : 'candidate';
			if (v.jumped) for (let x = v.jumped[0]; x < v.jumped[1]; x++) marks[x] = 'bad';
			if (v.taken !== undefined) marks[v.taken] = 'active';
			brackets.push({ from: v.lo, to: mid - 1, label: t.left }, { from: mid, to: v.hi - 1, label: t.right });
			if (v.i !== undefined && v.i < mid) pointers.push({ at: v.i, label: 'i', mark: 'visited' });
			if (v.j !== undefined && v.j < v.hi) pointers.push({ at: v.j, label: 'j', mark: 'candidate' });
			if (v.i === undefined) pointers.push({ at: mid, label: 'mid' });
		}
		if (v.k !== undefined) for (let x = v.lo; x < v.k; x++) tmarks[x] = 'done';
		const showTmp = v.k !== undefined;
		return {
			rows: [
				{ title: t.a, values: [...a], marks, pointers, brackets },
				...(showTmp ? [{ title: t.tmp, values: tmp.map((x, idx) => (x === null || idx < v.lo || idx >= (v.k ?? 0) ? '' : x)), marks: tmarks }] : []),
			],
			stats: [
				{ label: t.inv, value: total },
				{ label: t.range, value: `[${v.lo}, ${v.hi})` },
				{ label: t.cmp, value: cmp },
			],
			legend: v.done
				? [{ mark: 'done', label: t.sorted }]
				: v.sortedRange
					? [
							{ mark: 'done', label: t.sorted },
							{ mark: 'muted', label: t.out },
						]
					: [
							{ mark: 'visited', label: t.left },
							{ mark: 'candidate', label: t.right },
							{ mark: 'bad', label: t.jumped },
							{ mark: 'muted', label: t.taken },
						],
		};
	};

	yield { state: frame({ lo: 0, hi: n }), line: L.base, msg: 'init', vars: { n }, args: { n } };

	function* rec(lo: number, hi: number): Generator<Step<ApFrame>, number> {
		if (hi - lo <= 1) return 0;
		const mid = lo + Math.floor((hi - lo) / 2);
		yield { state: frame({ lo, hi, mid }), line: L.split, msg: 'split', vars: { lo, hi, mid }, args: { lo, hi, mid, size: hi - lo } };
		const l = yield* rec(lo, mid);
		const r = yield* rec(mid, hi);
		let i = lo,
			j = mid,
			k = lo,
			cross = 0;
		yield { state: frame({ lo, hi, mid, i, j, k }), line: L.cmp, msg: 'merge', vars: { lo, mid, hi }, args: { lo, mid, hi, l, r } };
		while (i < mid && j < hi) {
			cmp++;
			if (a[j] < a[i]) {
				const cnt = mid - i;
				cross += cnt;
				total += cnt;
				const u = a[i],
					v = a[j];
				tmp[k++] = a[j++];
				yield {
					state: frame({ lo, hi, mid, i, j, k, jumped: [i, mid], taken: j - 1 }),
					line: L.right,
					msg: 'right',
					vars: { i, j: j - 1, k, inv: total },
					args: { u, v, cnt, i, mid, total },
				};
			} else {
				const u = a[i],
					v = a[j];
				tmp[k++] = a[i++];
				yield { state: frame({ lo, hi, mid, i, j, k, taken: i - 1 }), line: L.left, msg: 'left', vars: { i: i - 1, j, k }, args: { u, v } };
			}
		}
		if (i < mid) {
			const from = i;
			while (i < mid) tmp[k++] = a[i++];
			yield { state: frame({ lo, hi, mid, i, j, k }), line: L.tailL, msg: 'tailL', vars: { i: from, mid }, args: { i: from, mid } };
		} else if (j < hi) {
			while (j < hi) tmp[k++] = a[j++];
			yield { state: frame({ lo, hi, mid, i, j, k }), line: L.tailR, msg: 'tailR', vars: { j, hi }, args: {} };
		}
		for (let x = lo; x < hi; x++) a[x] = tmp[x] as number;
		const sum = l + r + cross;
		yield { state: frame({ lo, hi, sortedRange: true }), line: L.copy, msg: 'copy', vars: { lo, hi, inv: sum }, args: { lo, hi, l, r, cross, sum } };
		return sum;
	}

	yield* rec(0, n);
	yield { state: frame({ lo: 0, hi: n, done: true }), line: L.ret, msg: 'done', vars: { inv: total }, args: { total, cmp } };
}

export const msMessages: Messages = {
	en: {
		init: 'Sort a (n = {n}) by merge sort and count its inversions: the pairs i < j with a[i] > a[j].',
		split: 'Range [{lo}, {hi}) has {size} values: split at mid = {mid}; sort and count each half first.',
		merge: 'Both halves are sorted now: [{lo}, {mid}) had {l} inversions inside, [{mid}, {hi}) had {r}. Merge them and count the cross pairs.',
		right: 'a[j] = {v} < a[i] = {u}: take {v}. It is smaller than all {cnt} values left in [{i}, {mid}), which stood before it: +{cnt} inversions (total {total}).',
		left: 'a[j] = {v} < a[i] = {u} is false: take {u} from the left. No value still on the right is smaller than it, so no new pair.',
		tailL: 'The right half is used up: copy the rest of the left half [{i}, {mid}). Their pairs with the right half were counted when the right values jumped over them.',
		tailR: 'The left half is used up: copy the rest of the right half. These values jump over nothing.',
		copy: 'Copy tmp back: a[{lo}, {hi}) is sorted. This range had {l} + {r} + {cross} = {sum} inversions.',
		done: 'Done: a is sorted, with {total} inversions in all, the minimum number of adjacent swaps. {cmp} comparisons.',
	},
	vi: {
		init: 'Sắp xếp a (n = {n}) bằng sắp xếp trộn và đếm nghịch thế: các cặp i < j với a[i] > a[j].',
		split: 'Đoạn [{lo}, {hi}) có {size} giá trị: chia tại mid = {mid}; sắp xếp và đếm từng nửa trước.',
		merge: 'Hai nửa đã được sắp xếp: [{lo}, {mid}) có {l} nghịch thế bên trong, [{mid}, {hi}) có {r}. Trộn chúng và đếm các cặp chéo.',
		right: 'a[j] = {v} < a[i] = {u}: lấy {v}. Nó nhỏ hơn cả {cnt} giá trị còn lại trong [{i}, {mid}), vốn đứng trước nó: +{cnt} nghịch thế (tổng {total}).',
		left: 'a[j] = {v} < a[i] = {u} sai: lấy {u} từ nửa trái. Không giá trị nào còn ở nửa phải nhỏ hơn nó, nên không có cặp mới.',
		tailL: 'Nửa phải đã hết: chép phần còn lại [{i}, {mid}) của nửa trái. Các cặp của chúng với nửa phải đã được đếm khi các giá trị bên phải nhảy qua.',
		tailR: 'Nửa trái đã hết: chép phần còn lại của nửa phải. Các giá trị này không nhảy qua giá trị nào.',
		copy: 'Chép tmp về: a[{lo}, {hi}) đã được sắp xếp. Đoạn này có {l} + {r} + {cross} = {sum} nghịch thế.',
		done: 'Xong: a đã được sắp xếp, tổng cộng {total} nghịch thế, bằng số lần đổi chỗ kề nhau ít nhất. {cmp} phép so sánh.',
	},
};

export const EXAMPLE: MsInput = { a: [5, 2, 8, 4, 7, 1, 3, 6] };

const errors: Messages = { en: { ...apErrors.en }, vi: { ...apErrors.vi } };

export const mergeSortDemo: EngineDemo<MsInput, ApFrame> = {
	id: 'merge-sort-inversions',
	code: MS_CODE,
	messages: msMessages,
	errors,
	fields: [{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–10 integers in 0..99', vi: '1–10 số nguyên trong 0..99' } }],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 10);
		const hi = rnd() < 0.3 ? 4 : 30;
		return { a: Array.from({ length: n }, () => randInt(rnd, 0, hi)) };
	},
	format: (x) => ({ a: x.a.join(' ') }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, minCount: 1, maxCount: 10 });
		if (!a.ok) return a;
		return { ok: true, value: { a: a.value } };
	},
	run: (x, lang) => mergeSortSteps(x, lang),
};
