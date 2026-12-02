import type { ParseResult } from '../../../kit/stepper/demo';

/** Lowercase string of 1..12 letters; error keys `length`, `chars` (see apErrors). */
export function parseWord(raw: string, maxLen = 12): ParseResult<string> {
	const s = raw.trim();
	if (s.length === 0 || s.length > maxLen) return { ok: false, error: 'length' };
	if (!/^[a-z]+$/.test(s)) return { ok: false, error: 'chars' };
	return { ok: true, value: s };
}

/** Random word over a small alphabet (repetitive words make borders/Z-boxes interesting). */
export function randomWord(rnd: () => number, len: number, alphabet = 'ab'): string {
	let s = '';
	for (let i = 0; i < len; i++) s += alphabet[Math.floor(rnd() * alphabet.length)];
	return s;
}
