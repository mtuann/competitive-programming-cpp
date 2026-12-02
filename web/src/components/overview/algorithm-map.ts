/**
 * Algorithm map on the homepage: pure grouping and linking logic.
 * AlgorithmMap.astro feeds it the `docs` collection (topic pages + their Vietnamese twins) at build time,
 * so a new topic page shows up on the map without editing anything here.
 */

export type Lang = 'en' | 'vi';

/** The slice of a `docs` collection entry the map needs. */
export interface DocInput {
	/** Collection id, e.g. "topics/data-structures/fenwick-tree" or "vi/topics/data-structures/fenwick-tree". */
	id: string;
	title: string;
	level?: number;
	prerequisites?: string[];
	reviewStatus?: string;
	draft?: boolean;
}

export interface Chip {
	/** English route without slashes, e.g. "topics/graphs/bfs-dfs"; also the key used by prerequisites. */
	id: string;
	title: string;
	href: string;
	/** True when the page is shown in English on the Vietnamese map (no translation yet). */
	fallback: boolean;
	reviewed: boolean;
	level: number;
	area: string;
	/** Direct prerequisites that are themselves on the map. */
	prereqs: string[];
	/** Pages on the map that list this page as a direct prerequisite. */
	dependents: string[];
	/** Longest prerequisite chain inside the map; used to order chips from first-to-learn to last. */
	depth: number;
}

export interface AreaCell {
	area: string;
	title: string;
	/** Area overview page (topics/<area>/), or undefined when it does not exist. */
	href?: string;
	fallback: boolean;
	chips: Chip[];
}

export interface LevelRow {
	level: number;
	areas: AreaCell[];
	total: number;
	reviewed: number;
}

export interface AlgorithmMap {
	levels: LevelRow[];
	/** Areas in column order, for the filter buttons. */
	areas: { area: string; title: string }[];
	total: number;
	reviewed: number;
}

/** Preferred column order; areas not listed here (new folders) follow alphabetically. */
export const AREA_ORDER = [
	'foundations',
	'data-structures',
	'graphs',
	'dp',
	'greedy',
	'math',
	'combinatorics',
	'strings',
	'geometry',
	'advanced',
];

export const AREA_VI: Record<string, string> = {
	foundations: 'Nền tảng',
	'data-structures': 'Cấu trúc dữ liệu',
	graphs: 'Đồ thị',
	dp: 'Quy hoạch động',
	greedy: 'Tham lam',
	math: 'Toán',
	combinatorics: 'Tổ hợp',
	strings: 'Xâu',
	geometry: 'Hình học',
	advanced: 'Nâng cao',
};

const trim = (s: string) => s.replace(/^\/+|\/+$/g, '');

/** Route of a page in the given language; `base` is import.meta.env.BASE_URL (with or without trailing slash). */
export function pageHref(base: string, id: string, lang: Lang): string {
	const b = base.endsWith('/') ? base : `${base}/`;
	return `${b}${lang === 'vi' ? 'vi/' : ''}${trim(id)}/`;
}

/**
 * Link for a page on the map: the Vietnamese twin when lang is vi and it exists,
 * otherwise the English page (flagged as a fallback on the Vietnamese map).
 */
export function localizedLink(base: string, id: string, lang: Lang, viIds: Set<string>) {
	const vi = lang === 'vi' && viIds.has(id);
	return { href: pageHref(base, id, vi ? 'vi' : 'en'), fallback: lang === 'vi' && !vi };
}

/** "topics/<area>/..." -> "<area>"; undefined for anything that is not a topic page inside an area. */
export function areaOf(id: string): string | undefined {
	const parts = trim(id).split('/');
	return parts[0] === 'topics' && parts.length >= 3 ? parts[1] : undefined;
}

export function compareAreas(a: string, b: string): number {
	const ia = AREA_ORDER.indexOf(a);
	const ib = AREA_ORDER.indexOf(b);
	if (ia !== -1 || ib !== -1) return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib);
	return a.localeCompare(b);
}

