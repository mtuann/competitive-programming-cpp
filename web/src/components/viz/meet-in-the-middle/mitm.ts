/**
 * Meet in the middle (templates/advanced/meet-in-the-middle-subset-sum.cpp) on the array-pointers engine:
 * list the subset sums of each half (mask order, the mask under each sum), sort both lists, then walk
 * them with two pointers (i up the left list, j down the right list), multiplying runs of equal sums.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/meet-in-the-middle-subset-sum.cpp?raw';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

export const CODE = [
	extractBlock(template, 'vector<ll> subset_sums('),
	extractBlock(template, 'll count_pairs_with_sum('),
	extractBlock(template, 'll count_subsets_with_sum('),
].join('\n\n');

export const L = lineTable(CODE, {
	push: 'sums.push_back(sums[i] + x)',
	mid: 'size_t mid = a.size() / 2;',
	sortL: 'sort(L.begin(), L.end());',
	sortR: 'sort(R.begin(), R.end());',
	big: '--j; continue;',
	small: '++i; continue;',
	add: 'pairs += ll(i2 - i) * ll(j - j2);',
	ret: 'return pairs;',
});

export interface MitmInput {
	a: number[];
	x: number;
}

/** The page's worked example: runs of equal sums on both sides. */
export const EXAMPLE: MitmInput = { a: [1, 2, 3, 2, 2, 3], x: 5 };
/** The CSES sample. */
export const SAMPLE: MitmInput = { a: [1, 2, 3, 2], x: 5 };

/** sums[mask] = sum of a[i] over the bits i of mask (the template's subset_sums). */
export function subsetSums(a: number[]): number[] {
	const sums = [0];
	for (const x of a) {
		const half = sums.length;
		for (let i = 0; i < half; i++) sums.push(sums[i] + x);
	}
	return sums;
}

/** 2^n enumeration. */
export function brute({ a, x }: MitmInput): number {
	let c = 0;
	for (let mask = 0; mask < 1 << a.length; mask++) {
		let s = 0;
		for (let i = 0; i < a.length; i++) if ((mask >> i) & 1) s += a[i];
		if (s === x) c++;
	}
	return c;
}

const bin = (m: number, k: number) => (k === 0 ? '∅' : m.toString(2).padStart(k, '0'));

interface Entry {
	sum: number;
	mask: number;
}
const sorted = (e: Entry[]) => [...e].sort((p, q) => p.sum - q.sum || p.mask - q.mask);

/** One match of the merge: runs L[i..i2) and R[j2..j) with L + R = x. */
export interface Run {
	left: number;
	right: number;
	p: number;
	q: number;
}

/** The two sorted lists and the runs the two-pointer walk finds (for figures and tests). */
export function merge({ a, x }: MitmInput) {
	const mid = Math.floor(a.length / 2);
	const Ls = sorted(subsetSums(a.slice(0, mid)).map((sum, mask) => ({ sum, mask })));
	const Rs = sorted(subsetSums(a.slice(mid)).map((sum, mask) => ({ sum, mask })));
	const runs: Run[] = [];
	let i = 0;
	let j = Rs.length;
	let pairs = 0;
	while (i < Ls.length && j > 0) {
		const need = x - Ls[i].sum;
		if (Rs[j - 1].sum > need) j--;
		else if (Rs[j - 1].sum < need) i++;
		else {
			let i2 = i;
			let j2 = j;
			while (i2 < Ls.length && Ls[i2].sum === Ls[i].sum) i2++;
			while (j2 > 0 && Rs[j2 - 1].sum === need) j2--;
			runs.push({ left: Ls[i].sum, right: need, p: i2 - i, q: j - j2 });
			pairs += (i2 - i) * (j - j2);
			i = i2;
			j = j2;
		}
	}
	return { mid, L: Ls.map((e) => e.sum), R: Rs.map((e) => e.sum), runs, pairs };
}

