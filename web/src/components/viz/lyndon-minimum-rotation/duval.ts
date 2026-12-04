/**
 * Demos of the Lyndon page on the strings engine: Duval's algorithm (lyndon_factorization of
 * templates/strings/lyndon.cpp) and the minimal rotation by Duval on s + s (min_rotation, indices mod n).
 * Each step is one comparison of s[k] with s[j], one new round, or one emitted factor.
 * Convention: 0-based std::string, s[i, j) half-open, |w| = j - k.
 */
import lyndonTemplate from '../../../../../templates/strings/lyndon.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import type { Mark, StrFrame, StrRow, StrSpan, StrStep } from '../engines/strings/types';
import { randomPeriodic } from '../engines/strings/demos/common';

export const DUVAL_CODE = extractBlock(lyndonTemplate, 'vector<int> lyndon_factorization');
export const ROTATION_CODE = extractBlock(lyndonTemplate, 'int min_rotation(const string &s)');

const dl = lineFinder(DUVAL_CODE);
const rl = lineFinder(ROTATION_CODE);
const LINES = {
	factor: {
		round: dl('int j = i + 1, k = i;'),
		cmp: dl('while (j < n && s[k] <= s[j])'),
		greater: dl('if (s[k] < s[j]) k = i;'),
		equal: dl('else ++k;'),
		emit: dl('i += j - k;'),
		done: dl('return cut;'),
	},
	rotation: {
		round: rl('ans = i;'),
		cmp: rl('while (j < 2 * n && s[k % n] <= s[j % n])'),
		greater: rl('if (s[k % n] < s[j % n]) k = i;'),
		equal: rl('else ++k;'),
		emit: rl('while (i <= k) i += j - k;'),
		done: rl('return ans;'),
	},
};

export const lyndonLabels = {
	en: {
		s: 'string s',
		ss: 's + s (index j means s[j mod n])',
		block: 's[i, j) = w…w w′',
		factors: 'factors',
		comparisons: 'comparisons',
		bound2: 'bound 2n',
		bound4: 'bound 4n',
		answer: 'smallest rotation',
		lDone: 'emitted factor (final)',
		lBlock: 'current block s[i, j)',
		lK: 's[k]: the letter s[j] must match',
		lJ: 's[j]: the new letter',
		lLess: 's[j] < s[k]: the block ends',
		lAns: 'smallest rotation [ans, ans + n)',
	},
	vi: {
		s: 'xâu s',
		ss: 's + s (chỉ số j nghĩa là s[j mod n])',
		block: 's[i, j) = w…w w′',
		factors: 'các nhân tử',
		comparisons: 'số phép so sánh',
		bound2: 'chặn 2n',
		bound4: 'chặn 4n',
		answer: 'phép quay nhỏ nhất',
		lDone: 'nhân tử đã xuất (cố định)',
		lBlock: 'khối hiện tại s[i, j)',
		lK: 's[k]: chữ mà s[j] phải khớp',
		lJ: 's[j]: chữ mới',
		lLess: 's[j] < s[k]: khối kết thúc',
		lAns: 'phép quay nhỏ nhất [ans, ans + n)',
	},
} as const;

export const lyndonErrors: Messages = {
	en: { chars: 'Use lowercase letters a–z only.', length: 'Use 1 to 14 lowercase letters.', lengthRot: 'Use 1 to 8 lowercase letters (s + s is drawn).' },
	vi: { chars: 'Bạn chỉ dùng chữ cái thường a–z.', length: 'Bạn dùng từ 1 đến 14 chữ cái thường.', lengthRot: 'Bạn dùng từ 1 đến 8 chữ cái thường (hình vẽ s + s).' },
};

function parseLetters(raw: string | undefined, max: number, key: string): ParseResult<string> {
	const s = (raw ?? '').trim();
	if (s.length && !/^[a-z]+$/.test(s)) return { ok: false, error: 'chars' };
	if (s.length < 1 || s.length > max) return { ok: false, error: key };
	return { ok: true, value: s };
}

