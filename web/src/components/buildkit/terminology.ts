/**
 * Line parser for web/src/i18n/glossary.yml (flat `english: vietnamese` lines grouped by `# section` comments),
 * and `foldText`, the accent-free search text of the filter boxes. The glossary page has its own parser
 * (glossary/glossary.ts). No YAML library: the file is one mapping, and the parser only needs the first ": ".
 *
 * - The header comment block (comment lines before the first blank line) is skipped.
 * - A `# ...` line starts a section; its title drops a trailing "(Level 4, wave 4a)"-style provenance note and is
 *   capitalized. Sections with the same title are merged; empty sections are dropped.
 * - `keep` or `... (keep)` as the value means "the English term is used as is in Vietnamese".
 */

export interface Term {
	en: string;
	/** Vietnamese text without the "(keep)" marker; the English term itself when the value is just `keep`. */
	vi: string;
	keep: boolean;
}

export interface TermSection {
	title: string;
	id: string;
	terms: Term[];
}

/** Lowercase, Vietnamese diacritics removed (NFD + strip marks, đ -> d): "Cây Đoạn" -> "cay doan". */
export function foldText(s: string): string {
	return s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/\u0111/g, 'd')
		.replace(/\u0110/g, 'D')
		.toLowerCase();
}

/** A parenthetical that only records when terms were added: "(Level 4, wave 4a)", "(wave 1)", "(... pilot)". */
const PROVENANCE = /\s*\([^()]*\b(?:level|wave|pilot|translation|vietnamese pages)\b[^()]*\)/gi;

export function sectionTitle(comment: string): string {
	const t = comment
		.replace(PROVENANCE, '')
		.replace(/^added with (the )?/i, 'from the ')
		.replace(/\s+/g, ' ')
		.trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}

export function slugify(s: string): string {
	return foldText(s)
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export function parseTerm(line: string): Term | null {
	const i = line.indexOf(': ');
	if (i <= 0) return null;
	const en = line.slice(0, i).trim();
	let vi = line.slice(i + 2).trim();
	if (!en || !vi) return null;
	let keep = false;
	if (/^keep$/i.test(vi)) {
		keep = true;
		vi = en;
	} else if (/\s*\(keep\)$/i.test(vi)) {
		keep = true;
		vi = vi.replace(/\s*\(keep\)$/i, '');
	}
	return { en, vi, keep };
}

export function parseGlossary(text: string): TermSection[] {
	const lines = text.split(/\r?\n/);
	let i = 0;
	// Header: the comment block at the top, up to the first blank line.
	while (i < lines.length && lines[i].trim().startsWith('#')) i++;

	const byTitle = new Map<string, TermSection>();
	const order: TermSection[] = [];
	let current: TermSection | null = null;
	const sectionFor = (title: string) => {
		let s = byTitle.get(title.toLowerCase());
		if (!s) {
			s = { title, id: '', terms: [] };
			byTitle.set(title.toLowerCase(), s);
			order.push(s);
		}
		return s;
	};

	for (; i < lines.length; i++) {
		const line = lines[i].trim();
		if (!line) continue;
		if (line.startsWith('#')) {
			current = sectionFor(sectionTitle(line.replace(/^#+\s*/, '')));
			continue;
		}
		const term = parseTerm(line);
		if (!term) continue;
		(current ?? (current = sectionFor('General'))).terms.push(term);
	}

	const used = new Set<string>();
	return order
		.filter((s) => s.terms.length > 0)
		.map((s) => {
			const slug = slugify(s.title);
			const short = slug.length > 40 ? slug.slice(0, 40).replace(/-[^-]*$/, '') : slug;
			const base = `terms-${short || 'section'}`;
			let id = base;
			for (let k = 2; used.has(id); k++) id = `${base}-${k}`;
			used.add(id);
			return { ...s, id };
		});
}
