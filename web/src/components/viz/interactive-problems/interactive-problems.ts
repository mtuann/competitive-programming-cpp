/**
 * Interactive problems: a model of the query / answer rounds of Codeforces 1520F1 (binary search for the k-th
 * zero with "? 1 m" sum queries, templates/advanced/interactive-binary-search.cpp) and the array-pointers demo
 * that plays both sides: the judge's hidden array and the solution's candidate range.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/interactive-binary-search.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, Chip, Stat } from '../engines/array-pointers/types';

export const IA_CODE = [extractBlock(template, 'long long ask('), extractBlock(template, 'template <class Pred>', 'int main()'), extractBlock(template, 'int main()')].join('\n\n');

export interface KthInput {
	/** Hidden 0/1 array, a[1..n] stored 0-based. */
	bits: number[];
	k: number;
}

/** The worked example of the page. */
export const EXAMPLE_BITS = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1];
export const EXAMPLE_K = 5;
export const MAX_N = 16;
export const BUDGET = 20;

export const ceilLog2 = (x: number) => {
	let c = 0;
	while (2 ** c < x) c++;
	return c;
};

export interface Round {
	m: number;
	reply: number;
	zeros: number;
	yes: boolean;
	/** After the reply: l is bad (or the virtual 0), r is good, the k-th zero is in (l, r]. */
	l: number;
	r: number;
}

/** Plays the solution against a fixed judge: every query, the judge's reply, the range after it. */
export function play(bits: number[], k: number) {
	const n = bits.length;
	const pre = [0];
	for (const b of bits) pre.push(pre[pre.length - 1] + b);
	const rounds: Round[] = [];
	let l = 0; // virtual bad: positions are 1..n
	let r = n; // good: the k-th zero exists
	while (r - l > 1) {
		const m = l + Math.floor((r - l) / 2);
		const reply = pre[m];
		const zeros = m - reply;
		const yes = zeros >= k;
		if (yes) r = m;
		else l = m;
		rounds.push({ m, reply, zeros, yes, l, r });
	}
	let want = -1;
	for (let i = 1, seen = 0; i <= n; i++) if (bits[i - 1] === 0 && ++seen === k) want = i;
	return { rounds, answer: r, want, n };
}

const text = {
	en: {
		hidden: 'judge: hidden a[1..n]',
		cand: 'solution: where the k-th zero can be',
		transcript: 'transcript',
		zero: 'zero of a',
		one: 'one of a',
		queried: 'prefix asked: ? 1 m',
		cand2: 'still possible',
		out: 'ruled out',
		found: 'the k-th zero',
		used: 'queries',
		zin: 'zeros in [1, m]',
	},
	vi: {
		hidden: 'trình chấm: a[1..n] bị giấu',
		cand: 'lời giải: vị trí số 0 thứ k có thể ở đâu',
		transcript: 'nhật ký trao đổi',
		zero: 'số 0 của a',
		one: 'số 1 của a',
		queried: 'tiền tố được hỏi: ? 1 m',
		cand2: 'vẫn còn khả năng',
		out: 'đã bị loại',
		found: 'số 0 thứ k',
		used: 'số truy vấn',
		zin: 'số 0 trong [1, m]',
	},
} satisfies Record<Lang, Record<string, string>>;

export const iaLines = {
	read: lineOf(IA_CODE, 'cin >> k;'),
	ask: lineOf(IA_CODE, 'cout << "? "'),
	reply: lineOf(IA_CODE, 'if (!(cin >> reply)'),
	yes: lineOf(IA_CODE, 'if (pred(mid)) r = mid;'),
	no: lineOf(IA_CODE, 'else l = mid;'),
	answer: lineOf(IA_CODE, 'answer(pos);'),
};

