/**
 * Demos of the BWT And FM-Index page (templates/strings/bwt-fm-index.cpp), all on the array-pointers engine:
 * - bwtMatrixDemo: the rotations of t = s + '$', sorted; then L[i] = t[sa[i] - 1] row by row.
 * - bwtLfDemo: inverse BWT by the LF-mapping, rebuilding the text from its last character (template inverse_bwt).
 * - bwtSearchDemo: backward search, one pattern character per step, the row interval [lo, hi) (template range).
 * Convention as in the template: rows 0-based, row 0 starts with '$' (smaller than every letter), text positions
 * 0-based, occ(c, i) = number of c in L[0, i), C[c] = number of characters of t smaller than c.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/strings/bwt-fm-index.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

// ---- reference model (pure, tested) -------------------------------------------------------------------------

export interface BwtModel {
	t: string; // s + '$'
	n: number;
	sa: number[]; // sa[row] = start of the row's rotation
	rows: string[]; // sorted rotations
	F: string;
	L: string;
	C: Record<string, number>;
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0); // '$' (36) < 'a' (97)

export function bwtModel(s: string): BwtModel {
	const t = s + '$';
	const n = t.length;
	const rot = (i: number) => t.slice(i) + t.slice(0, i);
	const sa = Array.from({ length: n }, (_, i) => i).sort((a, b) => cmp(rot(a), rot(b)));
	const rows = sa.map(rot);
	const L = sa.map((i) => t[(i + n - 1) % n]).join('');
	const F = rows.map((r) => r[0]).join('');
	const C: Record<string, number> = {};
	for (const ch of new Set(t)) C[ch] = [...t].filter((x) => x < ch).length;
	return { t, n, sa, rows, F, L, C };
}

export const occ = (L: string, c: string, i: number) => [...L.slice(0, i)].filter((x) => x === c).length;

/** Backward search: the interval after each pattern character, read from the last one. */
export function backwardSearch(s: string, p: string) {
	const m = bwtModel(s);
	let lo = 0;
	let hi = m.n;
	const trace: { c: string; occLo: number; occHi: number; lo: number; hi: number }[] = [];
	for (let k = p.length - 1; k >= 0 && lo < hi; k -= 1) {
		const c = p[k];
		if (!(c in m.C)) {
			trace.push({ c, occLo: 0, occHi: 0, lo: 0, hi: 0 });
			lo = hi = 0;
			break;
		}
		const occLo = occ(m.L, c, lo);
		const occHi = occ(m.L, c, hi);
		lo = m.C[c] + occLo;
		hi = m.C[c] + occHi;
		trace.push({ c, occLo, occHi, lo, hi });
	}
	return { model: m, lo, hi, count: hi - lo, trace, positions: m.sa.slice(lo, hi).sort((a, b) => a - b) };
}

/** LF walk of a BWT L with one '$'; null when L is not the BWT of any text (LF is not one cycle). */
export function inverseWalk(L: string) {
	const n = L.length;
	const sorted = [...L].sort((a, b) => cmp(a, b));
	const C: Record<string, number> = {};
	sorted.forEach((ch, i) => {
		if (!(ch in C)) C[ch] = i;
	});
	const rank = [...L].map((ch, i) => occ(L, ch, i));
	const lf = (row: number) => C[L[row]] + rank[row];
	const out = new Array<string>(Math.max(n - 1, 0)).fill('');
	const walk: { row: number; c: string; rank: number; to: number; k: number }[] = [];
	let row = 0;
	const seen = new Set<number>([0]);
	for (let k = n - 2; k >= 0; k -= 1) {
		const c = L[row];
		if (c === '$') return null;
		out[k] = c;
		const to = lf(row);
		walk.push({ row, c, rank: rank[row], to, k });
		if (seen.has(to)) return null;
		seen.add(to);
		row = to;
	}
	if (n > 1 && lf(row) !== 0) return null;
	return { text: out.join(''), walk, F: sorted.join(''), C, rank, lf: [...L].map((_, i) => lf(i)) };
}

/** Move-to-front of `L` over the initial list `alphabet` (sorted distinct characters of L). */
export function moveToFront(L: string) {
	const list = [...new Set(L)].sort((a, b) => cmp(a, b));
	const out: number[] = [];
	for (const ch of L) {
		const i = list.indexOf(ch);
		out.push(i);
		list.splice(i, 1);
		list.unshift(ch);
	}
	return out;
}

