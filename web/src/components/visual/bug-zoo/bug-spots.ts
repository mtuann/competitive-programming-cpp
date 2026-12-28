/**
 * "Spotted on these pages" for the Bug Zoo, generated at build time from the page sources themselves: every
 * `<BugBadge bug="..." />` in a docs page counts as one sighting of that creature on that page. There is no registry
 * to keep in sync: adding or removing a badge on a page updates the zoo at the next build.
 *
 * Rules:
 * - Code fences and inline code are ignored, so docs that show a badge as an example do not count.
 * - The zoo pages themselves and docs/authoring/* (previews, guides) are skipped.
 * - EN zoo: English pages. VI zoo: for each English route, the badges of the Vietnamese twin when it has any,
 *   otherwise those of the English page (linked to the VI twin when it exists, else to the English page).
 */
import { BUG_IDS, isBugId, type BugId, type Lang } from './bugs';

export interface PageSource {
	/** Collection id, e.g. "topics/foundations/cpp-language" or "vi/topics/foundations/cpp-language". */
	id: string;
	title: string;
	body: string;
	draft?: boolean;
}

export interface Spot {
	href: string;
	title: string;
	/** Route without the locale prefix, e.g. "topics/foundations/cpp-language". */
	route: string;
}

const BADGE = /<BugBadge\b[^>]*?\bbug\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["']([^"']*)["']\s*\})/g;

const trim = (s: string) => s.replace(/^\/+|\/+$/g, '');

/** Removes fenced code blocks and inline code spans, so examples in docs are not counted. */
export function stripCode(body: string): string {
	// [ \t]*, not \s*: \s also takes the blank line before a fence, and the match then runs on past the closing fence.
	return body.replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1\2[^\n]*$/gm, '').replace(/`[^`\n]*`/g, '');
}

/** Bug ids used by BugBadge in one page body, in first-use order. Unknown ids are returned in `unknown`. */
export function badgesIn(body: string): { bugs: BugId[]; unknown: string[] } {
	const bugs: BugId[] = [];
	const unknown: string[] = [];
	for (const m of stripCode(body).matchAll(BADGE)) {
		const id = (m[1] ?? m[2] ?? m[3] ?? '').trim();
		if (isBugId(id)) {
			if (!bugs.includes(id)) bugs.push(id);
		} else if (!unknown.includes(id)) unknown.push(id);
	}
	return { bugs, unknown };
}

const skipped = (route: string) => route === 'docs/bug-zoo' || route.startsWith('docs/authoring/');

/** Zoo order: the creature seen on most pages first; ties keep the order of BUG_IDS. */
export function zooOrder(spots: Record<BugId, Spot[]>): BugId[] {
	return [...BUG_IDS].sort((a, b) => spots[b].length - spots[a].length || BUG_IDS.indexOf(a) - BUG_IDS.indexOf(b));
}

/** Every creature -> the pages where it is spotted, for the zoo page in `lang`. */
export function spotsByBug(pages: PageSource[], lang: Lang, base: string): Record<BugId, Spot[]> {
	const b = base.endsWith('/') ? base : `${base}/`;
	const en = new Map<string, PageSource>();
	const vi = new Map<string, PageSource>();
	for (const p of pages) {
		if (p.draft) continue;
		const id = trim(p.id);
		if (id.startsWith('vi/')) vi.set(id.slice(3), p);
		else en.set(id, p);
	}
	const out = Object.fromEntries(BUG_IDS.map((id) => [id, [] as Spot[]])) as Record<BugId, Spot[]>;
	for (const [route, page] of en) {
		if (skipped(route)) continue;
		let bugs = badgesIn(page.body).bugs;
		let title = page.title;
		let href = `${b}${route}/`;
		if (lang === 'vi') {
			const twin = vi.get(route);
			if (twin) {
				const own = badgesIn(twin.body).bugs;
				if (own.length) bugs = own;
				title = twin.title;
				href = `${b}vi/${route}/`;
			}
		}
		for (const id of bugs) out[id].push({ href, title, route });
	}
	for (const id of BUG_IDS) out[id].sort((x, y) => x.title.localeCompare(y.title, lang) || x.route.localeCompare(y.route));
	return out;
}
