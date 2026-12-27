/**
 * Navigation between pages, computed from the sidebar and the page source: the previous / next links (route-nav.ts), the
 * "Next step" of a topic page (overrides/Pagination.astro), the breadcrumb of pages outside the sidebar
 * (overview/Breadcrumbs.astro) and the names a page is searched by. Pure, tested in page-nav.test.ts.
 */
import { foldText } from '../components/buildkit/terminology';
import { pageKey } from '../components/finder/progress';

export interface NavLink {
	type: 'link';
	label: string;
	href: string;
	isCurrent: boolean;
}
export interface NavGroup {
	type: 'group';
	label: string;
	entries: (NavLink | NavGroup)[];
}

const flat = <L extends NavLink>(entries: readonly unknown[]): L[] =>
	(entries as (NavLink | NavGroup)[]).flatMap((e) => (e.type === 'link' ? [e as L] : flat<L>(e.entries)));

/**
 * The sidebar neighbors of the current link, in the same part of the site. A part is a top-level group; the links and
 * groups up to the one that holds `topics` (Start Here ... Learn) are one part, the beginner's route. Links to a
 * section (`notebook/#hot-sheets`) and the pages in `skip` are not steps, and have no neighbors.
 */
export function neighbors<L extends NavLink>(sidebar: readonly unknown[], idOf: (href: string) => string, skip: string[] = []): { prev?: L; next?: L } {
	const tops = sidebar.map((e) => flat<L>([e]));
	const learn = tops.findIndex((links) => links.some((l) => idOf(l.href) === 'topics'));
	const steps = tops.flatMap((links, i) => links.map((link) => ({ link, part: i <= learn ? 0 : i }))).filter(({ link }) => !link.href.includes('#') && !skip.includes(idOf(link.href)));
	const at = steps.findIndex(({ link }) => link.isCurrent);
	if (at < 0) return {};
	const same = (s?: { link: L; part: number }) => (s && s.part === steps[at].part ? s.link : undefined);
	return { prev: same(steps[at - 1]), next: same(steps[at + 1]) };
}

/** Topic routes linked from the "What to learn next" line of a topic page (EN or VI source), in order. */
export function whatNext(body: string, id: string): string[] {
	const at = body.search(/\*\*(What to learn next|Học gì tiếp theo)/);
	if (at < 0) return [];
	const blocks = body.slice(at).split(/\n\s*\n/);
	// The links stand in the paragraph of the label, or in the list after it.
	const text = blocks[0].includes('](') ? blocks[0] : `${blocks[1] ?? ''}`;
	const out: string[] = [];
	for (const m of text.matchAll(/\]\((\.[^)\s#?]*)/g)) {
		const route = pageKey(new URL(m[1], `http://x/${id}/`).pathname);
		if (/^topics\/.+\/.+/.test(route) && !out.includes(route)) out.push(route);
	}
	return out;
}

/** A crumb: the page `id` to name and link, or a fixed name. */
export type Crumb = { id: string };

/**
 * The way up from a page that the sidebar does not hold (EN route id, no slashes at the ends), or [] for other pages.
 * `topicOf` gives the topic route of a ladder folder or of a hot sheet, `cheatsheetOf` the area cheatsheet of a topic.
 */
export function crumbs(route: string, topicOf: (route: string) => string | undefined, cheatsheetOf: (topic: string) => string | undefined): Crumb[] {
	const parts = route.split('/');
	const ids: (string | undefined)[] = [];
	if (route.startsWith('practice/ladders/')) {
		// practice/ladders/<area>[/<topic>[/<note>]]
		ids.push('practice', 'practice/ladders');
		if (parts.length > 3) ids.push(`practice/ladders/${parts[2]}`, topicOf(parts.slice(0, 4).join('/')));
		if (parts.length > 4) ids.push(parts.slice(0, 4).join('/'));
	} else if (/^notebook\/.+-hot-sheet$/.test(route)) {
		const topic = topicOf(route);
		ids.push('notebook', topic && cheatsheetOf(topic), topic);
	} else if (/^practice\/(mixed-rounds|contest-playbooks)\/.+/.test(route)) ids.push('practice', parts.slice(0, 2).join('/'));
	return ids.filter((id): id is string => !!id).map((id) => ({ id }));
}

/**
 * The names a page is searched by besides its text, or [] when it has none: its title, the other names learners type
 * (lib/search-aliases.json), the English title of a VI topic page, and for VI names with "đ" a form without accents
 * (Pagefind folds the accent marks of ô, ấ, ..., but keeps đ apart from d).
 */
export function searchNames(o: { title: string; aliases?: { en: string[]; vi: string[] }; englishTitle?: string; vi: boolean; topic: boolean }): string[] {
	const own = o.topic || o.aliases ? [o.title] : [];
	const vi = o.vi ? (o.aliases?.vi ?? []) : [];
	const names = [...own, ...(o.aliases?.en ?? []), ...vi];
	if (o.vi && o.topic && o.englishTitle) names.push(o.englishTitle);
	if (o.vi) names.push(...[o.title, ...vi].filter((s) => /đ/i.test(s)).map(foldText));
	return [...new Set(names)];
}