/** Number of runs of equal characters. */
export const runs = (L: string) => [...L].filter((ch, i) => i === 0 || ch !== L[i - 1]).length;

// ---- shared ---------------------------------------------------------------------------------------------------

const letters = (raw: string, min: number, max: number) => {
	const v = raw.trim().toLowerCase();
	if (v.length < min || v.length > max || !/^[a-z]*$/.test(v)) return null;
	return v;
};

const T = {
	en: {
		text: 't = s + $ (text positions)',
		shift: 'shift',
		row: 'row',
		F: 'F (first column)',
		L: 'L = BWT (last column)',
		rebuilt: 'text rebuilt from the right',
		pattern: 'pattern p (read right to left)',
		inRange: 'rows starting with the processed suffix of p',
		matrixF: 'F column',
		matrixL: 'L column',
		cur: 'current row / character',
		counted: 'c counted by occ',
		range: 'interval [lo, hi)',
		done: 'filled / processed',
		none: 'no row',
	},
	vi: {
		text: 't = s + $ (vị trí trong văn bản)',
		shift: 'dịch',
		row: 'hàng',
		F: 'F (cột đầu)',
		L: 'L = BWT (cột cuối)',
		rebuilt: 'văn bản dựng lại từ phải sang',
		pattern: 'mẫu p (đọc từ phải sang trái)',
		inRange: 'các hàng bắt đầu bằng phần cuối đã xét của p',
		matrixF: 'cột F',
		matrixL: 'cột L',
		cur: 'hàng / ký tự đang xét',
		counted: 'ký tự c được occ đếm',
		range: 'khoảng [lo, hi)',
		done: 'đã điền / đã xét',
		none: 'không có hàng nào',
	},
} satisfies Record<Lang, Record<string, string>>;

// ---- demo 1: the sorted rotation matrix ----------------------------------------------------------------------

export const MATRIX_CODE = extractBlock(template, 'vector<int> sa = cyclic_suffix_array(t, sigma);', 'C.assign(sigma + 1, 0);');
const mline = lineFinder(MATRIX_CODE);
export const MATRIX_LINES = { sa: mline('cyclic_suffix_array'), L: mline('L[i] = t[(sa[i] + n - 1) % n]') };

export interface TextInput {
	s: string;
}

function* matrixSteps({ s }: TextInput, lang: Lang): Generator<Step<ApFrame>> {
	const t_ = T[lang];
	const m = bwtModel(s);
	const n = m.n;
	const textRow = (ptr: { sa?: number } = {}): ApRow => {
		const marks: Record<number, Mark | undefined> = {};
		const pointers = [];
		if (ptr.sa !== undefined) {
			const prev = (ptr.sa + n - 1) % n;
			marks[ptr.sa] = 'range';
			marks[prev] = 'active';
			pointers.push({ at: ptr.sa, label: 'sa[i]', mark: 'range' as Mark }, { at: prev, label: 'sa[i] − 1', mark: 'active' as Mark });
		}
		return { title: t_.text, values: [...m.t], marks, pointers, indexBase: 0 };
	};
	const legend = [
		{ mark: 'visited' as Mark, label: t_.matrixF },
		{ mark: 'done' as Mark, label: t_.matrixL },
		{ mark: 'active' as Mark, label: t_.cur },
	];
	// unsorted shifts
	const shifts: ApRow[] = Array.from({ length: n }, (_, i) => ({ title: `${t_.shift} ${i}`, values: [...(m.t.slice(i) + m.t.slice(0, i))], indexBase: null }));
	yield { state: { rows: [textRow(), ...shifts], legend }, line: MATRIX_LINES.sa, msg: 'rotations', vars: { n }, args: { n, t: m.t } };
	const sortedRows = (cur?: number, filled = -1): ApRow[] =>
		m.rows.map((r, i) => {
			const marks: Record<number, Mark | undefined> = { 0: 'visited' };
			if (i <= filled || filled === n) marks[n - 1] = 'done';
			if (i === cur) {
				marks[0] = 'visited';
				marks[n - 1] = 'active';
			}
			return { title: `${t_.row} ${i} · sa = ${m.sa[i]}`, values: [...r], marks, indexBase: null };
		});
	const Lrow = (filled: number, cur?: number): ApRow => ({
		title: t_.L,
		values: [...m.L].map((ch, i) => (i <= filled ? ch : '·')),
		marks: Object.fromEntries([...m.L].map((_, i) => [i, i === cur ? 'active' : i <= filled ? 'done' : undefined])) as Record<number, Mark | undefined>,
		indexBase: 0,
	});
	yield { state: { rows: [textRow(), ...sortedRows(undefined, -1)], legend }, line: MATRIX_LINES.sa, msg: 'sorted', vars: { n }, args: { sa: m.sa.join(' '), F: m.F } };
	for (let i = 0; i < n; i += 1) {
		const prev = (m.sa[i] + n - 1) % n;
		yield {
			state: { rows: [textRow({ sa: m.sa[i] }), ...sortedRows(i, i - 1), Lrow(i, i)], legend },
			line: MATRIX_LINES.L,
			msg: m.sa[i] === 0 ? 'lrow.wrap' : 'lrow',
			vars: { i, 'sa[i]': m.sa[i], 'L[i]': m.L[i] },
			args: { i, sa: m.sa[i], prev, c: m.L[i], row: m.rows[i] },
		};
	}
	yield { state: { rows: [textRow(), ...sortedRows(undefined, n), Lrow(n - 1)], legend }, line: MATRIX_LINES.L, msg: 'matrix.done', vars: {}, args: { L: m.L, runs: runs(m.L) } };
}

