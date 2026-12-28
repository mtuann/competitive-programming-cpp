// Links the glossary to the lessons: at build time, reads the "Key terms" block of every topic page (a list or a table
// in English, a table `| Tiếng Anh | Tiếng Việt | Nghĩa |` in Vietnamese) and finds the page that defines an entry.
//
// A page counts for an entry only when BOTH languages agree: the English term and the Vietnamese term of its row. One
// English word can name two notions ("dictionary", "run"), and the Vietnamese word tells them apart. A note in the entry
// ("window (closest pair)") must fit the page too.
import { normalize, type GlossaryEntry, type Lang } from './glossary';

export interface TopicSource {
	/** Collection id: "topics/graphs/mst" or "vi/topics/graphs/mst". */
	id: string;
	title: string;
	body: string;
	level?: number;
	draft?: boolean;
}

export interface KeyTerm {
	en: string;
	/** Vietnamese term; missing in the English lists. */
	vi?: string;
	meaning: string;
}

export interface TermPage {
	route: string;
	title: string;
	href: string;
}

export interface TermInfo {
	/** The pages that define the term, best first, at most MAX_PAGES. */
	pages: TermPage[];
	/** Short meaning in the page language, from the first page, with `code` spans; missing when the row has formulas, covers more terms, or pages differ. */
	meaning?: string;
}

const HEADING = /^\*\*(?:Key terms|Thuật ngữ chính)\*\*\s*$/m;
const HEADER_CELL = /^(English|Tiếng Anh)$/i;
const MAX_MEANING = 160;
const MAX_PAGES = 3;

const cells = (line: string) =>
	line
		.trim()
		.replace(/^\||\|$/g, '')
		.split(/(?<!\\)\|/)
		.map((c) => c.trim().replace(/\\\|/g, '|'));

