/**
 * Shared loader for the pages that list topics (homepage map, Learning Areas, area overviews):
 * one build of the algorithm map plus each topic's one-line description in the page language.
 */
import { getCollection } from 'astro:content';
import { buildAlgorithmMap, type AlgorithmMap, type Lang } from './algorithm-map';

export interface LoadedMap {
	map: AlgorithmMap;
	/** Topic id (e.g. "topics/graphs/lca") -> description in the page language (English when untranslated). */
	description: Map<string, string>;
	/** Area slug -> description of its overview page, in the page language when translated. */
	areaDescription: Map<string, string>;
}

const trim = (s: string) => s.replace(/^\/+|\/+$/g, '');

export async function loadMap(lang: Lang, base: string): Promise<LoadedMap> {
	const entries = await getCollection('docs', (e) => e.id.startsWith('topics/') || e.id.startsWith('vi/topics/'));
	const map = buildAlgorithmMap(
		entries.map((e) => ({
			id: e.id,
			title: e.data.title,
			level: e.data.level,
			prerequisites: e.data.prerequisites,
			related: e.data.related,
			reviewStatus: e.data.review?.status,
			draft: e.data.draft,
		})),
		lang,
		base,
	);
	const en = new Map<string, string>();
	const vi = new Map<string, string>();
	for (const e of entries) {
		if (e.data.draft || !e.data.description) continue;
		if (e.id.startsWith('vi/')) vi.set(trim(e.id.slice(3)), e.data.description);
		else en.set(trim(e.id), e.data.description);
	}
	const pick = (id: string) => (lang === 'vi' && vi.get(id)) || en.get(id) || '';
	const description = new Map<string, string>();
	for (const row of map.levels) for (const cell of row.areas) for (const c of cell.chips) description.set(c.id, pick(c.id));
	const areaDescription = new Map(map.areas.map((a) => [a.area, pick(`topics/${a.area}`)]));
	return { map, description, areaDescription };
}
