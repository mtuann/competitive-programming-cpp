/** Demo: prefix function pi[] with border brackets and fall-back arcs (prefix_function of templates/strings/kmp.cpp). */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { strErrors, strLabels } from '../labels';
import { markRange, type Mark, type StrArc, type StrFrame, type StrRow, type StrSpan, type StrStep } from '../types';
import { MAX_S, chars, field, legendOf, parseWord, prefixCode, randomPeriodic } from './common';

export const PREFIX_CODE = prefixCode();
const line = lineFinder(PREFIX_CODE);
export const PREFIX_LINES = {
	init: line('vector<int> pi(n, 0);'),
	take: line('int j = pi[i - 1];'),
	back: line('while (j > 0 && s[i] != s[j]) j = pi[j - 1];'),
	inc: line('if (s[i] == s[j]) ++j;'),
	set: line('pi[i] = j;'),
	ret: line('return pi;'),
};

type Phase = { kind: 'take' } | { kind: 'cmp'; ok: boolean; to?: number } | { kind: 'set' } | { kind: 'none' };

export function* prefixRun(s: string, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const n = s.length;
	const cs = chars(s);
	const pi: (number | null)[] = new Array(n).fill(null);
	pi[0] = 0;
	let comparisons = 0;
	let fallbacks = 0;
	const legend = legendOf(lang, [
		['active', 'lCompare'],
		['done', 'lMatch'],
		['bad', 'lMismatch'],
		['range', 'lBorder'],
		['candidate', 'lRead'],
	]);

	/** j = border length under test (s[j] vs s[i]); in the `set` phase j = pi[i]. */
	const frame = (i: number, j: number, ph: Phase): StrFrame => {
		const sMarks: Record<number, Mark | undefined> = {};
		const brackets: StrSpan[] = [];
		const rows: StrRow[] = [];
		const piMarks: Record<number, Mark | undefined> = {};
		let shifted: StrRow | null = null;
		if (ph.kind === 'take' || ph.kind === 'cmp') {
			markRange(0, j - 1, 'range', sMarks);
			markRange(i - j, i - 1, 'range', sMarks);
			if (j > 0) brackets.push({ from: 0, to: j - 1, label: t.prefix, mark: 'candidate' }, { from: i - j, to: i - 1, label: t.suffix, mark: 'candidate' });
			const cmpMark: Mark = ph.kind === 'take' ? 'active' : ph.ok ? 'done' : 'bad';
			sMarks[i] = cmpMark;
			const arcs: StrArc[] = ph.kind === 'cmp' && ph.to !== undefined ? [{ from: j, to: ph.to, label: `pi[${j - 1}]=${ph.to}`, mark: 'candidate' }] : [];
			shifted = {
				title: t.shiftedS,
				values: cs.slice(0, j + 1),
				offset: i - j,
				shift: i - j > 0 ? { label: `${t.shift} ${i - j}` } : undefined,
				marks: { ...markRange(0, j - 1, 'range'), [j]: cmpMark },
				pointers: [{ at: j, label: 'j', mark: 'active' }],
				arcs,
			};
			if (ph.kind === 'take' && i > 0) piMarks[i - 1] = 'candidate';
			if (ph.kind === 'cmp' && ph.to !== undefined) piMarks[j - 1] = 'candidate';
		} else if (ph.kind === 'set') {
			piMarks[i] = 'done';
			if (j > 0) {
				markRange(0, j - 1, 'done', sMarks);
				markRange(i - j + 1, i, 'done', sMarks);
				brackets.push({ from: 0, to: j - 1, label: t.border, mark: 'done' }, { from: i - j + 1, to: i, label: t.border, mark: 'done' });
				shifted = { title: t.shiftedS, values: cs.slice(0, j), offset: i - j + 1, shift: { label: `${t.shift} ${i - j + 1}` }, marks: markRange(0, j - 1, 'done') };
			}
		} else markRange(0, n - 1, 'done', piMarks);
		rows.push({ title: t.s, values: cs, marks: sMarks, brackets, pointers: ph.kind === 'none' ? [] : [{ at: i, label: 'i', mark: 'active' }] });
		if (shifted) rows.push(shifted);
		rows.push({ title: t.pi, values: [...pi], marks: piMarks });
		return {
			rows,
			stats: [
				{ label: t.comparisons, value: comparisons, mark: comparisons <= 2 * n ? undefined : 'bad' },
				{ label: t.bound, value: 2 * n },
				{ label: t.fallbacks, value: fallbacks },
			],
			legend,
			result: { pi: [...pi], comparisons },
		};
	};

	yield { state: frame(0, 0, { kind: 'set' }), line: PREFIX_LINES.init, msg: 'start', args: { n } };
	for (let i = 1; i < n; i += 1) {
		let j = pi[i - 1]!;
		yield { state: frame(i, j, { kind: 'take' }), line: PREFIX_LINES.take, msg: j ? 'take' : 'takeZero', vars: { i, j }, args: { p: i - 1 } };
		for (;;) {
			comparisons += 1;
			const ok = s[i] === s[j];
			const args = { si: s[i], sj: s[j] };
			if (ok) {
				yield { state: frame(i, j, { kind: 'cmp', ok }), line: PREFIX_LINES.inc, msg: 'match', vars: { i, j }, args: { ...args, j1: j + 1 } };
				j += 1;
				break;
			}
			if (j === 0) {
				yield { state: frame(i, j, { kind: 'cmp', ok }), line: PREFIX_LINES.inc, msg: 'mismatchZero', vars: { i, j }, args };
				break;
			}
			const to = pi[j - 1]!;
			yield { state: frame(i, j, { kind: 'cmp', ok, to }), line: PREFIX_LINES.back, msg: 'fallback', vars: { i, j }, args: { ...args, p: j - 1, to } };
			fallbacks += 1;
			j = to;
		}
		pi[i] = j;
		yield { state: frame(i, j, { kind: 'set' }), line: PREFIX_LINES.set, msg: j ? 'set' : 'setZero', vars: { i, j, 'pi[i]': j }, args: { b: s.slice(0, j), i1: i + 1 } };
	}
	yield { state: frame(n, 0, { kind: 'none' }), line: PREFIX_LINES.ret, msg: 'done', args: { c: comparisons, n2: 2 * n, f: fallbacks, pi: pi.join(' ') } };
}

