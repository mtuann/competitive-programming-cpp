/**
 * Demo of the Suffix Array And LCP page: build_suffix_array (prefix doubling on the cyclic shifts of
 * s + '$', counting sort) and then build_lcp (Kasai) of templates/strings/suffix-array.cpp, on the
 * strings engine. Doubling rows: t = s + '$', the classes c[i] of the first len letters of every shift,
 * the keys (c[i], c[i + len]) and the order p, with brackets over groups that are still tied. Kasai rows:
 * s with the matched prefixes of suffix i and its successor j, sa, rank and lcp. Convention: 0-based
 * std::string; sa without the empty suffix; lcp[k] = LCP(suffix sa[k], suffix sa[k + 1]).
 */
import template from '../../../../../templates/strings/suffix-array.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { strErrors } from '../engines/strings/labels';
import { markRange, type Mark, type StrFrame, type StrPointer, type StrRow, type StrSpan, type StrStep } from '../engines/strings/types';
import { field, parseWord, randomWord } from '../engines/strings/demos/common';

export const saErrors: Messages = {
	en: { ...strErrors.en, len10: 'Use 1 to 10 lowercase letters.' },
	vi: { ...strErrors.vi, len10: 'Bạn dùng từ 1 đến 10 chữ cái thường.' },
};

export const SA_CODE = `${extractBlock(template, 'vector<int> build_suffix_array')}\n\n${extractBlock(template, 'vector<int> build_lcp')}`;

const need = (needle: string, after = 0) => {
	const k = lineOf(SA_CODE, needle, after);
	if (!k) throw new Error(`code panel: needle not found: ${needle}`);
	return k;
};
export const SA_LINES = {
	init: need('for (int i = n - 1; i >= 0; --i) p[--cnt[c[i]]] = i;'),
	initClasses: need('for (int i = 1; i < n; ++i) cn[p[i]] = cn[p[i - 1]] + (c[p[i]] != c[p[i - 1]]);'),
	keys: need('for (int i = 0; i < n; ++i) pn[i] = (p[i] - len + n) % n;'),
	sort: need('for (int i = n - 1; i >= 0; --i) p[--cnt[c[pn[i]]]] = pn[i];'),
	classes: need('cn[a] = cn[b] + differ;'),
	erase: need('p.erase(p.begin());'),
	kLast: need('if (rank[i] == n - 1) {'),
	kStart: need('int j = sa[rank[i] + 1];'),
	kCmp: need('while (i + h < n && j + h < n && s[i + h] == s[j + h]) ++h;'),
	kSet: need('lcp[rank[i]] = h;'),
};

const T = {
	en: {
		t: 't = s + $',
		s: 'string s',
		c: (len: number) => `c[i]: class of the first ${len} letter${len > 1 ? 's' : ''}`,
		key: (len: number) => `key (c[i], c[i+${len}])`,
		p: 'p: shifts in sorted order',
		tie: 'tied',
		sa: 'sa[k]',
		rank: 'rank[i]',
		lcp: 'lcp[k] = LCP(sa[k], sa[k+1])',
		lTie: 'shifts still tied (same class)',
		lCur: 'suffix i: matched part',
		lNext: 'its successor j = sa[rank[i] + 1]',
		lEq: 'pair compared: equal',
		lBad: 'pair compared: different',
		rounds: 'rounds',
		classes: 'classes',
		h: 'h',
		comparisons: 'comparisons',
		bound: 'bound 2n',
	},
	vi: {
		t: 't = s + $',
		s: 'xâu s',
		c: (len: number) => `c[i]: lớp của ${len} chữ đầu`,
		key: (len: number) => `khóa (c[i], c[i+${len}])`,
		p: 'p: các phép quay theo thứ tự',
		tie: 'còn hòa',
		sa: 'sa[k]',
		rank: 'rank[i]',
		lcp: 'lcp[k] = LCP(sa[k], sa[k+1])',
		lTie: 'phép quay còn hòa (cùng lớp)',
		lCur: 'hậu tố i: phần đã khớp',
		lNext: 'hậu tố kế tiếp j = sa[rank[i] + 1]',
		lEq: 'cặp đang so: bằng nhau',
		lBad: 'cặp đang so: khác nhau',
		rounds: 'số vòng',
		classes: 'số lớp',
		h: 'h',
		comparisons: 'phép so sánh',
		bound: 'cận 2n',
	},
} as const;