export const matrixMessages: Messages = {
	en: {
		rotations: 'The {n} rotations of t = {t}, in the order of their start: rotation i begins at t[i] and wraps around.',
		sorted: 'Sorted: the rows start at sa = {sa}. The first column F = {F} is t sorted; the sentinel $ makes every row different.',
		lrow: 'Row {i} = {row} starts at text position {sa}, so its last character is t[{prev}] = {c}: L[{i}] = {c}.',
		'lrow.wrap': 'Row {i} = {row} is the whole text; its last character wraps around to t[{prev}] = {c}: L[{i}] = {c}.',
		'matrix.done': 'L = {L} is the Burrows–Wheeler transform ({runs} runs of equal characters). Only L is kept: F and the rows can be rebuilt from it.',
	},
	vi: {
		rotations: '{n} phép quay của t = {t}, theo thứ tự vị trí bắt đầu: phép quay i bắt đầu ở t[i] và vòng lại đầu chuỗi.',
		sorted: 'Đã sắp: các hàng bắt đầu ở sa = {sa}. Cột đầu F = {F} chính là t đã sắp; ký tự canh $ làm mọi hàng khác nhau.',
		lrow: 'Hàng {i} = {row} bắt đầu ở vị trí {sa} của văn bản, nên ký tự cuối của nó là t[{prev}] = {c}: L[{i}] = {c}.',
		'lrow.wrap': 'Hàng {i} = {row} là cả văn bản; ký tự cuối của nó vòng lại t[{prev}] = {c}: L[{i}] = {c}.',
		'matrix.done': 'L = {L} là phép biến đổi Burrows–Wheeler ({runs} đoạn ký tự giống nhau liên tiếp). Chỉ cần giữ L: F và các hàng dựng lại được từ nó.',
	},
};

const textErrors = {
	en: { ...apErrors.en, text: 'Text: 1–10 lowercase letters a–z.', pattern: 'Pattern: 1–6 lowercase letters a–z.', bwt: 'L: 2–12 characters, letters a–z and exactly one $, and it must be the BWT of some text (for example annb$aa).' },
	vi: { ...apErrors.vi, text: 'Văn bản: 1–10 chữ cái thường a–z.', pattern: 'Mẫu: 1–6 chữ cái thường a–z.', bwt: 'L: 2–12 ký tự, chữ cái a–z và đúng một $, và phải là BWT của một văn bản nào đó (ví dụ annb$aa).' },
};

const randomText = (rnd: () => number, min: number, max: number) => {
	const alpha = randInt(rnd, 2, 4);
	return Array.from({ length: randInt(rnd, min, max) }, () => String.fromCharCode(97 + randInt(rnd, 0, alpha - 1))).join('');
};

export const MATRIX_EXAMPLE: TextInput = { s: 'aybabtu' };

export const bwtMatrixDemo: EngineDemo<TextInput, ApFrame> = {
	id: 'bwt-matrix',
	code: MATRIX_CODE,
	messages: matrixMessages,
	errors: textErrors,
	fields: [{ key: 's', label: { en: 'Text s', vi: 'Văn bản s' }, hint: { en: '1–10 letters a–z', vi: '1–10 chữ cái a–z' } }],
	example: MATRIX_EXAMPLE,
	random: (rnd) => ({ s: randomText(rnd, 3, 9) }),
	format: (v) => ({ s: v.s }),
	parse: (raw) => {
		const s = letters(raw.s ?? '', 1, 10);
		return s === null ? { ok: false, error: 'text' } : { ok: true, value: { s } };
	},
	run: (input, lang) => matrixSteps(input, lang),
};