export const prefixMessages: Messages = {
	en: {
		start: 'pi[i] is the length of the longest proper border of s[0, i+1): a prefix that is also a suffix. pi[0] = 0 (a single character has no proper border).',
		take: 'i = {i}: start from the border we already have, j = pi[{p}] = {j}. The bracketed prefix equals the bracketed suffix, so only s[i] vs s[j] is left to check.',
		takeZero: 'i = {i}: pi[{p}] = 0, so no border to extend; try j = 0 (compare s[i] with s[0]).',
		match: 's[{i}] = {si} equals s[{j}] = {sj}: the border grows by one, j = {j1}.',
		mismatchZero: 's[{i}] = {si} differs from s[0] = {sj}, and j = 0 has nowhere to fall back to.',
		fallback: 's[{i}] = {si} ≠ s[{j}] = {sj}. Fall back to the next shorter border: j = pi[{p}] = {to}. The arrow jumps without re-reading anything.',
		set: 'pi[{i}] = {j}: the border "{b}" is both a prefix and a suffix of s[0, {i1}).',
		setZero: 'pi[{i}] = 0: s[0, {i1}) has no proper border.',
		done: 'Done: pi = {pi}. {c} character comparisons in total, at most 2n = {n2}: each fall-back ({f} of them) shrinks j, and j grows by at most one per i.',
	},
	vi: {
		start: 'pi[i] là độ dài biên thực sự dài nhất của s[0, i+1): một tiền tố đồng thời là hậu tố. pi[0] = 0 (một ký tự không có biên thực sự).',
		take: 'i = {i}: bắt đầu từ biên đã có, j = pi[{p}] = {j}. Tiền tố trong ngoặc bằng hậu tố trong ngoặc, nên chỉ còn phải so s[i] với s[j].',
		takeZero: 'i = {i}: pi[{p}] = 0, không có biên để nối dài; thử j = 0 (so s[i] với s[0]).',
		match: 's[{i}] = {si} bằng s[{j}] = {sj}: biên dài thêm một, j = {j1}.',
		mismatchZero: 's[{i}] = {si} khác s[0] = {sj}, và j = 0 không còn chỗ để lùi.',
		fallback: 's[{i}] = {si} ≠ s[{j}] = {sj}. Lùi về biên ngắn hơn kế tiếp: j = pi[{p}] = {to}. Mũi tên nhảy thẳng, không đọc lại ký tự nào.',
		set: 'pi[{i}] = {j}: biên "{b}" vừa là tiền tố vừa là hậu tố của s[0, {i1}).',
		setZero: 'pi[{i}] = 0: s[0, {i1}) không có biên thực sự.',
		done: 'Xong: pi = {pi}. Tổng cộng {c} phép so sánh ký tự, không quá 2n = {n2}: mỗi lần lùi ({f} lần) làm j giảm, còn j tăng tối đa một cho mỗi i.',
	},
};

export const prefixDemo: EngineDemo<string, StrFrame> = {
	id: 'str-prefix',
	code: PREFIX_CODE,
	messages: prefixMessages,
	errors: strErrors,
	fields: [{ key: 's', ...field('String s', 'Xâu s', '2–16 letters a–z', '2–16 chữ cái a–z') }],
	example: 'aabaabaaab',
	random: (rnd) => randomPeriodic(rnd, 8, 12),
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s, 2, MAX_S),
	run: prefixRun,
};