function frame(bits: number[], k: number, lang: Lang, s: { rounds: Round[]; l: number; r: number; m?: number; reply?: number; done?: boolean }): ApFrame {
	const t = text[lang];
	const n = bits.length;
	const hiddenMarks: Record<number, Mark | undefined> = {};
	bits.forEach((b, i) => (hiddenMarks[i] = b === 0 ? 'visited' : undefined));
	const candMarks: Record<number, Mark | undefined> = {};
	for (let i = 1; i <= n; i++) candMarks[i - 1] = i > s.l && i <= s.r ? 'candidate' : 'muted';
	if (s.done) candMarks[s.r - 1] = 'done';
	const pointers = s.done
		? [{ at: s.r - 1, label: '!', mark: 'done' as Mark }]
		: [
				...(s.l >= 1 ? [{ at: s.l - 1, label: 'l' }] : []),
				{ at: s.r - 1, label: 'r' },
				...(s.m !== undefined ? [{ at: s.m - 1, label: 'mid', mark: 'active' as Mark }] : []),
			];
	const chips: Chip[] = s.rounds.map((r, i) => ({ text: `? 1 ${r.m}`, sub: `→ ${r.reply}`, mark: i === s.rounds.length - 1 && s.m !== undefined ? 'active' : undefined }));
	if (s.done) chips.push({ text: `! ${s.r}`, mark: 'done' });
	const stats: Stat[] = [
		{ label: 'n', value: n },
		{ label: 'k', value: k },
		{ label: t.used, value: `${s.rounds.length} / ${BUDGET}` },
	];
	if (s.m !== undefined && s.reply !== undefined) stats.push({ label: t.zin, value: `${s.m} − ${s.reply} = ${s.m - s.reply}` });
	return {
		rows: [
			{
				title: t.hidden,
				values: [...bits],
				marks: hiddenMarks,
				indexBase: 1,
				brackets: s.m !== undefined ? [{ from: 0, to: s.m - 1, label: `sum = ${s.reply}`, mark: 'range' }] : [],
			},
			{ title: t.cand, values: bits.map((_, i) => i + 1), marks: candMarks, indexBase: null, pointers },
		],
		panels: [{ title: t.transcript, items: chips, empty: '—' }],
		stats,
		legend: [
			{ mark: 'visited', label: t.zero },
			{ mark: 'range', label: t.queried },
			{ mark: 'candidate', label: t.cand2 },
			{ mark: 'muted', label: t.out },
			...(s.done ? [{ mark: 'done' as Mark, label: t.found }] : []),
		],
	};
}

export function* kthRun({ bits, k }: KthInput, lang: Lang): Generator<Step<ApFrame>> {
	const n = bits.length;
	const { rounds, answer, want } = play(bits, k);
	yield { state: frame(bits, k, lang, { rounds: [], l: 0, r: n }), line: iaLines.read, msg: 'init', vars: { n, k }, args: { n, k, max: ceilLog2(n) } };
	let l = 0;
	let r = n;
	for (let i = 0; i < rounds.length; i++) {
		const rd = rounds[i];
		const done = rounds.slice(0, i + 1);
		yield {
			state: frame(bits, k, lang, { rounds: done, l, r, m: rd.m, reply: rd.reply }),
			line: iaLines.reply,
			msg: 'ask',
			vars: { l, r, mid: rd.m, reply: rd.reply },
			args: { m: rd.m, reply: rd.reply, q: i + 1 },
		};
		l = rd.l;
		r = rd.r;
		yield {
			state: frame(bits, k, lang, { rounds: done, l, r }),
			line: rd.yes ? iaLines.yes : iaLines.no,
			msg: rd.yes ? 'yes' : 'no',
			vars: { l, r },
			args: { m: rd.m, zeros: rd.zeros, k, l, r, left: r - l },
		};
	}
	yield {
		state: frame(bits, k, lang, { rounds, l: answer - 1, r: answer, done: true }),
		line: iaLines.answer,
		msg: answer === want ? 'answer' : 'wrong',
		vars: { pos: answer },
		args: { x: answer, q: rounds.length, max: ceilLog2(n), budget: BUDGET },
	};
}

