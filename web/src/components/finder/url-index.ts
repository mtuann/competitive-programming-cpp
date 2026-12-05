/**
 * Build-time only (imports both catalogs): the URL → Finder ids index the ProblemList "Done" boxes use.
 * Built once per build, on first use.
 */
import repo from '../../../../data/problem-catalog.json';
import external from '../../../../data/external-problem-catalog.json';
import { buildUrlIndex } from './progress';

let index: Map<string, string[]> | undefined;

export function urlIndex(): Map<string, string[]> {
	index ??= buildUrlIndex(repo as { code: string; judge_url?: string }[], external as { slug: string; title: string; url?: string }[]);
	return index;
}
