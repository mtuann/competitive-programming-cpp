/**
 * Palindrome Reorder (solutions/strings/string-basics/palindromereorder.cpp) on the array-pointers engine:
 * count the letters, check the odd counts, then put every pair of equal letters at the two ends l and r.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/strings/string-basics/palindromereorder.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';

export const CODE = extractBlock(solution, 'int n = (int)s.size();', "cout << ans << '\\n';", true);
const line = lineFinder(CODE);
export const L = {
	zero: line('int cnt[26]'),
	count: line("++cnt[c - 'A']"),
	odd: line('if (odd > 1)'),
	none: line('NO SOLUTION'),
	ends: line('int l = 0, r = n - 1;'),
	pair: line('ans[r] = c;'),
	middle: line('ans[n / 2] = c;'),
	print: line('cout << ans'),
};

/** The CSES sample. */
export const EXAMPLE = 'AAAACACBA';
export const MAX_LEN = 12;

/** cnt[k] = occurrences of the k-th letter, k = 0..25. */
export function countLetters(s: string, first = 'A'): number[] {
	const cnt = Array<number>(26).fill(0);
	for (const c of s) cnt[c.charCodeAt(0) - first.charCodeAt(0)]++;
	return cnt;
}

export const isPalindrome = (s: string) => s === [...s].reverse().join('');

/** The solution's construction; null = NO SOLUTION. */
export function reorder(s: string): string | null {
	const cnt = countLetters(s);
	if (cnt.filter((x) => x % 2 === 1).length > 1) return null;
	const ans = Array<string>(s.length).fill('?');
	let l = 0;
	let r = s.length - 1;
	cnt.forEach((x, k) => {
		const c = String.fromCharCode(65 + k);
		for (let p = 0; p < Math.floor(x / 2); p++) {
			ans[l++] = c;
			ans[r--] = c;
		}
		if (x % 2 === 1) ans[Math.floor(s.length / 2)] = c;
	});
	return ans.join('');
}

const text = {
	en: {
		s: 's',
		cnt: 'cnt (the letters of s; every other counter stays 0)',
		ans: 'ans (? = still empty)',
		read: 'already counted / placed',
		now: 'this step',
		odd: 'odd count',
		done: 'finished palindrome',
	},
	vi: {
		s: 's',
		cnt: 'cnt (các chữ có trong s; mọi bộ đếm khác vẫn bằng 0)',
		ans: 'ans (? = ô còn trống)',
		read: 'đã đếm / đã đặt',
		now: 'bước này',
		odd: 'số lần lẻ',
		done: 'xâu đối xứng đã xong',
	},
} satisfies Record<Lang, Record<string, string>>;

interface State {
	s: string;
	cnt: number[];
	/** Letters of s already counted. */
	read: number;
	/** Letter index (0..25) of this step. */
	letter?: number;
	ans?: string[];
	l?: number;
	r?: number;
	/** Cells written in this step. */
	placed?: number[];
	showOdd?: boolean;
	finished?: boolean;
}

function frame(st: State, lang: Lang): ApFrame {
	const t = text[lang];
	const letters = [...new Set(st.s)].sort();
	const sMarks: Record<number, Mark | undefined> = {};
	for (let i = 0; i < st.s.length; i++) {
		if (st.ans === undefined && i === st.read - 1 && st.letter !== undefined) sMarks[i] = 'active';
		else if (i < st.read) sMarks[i] = 'visited';
	}
	const cMarks: Record<number, Mark | undefined> = {};
	letters.forEach((c, k) => {
		const id = c.charCodeAt(0) - 65;
		if (st.showOdd && st.cnt[id] % 2 === 1) cMarks[k] = 'bad';
		else if (st.letter === id) cMarks[k] = 'active';
	});
	const rows: ApFrame['rows'] = [
		{ title: t.s, values: [...st.s], marks: sMarks },
		{ title: t.cnt, values: letters.map((c) => st.cnt[c.charCodeAt(0) - 65]), subs: letters, marks: cMarks, indexBase: null },
	];
	if (st.ans) {
		const aMarks: Record<number, Mark | undefined> = {};
		st.ans.forEach((c, i) => (aMarks[i] = st.finished ? 'done' : st.placed?.includes(i) ? 'active' : c === '?' ? undefined : 'visited'));
		const pointers = [];
		if (!st.finished && st.l !== undefined && st.r !== undefined && st.l <= st.r) pointers.push({ at: st.l, label: 'l' }, { at: st.r, label: 'r' });
		rows.push({ title: t.ans, values: [...st.ans], marks: aMarks, pointers });
	}
	return {
		rows,
		legend: [
			{ mark: 'active', label: t.now },
			{ mark: 'visited', label: t.read },
			{ mark: 'bad', label: t.odd },
			{ mark: 'done', label: t.done },
		],
	};
}

