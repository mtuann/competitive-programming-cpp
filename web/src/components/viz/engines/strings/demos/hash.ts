/**
 * Demo: rolling hash of every substring of length k (RollingHash of templates/strings/rolling-hash.cpp),
 * with a direct comparison whenever two hashes are equal, so a collision is caught and counted.
 * All arithmetic is BigInt: any modulus up to 2^64 (the template's unsigned overflow) is exact.
 */
import { lineFinder, randInt, type EngineDemo, type ParseResult } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { strErrors, strLabels } from '../labels';
import { U64, charValue, getHash, markRange, prefixHashes, showHash, type Chip, type HashParams, type Mark, type StrFrame, type StrSpan, type StrStep } from '../types';
import { chars, field, hashCode, legendOf, parseWord, randomWord } from './common';

export interface HashInput {
	s: string;
	k: number;
	base: number;
	/** Decimal digits, or "2^64" for the template's unsigned long long. */
	mod: string;
}

export const HASH_CODE = hashCode();
const line = lineFinder(HASH_CODE);
export const HASH_LINES = {
	ctor: line('explicit RollingHash(const string &s)'),
	pref: line('pref[i + 1] = pref[i] * BASE'),
	power: line('power[i + 1] = power[i] * BASE;'),
	get: line('return pref[r] - pref[l] * power[r - l];'),
};

export const MAX_HASH_S = 14;
const MAX_MOD = 10n ** 18n;

export const modOf = (mod: string): bigint => (mod.trim() === '2^64' ? U64 : BigInt(mod.trim()));
export const paramsOf = (x: HashInput): HashParams => ({ base: BigInt(x.base), mod: modOf(x.mod) });