type Phase =
	| { kind: 'start' }
	| { kind: 'round' }
	| { kind: 'cmp'; rel: 'equal' | 'greater' | 'less' }
	| { kind: 'end' }
	| { kind: 'emit' }
	| { kind: 'done' };

/** One run of Duval's loop; `doubled` runs it on s + s and stops the outer loop at n (min_rotation). */
function* duvalRun(s: string, lang: Lang, doubled: boolean): Generator<StrStep> {
	const t = lyndonLabels[lang];
	const n = s.length;
	const L = doubled ? 2 * n : n;
	const text = doubled ? s + s : s;
	const ln = doubled ? LINES.rotation : LINES.factor;
	const at = (x: number) => s[x % n];
	const cuts: number[] = [0];
	let comparisons = 0;
	let i = 0;
	let j = 1;
	let k = 0;
	let ans = 0;
	let inRound = false;

	const legend = [
		{ mark: 'done' as Mark, label: t.lDone },
		{ mark: 'range' as Mark, label: t.lBlock },
		{ mark: 'candidate' as Mark, label: t.lK },
		{ mark: 'active' as Mark, label: t.lJ },
		{ mark: 'bad' as Mark, label: t.lLess },
		...(doubled ? [{ mark: 'visited' as Mark, label: t.lAns }] : []),
	];

	const frame = (ph: Phase): StrFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let q = 0; q < cuts[cuts.length - 1]; q += 1) marks[q] = 'done';
		const brackets: StrSpan[] = [];
		for (let q = 1; q < cuts.length; q += 1) {
			const w = text.slice(cuts[q - 1], cuts[q]);
			brackets.push({ from: cuts[q - 1], to: cuts[q] - 1, label: w.length <= 5 ? w : `${w.length}`, mark: 'done' });
		}
		const live = inRound && ph.kind !== 'done';
		let box: StrSpan | null = null;
		const pointers = [];
		if (live) {
			for (let q = i; q < Math.min(j, L); q += 1) marks[q] = 'range';
			if (j > i + 1 || ph.kind === 'round') box = { from: i, to: Math.min(j, L) - 1, mark: 'range' };
			if (ph.kind === 'cmp' || ph.kind === 'round') {
				marks[k] = 'candidate';
				if (j < L) marks[j] = ph.kind === 'cmp' && ph.rel === 'less' ? 'bad' : 'active';
			}
			pointers.push({ at: i, label: 'i', mark: 'range' as Mark });
			if (ph.kind !== 'emit') pointers.push({ at: k, label: 'k', mark: 'candidate' as Mark }, { at: Math.min(j, L), label: 'j', mark: 'active' as Mark });
		}
		if (doubled && ph.kind === 'done') {
			for (let q = ans; q < ans + n; q += 1) marks[q] = 'visited';
			box = { from: ans, to: ans + n - 1, label: t.answer, mark: 'visited' };
		}
		if (doubled) pointers.push({ at: n, label: 'n', mark: 'muted' as Mark });
		if (doubled && (live || ph.kind === 'done')) pointers.push({ at: ans, label: 'ans', mark: 'visited' as Mark });
		const row: StrRow = { title: doubled ? t.ss : t.s, values: [...text], marks, brackets, box, pointers };
		return {
			rows: [row],
			stats: [
				{ label: t.comparisons, value: comparisons },
				{ label: doubled ? t.bound4 : t.bound2, value: doubled ? 4 * n : 2 * n },
			],
			legend,
			result: { cuts: [...cuts], comparisons, ans, i, j, k },
		};
	};

	yield { state: frame({ kind: 'start' }), msg: doubled ? 'startRot' : 'start', args: { n } };
	while (i < n) {
		ans = i;
		j = i + 1;
		k = i;
		inRound = true;
		yield { state: frame({ kind: 'round' }), line: ln.round, msg: doubled ? 'roundRot' : 'round', vars: { i, j, k }, args: { ci: at(i) } };
		while (j < L) {
			comparisons += 1;
			const a = at(k);
			const b = at(j);
			if (b < a) {
				yield { state: frame({ kind: 'cmp', rel: 'less' }), line: ln.cmp, msg: 'less', vars: { i, j, k }, args: { a, b, p: j - k } };
				break;
			}
			if (b > a) {
				yield { state: frame({ kind: 'cmp', rel: 'greater' }), line: ln.greater, msg: 'greater', vars: { i, j, k }, args: { a, b, p: j + 1 - i } };
				k = i;
			} else {
				yield { state: frame({ kind: 'cmp', rel: 'equal' }), line: ln.equal, msg: 'equal', vars: { i, j, k }, args: { a, b, p: j - k } };
				k += 1;
			}
			j += 1;
		}
		if (j >= L) yield { state: frame({ kind: 'end' }), line: ln.cmp, msg: doubled ? 'endRot' : 'end', vars: { i, j, k }, args: { p: j - k } };
		const p = j - k;
		if (doubled) {
			let copies = 0;
			while (i <= k) {
				i += p;
				copies += 1;
				cuts.push(i);
			}
			yield { state: frame({ kind: 'emit' }), line: ln.emit, msg: 'jump', vars: { i, j, k }, args: { p, t: copies, ans } };
		} else
			while (i <= k) {
				const w = s.slice(i, i + p);
				i += p;
				cuts.push(i);
				yield { state: frame({ kind: 'emit' }), line: ln.emit, msg: i <= k ? 'emitMore' : 'emit', vars: { i, j, k }, args: { w, p, rest: j - i } };
			}
		inRound = false;
	}
	if (doubled) yield { state: frame({ kind: 'done' }), line: ln.done, msg: 'doneRot', args: { ans, rot: text.slice(ans, ans + n), c: comparisons, n4: 4 * n } };
	else yield { state: frame({ kind: 'done' }), line: ln.done, msg: 'done', args: { cuts: cuts.join(' '), f: cuts.slice(1).map((c, q) => s.slice(cuts[q], c)).join(' | '), c: comparisons, n2: 2 * n } };
}