export function* poSteps(s: string, lang: Lang): Generator<Step<ApFrame>> {
	const n = s.length;
	const cnt = Array<number>(26).fill(0);
	yield { state: frame({ s, cnt, read: 0 }, lang), line: L.zero, msg: 'start', vars: { n } };
	for (let i = 0; i < n; i++) {
		const k = s.charCodeAt(i) - 65;
		cnt[k]++;
		yield { state: frame({ s, cnt, read: i + 1, letter: k }, lang), line: L.count, msg: 'count', vars: { c: s[i] }, args: { i, c: s[i], code: 65 + k, k, x: cnt[k] } };
	}
	const oddLetters = cnt.flatMap((x, k) => (x % 2 === 1 ? [String.fromCharCode(65 + k)] : []));
	const odd = oddLetters.length;
	const oddFrame = frame({ s, cnt, read: n, showOdd: true }, lang);
	if (odd > 1) {
		yield { state: oddFrame, line: L.odd, msg: 'oddMany', vars: { odd }, args: { odd, letters: oddLetters.join(', ') } };
		yield { state: oddFrame, line: L.none, msg: 'none', vars: { odd }, args: {} };
		return;
	}
	yield { state: oddFrame, line: L.odd, msg: odd === 1 ? 'oddOne' : 'oddZero', vars: { odd }, args: { letters: oddLetters.join('') } };
	const ans = Array<string>(n).fill('?');
	let l = 0;
	let r = n - 1;
	const snap = (extra: Partial<State> = {}) => frame({ s, cnt, read: n, ans, l, r, ...extra }, lang);
	yield { state: snap(), line: L.ends, msg: 'ends', vars: { l, r }, args: { l, r } };
	for (let k = 0; k < 26; k++) {
		const c = String.fromCharCode(65 + k);
		for (let p = 0; p < Math.floor(cnt[k] / 2); p++) {
			ans[l] = c;
			ans[r] = c;
			yield { state: snap({ placed: [l, r], letter: k }), line: L.pair, msg: 'pair', vars: { c, l, r }, args: { c, l, r, p: p + 1, pairs: Math.floor(cnt[k] / 2) } };
			l++;
			r--;
		}
		if (cnt[k] % 2 === 1) {
			const m = Math.floor(n / 2);
			ans[m] = c;
			yield { state: snap({ placed: [m], letter: k }), line: L.middle, msg: 'middle', vars: { c, l, r }, args: { c, m } };
		}
	}
	yield { state: snap({ finished: true }), line: L.print, msg: 'print', vars: {}, args: { ans: ans.join('') } };
}

export const messages: Messages = {
	en: {
		start: 'n = {n}. All 26 counters start at 0.',
		count: "s[{i}] = '{c}' has code {code}, so {code} - 65 = {k}: cnt[{k}] becomes {x}.",
		oddMany: 'Letters with an odd count: {letters}. That is {odd}, but a palindrome has only one middle position.',
		none: 'Print NO SOLUTION.',
		oddOne: 'Exactly one letter has an odd count: {letters}. One of its copies will go in the middle.',
		oddZero: 'No letter has an odd count: every letter splits into pairs, and n is even.',
		ends: 'ans gets n empty cells; l = {l} and r = {r} are the outermost free positions.',
		pair: "Pair {p} of {pairs} of the letter '{c}': write it at l = {l} and at r = {r}, then move both inwards.",
		middle: "One '{c}' has no partner: it goes in the middle, position n / 2 = {m}.",
		print: 'Every cell is full: print {ans}.',
	},
	vi: {
		start: 'n = {n}. Cả 26 bộ đếm bắt đầu từ 0.',
		count: "s[{i}] = '{c}' có mã {code}, nên {code} - 65 = {k}: cnt[{k}] thành {x}.",
		oddMany: 'Các chữ xuất hiện lẻ lần: {letters}. Có tới {odd} chữ, mà xâu đối xứng chỉ có một vị trí chính giữa.',
		none: 'In NO SOLUTION.',
		oddOne: 'Đúng một chữ xuất hiện lẻ lần: {letters}. Một bản của nó sẽ nằm ở chính giữa.',
		oddZero: 'Không chữ nào xuất hiện lẻ lần: chữ nào cũng chia hết thành cặp, và n chẵn.',
		ends: 'ans có n ô trống; l = {l} và r = {r} là hai vị trí trống ngoài cùng.',
		pair: "Cặp thứ {p} trong {pairs} cặp của chữ '{c}': ghi vào l = {l} và r = {r}, rồi cả hai tiến vào trong.",
		middle: "Còn một chữ '{c}' không có bạn cặp: nó vào chính giữa, vị trí n / 2 = {m}.",
		print: 'Mọi ô đã đầy: in {ans}.',
	},
};

export const errors: Messages = {
	en: { empty: 'Enter at least one letter.', length: 'At most 12 letters.', chars: 'Use only uppercase letters A–Z, without spaces.' },
	vi: { empty: 'Bạn cần nhập ít nhất một chữ cái.', length: 'Tối đa 12 chữ cái.', chars: 'Bạn chỉ dùng chữ hoa A–Z, không có dấu cách.' },
};

export const poDemo: EngineDemo<string, ApFrame> = {
	id: 'palindrome-reorder',
	code: CODE,
	messages,
	errors,
	fields: [{ key: 's', label: { en: 'string s', vi: 'xâu s' }, hint: { en: 'A–Z, at most 12 letters', vi: 'A–Z, tối đa 12 chữ' } }],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 10);
		const pick = () => String.fromCharCode(65 + randInt(rnd, 0, 3));
		const out: string[] = [];
		for (let i = 0; i < Math.floor(n / 2); i++) {
			const c = pick();
			out.push(c, c);
		}
		if (n % 2 === 1) out.push(pick());
		if (rnd() < 0.25) out[0] = pick(); // sometimes no palindrome exists
		for (let i = out.length - 1; i > 0; i--) {
			const j = randInt(rnd, 0, i);
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out.join('');
	},
	format: (s) => ({ s }),
	parse: (raw) => {
		const s = (raw.s ?? '').trim();
		if (s.length === 0) return { ok: false, error: 'empty' };
		if (!/^[A-Z]+$/.test(s)) return { ok: false, error: 'chars' };
		if (s.length > MAX_LEN) return { ok: false, error: 'length' };
		return { ok: true, value: s };
	},
	run: poSteps,
};
