/**
 * The problems of a topic's `## Practice Ladder` (its Easy / Medium / Hard ProblemList blocks), read from the topic
 * page source. Since 2026-12-13 that section is the topic's only problem list, so the ladder belt counts exactly
 * these problems, with the same ids the ProblemList "Done" boxes write (finder/progress.ts problemIds).
 * Pure parsing, tested in ladder-items.test.ts; LadderBelt.astro reads the files.
 */
import type { Tier } from './belt';

export interface LadderEntry {
	tier: Tier;
	url: string;
}

const TIER_OF_TITLE: Record<string, Tier> = { easy: 'easy', medium: 'medium', hard: 'hard' };

/** Ladder entries of one topic page source, in page order; [] when the page has no Practice Ladder section. */
export function ladderEntries(source: string): LadderEntry[] {
	const start = source.search(/^## Practice Ladder\s*$/m);
	if (start < 0) return [];
	const rest = source.slice(start + 1);
	const next = rest.search(/^## /m);
	const section = next < 0 ? rest : rest.slice(0, next);
	const out: LadderEntry[] = [];
	for (const block of section.split('<ProblemList').slice(1)) {
		const listStart = block.indexOf('problems={[');
		const head = listStart < 0 ? block : block.slice(0, listStart);
		const title = /title="([^"]+)"/.exec(head)?.[1] ?? /title="([^"]+)"/.exec(block)?.[1] ?? '';
		const tier = TIER_OF_TITLE[title.trim().toLowerCase()];
		if (!tier) continue;
		const end = block.indexOf(']}');
		const list = block.slice(listStart < 0 ? 0 : listStart, end < 0 ? undefined : end);
		for (const m of list.matchAll(/\burl:\s*(['"])(.*?)\1/g)) out.push({ tier, url: m[2] });
	}
	return out;
}

/** A relative ladder URL (a repo note) resolved against the topic page route, e.g. "practice/ladders/dp/x". */
export function resolveRoute(topicRoute: string, url: string): string | undefined {
	if (/^[a-z]+:/i.test(url) || url.startsWith('/')) return undefined;
	const parts = topicRoute.replace(/\/$/, '').split('/');
	for (const seg of url.split('#')[0].split('/')) {
		if (seg === '' || seg === '.') continue;
		if (seg === '..') parts.pop();
		else parts.push(seg);
	}
	return parts.join('/');
}