export const iaMessages: Messages = {
	en: {
		init: 'The judge sends n = {n} and k = {k}; the array stays hidden. Start with l = 0 (a virtual bad position) and r = {n} (good: the k-th zero exists): the k-th zero is in (0, {n}], and binary search needs at most ⌈log2 n⌉ = {max} queries.',
		ask: 'Query {q}: print "? 1 {m}" and flush. The judge replies {reply}, the number of ones in a[1..{m}].',
		yes: '[1, {m}] holds {zeros} zeros ≥ k = {k}: the k-th zero is at {m} or before. r = {m}, keep ({l}, {r}] ({left} left).',
		no: '[1, {m}] holds only {zeros} zeros < k = {k}: the k-th zero is after {m}. l = {m}, keep ({l}, {r}] ({left} left).',
		answer: 'One position left: print "! {x}". {q} queries used (at most {max}, budget {budget}). Accepted.',
		wrong: 'One position left: print "! {x}", but that is not the k-th zero.',
	},
	vi: {
		init: 'Trình chấm gửi n = {n} và k = {k}; mảng vẫn bị giấu. Bắt đầu với l = 0 (một vị trí xấu ảo) và r = {n} (tốt: số 0 thứ k tồn tại): số 0 thứ k nằm trong (0, {n}], và tìm kiếm nhị phân cần nhiều nhất ⌈log2 n⌉ = {max} truy vấn.',
		ask: 'Truy vấn {q}: in "? 1 {m}" và flush. Trình chấm trả lời {reply}, số chữ số 1 trong a[1..{m}].',
		yes: '[1, {m}] có {zeros} số 0 ≥ k = {k}: số 0 thứ k nằm tại {m} hoặc trước đó. r = {m}, giữ ({l}, {r}] (còn {left} vị trí).',
		no: '[1, {m}] chỉ có {zeros} số 0 < k = {k}: số 0 thứ k nằm sau {m}. l = {m}, giữ ({l}, {r}] (còn {left} vị trí).',
		answer: 'Chỉ còn một vị trí: in "! {x}". Đã dùng {q} truy vấn (nhiều nhất {max}, giới hạn {budget}). Accepted.',
		wrong: 'Chỉ còn một vị trí: in "! {x}", nhưng đó không phải số 0 thứ k.',
	},
};

export const iaErrors: Messages = {
	en: { ...apErrors.en, bits: `Type 1 to ${MAX_N} digits 0 or 1 (with at least one 0).`, k: 'k must be a whole number from 1 to the number of zeros.' },
	vi: { ...apErrors.vi, bits: `Nhập từ 1 đến ${MAX_N} chữ số 0 hoặc 1 (có ít nhất một số 0).`, k: 'k phải là số nguyên từ 1 đến số lượng số 0.' },
};

export function parseBits(raw: string): ParseResult<number[]> {
	const s = raw.replace(/[\s,]+/g, '');
	if (!/^[01]+$/.test(s) || s.length > MAX_N || !s.includes('0')) return { ok: false, error: 'bits' };
	return { ok: true, value: [...s].map(Number) };
}

export const kthDemo: EngineDemo<KthInput, ApFrame> = {
	id: 'kth-zero',
	code: IA_CODE,
	messages: iaMessages,
	errors: iaErrors,
	fields: [
		{ key: 'a', label: { en: 'Hidden array a (0/1)', vi: 'Mảng bị giấu a (0/1)' }, hint: { en: `1–${MAX_N} digits`, vi: `1–${MAX_N} chữ số` } },
		{ key: 'k', label: { en: 'k', vi: 'k' }, size: 'narrow' },
	],
	example: { bits: EXAMPLE_BITS, k: EXAMPLE_K },
	random: (rnd) => {
		const n = randInt(rnd, 6, MAX_N);
		const bits = Array.from({ length: n }, () => randInt(rnd, 0, 1));
		if (!bits.includes(0)) bits[randInt(rnd, 0, n - 1)] = 0;
		const zeros = bits.filter((b) => b === 0).length;
		return { bits, k: randInt(rnd, 1, zeros) };
	},
	format: ({ bits, k }) => ({ a: bits.join(''), k: String(k) }),
	parse: (raw) => {
		const bits = parseBits(raw.a ?? '');
		if (!bits.ok) return bits;
		const zeros = bits.value.filter((b) => b === 0).length;
		const k = Number((raw.k ?? '').trim());
		if (!Number.isInteger(k) || k < 1 || k > zeros) return { ok: false, error: 'k' };
		return { ok: true, value: { bits: bits.value, k } };
	},
	run: (input, lang) => kthRun(input, lang),
};
