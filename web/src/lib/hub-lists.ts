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

/** Cap of a note blurb, in characters of the Markdown source. */
export const BLURB_MAX = 140;

/** List items of a statement summary that hold the format, not the task (EN and VI labels). */
const FORMAT_ITEM =
	/^(Input|Output|Limits?|Constraints|Samples?|Sample \d+|Interface|Overflow|Verdict|Dữ liệu vào|Kết quả ra|Giới hạn|Ràng buộc|Test mẫu|Test mẫu \d+|Giao diện|Tràn số)\b[^:]*:/;
const ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|resp|Fig|Dr|St|No)$/i;

/** Positions of `s` that are inside $…$ / $$…$$ math or `code`. */
function shielded(s: string): boolean[] {
	const out = new Array<boolean>(s.length).fill(false);
	let mode: '' | '$' | '$$' | '`' = '';
	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		if (mode === '' && c === '\\') {
			i++;
			continue;
		}
		if (mode === '`') {
			out[i] = true;
			if (c === '`') mode = '';
			continue;
		}
		if (mode !== '' && c === '\\') {
			out[i] = out[i + 1] = true;
			i++;
			continue;
		}
		if (c === '$') {
			const two = s[i + 1] === '$';
			if (mode === '') mode = two ? '$$' : '$';
			else if (mode === '$$' && two) mode = '';
			else if (mode === '$') mode = '';
			out[i] = true;
			if (two) out[++i] = true;
			continue;
		}
		if (mode === '' && c === '`') {
			mode = '`';
			out[i] = true;
			continue;
		}
		out[i] = mode !== '';
	}
	return out;
}

/**
 * A one-line blurb from a note's statement summary (Markdown with $math$): its first block (a prose paragraph, or a
 * list item other than Input / Output / Limits / Sample ...), Markdown links reduced to their text, images and HTML
 * tags dropped, then its first sentence, extended by the next sentences of the block while the whole fits in `max`
 * characters; a first sentence longer than `max` is cut at the last word boundary outside math and code, with "…".
 * Math and `code` stay as Markdown for the caller to render.
 * Undefined when nothing is left.
 */
export function summaryBlurb(summary: string | undefined, max = BLURB_MAX): string | undefined {
	if (!summary) return undefined;
	const blocks: { list: boolean; text: string }[] = [];
	let cur: { list: boolean; lines: string[] } | undefined;
	let fence = false;
	const flush = () => {
		if (cur) blocks.push({ list: cur.list, text: cur.lines.join(' ').replace(/\s+/g, ' ').trim() });
		cur = undefined;
	};
	for (const raw of summary.split('\n')) {
		const line = raw.trim();
		if (/^(```|~~~)/.test(line)) {
			flush();
			fence = !fence;
			continue;
		}
		if (fence) continue;
		if (!line || /^(#|<|\||>|import |:::)/.test(line)) {
			flush();
			continue;
		}
		const item = /^([-*+]|\d+[.)])\s+(.*)$/.exec(line);
		if (item) {
			flush();
			cur = { list: true, lines: [item[2]] };
		} else if (cur) cur.lines.push(line);
		else cur = { list: false, lines: [line] };
	}
	flush();
	const pick = blocks.find((b) => b.text && !(b.list && FORMAT_ITEM.test(b.text)));
	if (!pick) return undefined;
	let s = pick.text
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
	// Autolinks and HTML tags, only outside math and code ($a<b$ stays).
	const mask = shielded(s);
	s = s
		.replace(/<https?:[^>]+>|<\/?[a-zA-Z][^<>]*>/g, (m, at: number) => (mask[at] ? m : ''))
		.replace(/\s+/g, ' ')
		.trim();
	if (!s) return undefined;
	const sh = shielded(s);
	// Sentence ends: . ! ? outside math and code, followed by a space or the end, not after an abbreviation.
	const ends: number[] = [];
	for (let i = 0; i < s.length; i++) {
		if (sh[i] || !'.!?'.includes(s[i])) continue;
		if (i + 1 < s.length && s[i + 1] !== ' ') continue;
		if (s[i] === '.' && ABBREV.test(s.slice(0, i))) continue;
		ends.push(i + 1);
	}
	// The first sentence, plus the next ones while the whole still fits in `max`.
	if (ends.length) {
		const fit = ends.filter((e) => e <= max);
		s = s.slice(0, fit.length ? fit[fit.length - 1] : ends[0]);
	}
	if (s.length <= max) return s;
	let cut = -1;
	for (let i = Math.min(max, s.length - 1); i > 0; i--)
		if (s[i] === ' ' && !sh[i]) {
			cut = i;
			break;
		}
	if (cut <= 0) return undefined;
	return s.slice(0, cut).replace(/[\s,;:(–—-]+$/, '') + '…';
}
