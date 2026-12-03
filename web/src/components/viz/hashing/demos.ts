/**
 * The String Hashing page's visualizers on the strings engine:
 * - bordersDemo (page-specific): builds pref / power with StringHash of templates/strings/string-hash-61.cpp
 *   and runs the Finding Borders loop of solutions/strings/hashing/findingborders.cpp, comparing
 *   get(0, len) with get(n - len, n) and checking each equal pair letter by letter, so a collision shows.
 * - hashPageDemo: the engine's window demo (every substring of length k, collisions counted).
 * Arithmetic is BigInt, so any modulus up to 2^61 - 1 is exact. Convention: 0-based, half-open s[l, r).
 */
import hashTemplate from '../../../../../templates/strings/string-hash-61.cpp?raw';
import solution from '../../../../../solutions/strings/hashing/findingborders.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';
import { hashDemo, type HashInput } from '../engines/strings/demos/hash';
import { chars, parseWord, randomPeriodic } from '../engines/strings/demos/common';
import { charValue, getHash, markRange, prefixHashes, showHash, type Mark, type StrFrame, type StrStep } from '../engines/strings/types';
import { MOD61 } from './model';

/** Worked example: the CSES sample of Finding Borders (borders 2 and 5), B = 31, M = 10007 so every
 *  value fits in a cell; the template itself draws B at random and uses M = 2^61 - 1. */
export const BORDERS_EXAMPLE: BordersInput = { s: 'abcababcab', base: 31, mod: '10007' };
/** Window demo example: a modulus of 61 makes a collision appear among 8 windows of length 3. */
export const WINDOWS_EXAMPLE: HashInput = { s: 'bbaabbabca', k: 3, base: 31, mod: '61' };

export interface BordersInput {
	s: string;
	base: number;
	/** Decimal digits, or "2^61-1" (the template's modulus). */
	mod: string;
}

export const BORDERS_CODE = `// templates/strings/string-hash-61.cpp (the picture uses B and M from
// the fields; the template draws B at random and uses M = 2^61 - 1)
${extractBlock(hashTemplate, 'explicit StringHash(const string &str)', 'int lcp(int a, int b)')}

// solutions/strings/hashing/findingborders.cpp
${extractBlock(solution, 'for (int len = 1; len < n; ++len)', "cout << '\\n';")}`;

const line = lineFinder(BORDERS_CODE);
export const BORDERS_LINES = {
	ctor: line('explicit StringHash(const string &str)'),
	pref: line('pref[i + 1] = mul(pref[i], BASE)'),
	get: line('uint64_t sub = mul(pref[l], power[r - l]);'),
	cmp: line('if (h.get(0, len) == h.get(n - len, n))'),
};

const MAX_LEN = 14;
export const modValue = (mod: string): bigint => (mod.trim() === '2^61-1' ? MOD61 : BigInt(mod.trim()));

const T = {
	en: {
		s: 'string s (value = code + 1 below)',
		pref: 'pref[i] = hash of s[0, i)',
		power: 'power[i] = B^i',
		prefix: 'prefix',
		suffix: 'suffix',
		len: 'len',
		h1: 'get(0, len)',
		h2: 'get(n − len, n)',
		borders: 'borders',
		found: 'borders found',
		lActive: 'compared now',
		lRead: 'value read',
		lBorder: 'equal: border',
		lBad: 'different (or a collision)',
	},
	vi: {
		s: 'xâu s (giá trị = mã + 1 bên dưới)',
		pref: 'pref[i] = mã băm của s[0, i)',
		power: 'power[i] = B^i',
		prefix: 'tiền tố',
		suffix: 'hậu tố',
		len: 'len',
		h1: 'get(0, len)',
		h2: 'get(n − len, n)',
		borders: 'số biên',
		found: 'các biên tìm được',
		lActive: 'đang so',
		lRead: 'giá trị được đọc',
		lBorder: 'bằng nhau: biên',
		lBad: 'khác nhau (hoặc va chạm)',
	},
} as const;

