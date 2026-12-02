/** Demo: KMP prefix function pi[] (templates/strings/kmp.cpp, function prefix_function). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/strings/kmp.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { apErrors } from '../labels';
import type { ApBracket, ApFrame, ApRow } from '../types';
import { parseWord, randomWord } from './strings-common';

export const KMP_CODE = extractBlock(template, 'vector<int> prefix_function');

export function brutePrefix(s: string): number[] {
	return [...s].map((_, i) => {
		for (let len = i; len > 0; len--) if (s.slice(0, len) === s.slice(i - len + 1, i + 1)) return len;
		return 0;
	});
}

const text = {
	en: { s: 'string s', shifted: 's shifted: s[j] under s[i]', pi: 'pi[i] = longest border of s[0..i]', prefix: 'prefix', suffix: 'suffix', border: 'matched so far (border)', match: 'match / final border', mismatch: 'mismatch' },
	vi: { s: 'xâu s', shifted: 's dịch: s[j] dưới s[i]', pi: 'pi[i] = biên dài nhất của s[0..i]', prefix: 'tiền tố', suffix: 'hậu tố', border: 'đã khớp (biên)', match: 'khớp / biên cuối cùng', mismatch: 'không khớp' },
} satisfies Record<Lang, Record<string, string>>;

export function* prefixFunction(s: string, lang: Lang, code = KMP_CODE): Generator<Step<ApFrame>> {
	const n = s.length;
	const t = text[lang];
	const chars = [...s];
	const L = { init: lineOf(code, 'vector<int> pi(n, 0)'), take: lineOf(code, 'int j = pi[i - 1]'), back: lineOf(code, 'j = pi[j - 1]'), inc: lineOf(code, 'if (s[i] == s[j]) ++j'), set: lineOf(code, 'pi[i] = j'), ret: lineOf(code, 'return pi') };
	const pi = new Array<number | null>(n).fill(null);
	if (n) pi[0] = 0;

	/** j = border length being tested (s[j] vs s[i]) in cmp phases, or the final pi[i] in the set phase. */
	const frame = (i: number, j: number, verdict: 'match' | 'mismatch' | 'set' | 'none'): ApFrame => {
		const live = i > 0 && i < n && verdict !== 'none';
		const sm: Record<number, Mark | undefined> = {};
		const shm: Record<number, Mark | undefined> = {};
		const brackets: ApBracket[] = [];
		const rows: ApRow[] = [];
		let shifted: ApRow | null = null;
		if (live && verdict !== 'set') {
			const c: Mark = verdict === 'match' ? 'done' : 'bad';
			for (let x = 0; x < j; x++) (sm[x] = 'range'), (sm[i - j + x] = 'range'), (shm[x] = 'range');
			sm[i] = c;
			shm[j] = c;
			if (j > 0) {
				brackets.push({ from: 0, to: j - 1, label: t.prefix, mark: 'candidate' });
				brackets.push({ from: i - j, to: i - 1, label: t.suffix, mark: 'candidate' });
			}
			shifted = { title: t.shifted, values: chars.slice(0, j + 1), offset: i - j, marks: shm, pointers: [{ at: j, label: 'j', mark: 'candidate' }] };
		} else if (live && j > 0) {
			for (let x = 0; x < j; x++) (sm[x] = 'done'), (sm[i - j + 1 + x] = 'done'), (shm[x] = 'done');
			brackets.push({ from: 0, to: j - 1, label: t.prefix, mark: 'done' });
			brackets.push({ from: i - j + 1, to: i, label: t.suffix, mark: 'done' });
			shifted = { title: t.shifted, values: chars.slice(0, j), offset: i - j + 1, marks: shm };
		}
		rows.push({ title: t.s, values: chars, marks: sm, pointers: live ? [{ at: i, label: 'i', mark: 'active' }] : [], brackets });
		if (shifted) rows.push(shifted);
		const pm: Record<number, Mark | undefined> = {};
		if (i >= n) for (let x = 0; x < n; x++) pm[x] = 'done';
		else if (verdict === 'set') pm[i] = 'done';
		else if (live) pm[i] = 'active';
		rows.push({ title: t.pi, values: pi.map((v) => (v === null ? '·' : v)), marks: pm });
		return {
			rows,
			stats: [
				{ label: 'i', value: live ? i : '—' },
				{ label: 'j', value: live ? j : '—' },
			],
			legend: [
				{ mark: 'range', label: t.border },
				{ mark: 'done', label: t.match },
				{ mark: 'bad', label: t.mismatch },
			],
		};
	};

	yield { state: frame(0, 0, 'none'), line: L.init, msg: 'init', vars: { n, 'pi[0]': 0 } };
	for (let i = 1; i < n; i++) {
		let j = pi[i - 1]!;
		yield { state: frame(i, j, s[i] === s[j] ? 'match' : 'mismatch'), line: L.take, msg: s[i] === s[j] ? 'take.match' : 'take.mismatch', vars: { i, j }, args: { prev: i - 1, si: s[i], sj: s[j] } };
		while (j > 0 && s[i] !== s[j]) {
			const old = j;
			j = pi[j - 1]!;
			yield { state: frame(i, j, s[i] === s[j] ? 'match' : 'mismatch'), line: L.back, msg: s[i] === s[j] ? 'back.match' : j > 0 ? 'back.mismatch' : 'back.zero', vars: { i, j }, args: { old, oldm1: old - 1, si: s[i], sj: s[j] } };
		}
		if (s[i] === s[j]) j++;
		pi[i] = j;
		yield { state: frame(i, j, 'set'), line: L.set, msg: j > 0 ? 'set' : 'set.zero', vars: { i, j, 'pi[i]': j }, args: { border: s.slice(0, j) } };
	}
	yield { state: frame(n, 0, 'none'), line: L.ret, msg: 'done', vars: { pi: pi.join(' ') }, args: { n } };
}

