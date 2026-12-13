/**
 * Pure logic of the generated ladder pages (LadderPage.astro, LadderIndex.astro); tested in ladder-page.test.ts.
 *
 * Path rule (topic-review-standard "Site Frame"): the ladder of topics/<area>/[<group>/]<leaf> is
 * practice/ladders/<area>/<leaf>; group folders such as patterns/ and thinking/ are dropped. Notes live under it.
 * Hot sheet of a topic: notebook/<leaf>-hot-sheet when it exists, else the hot sheet whose source renders
 * `<TopicCore topic="<topic>" />` for this topic (with or without the `topics/` prefix).
 * Area cheatsheet: the area of the topic from levels.json `areas` (the rule of scripts/consistency/areas.py: the sidebar
 * group that lists the route, else the group named after its folder; a `part` by sidebar sub-group), only if it exists.
 */

export type Lang = 'en' | 'vi';
export type Tier = 'easy' | 'medium' | 'hard';

const TIER_ORDER: Tier[] = ['easy', 'medium', 'hard'];

/** Remove a leading `vi/`, slashes at both ends and a trailing `/index`. */
export function cleanId(id: string): string {
	return id
		.replace(/^\/+|\/+$/g, '')
		.replace(/^vi\//, '')
		.replace(/\.mdx?$/, '')
		.replace(/\/index$/, '');
}

/** topics/<area>/[<group>/]<leaf> -> practice/ladders/<area>/<leaf>; undefined for anything else. */
export function ladderOfTopic(topic: string): string | undefined {
	const parts = cleanId(topic).split('/');
	if (parts[0] !== 'topics' || parts.length < 3) return undefined;
	return `practice/ladders/${parts[1]}/${parts[parts.length - 1]}`;
}

/** The ladder route of a page id when the page is a ladder page (practice/ladders/<area>/<leaf>), else undefined. */
export function ladderOfPage(id: string): string | undefined {
	const clean = cleanId(id);
	return /^practice\/ladders\/[^/]+\/[^/]+$/.test(clean) ? clean : undefined;
}

/** The topic route whose ladder is `ladder`, among the given topic routes. */
export function topicOfLadder(ladder: string, topics: string[]): string | undefined {
	return topics.map(cleanId).find((t) => ladderOfTopic(t) === ladder);
}

/** Finder topic slug of a ladder: practice/ladders/graphs/lca -> graphs/lca. */
export const finderSlugOfLadder = (ladder: string) => ladder.replace(/^practice\/ladders\//, '');

export interface Source {
	/** Page id, e.g. notebook/two-sat-hot-sheet. */
	id: string;
	body: string;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Notebook route of the topic's hot sheet, or undefined. `hotSheets` are the EN notebook/*-hot-sheet pages. */
export function hotSheetOf(topic: string, hotSheets: Source[]): string | undefined {
	const route = cleanId(topic);
	const leaf = route.split('/').pop();
	const ids = hotSheets.map((h) => ({ ...h, id: cleanId(h.id) }));
	const byLeaf = ids.find((h) => h.id === `notebook/${leaf}-hot-sheet`);
	if (byLeaf) return byLeaf.id;
	const path = escapeRe(route.replace(/^topics\//, ''));
	const rx = new RegExp(`<TopicCore\\b[^>]*\\btopic=["'](?:topics/)?${path}/?["']`);
	return ids.find((h) => rx.test(h.body))?.id;
}

export interface AreaPart {
	slug: string;
	subgroups: string[];
	cheatsheet: string;
}
export interface AreaDef {
	slug: string;
	en: string;
	vi: string;
	folders: string[];
	sidebarGroup: string;
	cheatsheet: string;
	parts?: AreaPart[];
}
export interface SidebarGroups {
	groups: Record<string, { routes?: string[]; subgroups?: { label: string; routes?: string[] }[] }>;
}

/** Notebook route of the topic's area cheatsheet (part cheatsheet first), only when that page exists. */
export function cheatsheetOf(topic: string, areas: AreaDef[], sidebar: SidebarGroups, exists: (route: string) => boolean): string | undefined {
	const route = cleanId(topic);
	let gid = route.split('/')[1];
	let sub: string | undefined;
	for (const [g, spec] of Object.entries(sidebar.groups ?? {})) {
		if (spec.routes?.includes(route)) gid = g;
		for (const s of spec.subgroups ?? []) {
			if (s.routes?.includes(route)) {
				gid = g;
				sub = s.label;
			}
		}
	}
	const area = areas.find((a) => a.sidebarGroup === gid);
	if (!area) return undefined;
	const part = area.parts?.find((p) => sub !== undefined && p.subgroups.includes(sub));
	const candidates = [part?.cheatsheet, area.cheatsheet].filter((c): c is string => !!c).map((c) => `notebook/${c}`);
	return candidates.find(exists);
}

export interface CatalogNote {
	code: string;
	title: string;
	judge: string;
	judge_url: string;
	difficulty: string;
	note_path: string;
	ladder_path: string;
	tutorial_path: string;
}

export const tierOfNote = (d: string): Tier => (TIER_ORDER.includes(d as Tier) ? (d as Tier) : 'medium');

/** The solved notes of one ladder, Easy -> Hard, then by title. */
export function notesOfLadder(catalog: CatalogNote[], ladder: string): CatalogNote[] {
	const rank = (n: CatalogNote) => TIER_ORDER.indexOf(tierOfNote(n.difficulty));
	return catalog
		.filter((n) => cleanId(n.ladder_path) === ladder)
		.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title));
}

/** Fill `{topic}` in a label. */
export const fill = (label: string, topic: string) => label.replace('{topic}', topic);

/** GitHub blob URL of a repo file. */
export const GITHUB_BLOB = 'https://github.com/mtuann/competitive-programming-cpp/blob/main/';
export const templateHref = (path: string) => GITHUB_BLOB + path.replace(/^\/+/, '');

/** Ladder routes of one URL area (practice/ladders/<area>/...), ordered like `order` (topic routes in sidebar order), the rest by route. */
export function laddersOfArea(area: string, ladders: string[], order: string[]): string[] {
	const rank = new Map<string, number>();
	order.forEach((t, i) => {
		const l = ladderOfTopic(t);
		if (l && !rank.has(l)) rank.set(l, i);
	});
	const big = Number.MAX_SAFE_INTEGER;
	return ladders
		.map(cleanId)
		.filter((l) => l.startsWith(`practice/ladders/${area}/`) && ladderOfPage(l) === l)
		.sort((a, b) => (rank.get(a) ?? big) - (rank.get(b) ?? big) || a.localeCompare(b));
}
