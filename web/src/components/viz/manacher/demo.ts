/**
 * Demo of the Palindromes page: Manacher's two passes (manacher_odd, then manacher_even of
 * templates/strings/manacher.cpp) on the strings engine. Row s carries the box [l, r] of the rightmost
 * palindrome found so far, the palindrome being grown at i, and the mirrored one at j = l + r - i
 * (odd) or l + r - i + 1 (even), with an arc j -> i for the copied value. Convention: 0-based
 * std::string; d1[i] = number of odd palindromes centered at i (radius counted with the center),
 * d2[i] = number of even palindromes centered between i - 1 and i; the box [l, r] is inclusive.
 */
import template from '../../../../../templates/strings/manacher.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { strErrors } from '../engines/strings/labels';
import { markRange, type Mark, type StrFrame, type StrPointer, type StrRow, type StrStep } from '../engines/strings/types';
import { field, parseWord, randomWord } from '../engines/strings/demos/common';

export const manacherErrors: Messages = {
	en: { ...strErrors.en, len12: 'Use 1 to 12 lowercase letters.' },
	vi: { ...strErrors.vi, len12: 'Bạn dùng từ 1 đến 12 chữ cái thường.' },
};

export const MANACHER_CODE = `${extractBlock(template, 'vector<int> manacher_odd')}\n\n${extractBlock(template, 'vector<int> manacher_even')}`;

const need = (needle: string, after = 0) => {
	const k = lineOf(MANACHER_CODE, needle, after);
	if (!k) throw new Error(`code panel: needle not found: ${needle}`);
	return k;
};
const EVEN = need('vector<int> manacher_even');
export const M_LINES = {
	odd: {
		start: need('int l = 0, r = -1;'),
		outside: need('int k = 1;'),
		mirror: need('k = min(d1[mirror], r - i + 1);'),
		cmp: need('while (i - k >= 0 && i + k < n && s[i - k] == s[i + k])'),
		set: need('d1[i] = k;'),
		move: need('l = i - k + 1;'),
	},
	even: {
		start: need('int l = 0, r = -1;', EVEN),
		outside: need('int k = 0;', EVEN),
		mirror: need('k = min(d2[mirror], r - i + 1);', EVEN),
		cmp: need('while (i - k - 1 >= 0 && i + k < n && s[i - k - 1] == s[i + k])', EVEN),
		set: need('d2[i] = k;', EVEN),
		move: need('l = i - k;', EVEN),
	},
};

const T = {
	en: {
		s: 'string s',
		box: 'box [l, r]',
		d1: 'd1[i] (odd: radius with the center)',
		d2: 'd2[i] (even: center between i−1 and i)',
		lCmp: 'pair compared: equal',
		lBad: 'pair compared: different',
		lCur: 'palindrome at i',
		lMirror: 'mirror j and its palindrome',
		lBox: 'rightmost palindrome [l, r]',
		comparisons: 'comparisons',
		bound: 'bound 2n per pass',
		pass: 'pass',
	},
	vi: {
		s: 'xâu s',
		box: 'hộp [l, r]',
		d1: 'd1[i] (lẻ: bán kính tính cả tâm)',
		d2: 'd2[i] (chẵn: tâm giữa i−1 và i)',
		lCmp: 'cặp đang so: bằng nhau',
		lBad: 'cặp đang so: khác nhau',
		lCur: 'xâu đối xứng tại i',
		lMirror: 'tâm đối xứng j và xâu đối xứng của nó',
		lBox: 'xâu đối xứng tận cùng bên phải [l, r]',
		comparisons: 'phép so sánh',
		bound: 'cận 2n mỗi lượt',
		pass: 'lượt',
	},
} as const;

/** Reference: both radius arrays and the comparison count of each pass, exactly as the template runs. */
export function manacher(s: string) {
	const n = s.length;
	const d1 = new Array(n).fill(0);
	const d2 = new Array(n).fill(0);
	let c1 = 0;
	let c2 = 0;
	let l = 0;
	let r = -1;
	for (let i = 0; i < n; i++) {
		let k = i <= r ? Math.min(d1[l + r - i], r - i + 1) : 1;
		while (i - k >= 0 && i + k < n) {
			c1++;
			if (s[i - k] !== s[i + k]) break;
			k++;
		}
		d1[i] = k;
		if (i + k - 1 > r) (l = i - k + 1), (r = i + k - 1);
	}
	l = 0;
	r = -1;
	for (let i = 0; i < n; i++) {
		let k = i <= r ? Math.min(d2[l + r - i + 1], r - i + 1) : 0;
		while (i - k - 1 >= 0 && i + k < n) {
			c2++;
			if (s[i - k - 1] !== s[i + k]) break;
			k++;
		}
		d2[i] = k;
		if (i + k - 1 > r) (l = i - k), (r = i + k - 1);
	}
	return { d1, d2, c1, c2 };
}

