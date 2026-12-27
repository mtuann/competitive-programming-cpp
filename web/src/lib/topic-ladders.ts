/**
 * Build-time data of the reader's progress block (finder/MyProgress.svelte) and of the Vietnamese topic names in the
 * Problem Finder: every topic page with its level, titles and `## Practice Ladder`. Served as /topic-ladders.json
 * (src/pages), so only a page that asks for it pays for it. Tested in topic-ladders.test.ts.
 */
import { doneIds } from '../components/finder/url-index';
import { canonicalUrl } from '../components/finder/progress';
import { ladderEntries } from '../components/visual/progress-belt/ladder-items';
import { slugFromPageId, type Tier } from '../components/visual/progress-belt/belt';

export interface TopicLadder {
	/** Problem Finder topic slug, e.g. "foundations/prefix-sums". */
	slug: string;
	/** Page route without locale, e.g. "topics/foundations/patterns/prefix-sums"; also its "learned" key. */
	route: string;
	level: number;
	en: string;
	vi: string;
	/** Ladder problems in page order: tier and one id of the problem (`r:<CODE>` for a repo note, else `u:<url>`). */
	ladder: [tier: Tier, id: string][];
}

export interface TopicPage {
	route: string;
	level?: number;
	en: string;
	vi?: string;
	body: string;
}

interface SidebarEntry {
	slug?: string;
	items?: SidebarEntry[];
}

const sidebarRoutes = (items: SidebarEntry[]): string[] =>
	items.flatMap((i) => [...(i.slug ? [i.slug.replace(/^\/+|\/+$/g, '')] : []), ...sidebarRoutes(i.items ?? [])]);

/** Topic pages that have a level, in learning order: by level, then as in the sidebar. */
export function topicLadders(pages: TopicPage[], sidebar: SidebarEntry[]): TopicLadder[] {
	const order = new Map(sidebarRoutes(sidebar).map((r, i) => [r, i]));
	const pos = (r: string) => order.get(r) ?? order.size;
	return pages
		.flatMap((p): TopicLadder[] => {
			const slug = slugFromPageId(p.route);
			if (!slug || p.level === undefined) return [];
			const ladder = ladderEntries(p.body).map((e): [Tier, string] => [
				e.tier,
				doneIds(e.url, p.route)?.find((id) => id.startsWith('r:') && !/^[a-z]+:/i.test(e.url)) ?? `u:${canonicalUrl(e.url)}`,
			]);
			return [{ slug, route: p.route, level: p.level, en: p.en, vi: p.vi ?? p.en, ladder }];
		})
		.sort((a, b) => a.level - b.level || pos(a.route) - pos(b.route) || a.route.localeCompare(b.route));
}