/** The rows of the Key terms block of one page body, in page order. */
export function parseKeyTerms(body: string): KeyTerm[] {
	const m = HEADING.exec(body);
	if (!m) return [];
	const out: KeyTerm[] = [];
	let inTable = false;
	let threeColumns = false;
	for (const line of body.slice(m.index + m[0].length).split(/\r?\n/)) {
		if (/^#|^<|^\*\*/.test(line)) break;
		if (line.startsWith('|')) {
			const c = cells(line);
			if (!inTable) {
				inTable = true;
				threeColumns = c.length === 3 && HEADER_CELL.test(c[0]);
			} else if (threeColumns && c.length === 3 && !/^:?-+:?$/.test(c[0])) {
				out.push({ en: c[0], vi: c[1], meaning: c[2] });
			}
			continue;
		}
		if (inTable) break;
		const item = /^- \*\*(.+?)\*\*(.*)$/.exec(line);
		if (item) {
			// "- **term:** meaning" or "- **term** `code` (note): meaning"
			const rest = item[1].endsWith(':') ? item[2] : /^[^:]*:(.*)$/.exec(item[2])?.[1];
			if (rest !== undefined) out.push({ en: item[1].replace(/:$/, ''), meaning: rest.trim() });
		} else if (/^\s+\S/.test(line) && out.length) {
			out[out.length - 1].meaning += ` ${line.trim()}`;
		}
	}
	return out;
}

/** The single names in a term cell: "DSU / disjoint set union (keep)" -> ["dsu", "disjoint set union"]. */
export function termForms(cell: string): string[] {
	const plain = cell
		.replace(/`[^`]*`|\$[^$]*\$/g, ' ')
		.replace(/\*/g, '')
		.replace(/\([^()]*\)/g, ' ');
	const forms = plain.split(/\s\/\s|[,;]\s/).map((f) => normalize(f).replace(/[–-]/g, ' ').trim());
	return [...new Set(forms.filter((f) => f.length > 1))];
}

/** Plain short text of a meaning, or undefined when it needs formulas or cannot be cut to a short clause. */
export function shortMeaning(raw: string): string | undefined {
	let s = raw
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.split('`')
		.map((part, i) => (i % 2 ? part : part.replace(/\*\*?/g, '')))
		.join('`')
		.replace(/\s+/g, ' ')
		.trim();
	if (s.length > MAX_MEANING) s = s.split(/(?<=[^.\s]{2})[.;](?=\s)/)[0];
	s = s.replace(/[.;,]$/, '');
	if (!s || s.length > MAX_MEANING || /[$<>{}\\]/.test(s.replace(/`[^`]*`/g, '')) || (s.split('`').length - 1) % 2) return undefined;
	return s;
}

const overlap = (a: string[], b: string[]) => a.some((x) => b.includes(x));
const isShortName = (form: string, cell: string) => cell.split(/[^A-Za-z0-9]+/).some((w) => w.length > 1 && w === w.toUpperCase() && w.toLowerCase() === form);

/** True when the row defines exactly the entry, not one word of a pair such as "parent / child". */
function sameTerm(entry: GlossaryEntry, row: string): boolean {
	const own = termForms(entry.en);
	const long = own.filter((f) => !isShortName(f, entry.en));
	const theirs = termForms(row);
	return (long.length ? long : own).every((f) => theirs.includes(f)) && theirs.every((f) => own.includes(f) || isShortName(f, row));
}

/** The words of the notes in parentheses, without abbreviations: "window (closest pair)" -> ["closest", "pair"]. */
const noteWords = (en: string) =>
	[...en.matchAll(/\(([^()]*)\)/g)].flatMap((m) => m[1].split(/[^\p{L}]+/u)).filter((w) => w.length > 3 && w !== w.toUpperCase()).map((w) => normalize(w).replace(/s$/, ''));

/** Glossary entry (by English term) -> the topic pages that define it, for the glossary page in `lang`. */
export function termPages(entries: GlossaryEntry[], pages: TopicSource[], lang: Lang, base: string): Map<string, TermInfo> {
	const b = base.endsWith('/') ? base : `${base}/`;
	const live = pages.filter((p) => !p.draft);
	const vi = new Map(live.filter((p) => p.id.startsWith('vi/topics/')).map((p) => [p.id.slice(3), p]));

	interface Candidate extends TermPage {
		meaning?: string;
		en: string[];
		vi: string[];
		row: string;
		level: number;
		slug: string;
	}
	const byForm = new Map<string, Candidate[]>();
	for (const page of live) {
		if (!page.id.startsWith('topics/')) continue;
		const twin = vi.get(page.id);
		if (!twin) continue;
		const enRows = parseKeyTerms(page.body);
		for (const row of parseKeyTerms(twin.body)) {
			if (!row.vi) continue;
			const forms = termForms(row.en);
			const own = lang === 'vi' ? row : enRows.find((r) => overlap(termForms(r.en), forms));
			const c: Candidate = {
				route: page.id,
				title: lang === 'vi' ? twin.title : page.title,
				href: `${b}${lang === 'vi' ? 'vi/' : ''}${page.id}/`,
				meaning: own && shortMeaning(own.meaning),
				en: forms,
				vi: termForms(row.vi),
				row: row.en,
				level: page.level ?? 9,
				slug: normalize(`${page.title} ${page.id.split('/').pop()}`).replace(/[–-]/g, ' '),
			};
			for (const f of forms) byForm.set(f, [...(byForm.get(f) ?? []), c]);
		}
	}

	const out = new Map<string, TermInfo>();
	for (const e of entries) {
		const en = termForms(e.en);
		const viForms = termForms(e.vi);
		const notes = noteWords(e.en);
		const ofTerm = /\(of /.test(e.en); // "centroid (of a tree)": the page title may say only "centroid"
		const inTitle = (c: Candidate) => en.some((f) => c.slug.includes(f));
		const found = [...new Set(en.flatMap((f) => byForm.get(f) ?? []))].filter(
			(c) =>
				overlap(c.vi, viForms) &&
				// one word of a pair counts only when it is the first name
				(c.en.includes(en[0]) || sameTerm(e, c.row) || c.en.some((f) => isShortName(f, e.en))) &&
				(!notes.length || notes.some((w) => normalize(`${c.route} ${c.slug} ${c.row}`).includes(w)) || (ofTerm && inTitle(c))),
		);
		if (!found.length) continue;
		// A page named after the term first, then a page with a printable meaning, then the lowest level.
		const rank = (c: Candidate) => (inTitle(c) ? 0 : 4) + (c.meaning && sameTerm(e, c.row) ? 0 : 2);
		found.sort((x, y) => rank(x) - rank(y) || x.level - y.level || x.route.localeCompare(y.route));
		const best = found[0];
		const routes = new Set<string>();
		const info: TermInfo = { pages: [] };
		for (const { route, title, href } of found) {
			if (routes.has(route) || info.pages.length === MAX_PAGES) continue;
			routes.add(route);
			info.pages.push({ route, title, href });
		}
		// Pages may use one word for different things ("block", "capacity"): with several pages, only the page named after the
		// term gives the meaning.
		if (best.meaning && sameTerm(e, best.row) && (info.pages.length === 1 || inTitle(best))) info.meaning = best.meaning;
		out.set(e.en, info);
	}
	return out;
}