/* ------------------------------------------------------------------ reference (as the template runs) */

export interface Round {
	len: number; // classes describe the first `len` letters of every shift of t = s + '$'
	p: number[];
	c: number[];
}

const code = (t: string, i: number) => (i === t.length ? 0 : t.charCodeAt(i) - 96);

/** Prefix doubling exactly as build_suffix_array: the order and classes after every round. */
export function doubling(s: string): { sa: number[]; rounds: Round[] } {
	const n = s.length + 1;
	let c = Array.from({ length: n }, (_, i) => code(s, i));
	let p = Array.from({ length: n }, (_, i) => i).sort((a, b) => c[a] - c[b] || a - b);
	const compress = (key: (i: number) => [number, number]) => {
		const cn = new Array(n).fill(0);
		for (let k = 1; k < n; k++) {
			const [a1, a2] = key(p[k]);
			const [b1, b2] = key(p[k - 1]);
			cn[p[k]] = cn[p[k - 1]] + (a1 !== b1 || a2 !== b2 ? 1 : 0);
		}
		return cn;
	};
	c = compress((i) => [c[i], 0]);
	const rounds: Round[] = [{ len: 1, p: [...p], c: [...c] }];
	for (let len = 1; len < n && c[p[n - 1]] < n - 1; len *= 2) {
		const cc = c;
		// stable sort by (c[i], c[i + len]) = what the two counting passes produce
		p = Array.from({ length: n }, (_, i) => i).sort((a, b) => cc[a] - cc[b] || cc[(a + len) % n] - cc[(b + len) % n]);
		c = compress((i) => [cc[i], cc[(i + len) % n]]);
		rounds.push({ len: 2 * len, p: [...p], c: [...c] });
	}
	return { sa: p.slice(1), rounds };
}

/** Kasai exactly as build_lcp, with the number of character comparisons s[i + h] vs s[j + h]. */
export function kasai(s: string, sa: number[]) {
	const n = s.length;
	const rank = new Array(n).fill(0);
	sa.forEach((x, k) => (rank[x] = k));
	const lcp = new Array(Math.max(0, n - 1)).fill(0);
	let comparisons = 0;
	for (let i = 0, h = 0; i < n; i++) {
		if (rank[i] === n - 1) {
			h = 0;
			continue;
		}
		const j = sa[rank[i] + 1];
		while (i + h < n && j + h < n) {
			comparisons++;
			if (s[i + h] !== s[j + h]) break;
			h++;
		}
		lcp[rank[i]] = h;
		if (h > 0) h--;
	}
	return { lcp, rank, comparisons };
}

/** Definitions: sort the suffixes as strings; LCP of neighbours by direct comparison. */
export function bruteSA(s: string) {
	const sa = Array.from({ length: s.length }, (_, i) => i).sort((a, b) => (s.slice(a) < s.slice(b) ? -1 : 1));
	const lcp: number[] = [];
	for (let k = 0; k + 1 < sa.length; k++) lcp.push(lcpOf(s, sa[k], sa[k + 1]));
	return { sa, lcp };
}

export function lcpOf(s: string, i: number, j: number) {
	let h = 0;
	while (i + h < s.length && j + h < s.length && s[i + h] === s[j + h]) h++;
	return h;
}

/** Longest repeated substring chosen like the solution (first k with the strictly largest lcp). */
export function longestRepeat(s: string) {
	const { sa } = doubling(s);
	const { lcp } = kasai(s, sa);
	let best = 0;
	let pos = -1;
	lcp.forEach((v, k) => {
		if (v > best) (best = v), (pos = sa[k]);
	});
	return best ? s.slice(pos, pos + best) : '-1';
}

/* ------------------------------------------------------------------ steps */

const prefixOf = (t: string, i: number, len: number) => {
	const n = t.length;
	let w = '';
	for (let k = 0; k < Math.min(len, n); k++) w += t[(i + k) % n];
	return w.length > 4 ? `${w.slice(0, 3)}…` : w;
};

