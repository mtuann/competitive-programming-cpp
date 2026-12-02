/** Demo: KMP search, the pattern sliding under the text with fall-backs (find_matches of templates/strings/kmp.cpp). */
import { lineFinder, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { strErrors, strLabels } from '../labels';
import { markRange, prefixFunction, type Chip, type Mark, type StrArc, type StrFrame, type StrSpan, type StrStep } from '../types';
import { MAX_PATTERN, MAX_TEXT, chars, field, kmpCode, legendOf, parseWord, randomPeriodic, randomWord } from './common';

export interface KmpInput {
	text: string;
	pattern: string;
}

export const KMP_CODE = kmpCode();
const line = lineFinder(KMP_CODE);
/** Line of `needle` at or after the line of `after` (throws when missing, like lineFinder). */
function lineAfter(after: string, needle: string) {
	const at = lineOf(KMP_CODE, needle, line(after));
	if (!at) throw new Error(`code panel: needle not found: ${needle}`);
	return at;
}
export const KMP_LINES = {
	pi: line('vector<int> pi = prefix_function(pattern);'),
	back: line('matched = pi[matched - 1];'),
	inc: line('if (text[i] == pattern[matched])'),
	found: line('pos.push_back(i - m + 1);'),
	/** the second `matched = pi[matched - 1];`, after a full match */
	reset: lineAfter('pos.push_back(i - m + 1);', 'matched = pi[matched - 1];'),
	ret: line('return pos;'),
};

type Phase = { kind: 'start' } | { kind: 'cmp'; ok: boolean; to?: number } | { kind: 'found'; to: number } | { kind: 'end' };

export function* kmpRun({ text, pattern }: KmpInput, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const n = text.length;
	const m = pattern.length;
	const pi = prefixFunction(pattern).pi;
	const tc = chars(text);
	const pc = chars(pattern);
	const pos: number[] = [];
	let comparisons = 0;
	let fallbacks = 0;
	const legend = legendOf(lang, [
		['done', 'lMatch'],
		['bad', 'lMismatch'],
		['range', 'lBorder'],
		['candidate', 'lRead'],
		['visited', 'lFound'],
	]);

	const frame = (i: number, matched: number, ph: Phase): StrFrame => {
		const tMarks: Record<number, Mark | undefined> = {};
		for (const p of pos) markRange(p, p + m - 1, 'visited', tMarks);
		const brackets: StrSpan[] = pos.map((p, k) => ({ from: p, to: p + m - 1, label: `#${k + 1}`, mark: 'visited' }));
		const pMarks: Record<number, Mark | undefined> = {};
		const piMarks: Record<number, Mark | undefined> = {};
		const arcs: StrArc[] = [];
		let off = 0;
		if (ph.kind === 'cmp') {
			off = i - matched;
			markRange(i - matched, i - 1, 'range', tMarks);
			markRange(0, matched - 1, 'range', pMarks);
			const c: Mark = ph.ok ? 'done' : 'bad';
			tMarks[i] = c;
			pMarks[matched] = c;
			if (ph.to !== undefined) {
				arcs.push({ from: matched, to: ph.to, label: `pi[${matched - 1}]=${ph.to}`, mark: 'candidate' });
				piMarks[matched - 1] = 'candidate';
			}
		} else if (ph.kind === 'found') {
			off = i - m + 1;
			markRange(i - m + 1, i, 'done', tMarks);
			markRange(0, m - 1, 'done', pMarks);
			arcs.push({ from: m, to: ph.to, label: `pi[${m - 1}]=${ph.to}`, mark: 'candidate' });
			piMarks[m - 1] = 'candidate';
		} else if (ph.kind === 'start') markRange(0, m - 1, 'done', piMarks);
		const live = ph.kind === 'cmp' || ph.kind === 'found';
		const j = ph.kind === 'found' ? m : matched;
		const posChips: Chip[] = pos.map((p) => ({ text: String(p), mark: 'visited' }));
		return {
			rows: [
				{ title: t.text, values: tc, marks: tMarks, brackets, pointers: live ? [{ at: i, label: 'i', mark: 'active' }] : [] },
				{
					title: t.shiftedP,
					values: pc,
					offset: off,
					shift: off > 0 ? { label: `${t.shift} ${off}` } : undefined,
					marks: pMarks,
					arcs,
					pointers: live ? [{ at: j, label: 'matched', mark: 'active' }] : [],
				},
				{ title: t.piP, values: pi, offset: off, marks: piMarks, indexBase: null },
			],
			panels: [{ kind: 'chips', title: t.matchPos, items: posChips }],
			stats: [
				{ label: t.comparisons, value: comparisons, mark: comparisons <= 2 * n ? undefined : 'bad' },
				{ label: t.bound, value: 2 * n },
				{ label: t.fallbacks, value: fallbacks },
				{ label: t.matches, value: pos.length, mark: pos.length ? 'done' : undefined },
			],
			legend,
			result: { pos: [...pos], comparisons },
		};
	};

	yield { state: frame(0, 0, { kind: 'start' }), line: KMP_LINES.pi, msg: 'start', args: { n, m, pi: pi.join(' ') } };
	let matched = 0;
	for (let i = 0; i < n; i += 1) {
		for (;;) {
			comparisons += 1;
			const ok = text[i] === pattern[matched];
			const args = { ti: text[i], pj: pattern[matched], i, j: matched };
			if (ok) {
				yield { state: frame(i, matched, { kind: 'cmp', ok }), line: KMP_LINES.inc, msg: 'match', vars: { i, matched }, args: { ...args, j1: matched + 1 } };
				matched += 1;
				break;
			}
			if (matched === 0) {
				yield { state: frame(i, matched, { kind: 'cmp', ok }), line: KMP_LINES.inc, msg: 'mismatchZero', vars: { i, matched }, args };
				break;
			}
			const to = pi[matched - 1];
			yield { state: frame(i, matched, { kind: 'cmp', ok, to }), line: KMP_LINES.back, msg: 'fallback', vars: { i, matched }, args: { ...args, p: matched - 1, to, sh: matched - to } };
			fallbacks += 1;
			matched = to;
		}
		if (matched === m) {
			pos.push(i - m + 1);
			const to = pi[m - 1];
			yield { state: frame(i, matched, { kind: 'found', to }), line: KMP_LINES.reset, msg: 'found', vars: { i, matched }, args: { at: i - m + 1, p: m - 1, to } };
			matched = to;
		}
	}
	yield { state: frame(n, 0, { kind: 'end' }), line: KMP_LINES.ret, msg: pos.length ? 'done' : 'none', args: { n, k: pos.length, pos: pos.join(', '), c: comparisons, n2: 2 * n } };
}

export const kmpMessages: Messages = {
	en: {
		start: 'Search a pattern of length m = {m} in a text of length n = {n}. First compute pi of the pattern: pi = {pi}. It tells where to slide the pattern after a mismatch.',
		match: 't[{i}] = {ti} equals p[{j}] = {pj}: matched grows to {j1}. The text pointer i never moves back.',
		mismatchZero: 't[{i}] = {ti} ≠ p[0] = {pj}: nothing matched, move on to the next text character.',
		fallback: 't[{i}] = {ti} ≠ p[{j}] = {pj}. Keep the longest border of the matched part: matched = pi[{p}] = {to}, so the pattern slides right by {sh} at once.',
		found: 'matched = m: an occurrence starts at {at}. Keep its longest border, matched = pi[{p}] = {to}, so overlapping occurrences are found too.',
		done: 'Done: {k} occurrence(s) at {pos}. {c} character comparisons for n = {n} text characters, at most 2n = {n2}.',
		none: 'Done: the pattern does not occur. {c} character comparisons, at most 2n = {n2}.',
	},
	vi: {
		start: 'Tìm mẫu độ dài m = {m} trong văn bản độ dài n = {n}. Trước hết tính pi của mẫu: pi = {pi}. Mảng này cho biết trượt mẫu tới đâu khi gặp chỗ không khớp.',
		match: 't[{i}] = {ti} bằng p[{j}] = {pj}: matched tăng lên {j1}. Con trỏ i trên văn bản không bao giờ lùi.',
		mismatchZero: 't[{i}] = {ti} ≠ p[0] = {pj}: chưa khớp gì, sang ký tự tiếp theo của văn bản.',
		fallback: 't[{i}] = {ti} ≠ p[{j}] = {pj}. Giữ lại biên dài nhất của phần đã khớp: matched = pi[{p}] = {to}, nên mẫu trượt sang phải {sh} ô một lần.',
		found: 'matched = m: có một lần xuất hiện bắt đầu tại {at}. Giữ biên dài nhất của nó, matched = pi[{p}] = {to}, để tìm được cả các lần xuất hiện chồng nhau.',
		done: 'Xong: {k} lần xuất hiện tại {pos}. {c} phép so sánh ký tự cho n = {n} ký tự văn bản, không quá 2n = {n2}.',
		none: 'Xong: mẫu không xuất hiện. {c} phép so sánh ký tự, không quá 2n = {n2}.',
	},
};

export function parseKmp(raw: Record<string, string>) {
	const text = parseWord(raw.text, 1, MAX_TEXT, 'textLength');
	if (!text.ok) return text;
	const pattern = parseWord(raw.pattern, 1, MAX_PATTERN, 'patternLength');
	if (!pattern.ok) return pattern;
	if (pattern.value.length > text.value.length) return { ok: false as const, error: 'patternLength' };
	return { ok: true as const, value: { text: text.value, pattern: pattern.value } };
}

export const kmpSearchDemo: EngineDemo<KmpInput, StrFrame> = {
	id: 'str-kmp',
	code: KMP_CODE,
	messages: kmpMessages,
	errors: strErrors,
	fields: [
		{ key: 'text', ...field('Text t', 'Văn bản t', '1–20 letters', '1–20 chữ cái') },
		{ key: 'pattern', ...field('Pattern p', 'Mẫu p', '1–8 letters', '1–8 chữ cái') },
	],
	example: { text: 'abababcababab', pattern: 'abab' },
	random: (rnd) => {
		const pattern = randomPeriodic(rnd, 2, 4);
		let text = '';
		const n = randInt(rnd, 12, 16);
		while (text.length < n) text += rnd() < 0.45 ? pattern : randomWord(rnd, randInt(rnd, 1, 2), 'abc');
		return { text: text.slice(0, n), pattern };
	},
	format: (x) => ({ text: x.text, pattern: x.pattern }),
	parse: parseKmp,
	run: kmpRun,
};