// ---- demo 2: inverse BWT by LF -------------------------------------------------------------------------------

export const LF_CODE = extractBlock(template, 'string inverse_bwt(const string& L');
const lline = lineFinder(LF_CODE);
export const LF_LINES = { start: lline('int row = 0;'), take: lline('t[k] = L[row];'), lf: lline('row = start[(unsigned char)L[row]] + rank[row];'), ret: lline('return t;') };

export interface LInput {
	L: string;
}

function* lfSteps({ L }: LInput, lang: Lang): Generator<Step<ApFrame>> {
	const t_ = T[lang];
	const inv = inverseWalk(L)!;
	const n = L.length;
	const out = new Array<string>(n - 1).fill('·');
	const legend = [
		{ mark: 'active' as Mark, label: t_.cur },
		{ mark: 'range' as Mark, label: 'LF' },
		{ mark: 'done' as Mark, label: t_.done },
	];
	const frame = (row?: number, to?: number, k?: number): ApFrame => ({
		rows: [
			{ title: t_.L, values: [...L], subs: inv.rank, marks: row !== undefined ? { [row]: 'active' } : {}, pointers: row !== undefined ? [{ at: row, label: 'row', mark: 'active' }] : [], indexBase: 0 },
			{ title: t_.F, values: [...inv.F], subs: [...inv.F].map((ch, i) => i - inv.C[ch]), marks: to !== undefined ? { [to]: 'range' } : {}, pointers: to !== undefined ? [{ at: to, label: 'LF', mark: 'range' }] : [], indexBase: 0 },
			{
				title: t_.rebuilt,
				values: [...out],
				marks: Object.fromEntries(out.map((ch, i) => [i, i === k ? 'active' : ch !== '·' ? 'done' : undefined])) as Record<number, Mark | undefined>,
				pointers: k !== undefined ? [{ at: k, label: 'k', mark: 'active' }] : [],
				indexBase: 0,
			},
		],
		legend,
	});
	yield { state: frame(0), line: LF_LINES.start, msg: 'lf.start', vars: { row: 0 }, args: { L, F: inv.F } };
	for (const w of inv.walk) {
		out[w.k] = w.c;
		yield {
			state: frame(w.row, w.to, w.k),
			line: LF_LINES.lf,
			msg: 'lf.step',
			vars: { k: w.k, row: w.row, 'L[row]': w.c, 'rank[row]': w.rank },
			args: { k: w.k, row: w.row, c: w.c, r: w.rank, Cc: inv.C[w.c], to: w.to, sofar: out.join('') },
		};
	}
	yield { state: frame(), line: LF_LINES.ret, msg: 'lf.done', vars: {}, args: { text: inv.text } };
}

export const lfMessages: Messages = {
	en: {
		'lf.start': 'L = {L}; sorting it gives F = {F}. Row 0 starts with $, so L[0] is the last character of the text: start there.',
		'lf.step': 'L[{row}] = {c} is the {r}-th {c} of L (counting from 0), so it is the {r}-th {c} of F: row C[{c}] + {r} = {Cc} + {r} = {to}. t[{k}] = {c}; text so far: {sofar}.',
		'lf.done': 'Every row was visited once: the text is {text}.',
	},
	vi: {
		'lf.start': 'L = {L}; sắp lại được F = {F}. Hàng 0 bắt đầu bằng $, nên L[0] là ký tự cuối của văn bản: bắt đầu từ đó.',
		'lf.step': 'L[{row}] = {c} là chữ {c} thứ {r} của L (đếm từ 0), nên nó là chữ {c} thứ {r} của F: hàng C[{c}] + {r} = {Cc} + {r} = {to}. t[{k}] = {c}; văn bản đến giờ: {sofar}.',
		'lf.done': 'Mỗi hàng được thăm đúng một lần: văn bản là {text}.',
	},
};

export const LF_EXAMPLE: LInput = { L: 'ub$yabta' };