export function* bordersRun(x: BordersInput, lang: Lang): Generator<StrStep> {
	const t = T[lang];
	const { s } = x;
	const n = s.length;
	const p = { base: BigInt(x.base), mod: modValue(x.mod) };
	const M = x.mod.trim();
	const full = prefixHashes(s, p);
	const cs = chars(s);
	const codes = cs.map((c) => String(charValue(c)));
	const pref: (string | null)[] = new Array(n + 1).fill(null);
	const power: (string | null)[] = new Array(n + 1).fill(null);
	pref[0] = showHash(full.pref[0]);
	power[0] = showHash(full.power[0]);
	const found: number[] = [];
	let collisions = 0;
	const legend = [
		{ mark: 'active' as Mark, label: t.lActive },
		{ mark: 'candidate' as Mark, label: t.lRead },
		{ mark: 'done' as Mark, label: t.lBorder },
		{ mark: 'bad' as Mark, label: t.lBad },
	];
	interface View {
		sMarks?: Record<number, Mark | undefined>;
		brackets?: { from: number; to: number; label?: string; mark?: Mark }[];
		prefMarks?: Record<number, Mark | undefined>;
		powerMarks?: Record<number, Mark | undefined>;
		pointers?: { at: number; label: string; mark?: Mark }[];
		len?: number;
		h1?: bigint;
		h2?: bigint;
	}
	const frame = (v: View): StrFrame => ({
		rows: [
			{ title: t.s, values: cs, subs: codes, marks: v.sMarks, brackets: v.brackets, pointers: v.pointers },
			{ title: t.pref, values: [...pref], marks: v.prefMarks },
			{ title: t.power, values: [...power], marks: v.powerMarks },
		],
		panels: [{ kind: 'chips', title: t.found, items: found.map((b) => ({ text: String(b), mark: 'done' as Mark })) }],
		stats: [
			{ label: 'B', value: x.base },
			{ label: 'M', value: M },
			...(v.len !== undefined ? [{ label: t.len, value: v.len }] : []),
			...(v.h1 !== undefined ? [{ label: t.h1, value: v.h1.toString() }] : []),
			...(v.h2 !== undefined ? [{ label: t.h2, value: v.h2.toString() }] : []),
			{ label: t.borders, value: found.length, mark: found.length ? ('done' as Mark) : undefined },
		],
		legend,
		result: { borders: [...found], collisions, pref: full.pref.map(String), power: full.power.map(String) },
	});

	yield { state: frame({}), line: BORDERS_LINES.ctor, msg: 'start', args: { n, b: x.base, m: M } };
	for (let i = 0; i < n; i += 1) {
		pref[i + 1] = showHash(full.pref[i + 1]);
		power[i + 1] = showHash(full.power[i + 1]);
		yield {
			state: frame({ sMarks: { [i]: 'active' }, prefMarks: { [i]: 'candidate', [i + 1]: 'active' }, powerMarks: { [i + 1]: 'active' }, pointers: [{ at: i, label: 'i', mark: 'active' }] }),
			line: BORDERS_LINES.pref,
			msg: 'pref',
			vars: { i },
			args: { c: s[i], code: codes[i], i1: i + 1, prev: full.pref[i].toString(), v: full.pref[i + 1].toString() },
		};
	}
	for (let len = 1; len < n; len += 1) {
		const h1 = getHash(full, 0, len, p);
		const h2 = getHash(full, n - len, n, p);
		const a = s.slice(0, len);
		const b = s.slice(n - len);
		const same = h1 === h2;
		const real = a === b;
		if (same && real) found.push(len);
		if (same && !real) collisions += 1;
		const mk: Mark = same && real ? 'done' : 'bad';
		const sMarks: Record<number, Mark | undefined> = {};
		markRange(0, len - 1, mk, sMarks);
		markRange(n - len, n - 1, mk, sMarks);
		yield {
			state: frame({
				sMarks,
				brackets: [
					{ from: 0, to: len - 1, label: t.prefix, mark: mk },
					{ from: n - len, to: n - 1, label: t.suffix, mark: mk },
				],
				prefMarks: { 0: 'candidate', [len]: 'candidate', [n - len]: 'candidate', [n]: 'candidate' },
				powerMarks: { [len]: 'candidate' },
				len,
				h1,
				h2,
			}),
			line: BORDERS_LINES.cmp,
			msg: same ? (real ? 'border' : 'collision') : 'differ',
			vars: { len },
			args: { a, b, h1: h1.toString(), h2: h2.toString(), nl: n - len, n },
		};
	}
	yield { state: frame({}), msg: 'done', args: { list: found.length ? found.join(' ') : '—', c: collisions, m: M } };
}