/** Brute force from the definition (expand around every center). */
export function bruteRadii(s: string) {
	const n = s.length;
	const d1 = new Array(n).fill(0);
	const d2 = new Array(n).fill(0);
	for (let i = 0; i < n; i++) {
		let k = 1;
		while (i - k >= 0 && i + k < n && s[i - k] === s[i + k]) k++;
		d1[i] = k;
		k = 0;
		while (i - k - 1 >= 0 && i + k < n && s[i - k - 1] === s[i + k]) k++;
		d2[i] = k;
	}
	return { d1, d2 };
}

/** Longest palindrome [start, len] chosen like the template (first strictly longer wins, odd before even at each i). */
export function longest(s: string) {
	const { d1, d2 } = manacher(s);
	let bestL = 0;
	let bestLen = s.length ? 1 : 0;
	for (let i = 0; i < s.length; i++) {
		if (2 * d1[i] - 1 > bestLen) (bestLen = 2 * d1[i] - 1), (bestL = i - d1[i] + 1);
		if (2 * d2[i] > bestLen) (bestLen = 2 * d2[i]), (bestL = i - d2[i]);
	}
	return { start: bestL, len: bestLen, text: s.slice(bestL, bestL + bestLen) };
}

type Kind = 'odd' | 'even';
interface View {
	kind: Kind;
	i: number | null;
	k: number;
	l: number;
	r: number;
	j?: number;
	cmp?: { a: number; b: number; ok: boolean };
	final?: boolean;
}