const messages: Messages = {
	en: {
		start: 'Duval reads s once from the left. s[0, i) is already cut into Lyndon factors; s[i, j) is the block w…w w′ being read, where w is a Lyndon word of length j − k and w′ a proper prefix of w. n = {n}.',
		startRot: 'Minimal rotation: run the same loop on s + s (j goes up to 2n, letters read mod n), but start new rounds only below n. The start of the last round is the answer. n = {n}.',
		round: 'New round at i = {i}: the block is the single letter {ci}, so w = {ci}, k = i, j = i + 1.',
		roundRot: 'New round at i = {i} (below n), so ans = {i}: the block is the single letter {ci}.',
		equal: 's[j] = {b} equals s[k] = {a}: the block keeps its period {p}; k and j both move on.',
		greater: 's[j] = {b} is larger than s[k] = {a}: the whole block s[i, j] is now ONE Lyndon word of length {p}; k jumps back to i.',
		less: 's[j] = {b} is smaller than s[k] = {a}: no factor can grow past here. The copies of w (length {p}) in the block are final.',
		end: 'j reached the end of s: the copies of w (length {p}) in the block are final.',
		endRot: 'j reached 2n: the copies of w (length {p}) are final.',
		emit: 'Emit the factor {w} (cut at i = {i}). The rest of the block ({rest} letters, the prefix w′) is read again in a new round.',
		emitMore: 'Emit the factor {w} (cut at i = {i}); another copy of w follows.',
		jump: 'i jumps over {t} copies of w (length {p}) to i = {i}. The last round that started below n started at ans = {ans}.',
		done: 'Done: cuts {cuts}, factors {f}. {c} comparisons, below 2n = {n2}.',
		doneRot: 'i ≥ n: the smallest rotation starts at ans = {ans}: {rot}. {c} comparisons, below 4n = {n4}.',
	},
	vi: {
		start: 'Duval đọc s một lượt từ trái sang. s[0, i) đã được cắt thành các nhân tử Lyndon; s[i, j) là khối w…w w′ đang đọc, trong đó w là từ Lyndon dài j − k và w′ là tiền tố thực sự của w. n = {n}.',
		startRot: 'Phép quay nhỏ nhất: chạy cùng vòng lặp trên s + s (j đi tới 2n, chữ được đọc theo mod n), nhưng chỉ mở vòng mới khi i dưới n. Điểm bắt đầu của vòng cuối cùng là đáp án. n = {n}.',
		round: 'Vòng mới tại i = {i}: khối chỉ là chữ {ci}, nên w = {ci}, k = i, j = i + 1.',
		roundRot: 'Vòng mới tại i = {i} (dưới n), nên ans = {i}: khối chỉ là chữ {ci}.',
		equal: 's[j] = {b} bằng s[k] = {a}: khối giữ chu kỳ {p}; k và j cùng tiến.',
		greater: 's[j] = {b} lớn hơn s[k] = {a}: cả khối s[i, j] giờ là MỘT từ Lyndon dài {p}; k quay về i.',
		less: 's[j] = {b} nhỏ hơn s[k] = {a}: không nhân tử nào kéo dài qua đây được. Các bản sao của w (dài {p}) trong khối là cố định.',
		end: 'j chạm cuối s: các bản sao của w (dài {p}) trong khối là cố định.',
		endRot: 'j chạm 2n: các bản sao của w (dài {p}) là cố định.',
		emit: 'Xuất nhân tử {w} (cắt tại i = {i}). Phần còn lại của khối ({rest} chữ, tiền tố w′) được đọc lại trong vòng mới.',
		emitMore: 'Xuất nhân tử {w} (cắt tại i = {i}); còn một bản sao w nữa theo sau.',
		jump: 'i nhảy qua {t} bản sao của w (dài {p}) tới i = {i}. Vòng cuối cùng bắt đầu dưới n bắt đầu tại ans = {ans}.',
		done: 'Xong: các điểm cắt {cuts}, các nhân tử {f}. {c} phép so sánh, ít hơn 2n = {n2}.',
		doneRot: 'i ≥ n: phép quay nhỏ nhất bắt đầu tại ans = {ans}: {rot}. {c} phép so sánh, ít hơn 4n = {n4}.',
	},
};