/** Longest prerequisite chain for every id (0 = no prerequisites on the map). Cycles are cut, not followed. */
export function prerequisiteDepths(prereqs: Map<string, string[]>): Map<string, number> {
	const depth = new Map<string, number>();
	const visiting = new Set<string>();
	const visit = (id: string): number => {
		const known = depth.get(id);
		if (known !== undefined) return known;
		if (visiting.has(id)) return 0;
		visiting.add(id);
		let d = 0;
		for (const p of prereqs.get(id) ?? []) if (prereqs.has(p)) d = Math.max(d, visit(p) + 1);
		visiting.delete(id);
		depth.set(id, d);
		return d;
	};
	for (const id of prereqs.keys()) visit(id);
	return depth;
}

/** Level for a page without `level` front matter: the most common level in its area, else 0. */
function fallbackLevels(pages: DocInput[]): Map<string, number> {
	const counts = new Map<string, Map<number, number>>();
	for (const p of pages) {
		const area = areaOf(p.id);
		if (area === undefined || p.level === undefined) continue;
		const m = counts.get(area) ?? new Map<number, number>();
		m.set(p.level, (m.get(p.level) ?? 0) + 1);
		counts.set(area, m);
	}
	const out = new Map<string, number>();
	for (const [area, m] of counts) out.set(area, [...m].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0][0]);
	return out;
}

/**
 * Builds the map from every docs entry (English and Vietnamese). Topic pages are English entries under
 * topics/<area>/...; area overviews are topics/<area>; Vietnamese entries only supply titles and links.
 */
export function buildAlgorithmMap(entries: DocInput[], lang: Lang, base: string): AlgorithmMap {
	const live = entries.filter((e) => !e.draft);
	const viTitle = new Map<string, string>();
	for (const e of live) if (e.id.startsWith('vi/')) viTitle.set(trim(e.id.slice(3)), e.title);
	const viIds = new Set(viTitle.keys());

	const en = live.filter((e) => !e.id.startsWith('vi/')).map((e) => ({ ...e, id: trim(e.id) }));
	const pages = en.filter((e) => areaOf(e.id) !== undefined);
	const overviews = new Map(en.filter((e) => /^topics\/[^/]+$/.test(e.id)).map((e) => [e.id.split('/')[1], e]));
	const ids = new Set(pages.map((p) => p.id));
	const prereqs = new Map(pages.map((p) => [p.id, [...new Set((p.prerequisites ?? []).map(trim))].filter((q) => ids.has(q) && q !== p.id)]));
	const depths = prerequisiteDepths(prereqs);
	const levelFallback = fallbackLevels(pages);

	const chips: Chip[] = pages.map((p) => {
		const area = areaOf(p.id)!;
		const link = localizedLink(base, p.id, lang, viIds);
		return {
			id: p.id,
			title: (lang === 'vi' && viTitle.get(p.id)) || p.title,
			...link,
			reviewed: p.reviewStatus === 'reviewed',
			level: p.level ?? levelFallback.get(area) ?? 0,
			area,
			prereqs: prereqs.get(p.id)!,
			dependents: pages.filter((q) => prereqs.get(q.id)!.includes(p.id)).map((q) => q.id),
			depth: depths.get(p.id) ?? 0,
		};
	});

	const areaTitle = (area: string) => {
		if (lang === 'vi') return viTitle.get(`topics/${area}`) ?? AREA_VI[area] ?? overviews.get(area)?.title ?? area;
		return overviews.get(area)?.title ?? area;
	};
	const areaCell = (area: string, list: Chip[]): AreaCell => {
		const overview = overviews.has(area) ? localizedLink(base, `topics/${area}`, lang, viIds) : undefined;
		return {
			area,
			title: areaTitle(area),
			href: overview?.href,
			fallback: overview?.fallback ?? false,
			chips: list.sort((a, b) => a.depth - b.depth || a.title.localeCompare(b.title, lang)),
		};
	};

	const levels = [...new Set(chips.map((c) => c.level))].sort((a, b) => a - b).map((level): LevelRow => {
		const inLevel = chips.filter((c) => c.level === level);
		const areas = [...new Set(inLevel.map((c) => c.area))].sort(compareAreas);
		return {
			level,
			areas: areas.map((a) => areaCell(a, inLevel.filter((c) => c.area === a))),
			total: inLevel.length,
			reviewed: inLevel.filter((c) => c.reviewed).length,
		};
	});
	const allAreas = [...new Set(chips.map((c) => c.area))].sort(compareAreas);

	return {
		levels,
		areas: allAreas.map((area) => ({ area, title: areaTitle(area) })),
		total: chips.length,
		reviewed: chips.filter((c) => c.reviewed).length,
	};
}