/** Brackets over runs of equal classes in the order p (positions in p). */
function tieBrackets(p: number[], c: number[], label: string): StrSpan[] {
	const out: StrSpan[] = [];
	for (let a = 0; a < p.length; ) {
		let b = a;
		while (b + 1 < p.length && c[p[b + 1]] === c[p[a]]) b++;
		if (b > a) out.push({ from: a, to: b, label, mark: 'candidate' });
		a = b + 1;
	}
	return out;
}

export function* saRun(s: string, lang: Lang): Generator<StrStep> {
	const tx = T[lang];
	const t = `${s}$`;
	const n = t.length;
	const { sa, rounds } = doubling(s);
	const legendD = [{ mark: 'candidate' as Mark, label: tx.lTie }];

	const dFrame = (r: Round, opts: { keysLen?: number; keysOnly?: boolean } = {}): StrFrame => {
		const rows: StrRow[] = [{ title: tx.t, values: [...t] }];
		if (opts.keysLen) {
			const prev = rounds.find((x) => x.len === opts.keysLen)!;
			rows.push({ title: tx.c(prev.len), values: [...prev.c] });
			rows.push({ title: tx.key(prev.len), values: Array.from({ length: n }, (_, i) => `${prev.c[i]},${prev.c[(i + prev.len) % n]}`) });
		} else rows.push({ title: tx.c(r.len), values: [...r.c] });
		if (!opts.keysOnly) {
			rows.push({
				title: tx.p,
				values: [...r.p],
				subs: r.p.map((i) => prefixOf(t, i, r.len)),
				brackets: tieBrackets(r.p, r.c, tx.tie),
				indexBase: 0,
			});
		}
		const classes = new Set(r.c).size;
		return {
			rows,
			stats: [
				{ label: tx.rounds, value: rounds.indexOf(r) },
				{ label: tx.classes, value: classes, mark: classes === n ? 'done' : undefined },
			],
			legend: legendD,
			result: { p: [...r.p], c: [...r.c], len: r.len },
		};
	};

	// round 0: sort by the first letter
	const r0 = rounds[0];
	yield { state: dFrame(r0), line: SA_LINES.initClasses, msg: 'init', args: { n, k: new Set(r0.c).size } };
	for (let q = 1; q < rounds.length; q++) {
		const prev = rounds[q - 1];
		const r = rounds[q];
		yield { state: dFrame(prev, { keysLen: prev.len, keysOnly: true }), line: SA_LINES.keys, msg: 'keys', vars: { len: prev.len }, args: { len: prev.len, len2: r.len } };
		yield { state: dFrame(r), line: SA_LINES.classes, msg: 'round', vars: { len: prev.len }, args: { len2: r.len, k: new Set(r.c).size, n, ties: tieBrackets(r.p, r.c, '').length } };
	}
	yield { state: dFrame(rounds[rounds.length - 1]), line: SA_LINES.erase, msg: 'saDone', args: { sa: sa.join(' '), r: rounds.length - 1 } };

	// Kasai
	const m = s.length;
	const rank = new Array(m).fill(0);
	sa.forEach((x, k) => (rank[x] = k));
	const lcp: (number | null)[] = new Array(Math.max(0, m - 1)).fill(null);
	let comparisons = 0;
	const legendK = [
		{ mark: 'range' as Mark, label: tx.lCur },
		{ mark: 'candidate' as Mark, label: tx.lNext },
		{ mark: 'done' as Mark, label: tx.lEq },
		{ mark: 'bad' as Mark, label: tx.lBad },
	];
	const kFrame = (i: number | null, h: number, j?: number, cmp?: { ok: boolean }, set = false): StrFrame => {
		const marks: Record<number, Mark | undefined> = {};
		const brackets: StrSpan[] = [];
		const pointers: StrPointer[] = [];
		const saMarks: Record<number, Mark | undefined> = {};
		const rkMarks: Record<number, Mark | undefined> = {};
		const lcpMarks: Record<number, Mark | undefined> = {};
		if (i !== null) {
			pointers.push({ at: i, label: 'i', mark: 'active' });
			rkMarks[i] = 'active';
			saMarks[rank[i]] = 'range';
			if (j !== undefined) {
				pointers.push({ at: j, label: 'j', mark: 'candidate' });
				saMarks[rank[i] + 1] = 'candidate';
				if (h > 0) {
					markRange(j, j + h - 1, 'candidate', marks);
					markRange(i, i + h - 1, 'range', marks);
					brackets.push({ from: i, to: i + h - 1, label: `h=${h}`, mark: 'range' });
				}
				if (cmp) {
					marks[i + h] = cmp.ok ? 'done' : 'bad';
					marks[j + h] = cmp.ok ? 'done' : 'bad';
				}
				lcpMarks[rank[i]] = set ? 'done' : 'active';
			}
		}
		return {
			rows: [
				{ title: tx.s, values: [...s], marks, brackets, pointers },
				{ title: tx.rank, values: [...rank], marks: rkMarks },
				{ title: tx.sa, values: [...sa], marks: saMarks },
				{ title: tx.lcp, values: [...lcp], marks: lcpMarks },
			],
			stats: [
				{ label: tx.h, value: h },
				{ label: tx.comparisons, value: comparisons, mark: comparisons <= 2 * m ? undefined : 'bad' },
				{ label: tx.bound, value: 2 * m },
			],
			legend: legendK,
			result: { sa: [...sa], lcp: [...lcp], comparisons },
		};
	};
	yield { state: kFrame(null, 0), line: SA_LINES.kLast, msg: 'kasai', args: { m } };
	for (let i = 0, h = 0; i < m; i++) {
		if (rank[i] === m - 1) {
			h = 0;
			yield { state: kFrame(i, 0), line: SA_LINES.kLast, msg: 'kLast', vars: { i, 'rank[i]': rank[i], h }, args: { i, r: rank[i] } };
			continue;
		}
		const j = sa[rank[i] + 1];
		yield { state: kFrame(i, h, j), line: SA_LINES.kStart, msg: h > 0 ? 'kReuse' : 'kStart', vars: { i, 'rank[i]': rank[i], j, h }, args: { i, r: rank[i], j, h } };
		while (true) {
			if (i + h >= m || j + h >= m) {
				yield { state: kFrame(i, h, j), line: SA_LINES.kCmp, msg: 'kEnd', vars: { i, j, h }, args: { i, j } };
				break;
			}
			comparisons++;
			const ok = s[i + h] === s[j + h];
			yield { state: kFrame(i, h, j, { ok }), line: SA_LINES.kCmp, msg: ok ? 'kMatch' : 'kMismatch', vars: { i, j, h }, args: { a: i + h, b: j + h, ca: s[i + h], cb: s[j + h], h1: h + 1 } };
			if (!ok) break;
			h++;
		}
		lcp[rank[i]] = h;
		yield { state: kFrame(i, h, j, undefined, true), line: SA_LINES.kSet, msg: 'kSet', vars: { i, j, h, 'lcp[rank[i]]': h }, args: { r: rank[i], h, i, j, w: h ? s.slice(i, i + h) : '""', h1: Math.max(0, h - 1) } };
		if (h > 0) h--;
	}
	const best = longestRepeat(s);
	yield { state: kFrame(null, 0), line: SA_LINES.kSet, msg: 'done', args: { lcp: lcp.join(' '), c: comparisons, n2: 2 * m, w: best } };
}