export const bwtLfDemo: EngineDemo<LInput, ApFrame> = {
	id: 'bwt-lf',
	code: LF_CODE,
	messages: lfMessages,
	errors: textErrors,
	fields: [{ key: 'L', label: { en: 'BWT L', vi: 'BWT L' }, hint: { en: 'letters and one $', vi: 'chữ cái và một $' } }],
	example: LF_EXAMPLE,
	random: (rnd) => ({ L: bwtModel(randomText(rnd, 3, 9)).L }),
	format: (v) => ({ L: v.L }),
	parse: (raw) => {
		const L = (raw.L ?? '').trim().toLowerCase();
		if (L.length < 2 || L.length > 12 || !/^[a-z$]*$/.test(L) || L.split('$').length !== 2 || !inverseWalk(L)) return { ok: false, error: 'bwt' };
		return { ok: true, value: { L } };
	},
	run: (input, lang) => lfSteps(input, lang),
};

// ---- demo 3: backward search ---------------------------------------------------------------------------------

export const SEARCH_CODE = extractBlock(template, 'pair<int, int> range(const string& p) const');
const sline = lineFinder(SEARCH_CODE);
export const SEARCH_LINES = { init: sline('int lo = 0, hi = n;'), absent: sline('if (x == 0) return {0, 0};'), lo: sline('lo = C[x] + occ_of(x, lo);'), hi: sline('hi = C[x] + occ_of(x, hi);'), ret: sline('return {lo, hi};') };

export interface SearchInput {
	s: string;
	p: string;
}

function* searchSteps({ s, p }: SearchInput, lang: Lang): Generator<Step<ApFrame>> {
	const t_ = T[lang];
	const res = backwardSearch(s, p);
	const m = res.model;
	const n = m.n;
	const legend = [
		{ mark: 'range' as Mark, label: t_.range },
		{ mark: 'visited' as Mark, label: t_.counted },
		{ mark: 'active' as Mark, label: t_.cur },
		{ mark: 'done' as Mark, label: t_.done },
	];
	const frame = (lo: number, hi: number, k: number | undefined, c?: string, prev?: [number, number]): ApFrame => {
		const fMarks: Record<number, Mark | undefined> = {};
		for (let i = lo; i < hi; i += 1) fMarks[i] = 'range';
		const lMarks: Record<number, Mark | undefined> = {};
		if (c !== undefined && prev) for (let i = 0; i < prev[1]; i += 1) if (m.L[i] === c) lMarks[i] = i >= prev[0] ? 'active' : 'visited';
		const pMarks: Record<number, Mark | undefined> = {};
		for (let j = p.length - 1; j >= 0; j -= 1) if (k !== undefined && j > k) pMarks[j] = 'done';
		if (k !== undefined && k >= 0) pMarks[k] = 'active';
		if (k === undefined) for (let j = 0; j < p.length; j += 1) pMarks[j] = 'done';
		return {
			rows: [
				{ title: t_.pattern, values: [...p], marks: pMarks, pointers: k !== undefined && k >= 0 ? [{ at: k, label: 'k', mark: 'active' }] : [], indexBase: 0 },
				{ title: t_.F, values: [...m.F], marks: fMarks, brackets: hi > lo ? [{ from: lo, to: hi - 1, label: `[${lo}, ${hi})`, mark: 'range' }] : [], indexBase: 0 },
				{ title: t_.L, values: [...m.L], marks: lMarks, brackets: prev && prev[1] > prev[0] ? [{ from: prev[0], to: prev[1] - 1, label: `[${prev[0]}, ${prev[1]})`, mark: 'range' }] : [], indexBase: 0 },
			],
			stats: [
				{ label: 'lo', value: lo },
				{ label: 'hi', value: hi },
				{ label: 'hi − lo', value: hi - lo, mark: 'done' },
			],
			panels: [{ title: t_.inRange, items: Array.from({ length: hi - lo }, (_, j) => ({ text: m.rows[lo + j].slice(0, m.rows[lo + j].indexOf('$') + 1), sub: `${t_.row} ${lo + j} · sa = ${m.sa[lo + j]}`, mark: 'range' as Mark })), empty: t_.none }],
			legend,
		};
	};
	yield { state: frame(0, n, p.length - 1), line: SEARCH_LINES.init, msg: 'search.init', vars: { lo: 0, hi: n }, args: { n, p } };
	let lo = 0;
	let hi = n;
	for (let idx = 0; idx < res.trace.length; idx += 1) {
		const st = res.trace[idx];
		const k = p.length - 1 - idx;
		if (!(st.c in m.C)) {
			yield { state: frame(0, 0, k), line: SEARCH_LINES.absent, msg: 'search.absent', vars: { k, lo: 0, hi: 0 }, args: { c: st.c } };
			lo = hi = 0;
			break;
		}
		const prev: [number, number] = [lo, hi];
		lo = st.lo;
		hi = st.hi;
		yield {
			state: frame(lo, hi, k, st.c, prev),
			line: SEARCH_LINES.hi,
			msg: hi > lo ? 'search.step' : 'search.empty',
			vars: { k, c: st.c, lo, hi },
			args: { c: st.c, suf: p.slice(k), plo: prev[0], phi: prev[1], Cc: m.C[st.c], olo: st.occLo, ohi: st.occHi, lo, hi, cnt: hi - lo },
		};
	}
	yield {
		state: frame(lo, hi, undefined),
		line: SEARCH_LINES.ret,
		msg: 'search.done',
		vars: { lo, hi },
		args: { p, cnt: Math.max(0, hi - lo), pos: res.positions.length ? res.positions.join(', ') : '—' },
	};
}