const text = {
	en: {
		a: 'a (left half | right half)',
		L: 'L: left sums (mask below)',
		R: 'R: right sums (mask below)',
		left: 'left',
		right: 'right',
		newSum: 'new sum (bit just added)',
		current: 'compared now',
		rejected: 'rejected (no partner)',
		matched: 'matched',
		gone: 'finished',
	},
	vi: {
		a: 'a (nửa trái | nửa phải)',
		L: 'L: tổng nửa trái (mask ở dưới)',
		R: 'R: tổng nửa phải (mask ở dưới)',
		left: 'trái',
		right: 'phải',
		newSum: 'tổng mới (bit vừa thêm)',
		current: 'đang so sánh',
		rejected: 'bị loại (không có cặp)',
		matched: 'đã ghép cặp',
		gone: 'đã xong',
	},
} satisfies Record<Lang, Record<string, string>>;

export function legend(lang: Lang) {
	const t = text[lang];
	return [
		{ mark: 'active' as Mark, label: t.current },
		{ mark: 'bad' as Mark, label: t.rejected },
		{ mark: 'done' as Mark, label: t.matched },
		{ mark: 'muted' as Mark, label: t.gone },
	];
}

export function* mitmSteps({ a, x }: MitmInput, lang: Lang): Generator<Step<ApFrame>> {
	const t = text[lang];
	const n = a.length;
	const mid = Math.floor(n / 2);
	const kL = mid;
	const kR = n - mid;
	let Le: Entry[] = [];
	let Re: Entry[] = [];

	const aRow = (focus?: number): ApRow => ({
		title: t.a,
		values: [...a],
		marks: focus === undefined ? {} : { [focus]: 'active' },
		brackets: [
			...(mid > 0 ? [{ from: 0, to: mid - 1, label: `${t.left}: ${kL}` }] : []),
			{ from: mid, to: n - 1, label: `${t.right}: ${kR}` },
		],
	});
	const listRow = (title: string, e: Entry[], k: number, marks: Record<number, Mark | undefined>, pointers: ApRow['pointers'] = []): ApRow => ({
		title,
		values: e.map((v) => v.sum),
		subs: e.map((v) => bin(v.mask, k)),
		marks,
		pointers,
		empty: '—',
	});
	const legendEnum = [{ mark: 'active' as Mark, label: t.newSum }];

	yield {
		state: { rows: [aRow(), listRow(t.L, [], kL, {}), listRow(t.R, [], kR, {})], stats: [{ label: 'x', value: x }] },
		line: L.mid,
		msg: 'split',
		vars: { n, x, mid },
		args: { kL, kR, two: 2 ** n, half: 2 ** kL + 2 ** kR },
	};

	// enumerate both halves, one step per item (the list doubles)
	for (const side of ['L', 'R'] as const) {
		const k = side === 'L' ? kL : kR;
		const base = side === 'L' ? 0 : mid;
		const list: Entry[] = [{ sum: 0, mask: 0 }];
		if (side === 'L') Le = list;
		else Re = list;
		for (let b = 0; b < k; b++) {
			const item = a[base + b];
			const half = list.length;
			for (let i = 0; i < half; i++) list.push({ sum: list[i].sum + item, mask: list[i].mask | (1 << b) });
			const marks: Record<number, Mark | undefined> = {};
			for (let i = half; i < list.length; i++) marks[i] = 'active';
			const rowL = listRow(t.L, side === 'L' ? list : Le, kL, side === 'L' ? marks : {});
			const rowR = listRow(t.R, side === 'R' ? list : [], kR, side === 'R' ? marks : {});
			yield {
				state: { rows: [aRow(base + b), rowL, rowR], stats: [{ label: 'x', value: x }], legend: legendEnum },
				line: L.push,
				msg: side === 'L' ? 'enumL' : 'enumR',
				vars: { x: item, 'sums.size()': list.length },
				args: { item, bit: b, before: half, after: list.length, pos: base + b },
			};
		}
	}

	Le = sorted(Le);
	yield {
		state: { rows: [aRow(), listRow(t.L, Le, kL, {}), listRow(t.R, Re, kR, {})], stats: [{ label: 'x', value: x }] },
		line: L.sortL,
		msg: 'sortL',
		vars: { 'L.size()': Le.length },
		args: { size: Le.length },
	};
	Re = sorted(Re);

	// the two-pointer merge
	let i = 0;
	let j = Re.length;
	let pairs = 0;
	const doneL = new Set<number>();
	const doneR = new Set<number>();
	const badL = new Set<number>();
	const badR = new Set<number>();
	const frame = (focusL: number[], focusR: number[], fmark: Mark): ApFrame => {
		const mL: Record<number, Mark | undefined> = {};
		const mR: Record<number, Mark | undefined> = {};
		for (let p = 0; p < Le.length; p++) if (p < i) mL[p] = 'muted';
		for (let p = 0; p < Re.length; p++) if (p >= j) mR[p] = 'muted';
		for (const p of badL) mL[p] = 'bad';
		for (const p of badR) mR[p] = 'bad';
		for (const p of doneL) mL[p] = 'done';
		for (const p of doneR) mR[p] = 'done';
		for (const p of focusL) mL[p] = fmark;
		for (const p of focusR) mR[p] = fmark;
		return {
			rows: [
				aRow(),
				listRow(t.L, Le, kL, mL, i < Le.length ? [{ at: i, label: 'i', mark: 'active' }] : []),
				listRow(t.R, Re, kR, mR, j > 0 ? [{ at: j - 1, label: 'j-1', mark: 'active' }] : []),
			],
			stats: [
				{ label: 'x', value: x },
				{ label: 'need = x - L[i]', value: i < Le.length ? x - Le[i].sum : '—' },
				{ label: 'pairs', value: pairs, mark: 'done' },
			],
			legend: legend(lang),
		};
	};

	yield {
		state: frame([], [], 'active'),
		line: L.sortR,
		msg: 'sortR',
		vars: { 'R.size()': Re.length, i, j },
		args: { size: Re.length },
	};

	while (i < Le.length && j > 0) {
		const need = x - Le[i].sum;
		const r = Re[j - 1].sum;
		if (r > need) {
			badR.add(j - 1);
			const st = frame([i], [j - 1], 'active');
			st.rows[2].marks![j - 1] = 'bad';
			yield { state: st, line: L.big, msg: 'big', vars: { i, j, need }, args: { li: Le[i].sum, r, need } };
			j--;
		} else if (r < need) {
			badL.add(i);
			const st = frame([i], [j - 1], 'active');
			st.rows[1].marks![i] = 'bad';
			yield { state: st, line: L.small, msg: 'small', vars: { i, j, need }, args: { li: Le[i].sum, r, need } };
			i++;
		} else {
			let i2 = i;
			let j2 = j;
			while (i2 < Le.length && Le[i2].sum === Le[i].sum) i2++;
			while (j2 > 0 && Re[j2 - 1].sum === need) j2--;
			const p = i2 - i;
			const q = j - j2;
			pairs += p * q;
			const fl = Array.from({ length: p }, (_, d) => i + d);
			const fr = Array.from({ length: q }, (_, d) => j2 + d);
			const st = frame(fl, fr, 'active');
			yield {
				state: st,
				line: L.add,
				msg: p * q > 1 ? 'runs' : 'match',
				vars: { i, j, i2, j2, pairs },
				args: { li: Le[i].sum, need, p, q, pq: p * q, pairs },
			};
			for (const v of fl) doneL.add(v);
			for (const v of fr) doneR.add(v);
			i = i2;
			j = j2;
		}
	}
	const end = frame([], [], 'active');
	yield { state: end, line: L.ret, msg: 'done', vars: { pairs }, args: { pairs, x, n } };
}

