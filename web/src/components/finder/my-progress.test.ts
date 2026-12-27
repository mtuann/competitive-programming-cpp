import { describe, expect, it } from 'vitest';
import repoData from '../../../../data/problem-catalog.json';
import externalData from '../../../../data/external-problem-catalog.json';
import sidebar from '../../sidebar.json';
import { topicLadders } from '../../lib/topic-ladders';
import { buildItems, markItem, type ExternalRow, type RepoRow } from './finder';
import { ladderProgress, learnedByLevel } from './my-progress';
import { canonicalUrl, setDone } from './progress';
import { doneIds } from './url-index';

const files = import.meta.glob<string>('../../content/docs/topics/**/*.mdx', { eager: true, query: '?raw', import: 'default' });
const pages = Object.entries(files).map(([file, body]) => ({
	route: file.replace('../../content/docs/', '').replace(/(?:\/index)?\.mdx$/, ''),
	level: /^level: (\d)$/m.exec(body) ? Number(/^level: (\d)$/m.exec(body)![1]) : undefined,
	en: /^title: "?(.*?)"?$/m.exec(body)![1],
	body,
}));
const topics = topicLadders(pages, sidebar);
const items = buildItems(repoData as RepoRow[], externalData as ExternalRow[], '/', 'en');

describe('topic ladders', () => {
	it('lists every topic page with a level, by level, each with a ladder', () => {
		expect(topics.length).toBeGreaterThan(200);
		expect(topics.map((t) => t.level)).toEqual([...topics.map((t) => t.level)].sort());
		expect(topics.filter((t) => t.ladder.length === 0).map((t) => t.route)).toEqual([]);
		expect(topics[0].route).toBe('topics/foundations/cpp-language');
	});
});

describe('ladder progress', () => {
	const lca = topics.find((t) => t.slug === 'graphs/lca')!;
	it('counts what the Done boxes save, on every ladder', () => {
		for (const t of topics) {
			const urls = [...pages.find((p) => p.route === t.route)!.body.split(/^## Practice Ladder/m)[1].matchAll(/\burl:\s*(['"])(.*?)\1/g)].map((m) => m[2]);
			const id = (url: string) => doneIds(url, t.route) ?? [`u:${canonicalUrl(url)}`];
			const log = setDone({}, id(urls[0]), true);
			const hit = ladderProgress([t], items, log);
			expect([...hit.started, ...hit.finished][0]?.belt.solved ?? 0, `${t.route} ${urls[0]}`).toBeGreaterThan(0);
		}
	});
	it('puts the ladder with most solved problems first and drops finished ones', () => {
		let log = {};
		const byId = new Map(items.flatMap((i) => i.ids.map((id) => [id, i] as const)));
		for (const [, id] of lca.ladder.slice(0, 3)) log = markItem(log, byId.get(id)!, 'solved');
		expect(ladderProgress(topics, items, log).started[0].topic).toBe(lca);
		for (const [, id] of lca.ladder) log = markItem(log, byId.get(id)!, 'solved');
		const all = ladderProgress(topics, items, log);
		expect(all.finished.map((l) => l.topic.slug)).toContain('graphs/lca');
		expect(all.started.map((l) => l.topic.slug)).not.toContain('graphs/lca');
		expect(ladderProgress(topics, items, {})).toEqual({ started: [], finished: [] });
	});
	it('counts learned pages per level', () => {
		expect(learnedByLevel(topics, { [lca.route]: '2026-12-01', 'docs/x': '2026-12-01' })).toEqual([
			{ level: lca.level, learned: 1, total: topics.filter((t) => t.level === lca.level).length },
		]);
	});
});