export const searchMessages: Messages = {
	en: {
		'search.init': 'Start with all {n} rows: [0, {n}). The pattern {p} is read from its last character.',
		'search.step': 'Rows starting with {suf}: those in [{plo}, {phi}) whose L is {c}, moved by LF. occ({c}, {plo}) = {olo}, occ({c}, {phi}) = {ohi}, C[{c}] = {Cc}: new interval [{lo}, {hi}), {cnt} row(s).',
		'search.empty': 'No row of [{plo}, {phi}) has L = {c} (occ({c}, {plo}) = occ({c}, {phi}) = {olo}): the interval [{lo}, {hi}) is empty, {suf} does not occur.',
		'search.absent': 'The text has no {c} at all: the answer is 0.',
		'search.done': '{p} occurs {cnt} time(s); the rows of the interval start at text positions {pos} (locate).',
	},
	vi: {
		'search.init': 'Bắt đầu với cả {n} hàng: [0, {n}). Mẫu {p} được đọc từ ký tự cuối.',
		'search.step': 'Các hàng bắt đầu bằng {suf}: những hàng trong [{plo}, {phi}) có L là {c}, chuyển qua LF. occ({c}, {plo}) = {olo}, occ({c}, {phi}) = {ohi}, C[{c}] = {Cc}: khoảng mới [{lo}, {hi}), {cnt} hàng.',
		'search.empty': 'Không hàng nào của [{plo}, {phi}) có L = {c} (occ({c}, {plo}) = occ({c}, {phi}) = {olo}): khoảng [{lo}, {hi}) rỗng, {suf} không xuất hiện.',
		'search.absent': 'Văn bản không có chữ {c} nào: đáp án là 0.',
		'search.done': '{p} xuất hiện {cnt} lần; các hàng của khoảng bắt đầu ở các vị trí {pos} của văn bản (locate).',
	},
};

export const SEARCH_EXAMPLE: SearchInput = { s: 'aybabtu', p: 'bab' };

export const bwtSearchDemo: EngineDemo<SearchInput, ApFrame> = {
	id: 'bwt-search',
	code: SEARCH_CODE,
	messages: searchMessages,
	errors: textErrors,
	fields: [
		{ key: 's', label: { en: 'Text s', vi: 'Văn bản s' }, hint: { en: '1–10 letters a–z', vi: '1–10 chữ cái a–z' } },
		{ key: 'p', label: { en: 'Pattern p', vi: 'Mẫu p' }, hint: { en: '1–6 letters', vi: '1–6 chữ cái' } },
	],
	example: SEARCH_EXAMPLE,
	random: (rnd) => {
		const s = randomText(rnd, 5, 10);
		const a = randInt(rnd, 0, s.length - 1);
		const p = rnd() < 0.7 ? s.slice(a, a + randInt(rnd, 1, 3)) : randomText(rnd, 1, 3);
		return { s, p };
	},
	format: (v) => ({ s: v.s, p: v.p }),
	parse: (raw) => {
		const s = letters(raw.s ?? '', 1, 10);
		if (s === null) return { ok: false, error: 'text' };
		const p = letters(raw.p ?? '', 1, 6);
		if (p === null) return { ok: false, error: 'pattern' };
		return { ok: true, value: { s, p } };
	},
	run: (input, lang) => searchSteps(input, lang),
};
