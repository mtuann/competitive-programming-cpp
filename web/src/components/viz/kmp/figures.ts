/**
 * Static figures and numbers of the KMP page (EN and VI). Step figures are steps of the strings engine's
 * demos (they run templates/strings/kmp.cpp's lines) picked by their message; the overview and the
 * counterexample are frames built from the engine's prefixFunction. figures.test.ts asserts every number
 * the page prints. Convention: 0-based std::string, half-open s[l, r).
 */
import { collect, type Lang, type Step } from '../kit/types';
import { markRange, prefixFunction, type Mark, type StrFrame } from '../engines/strings/types';
import { kmpPagePrefixDemo, kmpPageSearchDemo, PI_EXAMPLE, SEARCH_EXAMPLE } from './demos';

const T = {
	en: {
		text: 'text t',
		before: 'pattern before: 4 matched, then a mismatch',
		after: 'pattern after: slid so its border "ab" stays under the text',
		matched: 'matched part t[0, 4) = p[0, 4)',
		matchedShort: 'matched',
		border: 'border "ab"',
		mismatch: 'mismatch',
		kept: 'kept: the border, not re-read',
		next: 'next comparison',
		ceText: 'text t = aaab, pattern p = aab',
		ceWrong: 'restart at 0 after the mismatch at i = 2',
		ceRight: 'fall back to pi[1] = 1 instead',
		missed: 'the occurrence at 1 is never aligned',
		found: 'occurrence found at 1',
		sh: 'shift',
	},
	vi: {
		text: 'văn bản t',
		before: 'mẫu trước: khớp 4 ký tự, rồi không khớp',
		after: 'mẫu sau: trượt để biên "ab" vẫn nằm dưới văn bản',
		matched: 'phần đã khớp t[0, 4) = p[0, 4)',
		matchedShort: 'đã khớp',
		border: 'biên "ab"',
		mismatch: 'không khớp',
		kept: 'giữ lại: biên, không đọc lại',
		next: 'phép so sánh tiếp theo',
		ceText: 'văn bản t = aaab, mẫu p = aab',
		ceWrong: 'bắt đầu lại từ 0 sau chỗ không khớp tại i = 2',
		ceRight: 'thay vào đó lùi về pi[1] = 1',
		missed: 'lần xuất hiện tại 1 không bao giờ được đặt thẳng hàng',
		found: 'tìm thấy lần xuất hiện tại 1',
		sh: 'trượt',
	},
} as const;

/** The overview: text abababc, pattern ababc. After 4 matched characters t[4] = a ≠ p[4] = c; the
 *  longest border of "abab" is "ab" (pi[3] = 2), so the pattern slides by 4 - 2 = 2 and the comparison
 *  continues at the same t[4] with p[2]. */
export const OVERVIEW = { text: 'abababc', pattern: 'ababc', i: 4, matched: 4 };

export function overview(lang: Lang): StrFrame {
	const t = T[lang];
	const { text, pattern, i, matched } = OVERVIEW;
	const pi = prefixFunction(pattern).pi;
	const b = pi[matched - 1];
	const shift = matched - b;
	const tMarks: Record<number, Mark | undefined> = markRange(0, matched - 1, 'range');
	tMarks[i] = 'active';
	return {
		rows: [
			{ title: t.text, values: [...text], marks: tMarks, brackets: [{ from: i - b, to: i - 1, label: t.border, mark: 'done' }], pointers: [{ at: i, label: 'i', mark: 'active' }] },
			{ title: t.before, values: [...pattern], marks: { ...markRange(0, matched - 1, 'range'), [matched]: 'bad' }, brackets: [{ from: 0, to: matched - 1, label: t.matchedShort, mark: 'range' }] },
			{
				title: t.after,
				values: [...pattern],
				offset: shift,
				shift: { label: `${t.sh} ${shift}` },
				marks: { ...markRange(0, b - 1, 'done'), [b]: 'active' },
				brackets: [{ from: 0, to: b - 1, label: t.border, mark: 'done' }],
				pointers: [{ at: b, label: 'j', mark: 'active' }],
			},
		],
		legend: [
			{ mark: 'range', label: t.matched },
			{ mark: 'bad', label: t.mismatch },
			{ mark: 'done', label: t.kept },
			{ mark: 'active', label: t.next },
		],
		result: { pi, border: b, shift },
	};
}

/** F4: restarting at 0 after a mismatch (instead of falling back to the border) misses t = aaab, p = aab. */
export function counterexample(lang: Lang): StrFrame {
	const t = T[lang];
	return {
		rows: [
			{ title: t.ceText, values: [...'aaab'], marks: { 1: 'done', 2: 'done', 3: 'done' }, brackets: [{ from: 1, to: 3, label: t.found, mark: 'done' }] },
			{ title: t.ceWrong, values: [...'aab'], offset: 2, shift: { label: `${t.sh} 2`, mark: 'bad' }, marks: { 0: 'range', 1: 'bad' } },
			{ title: t.ceRight, values: [...'aab'], offset: 1, shift: { label: `${t.sh} 1` }, marks: { 0: 'done', 1: 'done', 2: 'done' } },
		],
		legend: [
			{ mark: 'bad', label: t.missed },
			{ mark: 'done', label: t.found },
		],
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean, nth = 0) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (idx.length <= nth) throw new Error('figure step not found');
	return idx[nth];
};

/** Steps of the prefix-function demo on ababaca shown by the worked example. */
export function piSteps() {
	const s = collect(kmpPagePrefixDemo.run(PI_EXAMPLE, 'en'));
	return {
		total: s.length,
		set4: at(s, (x) => x.msg === 'set' && x.vars?.i === 4),
		fall3: at(s, (x) => x.msg === 'fallback' && x.vars?.i === 5, 0),
		fall1: at(s, (x) => x.msg === 'fallback' && x.vars?.i === 5, 1),
		zero5: at(s, (x) => x.msg === 'setZero' && x.vars?.i === 5),
		done: s.length - 1,
	};
}

/** Steps of the KMP search demo on abababcababab / abab shown by the worked example. */
export function searchSteps() {
	const s = collect(kmpPageSearchDemo.run(SEARCH_EXAMPLE, 'en'));
	return {
		total: s.length,
		found0: at(s, (x) => x.msg === 'found', 0),
		found2: at(s, (x) => x.msg === 'found', 1),
		fallC: at(s, (x) => x.msg === 'fallback' && x.vars?.i === 6),
		done: s.length - 1,
	};
}

/** How Far It Scales: worst case of the naive scan (text a^n, pattern a^(m-1) b, m = n/2) vs KMP. */
export function scale() {
	const rows = [1e3, 1e4, 1e5, 1e6].map((n) => {
		const m = n / 2;
		const naive = (n - m + 1) * m;
		const kmp = 2 * n + 2 * m; // at most 2m to build pi, at most 2n to scan
		return { n, m, naive, kmp };
	});
	const N = 1e6;
	return {
		rows,
		// bytes at n = m = 1e6: text + pattern (1 byte per char) + pi (4-byte int per pattern char)
		memory: N + N + 4 * N,
		// concatenation p + '#' + t: a string of 2e6 + 1 chars and its pi
		memoryConcat: 2 * N + 1 + 4 * (2 * N + 1),
	};
}