export const messages: Messages = {
	en: {
		split:
			'n = {n} items, target x = {x}. Split at mid = {mid}: {kL} items on the left, {kR} on the right. Instead of 2^n = {two} subsets we list {half} half sums.',
		enumL: 'Left item a[{pos}] = {item} (bit {bit}): copy the {before} sums and add {item} to each copy. Now {after} sums; the mask under a sum says which left items it uses.',
		enumR: 'Right item a[{pos}] = {item} (bit {bit} of the right mask): {before} sums become {after}.',
		sortL: 'Sort L: the {size} left sums in increasing order (each keeps its mask).',
		sortR: 'Sort R too. Now i starts at the smallest left sum and j - 1 at the largest right sum.',
		big: 'L[i] = {li} needs {need}, but R[j-1] = {r} is bigger. Later L[i] are larger and need even less, so R[j-1] is never used: j moves left.',
		small: 'L[i] = {li} needs {need}, but even the largest unused right sum R[j-1] = {r} is smaller: L[i] has no partner, i moves right.',
		match: 'L[i] = {li} + R[j-1] = {need} = x. One left sum, one right sum: 1 pair. pairs = {pairs}.',
		runs: 'L[i] = {li} + {need} = x. The run of {p} equal left sums meets the run of {q} equal right sums: {p} × {q} = {pq} different subsets. pairs = {pairs}.',
		done: 'One pointer ran off its list. Answer: {pairs} subsets of the {n} items have sum {x}.',
	},
	vi: {
		split:
			'n = {n} phần tử, cần tổng x = {x}. Chia tại mid = {mid}: {kL} phần tử bên trái, {kR} bên phải. Thay vì 2^n = {two} tập con, ta chỉ liệt kê {half} tổng của hai nửa.',
		enumL: 'Phần tử trái a[{pos}] = {item} (bit {bit}): chép {before} tổng hiện có và cộng {item} vào mỗi bản chép. Giờ có {after} tổng; mask dưới mỗi tổng cho biết nó dùng những phần tử trái nào.',
		enumR: 'Phần tử phải a[{pos}] = {item} (bit {bit} của mask phải): {before} tổng thành {after}.',
		sortL: 'Sắp xếp L: {size} tổng bên trái theo thứ tự tăng dần (mỗi tổng giữ mask của nó).',
		sortR: 'Sắp xếp cả R. Giờ i bắt đầu ở tổng trái nhỏ nhất, j - 1 ở tổng phải lớn nhất.',
		big: 'L[i] = {li} cần {need}, nhưng R[j-1] = {r} lớn hơn. Các L[i] sau còn lớn hơn và cần ít hơn nữa, nên R[j-1] không bao giờ được dùng: j lùi sang trái.',
		small: 'L[i] = {li} cần {need}, nhưng ngay cả tổng phải lớn nhất chưa dùng R[j-1] = {r} cũng nhỏ hơn: L[i] không có cặp, i tiến sang phải.',
		match: 'L[i] = {li} + R[j-1] = {need} = x. Một tổng trái, một tổng phải: 1 cặp. pairs = {pairs}.',
		runs: 'L[i] = {li} + {need} = x. Dãy {p} tổng trái bằng nhau gặp dãy {q} tổng phải bằng nhau: {p} × {q} = {pq} tập con khác nhau. pairs = {pairs}.',
		done: 'Một con trỏ đã chạy hết danh sách của nó. Đáp án: {pairs} tập con của {n} phần tử có tổng {x}.',
	},
};

