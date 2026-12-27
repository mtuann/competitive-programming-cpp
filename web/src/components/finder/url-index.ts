/**
 * Build-time only (imports both catalogs): which Finder ids a problem link stands for. The "Done" boxes, the ladder
 * belt and the progress block must agree on them, so all of them should ask `doneIds`.
 */
import repo from '../../../../data/problem-catalog.json';
import external from '../../../../data/external-problem-catalog.json';
import { resolveRoute } from '../visual/progress-belt/ladder-items';
import { buildUrlIndex, canonicalUrl, repoId } from './progress';

type Repo = { code: string; judge_url?: string; note_path?: string };
let index: Map<string, string[]> | undefined;
let notes: Map<string, Repo> | undefined;

/** Built once per build, on first use. */
export function urlIndex(): Map<string, string[]> {
	index ??= buildUrlIndex(repo as Repo[], external as { slug: string; title: string; url?: string }[]);
	return index;
}

/**
 * Every id of the problem behind a ProblemList `url` on the page `pageRoute` ("topics/graphs/lca", with or without
 * "vi/"). A relative `url` is the repo note of a problem without a judge. The last id is `u:<url as written>`, which
 * keeps the marks older versions saved; undefined when only that id exists.
 */
export function doneIds(url: string, pageRoute: string): string[] | undefined {
	notes ??= new Map((repo as Repo[]).map((r) => [r.note_path ?? '', r]));
	const own = `u:${canonicalUrl(url)}`;
	const route = resolveRoute(pageRoute.replace(/^vi\//, ''), url);
	const note = route ? notes.get(route) : undefined;
	if (note) {
		const judge = note.judge_url ? canonicalUrl(note.judge_url) : undefined;
		return [...new Set([repoId(note), ...(judge ? [...(urlIndex().get(judge) ?? []), `u:${judge}`] : []), own])];
	}
	const ids = urlIndex().get(canonicalUrl(url));
	return ids ? [...ids, own] : undefined;
}