export function* manacherRun(s: string, lang: Lang): Generator<StrStep> {
	const t = T[lang];
	const n = s.length;
	const d1: (number | null)[] = new Array(n).fill(null);
	const d2: (number | null)[] = new Array(n).fill(null);
	let comparisons = 0;
	const legend = [
		{ mark: 'visited' as Mark, label: t.lBox },
		{ mark: 'range' as Mark, label: t.lCur },
		{ mark: 'candidate' as Mark, label: t.lMirror },
		{ mark: 'done' as Mark, label: t.lCmp },
		{ mark: 'bad' as Mark, label: t.lBad },
	];
	const frame = (v: View): StrFrame => {
		const marks: Record<number, Mark | undefined> = {};
		const brackets: { from: number; to: number; label?: string; mark?: Mark }[] = [];
		const arcs: { from: number; to: number; label?: string; mark?: Mark }[] = [];
		const pointers: StrPointer[] = [];
		const arr = v.kind === 'odd' ? d1 : d2;
		const name = v.kind === 'odd' ? 'd1' : 'd2';
		const dMarks: Record<number, Mark | undefined> = {};
		if (v.i !== null) {
			const i = v.i;
			// current palindrome at i (inclusive bounds)
			const lo = v.kind === 'odd' ? i - v.k + 1 : i - v.k;
			const hi = i + v.k - 1;
			if (hi >= lo) {
				markRange(lo, hi, 'range', marks);
				brackets.push({ from: lo, to: hi, label: `${name}=${v.k}`, mark: 'range' });
			}
			if (v.j !== undefined && arr[v.j] !== null) {
				const dj = arr[v.j]!;
				const jlo = v.kind === 'odd' ? v.j - dj + 1 : v.j - dj;
				const jhi = v.j + dj - 1;
				if (jhi >= jlo) brackets.push({ from: jlo, to: jhi, label: `j: ${name}=${dj}`, mark: 'candidate' });
				arcs.push({ from: v.j, to: i, label: `${name}[${v.j}]=${dj}`, mark: 'candidate' });
				pointers.push({ at: v.j, label: 'j', mark: 'candidate' });
				dMarks[v.j] = 'candidate';
			}
			if (v.cmp) {
				marks[v.cmp.a] = v.cmp.ok ? 'done' : 'bad';
				marks[v.cmp.b] = v.cmp.ok ? 'done' : 'bad';
			}
			pointers.push({ at: i, label: 'i', mark: 'active' });
			dMarks[i] = v.final ? 'done' : 'active';
		}
		const rows: StrRow[] = [
			{ title: t.s, values: [...s], marks, brackets, arcs, pointers, box: v.r >= v.l ? { from: v.l, to: v.r, label: `${t.box} = [${v.l}, ${v.r}]`, mark: 'visited' } : null },
			{ title: v.kind === 'odd' ? t.d1 : t.d2, values: [...arr], marks: dMarks },
		];
		if (v.i === null && v.kind === 'even') rows.splice(1, 0, { title: t.d1, values: [...d1] });
		return {
			rows,
			stats: [
				{ label: t.pass, value: v.kind === 'odd' ? 'd1' : 'd2' },
				{ label: t.comparisons, value: comparisons, mark: comparisons <= 2 * n ? undefined : 'bad' },
				{ label: t.bound, value: 2 * n },
			],
			legend,
			result: { d1: [...d1], d2: [...d2], comparisons },
		};
	};

	for (const kind of ['odd', 'even'] as Kind[]) {
		const L = M_LINES[kind];
		const arr = kind === 'odd' ? d1 : d2;
		let l = 0;
		let r = -1;
		comparisons = 0;
		yield { state: frame({ kind, i: null, k: 0, l, r }), line: L.start, msg: kind === 'odd' ? 'startOdd' : 'startEven', args: { n } };
		for (let i = 0; i < n; i++) {
			let k = kind === 'odd' ? 1 : 0;
			let j: number | undefined;
			if (i <= r) {
				j = kind === 'odd' ? l + r - i : l + r - i + 1;
				const dj = arr[j]!;
				k = Math.min(dj, r - i + 1);
				const msg = dj < r - i + 1 ? 'inside' : dj === r - i + 1 ? 'edge' : 'clip';
				yield { state: frame({ kind, i, k, l, r, j }), line: L.mirror, msg, vars: { i, mirror: j, k, l, r }, args: { i, j, dj, ri: r - i + 1, k, l, r, a: kind === 'odd' ? 'd1' : 'd2' } };
			} else {
				yield { state: frame({ kind, i, k, l, r }), line: L.outside, msg: kind === 'odd' ? 'outsideOdd' : 'outsideEven', vars: { i, k, r }, args: { i, r } };
			}
			while (true) {
				const a = kind === 'odd' ? i - k : i - k - 1;
				const b = i + k;
				if (a < 0 || b >= n) {
					yield { state: frame({ kind, i, k, l, r, j }), line: L.cmp, msg: 'boundary', vars: { i, k }, args: { i } };
					break;
				}
				comparisons++;
				const ok = s[a] === s[b];
				yield { state: frame({ kind, i, k, l, r, j, cmp: { a, b, ok } }), line: L.cmp, msg: ok ? 'match' : 'mismatch', vars: { i, k }, args: { a, b, ca: s[a], cb: s[b], k1: k + 1 } };
				if (!ok) break;
				k++;
			}
			arr[i] = k;
			const moved = i + k - 1 > r;
			if (moved) {
				l = kind === 'odd' ? i - k + 1 : i - k;
				r = i + k - 1;
			}
			const lo = kind === 'odd' ? i - k + 1 : i - k;
			yield {
				state: frame({ kind, i, k, l, r, j, final: true }),
				line: moved ? L.move : L.set,
				msg: moved ? 'moved' : 'kept',
				vars: { i, [kind === 'odd' ? 'd1[i]' : 'd2[i]']: k, l, r },
				args: { a: kind === 'odd' ? 'd1' : 'd2', i, k, len: kind === 'odd' ? 2 * k - 1 : 2 * k, p: k > 0 || kind === 'odd' ? s.slice(lo, i + k) : '""', l, r },
			};
		}
		if (kind === 'odd') yield { state: frame({ kind, i: null, k: 0, l, r }), line: L.set, msg: 'doneOdd', args: { d: d1.join(' '), c: comparisons, n2: 2 * n } };
	}
	const best = longest(s);
	yield { state: frame({ kind: 'even', i: null, k: 0, l: best.start, r: best.start + best.len - 1 }), msg: 'done', args: { d: d2.join(' '), c: comparisons, n2: 2 * n, p: best.text, len: best.len, st: best.start } };
}