export function* hashRun(x: HashInput, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const { s, k } = x;
	const p = paramsOf(x);
	const n = s.length;
	const cs = chars(s);
	const codes = cs.map((c) => String(charValue(c)));
	const full = prefixHashes(s, p);
	const pref: (string | null)[] = new Array(n + 1).fill(null);
	const power: (string | null)[] = new Array(n + 1).fill(null);
	pref[0] = showHash(full.pref[0]);
	power[0] = showHash(full.power[0]);
	const windows = n - k + 1;
	const h: (string | null)[] = new Array(windows).fill(null);
	const hv: bigint[] = [];
	const hMarks: Record<number, Mark | undefined> = {};
	const byHash = new Map<bigint, number[]>();
	let equal = 0;
	let repeats = 0;
	let collisions = 0;
	const legend = legendOf(lang, [
		['active', 'lWindow'],
		['candidate', 'lRead'],
		['done', 'lRepeat'],
		['bad', 'lCollision'],
	]);
	const M = x.mod.trim() === '2^64' ? '2^64' : x.mod.trim();

	interface View {
		sMarks?: Record<number, Mark | undefined>;
		box?: StrSpan | null;
		brackets?: StrSpan[];
		prefMarks?: Record<number, Mark | undefined>;
		powerMarks?: Record<number, Mark | undefined>;
		cur?: number;
		pointers?: { at: number; label: string; mark?: Mark }[];
	}
	const frame = (v: View): StrFrame => {
		const groups: Chip[] = [...byHash.entries()].map(([hash, ls]) => ({ text: showHash(hash), sub: `l = ${ls.join(', ')}`, mark: ls.length > 1 ? 'candidate' : undefined }));
		return {
			rows: [
				{ title: t.s, values: cs, subs: codes, marks: v.sMarks, box: v.box, brackets: v.brackets, pointers: v.pointers },
				{ title: t.pref, values: [...pref], marks: v.prefMarks },
				{ title: t.power, values: [...power], marks: v.powerMarks },
				{ title: `${t.hashRow}, k = ${k}`, values: [...h], marks: { ...hMarks, ...(v.cur !== undefined ? { [v.cur]: hMarks[v.cur] ?? 'active' } : {}) } },
			],
			panels: [{ kind: 'chips', title: t.seen, items: groups }],
			stats: [
				{ label: 'B', value: x.base },
				{ label: 'M', value: M },
				{ label: t.windows, value: hv.length },
				{ label: t.equalHash, value: equal },
				{ label: t.realMatch, value: repeats, mark: repeats ? 'done' : undefined },
				{ label: t.collisions, value: collisions, mark: collisions ? 'bad' : undefined },
			],
			legend,
			result: { hashes: hv.map(String), equal, repeats, collisions },
		};
	};

	yield { state: frame({}), line: HASH_LINES.ctor, msg: 'start', args: { n, k, b: x.base, m: M } };
	for (let i = 0; i < n; i += 1) {
		pref[i + 1] = showHash(full.pref[i + 1]);
		power[i + 1] = showHash(full.power[i + 1]);
		yield {
			state: frame({ sMarks: { [i]: 'active' }, prefMarks: { [i]: 'candidate', [i + 1]: 'active' }, powerMarks: { [i + 1]: 'active' }, pointers: [{ at: i, label: 'i', mark: 'active' }] }),
			line: HASH_LINES.pref,
			msg: 'pref',
			vars: { i },
			args: { c: s[i], code: codes[i], i1: i + 1, prev: full.pref[i].toString(), v: full.pref[i + 1].toString() },
		};
	}
	for (let l = 0; l < windows; l += 1) {
		const r = l + k;
		const v = getHash(full, l, r, p);
		hv.push(v);
		h[l] = showHash(v);
		const box: StrSpan = { from: l, to: r - 1, label: `[${l}, ${r})`, mark: 'active' };
		const reads = { prefMarks: { [l]: 'candidate', [r]: 'candidate' } as Record<number, Mark>, powerMarks: { [k]: 'candidate' } as Record<number, Mark> };
		const same = byHash.get(v) ?? [];
		yield {
			state: frame({ box, ...reads, cur: l, pointers: [{ at: l, label: 'l', mark: 'active' }, { at: r, label: 'r', mark: 'active' }] }),
			line: HASH_LINES.get,
			msg: same.length ? 'getSeen' : 'getNew',
			vars: { l, r },
			args: { sub: s.slice(l, r), a: full.pref[r].toString(), b: full.pref[l].toString(), pw: full.power[k].toString(), k, v: v.toString(), ls: same.join(', ') },
		};
		for (const q of same) {
			equal += 1;
			const ok = s.slice(q, q + k) === s.slice(l, r);
			if (ok) repeats += 1;
			else collisions += 1;
			const mk: Mark = ok ? 'done' : 'bad';
			hMarks[l] = mk;
			hMarks[q] = hMarks[q] === 'bad' ? 'bad' : mk;
			const sMarks: Record<number, Mark | undefined> = {};
			markRange(q, q + k - 1, mk, sMarks);
			markRange(l, r - 1, mk, sMarks);
			yield {
				state: frame({ sMarks, brackets: [{ from: q, to: q + k - 1, label: `l=${q}`, mark: mk }, { from: l, to: r - 1, label: `l=${l}`, mark: mk }], cur: l }),
				line: HASH_LINES.get,
				msg: ok ? 'repeat' : 'collision',
				vars: { l, r },
				args: { q, a: s.slice(q, q + k), b: s.slice(l, r), v: v.toString() },
			};
		}
		byHash.set(v, [...same, l]);
	}
	yield { state: frame({}), msg: 'done', args: { w: windows, e: equal, rp: repeats, c: collisions, m: M } };
}