export const saMessages: Messages = {
	en: {
		init: 'Append the sentinel $ (smaller than every letter) and sort the {n} cyclic shifts of t by their first letter: {k} classes. Brackets mark shifts that are still tied.',
		keys: 'Round len = {len}: the first {len2} letters of shift i are its first {len} (class c[i]) followed by the first {len} of shift i + {len} (class c[i + {len}]). The pair is the whole key.',
		round: 'Counting sort by the pairs, then new classes: equal pairs share a class. Now p orders the first {len2} letters: {k} classes of {n}, {ties} tied group(s) left.',
		saDone: 'All classes are different, so p is the order of the shifts, and (the sentinel being unique and smallest) of the suffixes. Drop p[0] = the sentinel: sa = {sa} after {r} round(s).',
		kasai: 'Kasai: go through the suffixes by start i = 0, 1, …, and compare suffix i with its successor j in sa. h carries over: it loses at most 1 from one i to the next.',
		kLast: 'Suffix {i} is the largest (rank {r} = n − 1): it has no successor. h = 0.',
		kStart: 'i = {i}, rank {r}: successor j = sa[{r} + 1] = {j}. Start comparing at h = 0.',
		kReuse: 'i = {i}, rank {r}: successor j = {j}. The previous pair shared one more letter, so h = {h} letters are known to match already.',
		kMatch: 's[{a}] = {ca} = s[{b}] = {cb}: h = {h1}.',
		kMismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: stop.',
		kEnd: 'One of the two suffixes ends here: stop.',
		kSet: 'lcp[{r}] = {h}: suffixes {i} and {j} share "{w}". Keep h − 1 = {h1} for i + 1.',
		done: 'lcp = {lcp}, {c} comparisons (≤ 2n = {n2}). Longest repeated substring = the largest lcp: "{w}".',
	},
	vi: {
		init: 'Thêm lính canh $ (nhỏ hơn mọi chữ) rồi sắp xếp {n} phép quay vòng của t theo chữ đầu tiên: {k} lớp. Ngoặc đánh dấu các phép quay còn hòa.',
		keys: 'Vòng len = {len}: {len2} chữ đầu của phép quay i là {len} chữ đầu của nó (lớp c[i]) nối với {len} chữ đầu của phép quay i + {len} (lớp c[i + {len}]). Cặp này là toàn bộ khóa.',
		round: 'Sắp xếp đếm theo các cặp, rồi gán lớp mới: cặp bằng nhau cùng lớp. Giờ p xếp đúng {len2} chữ đầu: {k} lớp trên {n}, còn {ties} nhóm hòa.',
		saDone: 'Mọi lớp đều khác nhau, nên p là thứ tự của các phép quay, và (vì lính canh duy nhất và nhỏ nhất) của các hậu tố. Bỏ p[0] = lính canh: sa = {sa} sau {r} vòng.',
		kasai: 'Kasai: duyệt các hậu tố theo vị trí bắt đầu i = 0, 1, …, và so hậu tố i với hậu tố đứng ngay sau nó là j trong sa. h được giữ lại: từ i sang i + 1 nó giảm nhiều nhất 1.',
		kLast: 'Hậu tố {i} lớn nhất (rank {r} = n − 1): không có hậu tố kế tiếp. h = 0.',
		kStart: 'i = {i}, rank {r}: hậu tố kế tiếp j = sa[{r} + 1] = {j}. Bắt đầu so từ h = 0.',
		kReuse: 'i = {i}, rank {r}: hậu tố kế tiếp j = {j}. Cặp trước chung thêm một chữ, nên đã biết h = {h} chữ khớp.',
		kMatch: 's[{a}] = {ca} = s[{b}] = {cb}: h = {h1}.',
		kMismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: dừng.',
		kEnd: 'Một trong hai hậu tố kết thúc ở đây: dừng.',
		kSet: 'lcp[{r}] = {h}: hậu tố {i} và {j} chung "{w}". Giữ h − 1 = {h1} cho i + 1.',
		done: 'lcp = {lcp}, {c} phép so sánh (≤ 2n = {n2}). Xâu con lặp lại dài nhất = lcp lớn nhất: "{w}".',
	},
};

/** The worked example: two doubling rounds, and Kasai reuses h at i = 4 and i = 5. */
export const EXAMPLE = 'banana';

export const saDemo: EngineDemo<string, StrFrame> = {
	id: 'suffix-array',
	code: SA_CODE,
	messages: saMessages,
	errors: saErrors,
	fields: [{ key: 's', ...field('String s', 'Xâu s', '1–10 letters a–z', '1–10 chữ cái a–z') }],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		if (rnd() < 0.5) return randomWord(rnd, n, rnd() < 0.5 ? 'ab' : 'abc');
		const block = randomWord(rnd, randInt(rnd, 2, 3), 'abc');
		return (block.repeat(5) + randomWord(rnd, 2, 'abc')).slice(0, n);
	},
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s, 1, 10, 'len10'),
	run: saRun,
};