export const mitmErrors: Messages = {
	en: { ...apErrors.en, x: 'x must be a whole number between -99 and 200.' },
	vi: { ...apErrors.vi, x: 'x phải là số nguyên từ -99 đến 200.' },
};

export const mitmDemo: EngineDemo<MitmInput, ApFrame> = {
	id: 'mitm',
	code: CODE,
	messages,
	errors: mitmErrors,
	fields: [
		{ key: 'a', label: { en: 'Items a', vi: 'Dãy a' }, hint: { en: '1–8 integers in 0..20', vi: '1–8 số nguyên trong 0..20' } },
		{ key: 'x', label: { en: 'Target x', vi: 'Tổng x' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const a = Array.from({ length: randInt(rnd, 4, 8) }, () => randInt(rnd, 1, 5));
		const total = a.reduce((s, v) => s + v, 0);
		return { a, x: randInt(rnd, Math.floor(total / 3), Math.floor(total / 2) + 1) };
	},
	format: ({ a, x }) => ({ a: a.join(' '), x: String(x) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 20, maxCount: 8 });
		if (!a.ok) return a;
		const x = Number((raw.x ?? '').trim());
		if ((raw.x ?? '').trim() === '' || !Number.isInteger(x) || x < -99 || x > 200) return { ok: false, error: 'x' };
		return { ok: true, value: { a: a.value, x } };
	},
	run: (input, lang) => mitmSteps(input, lang),
};
