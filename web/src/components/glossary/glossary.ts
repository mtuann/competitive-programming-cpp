// Parse, sort, group and filter the EN -> VI terminology list (web/src/i18n/glossary.yml).
//
// The file is a flat YAML map of `english term: vietnamese term` lines, with `#` comment lines
// between batches (a ` # note` at the end of a line is dropped too). The repo has no YAML package of its own, and the file uses only this one
// shape, so a line parser is enough (and it can see duplicate keys, which a YAML loader would
// either reject or silently overwrite).

export type Lang = 'en' | 'vi';

export interface GlossaryEntry {
	/** English term, as written in the file. */
	en: string;
	/** Vietnamese term(s) for display; for a term kept in English this is the English form. */
	vi: string;
	/** The file marks the term (or part of it) with `keep`: it stays in English in VI pages. */
	kept: boolean;
	/** When only some of the " / " forms are kept (`hack (keep) / chống hack`): the kept forms. */
	keptPart?: string;
	/** 1-based line of the first occurrence in glossary.yml. */
	line: number;
}

export interface LetterGroup {
	letter: string;
	entries: GlossaryEntry[];
}

const ENTRY = /^([^#\s][^:]*?):\s+(.+?)\s*$/;

function escapeRegExp(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// `(keep)` or its Vietnamese spelling `(giữ nguyên tiếng Anh)` / `(giữ tên tiếng Anh; note)`.
const KEEP_MARKER = /\s*\((?:keep|giữ (?:nguyên|tên) tiếng Anh)(?:;\s*([^)]*))?\)/gi;

function dropMarkers(v: string): string {
	return v
		.replace(KEEP_MARKER, (_m, note: string | undefined) => (note ? ` (${note.trim()})` : ''))
		.replace(/\s{2,}/g, ' ')
		.trim();
}

/**
 * Turn one raw value into a display value.
 * - `keep` alone means "same as the English term";
 * - `(keep)` is dropped, `(keep; note)` becomes `(note)`;
 * - a trailing `(...)` that repeats the English term, or a piece of it, is dropped: the glossary
 *   already shows the English column.
 * When only some of the " / " forms carry the marker, `keptPart` names them.
 */
export function cleanValue(en: string, raw: string): { vi: string; kept: boolean; keptPart?: string } {
	let v = raw.trim();
	if (/^keep$/i.test(v)) return { vi: en, kept: true };
	const parts = v.split(' / ');
	const keptParts = parts.filter((p) => new RegExp(KEEP_MARKER.source, 'i').test(p));
	const kept = keptParts.length > 0;
	v = dropMarkers(v);
	const exact = v.replace(new RegExp(`\\s*\\(${escapeRegExp(en)}\\)$`, 'i'), '').trim();
	if (exact) v = exact;
	const tail = /\s*\(([^()]+)\)$/.exec(v);
	if (tail) {
		const inner = tail[1].trim().toLowerCase();
		const key = en.toLowerCase();
		const stripped = v.slice(0, tail.index).trim();
		if (stripped && inner.length >= 2 && (inner === key || key.includes(inner))) v = stripped;
	}
	const out: { vi: string; kept: boolean; keptPart?: string } = { vi: v, kept };
	// A marker at the very end covers the whole value (`offline / online (keep)`).
	const wholeKept = new RegExp(`(?:${KEEP_MARKER.source})$`, 'i').test(raw.trim());
	if (kept && !wholeKept && keptParts.length < parts.length) out.keptPart = keptParts.map(dropMarkers).join(' / ');
	return out;
}

const VI_LETTERS = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

/** Language of the Vietnamese cell: "en" only for a kept term with no Vietnamese text in it. */
export function viCellLang(e: GlossaryEntry): Lang {
	return e.kept && !VI_LETTERS.test(e.vi) ? 'en' : 'vi';
}

/** Parse glossary.yml text. Duplicate keys are merged: distinct Vietnamese values are joined with " / ". */
export function parseGlossary(text: string): GlossaryEntry[] {
	const byKey = new Map<string, GlossaryEntry>();
	const out: GlossaryEntry[] = [];
	text.split(/\r?\n/).forEach((rawLine, i) => {
		const m = ENTRY.exec(rawLine.replace(/\s+#.*$/, ''));
		if (!m) return;
		const en = m[1].trim();
		const { vi, kept, keptPart } = cleanValue(en, m[2]);
		const key = en.toLowerCase();
		const prev = byKey.get(key);
		if (prev) {
			const parts = prev.vi.split(' / ').map((p) => p.toLowerCase());
			if (!parts.includes(vi.toLowerCase())) prev.vi = `${prev.vi} / ${vi}`;
			prev.kept = prev.kept || kept;
			return;
		}
		const entry: GlossaryEntry = { en, vi, kept, line: i + 1 };
		if (keptPart) entry.keptPart = keptPart;
		byKey.set(key, entry);
		out.push(entry);
	});
	return out;
}

/** Lowercase, strip diacritics (đ -> d) so "cay phan doan" finds "cây phân đoạn". */
export function normalize(s: string): string {
	return s
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/đ/g, 'd')
		.replace(/Đ/g, 'D')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();
}

/** The text a row is searched by: both languages, normalized. */
export function searchText(e: GlossaryEntry): string {
	return normalize(`${e.en} | ${e.vi}`);
}

/** Every word of the query must appear somewhere in the row (either language). */
export function matches(haystack: string, query: string): boolean {
	const words = normalize(query).split(' ').filter(Boolean);
	return words.every((w) => haystack.includes(w));
}

export function primary(e: GlossaryEntry, lang: Lang): string {
	return lang === 'vi' ? e.vi : e.en;
}

export function sortEntries(entries: GlossaryEntry[], lang: Lang): GlossaryEntry[] {
	const coll = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
	return [...entries].sort(
		(a, b) => coll.compare(primary(a, lang), primary(b, lang)) || coll.compare(a.en, b.en),
	);
}

// Vietnamese tone marks (grave, acute, tilde, hook above, dot below). The breve, circumflex and
// horn are not tones: Ă Â Ê Ô Ơ Ư are letters of their own in the Vietnamese alphabet.
const VI_TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
const VI_ALPHABET = /^[A-ZĂÂĐÊÔƠƯ]$/;

/**
 * Jump letter of a term: its first letter without accents; "#" for digits and symbols.
 * Vietnamese drops only the tones, so Đ, Ă, Â, Ê, Ô, Ơ and Ư get their own groups.
 */
export function letterOf(term: string, lang: Lang): string {
	const first = [...term.trim()][0] ?? '';
	if (lang === 'vi') {
		const base = first.normalize('NFD').replace(VI_TONES, '').normalize('NFC').toUpperCase();
		if (VI_ALPHABET.test(base)) return base;
	}
	const base = normalize(first).toUpperCase();
	return /^[A-Z]$/.test(base) ? base : '#';
}

/** Sort, then cut into letter groups ("#" first, then letters in order). */
export function groupByLetter(entries: GlossaryEntry[], lang: Lang): LetterGroup[] {
	const groups = new Map<string, GlossaryEntry[]>();
	for (const e of sortEntries(entries, lang)) {
		const l = letterOf(primary(e, lang), lang);
		if (!groups.has(l)) groups.set(l, []);
		groups.get(l)!.push(e);
	}
	const coll = new Intl.Collator(lang);
	const letters = [...groups.keys()].sort((a, b) =>
		a === '#' ? -1 : b === '#' ? 1 : coll.compare(a, b),
	);
	return letters.map((letter) => ({ letter, entries: groups.get(letter)! }));
}

// Telex spellings keep the ids ASCII: Đ -> dd, Ô -> oo, Ư -> uw, ...
const LETTER_IDS: Record<string, string> = { Đ: 'dd', Ă: 'aw', Â: 'aa', Ê: 'ee', Ô: 'oo', Ơ: 'ow', Ư: 'uw' };

/** Anchor id for a letter group ("#" -> "glossary-num", "Đ" -> "glossary-dd", "Ư" -> "glossary-uw"). */
export function letterId(letter: string): string {
	if (letter === '#') return 'glossary-num';
	return `glossary-${LETTER_IDS[letter] ?? letter.toLowerCase()}`;
}
