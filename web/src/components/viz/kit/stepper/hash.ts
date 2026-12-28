/**
 * Share-link format used by every step player: `#<key>=<input>~<step>`.
 *
 * `input` is either one string (URI-encoded) or several parts (each URI-encoded, joined by `~`, so a
 * field-based editor stores `#<id>=<field1>~<field2>~<step>`). A literal `~` inside a part is written
 * as `%7E`, so splitting on `~` is always safe. The step is the text after the last `~`.
 */

const enc = (s: string) => encodeURIComponent(s).replace(/~/g, '%7E');
const dec = (s: string): string | null => {
	try {
		return decodeURIComponent(s);
	} catch {
		return null;
	}
};

export function encodeHash(key: string, input: string | string[], step: number): string {
	const body = typeof input === 'string' ? enc(input) : input.map(enc).join('~');
	return `#${key}=${body}~${step}`;
}

export interface DecodedHash {
	/** The whole input decoded as one string ('' when it is not valid URI encoding). */
	input: string;
	/** The input split on `~` and decoded part by part (null when a part is not valid URI encoding). */
	parts: string[] | null;
	/** Step index, ≥ 0. */
	step: number;
}

/** Parses a link written by `encodeHash`; null when the hash belongs to another visualizer. */
export function decodeHash(hash: string, key: string): DecodedHash | null {
	const prefix = `#${key}=`;
	if (!hash.startsWith(prefix)) return null;
	const body = hash.slice(prefix.length);
	const cut = body.lastIndexOf('~');
	const rawInput = cut < 0 ? '' : body.slice(0, cut);
	const rawStep = cut < 0 ? body : body.slice(cut + 1);
	const parts = rawInput.split('~').map(dec);
	const step = Math.trunc(Number(rawStep));
	return {
		input: dec(rawInput) ?? '',
		parts: parts.some((p) => p === null) ? null : (parts as string[]),
		step: Number.isFinite(step) && step >= 0 ? Math.min(step, 100_000) : 0,
	};
}

/** The text of a link's body, decoded; '' when it is not valid URI encoding (a stray `%`), so a caller never throws. */
export const decodeText = (body: string): string => dec(body) ?? '';

/** The address of this page with a share hash; keeps the query (`?present=1`). */
export const shareUrl = (hash: string): string => `${location.origin}${location.pathname}${location.search}${hash}`;