/** The worked example: every case of the loop (larger, equal, smaller with two copies, the tail read again, the end). */
export const DUVAL_EXAMPLE = 'abcabcabab';
/** The minimal-rotation example: the CSES sample. */
export const ROTATION_EXAMPLE = 'acab';

export const duvalDemo: EngineDemo<string, StrFrame> = {
	id: 'duval',
	code: DUVAL_CODE,
	messages,
	errors: lyndonErrors,
	fields: [{ key: 's', label: { en: 'String s', vi: 'Xâu s' }, hint: { en: 'a–z, up to 14', vi: 'a–z, tối đa 14' } }],
	example: DUVAL_EXAMPLE,
	random: (rnd) => randomPeriodic(rnd, 4, 12),
	format: (s) => ({ s }),
	parse: (raw) => parseLetters(raw.s, 14, 'length'),
	run: (s, lang) => duvalRun(s, lang, false),
};

export const rotationDemo: EngineDemo<string, StrFrame> = {
	id: 'min-rotation',
	code: ROTATION_CODE,
	messages,
	errors: lyndonErrors,
	fields: [{ key: 's', label: { en: 'String s', vi: 'Xâu s' }, hint: { en: 'a–z, up to 8', vi: 'a–z, tối đa 8' } }],
	example: ROTATION_EXAMPLE,
	random: (rnd) => randomPeriodic(rnd, 2, randInt(rnd, 4, 8)),
	format: (s) => ({ s }),
	parse: (raw) => parseLetters(raw.s, 8, 'lengthRot'),
	run: (s, lang) => duvalRun(s, lang, true),
};
