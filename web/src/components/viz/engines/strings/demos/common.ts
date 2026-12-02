/**
 * Shared pieces of the strings demos: code panels cut from templates/strings/, input parsing, random words.
 */
import kmpTemplate from '../../../../../../../templates/strings/kmp.cpp?raw';
import zTemplate from '../../../../../../../templates/strings/z-function.cpp?raw';
import hashTemplate from '../../../../../../../templates/strings/rolling-hash.cpp?raw';
import trieTemplate from '../../../../../../../templates/strings/trie-basic.cpp?raw';
import { extractBlock, randInt, type ParseResult } from '../../../kit/stepper/demo';
import type { Lang } from '../../../kit/types';
import { strLabels } from '../labels';
import type { Mark } from '../types';

export { hashTemplate, kmpTemplate, trieTemplate, zTemplate };

export const prefixCode = (src = kmpTemplate) => extractBlock(src, 'vector<int> prefix_function');
export const kmpCode = (src = kmpTemplate) => extractBlock(src, 'vector<int> find_matches');
export const zCode = (src = zTemplate) => extractBlock(src, 'vector<int> z_function');
/** The naive loop is not a template: written in the Z template's style, marked in a comment. */
export const naiveZCode = (src = zTemplate) => `// naive (not in templates/): restart at 0 for every i
for (int i = 1; i < n; ++i) {
    while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
}

// templates/strings/z-function.cpp
${zCode(src)}`;
/** The RollingHash struct; the picture reduces mod M (2^64 = the template's unsigned overflow). */
export const hashCode = (src = hashTemplate) => `// unsigned long long arithmetic = mod 2^64; the picture
// uses the base B and modulus M from the input fields
${extractBlock(src, 'struct RollingHash')}`;
export const trieCode = (src = trieTemplate) => `${extractBlock(src, 'void insert(const string &s)')}\n\n${extractBlock(src, 'bool contains(const string &s) const')}`;

/* ------------------------------------------------------------------ input */

export const MAX_S = 16;
export const MAX_TEXT = 20;
export const MAX_PATTERN = 8;

/** Lowercase word with a length range; error keys `chars` or the given length key. */
export function parseWord(raw: string | undefined, min: number, max: number, lengthKey = 'length'): ParseResult<string> {
	const s = (raw ?? '').trim();
	if (s.length && !/^[a-z]+$/.test(s)) return { ok: false, error: 'chars' };
	if (s.length < min || s.length > max) return { ok: false, error: lengthKey };
	return { ok: true, value: s };
}

/** Random word over a small alphabet (repetitive words make borders and Z-boxes interesting). */
export function randomWord(rnd: () => number, len: number, alphabet = 'ab'): string {
	let s = '';
	for (let i = 0; i < len; i += 1) s += alphabet[Math.floor(rnd() * alphabet.length)];
	return s;
}

/** A random word that is often periodic: a short block repeated, with a random tweak or not. */
export function randomPeriodic(rnd: () => number, lo: number, hi: number): string {
	const n = randInt(rnd, lo, hi);
	const kind = randInt(rnd, 0, 3);
	if (kind === 0) return randomWord(rnd, n, 'ab');
	if (kind === 1) return randomWord(rnd, n, 'abc');
	const block = randomWord(rnd, randInt(rnd, 1, 3), kind === 2 ? 'ab' : 'abc');
	let s = block.repeat(Math.ceil(n / block.length)).slice(0, n);
	if (rnd() < 0.5) {
		const p = randInt(rnd, 0, n - 1);
		s = s.slice(0, p) + (s[p] === 'a' ? 'b' : 'a') + s.slice(p + 1);
	}
	return s;
}

export const field = (en: string, vi: string, hintEn?: string, hintVi?: string, narrow = false) => ({
	label: { en, vi },
	hint: hintEn && hintVi ? { en: hintEn, vi: hintVi } : undefined,
	size: narrow ? ('narrow' as const) : ('grow' as const),
});

/** Legend rows from the engine's label table. */
export const legendOf = (lang: Lang, rows: [Mark, keyof (typeof strLabels)['en']][]) => rows.map(([mark, k]) => ({ mark, label: strLabels[lang][k] }));

/** The characters of a word as cell values. */
export const chars = (s: string) => [...s];