export const manacherMessages: Messages = {
	en: {
		startOdd: 'Odd pass. d1[i] counts the layers of the longest odd palindrome centered at i (1 = just s[i]). [l, r] will be the palindrome found so far that reaches furthest right; it starts empty (r = −1).',
		startEven: 'Even pass, the same scheme: d2[i] counts the layers of the longest even palindrome centered between i − 1 and i (0 = none). The box starts empty again.',
		outsideOdd: 'i = {i} > r = {r}: nothing is known about the right side, start with k = 1 (the center alone).',
		outsideEven: 'i = {i} > r = {r}: nothing is known, start with k = 0.',
		inside: 'i = {i} is in the box [{l}, {r}]: its mirror is j = {j} with {a}[j] = {dj} < r − i + 1 = {ri}. The mirror palindrome lies strictly inside the box, so {a}[{i}] = {dj} exactly: the next comparison must fail.',
		edge: 'i = {i} is in the box [{l}, {r}]: mirror j = {j}, {a}[j] = {dj} = r − i + 1. The copy reaches the edge r: k = {k} is known, and the characters beyond r have never been read, so keep comparing.',
		clip: 'i = {i} is in the box [{l}, {r}]: mirror j = {j}, {a}[j] = {dj} > r − i + 1 = {ri}. Only the part inside the box is mirrored: k = min = {k}.',
		match: 's[{a}] = {ca} = s[{b}] = {cb}: one more layer, k = {k1}.',
		mismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: the palindrome at i stops here.',
		boundary: 'The next pair would leave the string: the palindrome at i = {i} stops at the border.',
		moved: '{a}[{i}] = {k} (palindrome "{p}", length {len}). It reaches past the old r, so the box moves to [{l}, {r}].',
		kept: '{a}[{i}] = {k} (palindrome "{p}", length {len}). It does not reach past r: the box stays.',
		doneOdd: 'Odd pass done: d1 = {d}. {c} comparisons, at most 2n = {n2}.',
		done: 'Even pass done: d2 = {d}, {c} comparisons (≤ {n2}). Longest palindrome: "{p}" (length {len}, start {st}).',
	},
	vi: {
		startOdd: 'Lượt lẻ. d1[i] đếm số lớp của xâu đối xứng lẻ dài nhất có tâm tại i (1 = chỉ s[i]). [l, r] sẽ là xâu đối xứng đã tìm thấy vươn xa nhất về bên phải; lúc đầu rỗng (r = −1).',
		startEven: 'Lượt chẵn, cùng cách làm: d2[i] đếm số lớp của xâu đối xứng chẵn dài nhất có tâm giữa i − 1 và i (0 = không có). Hộp lại bắt đầu rỗng.',
		outsideOdd: 'i = {i} > r = {r}: chưa biết gì về bên phải, bắt đầu với k = 1 (chỉ có tâm).',
		outsideEven: 'i = {i} > r = {r}: chưa biết gì, bắt đầu với k = 0.',
		inside: 'i = {i} nằm trong hộp [{l}, {r}]: tâm đối xứng của nó là j = {j} với {a}[j] = {dj} < r − i + 1 = {ri}. Xâu đối xứng tại j nằm hẳn bên trong hộp, nên {a}[{i}] = {dj} chính xác: phép so sánh tiếp theo chắc chắn thất bại.',
		edge: 'i = {i} nằm trong hộp [{l}, {r}]: tâm đối xứng j = {j}, {a}[j] = {dj} = r − i + 1. Bản sao chạm mép r: biết k = {k}, và các ký tự sau r chưa từng được đọc, nên so tiếp.',
		clip: 'i = {i} nằm trong hộp [{l}, {r}]: tâm đối xứng j = {j}, {a}[j] = {dj} > r − i + 1 = {ri}. Chỉ phần nằm trong hộp được phản chiếu: k = min = {k}.',
		match: 's[{a}] = {ca} = s[{b}] = {cb}: thêm một lớp, k = {k1}.',
		mismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: xâu đối xứng tại i dừng ở đây.',
		boundary: 'Cặp tiếp theo sẽ ra ngoài xâu: xâu đối xứng tại i = {i} dừng ở biên.',
		moved: '{a}[{i}] = {k} (xâu đối xứng "{p}", độ dài {len}). Nó vươn qua r cũ, nên hộp dời tới [{l}, {r}].',
		kept: '{a}[{i}] = {k} (xâu đối xứng "{p}", độ dài {len}). Nó không vượt qua r: hộp giữ nguyên.',
		doneOdd: 'Xong lượt lẻ: d1 = {d}. {c} phép so sánh, không quá 2n = {n2}.',
		done: 'Xong lượt chẵn: d2 = {d}, {c} phép so sánh (≤ {n2}). Xâu đối xứng dài nhất: "{p}" (độ dài {len}, bắt đầu tại {st}).',
	},
};

/** The worked example: every case of the mirror step (inside, edge then expand, clip, outside). */
export const EXAMPLE = 'abaxabaxabb';

export const manacherDemo: EngineDemo<string, StrFrame> = {
	id: 'manacher',
	code: MANACHER_CODE,
	messages: manacherMessages,
	errors: manacherErrors,
	fields: [{ key: 's', ...field('String s', 'Xâu s', '1–12 letters a–z', '1–12 chữ cái a–z') }],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 6, 11);
		const half = randomWord(rnd, Math.ceil(n / 2), rnd() < 0.5 ? 'ab' : 'abc');
		const pal = half + [...half].reverse().join('').slice(n % 2);
		return rnd() < 0.5 ? pal.slice(0, n - 1) + randomWord(rnd, 2, 'ab') : randomWord(rnd, n, 'ab');
	},
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s, 1, 12, 'len12'),
	run: manacherRun,
};
