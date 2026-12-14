/**
 * Pure logic of the generated hub lists (topic-review-standard "Site Frame": hubs hold no hand-written child lists).
 * Used by AreaFirstNotes.astro (the "Good First Solved Notes" of an area overview) and HubPages.astro (the child pages
 * of a hub, from the sidebar). Tested in hub-lists.test.ts.
 */
import { canonicalUrl } from '../components/finder/progress';

export interface CatalogNote {
	code: string;
	title: string;
	judge: string;
	judge_url: string;
	difficulty: string;
	note_path: string;
	tutorial_path: string;
}

/** Cap of the "Good First Solved Notes" list of an area overview. */
export const FIRST_NOTES_LIMIT = 8;

const trim = (s: string) => s.replace(/^\/+|\/+$/g, '');
const URL_RE = /https?:\/\/[^\s'"`<>()[\]{}]+/g;

/** canonical URL -> index of its first occurrence in `body` (the order of the topic page's problem lists). */
export function urlOrder(body: string): Map<string, number> {
	const order = new Map<string, number>();
	for (const m of body.matchAll(URL_RE)) {
		const k = canonicalUrl(m[0].replace(/[.,;:]+$/, ''));
		if (!order.has(k)) order.set(k, m.index ?? 0);
	}
	return order;
}

/**
 * The rule of "Good First Solved Notes": walk the area's topics in learning order; for each topic take its first Easy
 * solved note, where "first" is the note whose problem the topic page names first (its Easy list, which the motivating
 * problem leads), then by title for notes the page does not name; skip topics without an Easy note; stop at `limit`.
 * `bodyOf(topic)` returns the source of the English topic page (the problem lists are the same in both languages).
 */
export function firstEasyNotes(
	topics: string[],
	catalog: CatalogNote[],
	bodyOf: (topic: string) => string | undefined,
	limit = FIRST_NOTES_LIMIT,
): { topic: string; note: CatalogNote }[] {
	const easy = new Map<string, CatalogNote[]>();
	for (const n of catalog) {
		if (n.difficulty !== 'easy') continue;
		const t = trim(n.tutorial_path);
		easy.set(t, [...(easy.get(t) ?? []), n]);
	}
	const out: { topic: string; note: CatalogNote }[] = [];
	for (const topic of topics.map(trim)) {
		if (out.length >= limit) break;
		const list = easy.get(topic);
		if (!list?.length) continue;
		const order = urlOrder(bodyOf(topic) ?? '');
		const big = Number.MAX_SAFE_INTEGER;
		const pos = (n: CatalogNote) => order.get(canonicalUrl(n.judge_url)) ?? big;
		const first = [...list].sort((a, b) => pos(a) - pos(b) || a.title.localeCompare(b.title))[0];
		out.push({ topic, note: first });
	}
	return out;
}

export interface SidebarItem {
	label?: string;
	slug?: string;
	link?: string;
	items?: SidebarItem[];
}

const firstSlug = (item: SidebarItem): string | undefined =>
	item.slug ?? item.items?.map(firstSlug).find((s): s is string => !!s);

/**
 * The child pages of a hub, in sidebar order: the other entries of the sidebar list that holds the hub's own entry.
 * A sub-group counts as one child, its first page (its Overview). Empty when the hub is not in the sidebar.
 */
export function hubChildren(sidebar: SidebarItem[], hub: string): string[] {
	const want = trim(hub);
	const find = (items: SidebarItem[]): SidebarItem[] | undefined => {
		if (items.some((i) => i.slug !== undefined && trim(i.slug) === want)) return items;
		for (const i of items) {
			const hit = i.items && find(i.items);
			if (hit) return hit;
		}
		return undefined;
	};
	const list = find(sidebar) ?? [];
	const out: string[] = [];
	for (const i of list) {
		const s = firstSlug(i);
		if (s && trim(s) !== want && !out.includes(trim(s))) out.push(trim(s));
	}
	return out;
}
