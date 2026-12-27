/**
 * Starlight route middleware for moving around the site (rules in lib/page-nav.ts):
 * - previous / next: the sidebar neighbors, but only inside one part of the site (no jump from the last topic page to
 *   the Practice hub), with the page title where the sidebar says only "Overview"; `prev` / `next` front matter wins;
 * - solved notes: previous / next note of the same ladder, Easy to Hard;
 * - pages the sidebar does not hold: the entry of their list is marked as current, so the sidebar opens there;
 * - site search: the names a page is searched by (lib/search-aliases.json) go into a <meta> that Pagefind stores as the
 *   metadata field `aliases`; astro.config.mjs `pagefind.ranking.metaWeights` gives that field its weight.
 */
import { getEntry } from 'astro:content';
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import catalog from '../../data/problem-catalog.json';
import { notesOfLadder, type CatalogNote } from './components/practice/ladder-page';
import { pageKey } from './components/finder/progress';
import { neighbors, searchNames, type NavGroup, type NavLink } from './lib/page-nav';
import aliases from './lib/search-aliases.json';

const BASE = import.meta.env.BASE_URL;
const ALIASES = aliases as unknown as Record<string, { en: string[]; vi: string[] } | undefined>;
/** For Teachers stands beside the beginner's route, not in it. */
const SKIP = ['docs/for-teachers'];

/** The sidebar entry a page outside the sidebar belongs to. */
function listOf(id: string): string | undefined {
	if (id.startsWith('practice/ladders/')) return 'practice/ladders/';
	if (/^notebook\/.+-hot-sheet$/.test(id)) return 'notebook/#hot-sheets';
	return /^(practice\/(?:mixed-rounds|contest-playbooks))\/.+/.exec(id)?.[1].concat('/');
}

export const onRequest = defineRouteMiddleware(async (context) => {
	const route = context.locals.starlightRoute;
	const vi = route.locale === 'vi';
	const id = pageKey(route.id);
	const { data } = route.entry;
	const root = `${BASE.replace(/\/?$/, '/')}${vi ? 'vi/' : ''}`;
	const titleOf = async (page: string) => ((vi && (await getEntry('docs', `vi/${page}`))) || (await getEntry('docs', page)))?.data.title;

	// Previous and next.
	const near = neighbors<NavLink>(route.sidebar, (href) => pageKey(href, BASE), SKIP);
	const { pagination } = route;
	if (data.prev === undefined) pagination.prev = near.prev as typeof pagination.prev;
	if (data.next === undefined) pagination.next = near.next as typeof pagination.next;
	const note = (catalog as CatalogNote[]).find((n) => n.note_path === id);
	if (note) {
		const list = notesOfLadder(catalog as CatalogNote[], note.ladder_path);
		const at = list.findIndex((n) => n.note_path === id);
		const link = async (n?: CatalogNote) =>
			n && ({ type: 'link', label: (await titleOf(n.note_path)) ?? n.title, href: `${root}${n.note_path}/`, isCurrent: false, badge: undefined, attrs: {} } as NonNullable<typeof pagination.next>);
		pagination.prev = await link(list[at - 1]);
		pagination.next = await link(list[at + 1]);
	}
	for (const side of ['prev', 'next'] as const) {
		const link = pagination[side];
		if (link && /^(Overview|Tổng quan)$/.test(link.label)) {
			const title = await titleOf(pageKey(link.href, BASE));
			if (title) pagination[side] = { ...link, label: title };
		}
	}

	// Pages outside the sidebar: mark their list. (After the pagination, which reads the current entry.)
	const list = listOf(id);
	if (list) {
		const walk = (entries: (NavLink | NavGroup)[]): boolean =>
			entries.some((e) => (e.type === 'group' ? walk(e.entries) : e.href === root + list && (e.isCurrent = true)));
		walk(route.sidebar as (NavLink | NavGroup)[]);
	}

	// Site search.
	const topic = /^topics\/.+\/.+/.test(id);
	const names = searchNames({
		title: data.title,
		aliases: ALIASES[id],
		englishTitle: vi && topic ? (await getEntry('docs', id))?.data.title : undefined,
		vi,
		topic,
	});
	if (names.length && !route.isFallback) route.head.push({ tag: 'meta', attrs: { 'data-pagefind-meta': 'aliases[content]', content: names.join(', ') }, content: '' });
});