export const hashMessages: Messages = {
	en: {
		start: 'Hash every substring of length k = {k} of a string of length {n}, with base B = {b} and modulus M = {m}. A character counts as its code + 1 (the small number in each cell), like the template.',
		pref: 'pref[{i1}] = pref[{i}]·B + ({c} + 1) = {prev}·B + {code} = {v} (mod M): the hash of the first {i1} characters. power[{i1}] = B^{i1}.',
		getNew: 'Window [{l}, {r}) = "{sub}": get = pref[{r}] − pref[{l}]·power[{k}] = {a} − {b}·{pw} = {v} (mod M). A new hash value.',
		getSeen: 'Window [{l}, {r}) = "{sub}": get = {a} − {b}·{pw} = {v} (mod M), the same value as the window(s) at l = {ls}. Equal hashes only suggest equal strings: check directly.',
		repeat: 'Compare "{a}" (l = {q}) with "{b}" (l = {l}) character by character: equal. A real repeat.',
		collision: 'Compare "{a}" (l = {q}) with "{b}" (l = {l}): different strings with the same hash {v}. A collision: trusting the hash alone would be wrong here.',
		done: 'Done: {w} windows, {e} equal-hash pair(s), {rp} real repeat(s), {c} collision(s) with M = {m}. A large prime modulus with a random base (2^61 - 1) makes collisions unlikely, never impossible; a fixed base mod 2^64 is not enough (the Thue-Morse word breaks it).',
	},
	vi: {
		start: 'Băm mọi xâu con độ dài k = {k} của một xâu độ dài {n}, với cơ số B = {b} và mô-đun M = {m}. Mỗi ký tự được tính bằng mã của nó + 1 (số nhỏ trong mỗi ô), giống template.',
		pref: 'pref[{i1}] = pref[{i}]·B + ({c} + 1) = {prev}·B + {code} = {v} (mod M): mã băm của {i1} ký tự đầu. power[{i1}] = B^{i1}.',
		getNew: 'Cửa sổ [{l}, {r}) = "{sub}": get = pref[{r}] − pref[{l}]·power[{k}] = {a} − {b}·{pw} = {v} (mod M). Một giá trị băm mới.',
		getSeen: 'Cửa sổ [{l}, {r}) = "{sub}": get = {a} − {b}·{pw} = {v} (mod M), trùng với cửa sổ tại l = {ls}. Mã băm bằng nhau chỉ gợi ý hai xâu bằng nhau: phải kiểm tra trực tiếp.',
		repeat: 'So "{a}" (l = {q}) với "{b}" (l = {l}) từng ký tự: bằng nhau. Một lần lặp thật.',
		collision: 'So "{a}" (l = {q}) với "{b}" (l = {l}): hai xâu khác nhau nhưng cùng mã băm {v}. Một va chạm: nếu chỉ tin mã băm thì sẽ sai ở đây.',
		done: 'Xong: {w} cửa sổ, {e} cặp trùng mã băm, {rp} lần lặp thật, {c} va chạm với M = {m}. Một mô-đun nguyên tố lớn với cơ số ngẫu nhiên (2^61 - 1) làm đụng độ khó xảy ra, nhưng không bao giờ là không thể; cơ số cố định mod 2^64 thì không đủ (xâu Thue-Morse phá được nó).',
	},
};

function parseWhole(raw: string | undefined): bigint | null {
	const v = (raw ?? '').trim();
	return /^\d{1,19}$/.test(v) ? BigInt(v) : null;
}

export function parseHash(raw: Record<string, string>): ParseResult<HashInput> {
	const s = parseWord(raw.s, 2, MAX_HASH_S, 'length');
	if (!s.ok) return s;
	const k = parseWhole(raw.k);
	if (k === null || k < 1n || k > BigInt(s.value.length)) return { ok: false, error: 'k' };
	const modText = (raw.mod ?? '').trim();
	const mod = modText === '2^64' ? U64 : parseWhole(modText);
	if (mod === null || mod < 2n || (mod > MAX_MOD && mod !== U64)) return { ok: false, error: 'mod' };
	const base = parseWhole(raw.base);
	if (base === null || base < 2n || base >= mod || base > 1_000_000_000n) return { ok: false, error: 'base' };
	return { ok: true, value: { s: s.value, k: Number(k), base: Number(base), mod: modText === '2^64' ? '2^64' : mod.toString() } };
}

export const hashDemo: EngineDemo<HashInput, StrFrame> = {
	id: 'str-hash',
	code: HASH_CODE,
	messages: hashMessages,
	errors: strErrors,
	fields: [
		{ key: 's', ...field('String s', 'Xâu s', '2–14 letters', '2–14 chữ cái') },
		{ key: 'k', ...field('k', 'k', undefined, undefined, true) },
		{ key: 'base', ...field('Base B', 'Cơ số B', undefined, undefined, true) },
		{ key: 'mod', ...field('Modulus M', 'Mô-đun M', 'or 2^64', 'hoặc 2^64', true) },
	],
	example: { s: 'bbaabbabca', k: 3, base: 31, mod: '61' },
	random: (rnd) => {
		const s = randomWord(rnd, randInt(rnd, 8, 12), 'abc');
		return { s, k: randInt(rnd, 2, 3), base: [10, 31, 37][randInt(rnd, 0, 2)], mod: ['61', '71', '101', '1000003', '2^64'][randInt(rnd, 0, 3)] };
	},
	format: (x) => ({ s: x.s, k: String(x.k), base: String(x.base), mod: x.mod }),
	parse: parseHash,
	run: hashRun,
};