export const bordersMessages: Messages = {
	en: {
		start: 'Build pref and power for a string of length {n} with base B = {b} and modulus M = {m}, then test every border length len = 1 … n − 1.',
		pref: 'pref[{i1}] = pref[{i}]·B + ({c} + 1) = {prev}·B + {code} = {v} (mod M): the hash of s[0, {i1}). power[{i1}] = B^{i1}.',
		differ: 'len = {len}: prefix "{a}" has hash {h1}, suffix s[{nl}, {n}) = "{b}" has hash {h2}. Different hashes prove different strings: not a border.',
		border: 'len = {len}: "{a}" and "{b}" both hash to {h1}. Equal hashes, and the letters agree too: {len} is a border.',
		collision: 'len = {len}: "{a}" and "{b}" both hash to {h1}, but the strings differ: a collision. Trusting the hash would print {len} wrongly.',
		done: 'Done: borders {list}; {c} collision(s) with M = {m}. With M = 2^61 − 1 and a random base, each comparison is wrong with probability at most (len − 1)/M.',
	},
	vi: {
		start: 'Xây pref và power cho một xâu độ dài {n} với cơ số B = {b} và mô-đun M = {m}, rồi thử mọi độ dài biên len = 1 … n − 1.',
		pref: 'pref[{i1}] = pref[{i}]·B + ({c} + 1) = {prev}·B + {code} = {v} (mod M): mã băm của s[0, {i1}). power[{i1}] = B^{i1}.',
		differ: 'len = {len}: tiền tố "{a}" có mã băm {h1}, hậu tố s[{nl}, {n}) = "{b}" có mã băm {h2}. Mã băm khác nhau chứng tỏ hai xâu khác nhau: không phải biên.',
		border: 'len = {len}: "{a}" và "{b}" cùng mã băm {h1}. Mã băm bằng nhau, và các chữ cũng khớp: {len} là một biên.',
		collision: 'len = {len}: "{a}" và "{b}" cùng mã băm {h1}, nhưng hai xâu khác nhau: một va chạm. Nếu tin mã băm thì sẽ in nhầm {len}.',
		done: 'Xong: các biên {list}; {c} va chạm với M = {m}. Với M = 2^61 − 1 và cơ số ngẫu nhiên, mỗi phép so sai với xác suất tối đa (len − 1)/M.',
	},
};

const bordersErrors: Messages = {
	en: {
		length: `Use 2 to ${MAX_LEN} lowercase letters.`,
		chars: 'Use lowercase letters a–z only.',
		mod: 'The modulus M must be a whole number between 2 and 10^18, or 2^61-1 (the template).',
		base: 'The base B must be a whole number with 2 ≤ B < M (and at most 10^9).',
	},
	vi: {
		length: `Bạn dùng từ 2 đến ${MAX_LEN} chữ cái thường.`,
		chars: 'Bạn chỉ dùng chữ cái thường a–z.',
		mod: 'Mô-đun M phải là số nguyên từ 2 đến 10^18, hoặc 2^61-1 (như template).',
		base: 'Cơ số B phải là số nguyên với 2 ≤ B < M (và không quá 10^9).',
	},
};

function whole(raw: string | undefined): bigint | null {
	const v = (raw ?? '').trim();
	return /^\d{1,19}$/.test(v) ? BigInt(v) : null;
}

export function parseBorders(raw: Record<string, string>): ParseResult<BordersInput> {
	const s = parseWord(raw.s, 2, MAX_LEN, 'length');
	if (!s.ok) return s;
	const modText = (raw.mod ?? '').trim().replace(/\s+/g, '');
	const mod = modText === '2^61-1' ? MOD61 : whole(modText);
	if (mod === null || mod < 2n || (mod > 10n ** 18n && mod !== MOD61)) return { ok: false, error: 'mod' };
	const base = whole(raw.base);
	if (base === null || base < 2n || base >= mod || base > 1_000_000_000n) return { ok: false, error: 'base' };
	return { ok: true, value: { s: s.value, base: Number(base), mod: modText === '2^61-1' ? '2^61-1' : mod.toString() } };
}

const field = (en: string, vi: string, hintEn?: string, hintVi?: string, narrow = false) => ({
	label: { en, vi },
	...(hintEn ? { hint: { en: hintEn, vi: hintVi ?? hintEn } } : {}),
	...(narrow ? { size: 'narrow' as const } : {}),
});

export const bordersDemo: EngineDemo<BordersInput, StrFrame> = {
	id: 'hash-borders',
	code: BORDERS_CODE,
	messages: bordersMessages,
	errors: bordersErrors,
	fields: [
		{ key: 's', ...field('String s', 'Xâu s', `2–${MAX_LEN} letters`, `2–${MAX_LEN} chữ cái`) },
		{ key: 'base', ...field('Base B', 'Cơ số B', undefined, undefined, true) },
		{ key: 'mod', ...field('Modulus M', 'Mô-đun M', 'or 2^61-1', 'hoặc 2^61-1', true) },
	],
	example: BORDERS_EXAMPLE,
	random: (rnd) => ({ s: randomPeriodic(rnd, 4, MAX_LEN), base: [10, 31, 37][randInt(rnd, 0, 2)], mod: ['61', '101', '10007', '2^61-1'][randInt(rnd, 0, 3)] }),
	format: (x) => ({ s: x.s, base: String(x.base), mod: x.mod }),
	parse: parseBorders,
	run: bordersRun,
};

export const hashPageDemo: EngineDemo<HashInput, StrFrame> = { ...hashDemo, id: 'hash-windows', example: WINDOWS_EXAMPLE };
