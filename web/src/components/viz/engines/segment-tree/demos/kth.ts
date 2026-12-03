/**
 * Demo: prefix-sum descent on a sum tree, "smallest p with a[1] + ... + a[p] ≥ k": kth of
 * templates/data-structures/segment-tree-kth-descent.cpp (1-based, -1 when the total is below k; values ≥ 0).
 */
import { lineFinder, parseIntList, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, buildValues, type Chip, type StFrame, type StStep } from '../types';
import { MAX_N, cseg, kthCode, legendOf, parseInt1, randomArray, recShape } from './common';

export interface KthInput {
	/** a[1..n] in order, every value ≥ 0. */
	a: number[];
	k: number;
}

export const KTH_CODE = kthCode();
const line = lineFinder(KTH_CODE);
export const KTH_LINES = {
	leaf: line('return tl;'),
	test: line('if (t[2 * v] >= k)'),
	left: line('return kth(2 * v, tl, tm, k);'),
	right: line('return kth(2 * v + 1, tm + 1, tr, k - t[2 * v]);'),
};

/** Smallest 1-based p with a[1] + ... + a[p] ≥ k, or -1. */
export function bruteKth(a: number[], k: number): number {
	let s = 0;
	for (let i = 1; i <= a.length; i += 1) if ((s += a[i - 1]) >= k) return i;
	return -1;
}

export function* kthRun({ a, k }: KthInput, lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const shape = recShape(a.length);
	const c = new SegCanvas(shape, {
		title: t.sumTree,
		interval: 'closed',
		legend: legendOf(lang, [
			['candidate', 'goLeft'],
			['visited', 'goRight'],
			['muted', 'pruned'],
			['done', 'found'],
		]),
	});
	const sum = buildValues(shape, 'sum', a);
	for (const [id, v] of Object.entries(sum)) c.values[Number(id)] = v;
	const stack: Chip[] = [];
	let found = -1;
	let visited = 0;
	let skipped = 0;
	let kNow = k;
	const frame = (cur?: number): StFrame =>
		c.frame({
			array: {
				title: t.array,
				values: a,
				marks: Object.fromEntries(a.map((_, i) => [i, i + 1 === found ? 'done' : undefined])),
				pointers: found >= 0 ? [{ at: found - 1, label: t.found, mark: 'done' }] : [],
			},
			pointers: cur !== undefined ? { [cur]: { text: `v=${cur}`, mark: 'active' } } : {},
			edgeMarks: cur !== undefined && cur !== 1 ? { [cur]: 'active' } : {},
			stack: { title: t.stack, items: stack },
			stats: [
				{ label: lang === 'en' ? 'k now' : 'k hiện tại', value: kNow },
				{ label: lang === 'en' ? 'skipped on the left' : 'đã bỏ qua bên trái', value: skipped },
				{ label: lang === 'en' ? 'nodes visited' : 'số nút đã thăm', value: visited },
			],
			result: { answer: found },
		});

	const total = sum[1];
	if (total < k) {
		yield { state: frame(1), line: KTH_LINES.test, msg: 'none', args: { k, total } };
		return;
	}
	yield { state: frame(), line: KTH_LINES.test, msg: 'start', args: { k, total } };

	let v = 1;
	let tl = 1;
	let tr = a.length;
	for (;;) {
		visited += 1;
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		const vars = { v, tl, tr, k: kNow };
		if (tl === tr) {
			found = tl;
			c.mark(v, 'done');
			yield { state: frame(v), line: KTH_LINES.leaf, msg: 'leaf', vars, args: { v, i: tl, k: kNow, skipped } };
			break;
		}
		const tm = Math.floor((tl + tr) / 2);
		const ls = sum[2 * v];
		c.mark(v, 'active');
		yield { state: frame(v), line: KTH_LINES.test, msg: 'at', vars: { ...vars, tm, 't[2v]': ls }, args: { v, seg: cseg(tl, tr), sum: sum[v], ls, k: kNow, left: 2 * v } };
		if (ls >= kNow) {
			c.mark(v, 'candidate');
			c.mark(2 * v + 1, 'muted', false);
			stack[stack.length - 1].mark = 'candidate';
			yield { state: frame(v), line: KTH_LINES.left, msg: 'left', vars: { ...vars, tm, 't[2v]': ls }, args: { ls, k: kNow, left: 2 * v } };
			v = 2 * v;
			tr = tm;
		} else {
			c.mark(v, 'visited');
			c.mark(2 * v, 'muted', false);
			stack[stack.length - 1].mark = 'visited';
			const nk = kNow - ls;
			yield { state: frame(v), line: KTH_LINES.right, msg: 'right', vars: { ...vars, tm, 't[2v]': ls }, args: { ls, k: kNow, nk, right: 2 * v + 1 } };
			skipped += ls;
			kNow = nk;
			v = 2 * v + 1;
			tl = tm + 1;
		}
	}
	yield { state: frame(), line: KTH_LINES.leaf, msg: 'done', vars: { res: found }, args: { i: found, k, visited } };
}

