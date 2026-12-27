/**
 * Browser-side loading of the problem lists, once per page: the Finder and the progress block share the result.
 * `?url`: the catalogs ship as separate cached static files, not inside the JS bundle.
 */
import repoUrl from '../../../../data/problem-catalog.json?url';
import externalUrl from '../../../../data/external-problem-catalog.json?url';
import type { TopicLadder } from '../../lib/topic-ladders';
import { buildItems, type ContestRow, type Item, type Lang } from './finder';

const json = (url: string) =>
	fetch(url).then((r) => {
		if (!r.ok) throw new Error(`${r.status} ${url}`);
		return r.json();
	});

let topics: Promise<TopicLadder[]> | undefined;
export function loadTopics(): Promise<TopicLadder[]> {
	topics ??= json(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/topic-ladders.json`);
	topics.catch(() => (topics = undefined));
	return topics;
}

export interface Loaded {
	items: Item[];
	/** The official contest tasks (a separate chunk) did not load; `items` holds the rest. */
	contestError: boolean;
}

let loaded: Promise<Loaded> | undefined;
export function loadItems(lang: Lang): Promise<Loaded> {
	loaded ??= (async () => {
		let contestError = false;
		const [repo, external, contest, pages] = await Promise.all([
			json(repoUrl),
			json(externalUrl),
			import('./contest-data')
				.then((m) => m.CONTEST_ROWS)
				.catch((): ContestRow[] => {
					contestError = true;
					return [];
				}),
			// Without the Vietnamese page titles the topics keep their English names.
			lang === 'vi' ? loadTopics().catch(() => []) : [],
		]);
		const titles = new Map(pages.map((p) => [p.slug, p.vi]));
		return { items: buildItems(repo, external, import.meta.env.BASE_URL, lang, contest, titles), contestError };
	})();
	loaded.catch(() => (loaded = undefined));
	return loaded;
}