export const kmpMessages: Messages = {
	en: {
		init: 'pi[0] = 0: a single character has no proper border. For each next i we try to extend the border of s[0..i-1].',
		'take.match': 'Start from j = pi[{prev}] = {j}: s[0..j-1] already matches before i. Compare s[{i}] = {si} with s[{j}] = {sj}: equal.',
		'take.mismatch': 'Start from j = pi[{prev}] = {j}. Compare s[{i}] = {si} with s[{j}] = {sj}: different.',
		'back.match': 'Fall back j = pi[{oldm1}] = {j}: the next shorter border. Now s[{i}] = {si} equals s[{j}] = {sj}.',
		'back.mismatch': 'Fall back j = pi[{oldm1}] = {j}: the next shorter border. s[{i}] = {si} ≠ s[{j}] = {sj}, keep falling back.',
		'back.zero': 'Fall back j = pi[{oldm1}] = 0: no border left. s[{i}] = {si} ≠ s[0] = {sj}.',
		set: 'pi[{i}] = {j}: the border "{border}" is both a prefix and a suffix of s[0..{i}].',
		'set.zero': 'pi[{i}] = 0: no proper prefix of s[0..{i}] is also its suffix.',
		done: 'Done. j rises by at most 1 per i and every fall back lowers it, so the total work is O(n) for n = {n}.',
	},
	vi: {
		init: 'pi[0] = 0: một ký tự không có biên thật sự. Với mỗi i tiếp theo, ta thử kéo dài biên của s[0..i-1].',
		'take.match': 'Bắt đầu từ j = pi[{prev}] = {j}: s[0..j-1] đã khớp ngay trước i. So s[{i}] = {si} với s[{j}] = {sj}: bằng nhau.',
		'take.mismatch': 'Bắt đầu từ j = pi[{prev}] = {j}. So s[{i}] = {si} với s[{j}] = {sj}: khác nhau.',
		'back.match': 'Lùi j = pi[{oldm1}] = {j}: biên ngắn hơn kế tiếp. Giờ s[{i}] = {si} bằng s[{j}] = {sj}.',
		'back.mismatch': 'Lùi j = pi[{oldm1}] = {j}: biên ngắn hơn kế tiếp. s[{i}] = {si} ≠ s[{j}] = {sj}, tiếp tục lùi.',
		'back.zero': 'Lùi j = pi[{oldm1}] = 0: không còn biên nào. s[{i}] = {si} ≠ s[0] = {sj}.',
		set: 'pi[{i}] = {j}: biên "{border}" vừa là tiền tố vừa là hậu tố của s[0..{i}].',
		'set.zero': 'pi[{i}] = 0: không có tiền tố thật sự nào của s[0..{i}] đồng thời là hậu tố.',
		done: 'Xong. Mỗi i, j tăng tối đa 1 và mỗi lần lùi làm j giảm, nên tổng công việc là O(n) với n = {n}.',
	},
};

export const kmpDemo: EngineDemo<string, ApFrame> = {
	id: 'kmp-pi',
	code: KMP_CODE,
	messages: kmpMessages,
	errors: apErrors,
	fields: [{ key: 's', label: { en: 'String s', vi: 'Xâu s' }, hint: { en: 'a–z, 1–12 letters', vi: 'a–z, 1–12 chữ' } }],
	example: 'abacabab',
	random: (rnd) => randomWord(rnd, randInt(rnd, 7, 11), rnd() < 0.5 ? 'ab' : 'abc'),
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s ?? ''),
	run: (s, lang) => prefixFunction(s, lang),
};