export const kthMessages: Messages = {
	en: {
		start: 'Find the smallest p with a[1] + … + a[p] ≥ {k}. The root holds the total {total} ≥ {k}, so an answer exists. Each step reads one left child and goes down one level.',
		none: 'The total is {total} < {k}: no prefix reaches {k}, so kth returns -1 before the walk.',
		at: 'Node {v} owns {seg} and holds {sum} ≥ {k}. Compare its left child {left}, which holds {ls}, with k = {k}.',
		left: '{ls} ≥ {k}: the {k}-th unit is inside the left child {left}, so go left with the same k.',
		right: '{ls} < {k}: the whole left child comes before the answer. Skip it and go right to {right} with k = {k} − {ls} = {nk}.',
		leaf: 'Leaf {v} = position {i}: k is now {k}, and {skipped} units lie to the left of it. The prefix reaches the original k here.',
		done: 'Answer: p = {i} for k = {k}. One root-to-leaf walk: {visited} nodes, O(log n), instead of a binary search over query (O(log² n)).',
	},
	vi: {
		start: 'Tìm p nhỏ nhất có a[1] + … + a[p] ≥ {k}. Gốc giữ tổng {total} ≥ {k}, nên có đáp án. Mỗi bước đọc một con trái và đi xuống một tầng.',
		none: 'Tổng là {total} < {k}: không tiền tố nào đạt {k}, nên kth trả về -1 trước khi đi xuống.',
		at: 'Nút {v} quản lý {seg} và giữ {sum} ≥ {k}. So con trái {left}, đang giữ {ls}, với k = {k}.',
		left: '{ls} ≥ {k}: đơn vị thứ {k} nằm trong con trái {left}, nên đi sang trái với k giữ nguyên.',
		right: '{ls} < {k}: cả con trái đứng trước đáp án. Bỏ qua nó và đi sang phải tới {right} với k = {k} − {ls} = {nk}.',
		leaf: 'Lá {v} = vị trí {i}: lúc này k là {k}, và có {skipped} đơn vị nằm bên trái nó. Tiền tố đạt k ban đầu tại đây.',
		done: 'Đáp án: p = {i} với k = {k}. Chỉ một đường từ gốc xuống lá: {visited} nút, O(log n), thay vì tìm nhị phân trên query (O(log² n)).',
	},
};

export const kthDemo: EngineDemo<KthInput, StFrame> = {
	id: 'st-kth',
	code: KTH_CODE,
	messages: kthMessages,
	errors: stErrors,
	fields: [
		{ key: 'a', label: { en: 'Array a (≥ 0)', vi: 'Mảng a (≥ 0)' }, hint: { en: '2–16 integers in 0..99', vi: '2–16 số nguyên trong 0..99' } },
		{ key: 'k', label: { en: 'k', vi: 'k' }, size: 'narrow' },
	],
	example: { a: [1, 0, 1, 1, 0, 1, 0, 1], k: 3 },
	random: (rnd) => {
		const a = randomArray(rnd, 6, 12, 0, 3);
		const total = a.reduce((s, x) => s + x, 0);
		return { a, k: 1 + Math.floor(rnd() * Math.max(1, total)) };
	},
	format: ({ a, k }) => ({ a: a.join(' '), k: String(k) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: -99, max: 99, minCount: 2, maxCount: MAX_N });
		if (!a.ok) return a;
		if (a.value.some((x) => x < 0)) return { ok: false, error: 'nonneg' };
		const k = parseInt1(raw.k, 1, 999);
		if (k === null) return { ok: false, error: 'k' };
		return { ok: true, value: { a: a.value, k } };
	},
	run: kthRun,
};
