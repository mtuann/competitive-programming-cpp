// Parse, sort, group and filter the EN -> VI terminology list (web/src/i18n/glossary.yml).
//
// The file is a flat YAML map of `english term: vietnamese term` lines, with `#` comment lines
// between batches. The repo has no YAML package of its own, and the file uses only this one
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

/**
 * Turn one raw value into a display value.
 * - `keep` alone means "same as the English term";
 * - `(keep)` is dropped, `(keep; note)` becomes `(note)`;
 * - a trailing `(english term)` is dropped: the glossary already shows the English column.
 */
export function cleanValue(en: string, raw: string): { vi: string; kept: boolean } {
	let v = raw.trim();
	let kept = false;
	if (/^keep$/i.test(v)) return { vi: en, kept: true };
	// `(keep)` or its Vietnamese spelling `(giữ nguyên tiếng Anh)` / `(giữ tên tiếng Anh; note)`.
	const marker = /\s*\((?:keep|giữ (?:nguyên|tên) tiếng Anh)(?:;\s*([^)]*))?\)/gi;
	v = v.replace(marker, (_m, note: string | undefined) => {
		kept = true;
		return note ? ` (${note.trim()})` : '';
	});
	const tail = new RegExp(`\\s*\\(${escapeRegExp(en)}\\)$`, 'i');
	const stripped = v.replace(tail, '').trim();
	if (stripped) v = stripped;
	return { vi: v.replace(/\s{2,}/g, ' ').trim(), kept };
}

/** Parse glossary.yml text. Duplicate keys are merged: distinct Vietnamese values are joined with " / ". */
export function parseGlossary(text: string): GlossaryEntry[] {
	const byKey = new Map<string, GlossaryEntry>();
	const out: GlossaryEntry[] = [];
	text.split(/\r?\n/).forEach((rawLine, i) => {
		const m = ENTRY.exec(rawLine);
		if (!m) return;
		const en = m[1].trim();
		const { vi, kept } = cleanValue(en, m[2]);
		const key = en.toLowerCase();
		const prev = byKey.get(key);
		if (prev) {
			const parts = prev.vi.split(' / ').map((p) => p.toLowerCase());
			if (!parts.includes(vi.toLowerCase())) prev.vi = `${prev.vi} / ${vi}`;
			prev.kept = prev.kept || kept;
			return;
		}
		const entry: GlossaryEntry = { en, vi, kept, line: i + 1 };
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

/** Jump letter of a term: its first letter without accents (Vietnamese keeps Đ apart); "#" for digits and symbols. */
export function letterOf(term: string, lang: Lang): string {
	const first = [...term.trim()][0] ?? '';
	if (lang === 'vi' && (first === 'đ' || first === 'Đ')) return 'Đ';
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

/** Anchor id for a letter group ("#" -> "glossary-num", "Đ" -> "glossary-dd"). */
export function letterId(letter: string): string {
	if (letter === '#') return 'glossary-num';
	if (letter === 'Đ') return 'glossary-dd';
	return `glossary-${letter.toLowerCase()}`;
}
