import { describe, expect, it } from 'vitest';
import repoData from '../../../../data/problem-catalog.json';
import externalData from '../../../../data/external-problem-catalog.json';
import { normalizeExternal, normalizeRepo, type ExternalRow, type RepoRow } from './finder';
import {
	LEARNED_KEY,
	LOG_KEY,
	buildUrlIndex,
	canonicalUrl,
	externalId,
	mergeLearned,
	mergeLog,
	pageKey,
	parseLearned,
	parseLog,
	parseProgressFile,
	problemIds,
	progressFile,
	repoId,
	setDone,
} from './progress';
import { doneIds } from './url-index';

const repo = repoData as RepoRow[];
const external = externalData as ExternalRow[];

describe('progress ids (stored in readers’ browsers: never change them)', () => {
	it('keeps the storage keys', () => {
		expect(LOG_KEY).toBe('cp-finder-log-v1');
		expect(LEARNED_KEY).toBe('cp-learned-v1');
	});

	it('keeps the id formats', () => {
		expect(repoId({ code: 'HAMMINGDISTANCE' })).toBe('r:HAMMINGDISTANCE');
		expect(externalId({ slug: 'graphs/lca', title: 'Company Queries I', url: 'https://cses.fi/problemset/task/1687' })).toBe(
			'x:graphs/lca|Company Queries I|https://cses.fi/problemset/task/1687',
		);
		expect(externalId({ slug: 'a/b', title: 'T' })).toBe('x:a/b|T|');
	});

	it('gives the Finder the same ids as the shared helpers', () => {
		for (const r of repo.slice(0, 50)) expect(normalizeRepo(r, '/', 'en').id).toBe(repoId(r));
		for (const r of external.slice(0, 50)) expect(normalizeExternal(r).id).toBe(externalId(r));
	});
});

describe('canonicalUrl / problemIds', () => {
	it('treats scheme, host case, trailing slash and fragment as the same problem', () => {
		const k = canonicalUrl('https://cses.fi/problemset/task/1139');
		expect(canonicalUrl('http://CSES.fi/problemset/task/1139/')).toBe(k);
		expect(canonicalUrl('https://cses.fi/problemset/task/1139#x')).toBe(k);
		expect(canonicalUrl('http://www.usaco.org/index.php?page=viewproblem2&cpid=696')).toBe('https://www.usaco.org/index.php?page=viewproblem2&cpid=696');
	});

	it('maps a URL to every Finder id that has it, else to one u: id', () => {
		const index = buildUrlIndex(
			[{ code: 'A', judge_url: 'https://cses.fi/problemset/task/1/' }],
			[
				{ slug: 's/one', title: 'One', url: 'https://cses.fi/problemset/task/1' },
				{ slug: 's/two', title: 'One', url: 'http://cses.fi/problemset/task/1' },
			],
		);
		expect(problemIds('https://cses.fi/problemset/task/1', index)).toEqual(['r:A', 'x:s/one|One|https://cses.fi/problemset/task/1', 'x:s/two|One|http://cses.fi/problemset/task/1']);
		expect(problemIds('https://example.com/p/2/', index)).toEqual(['u:https://example.com/p/2']);
	});

	it('indexes the real catalogs', () => {
		const index = buildUrlIndex(repo, external);
		const r = repo.find((x) => x.judge_url)!;
		expect(problemIds(r.judge_url!, index)).toContain(repoId(r));
	});
});

describe('setDone', () => {
	it('ticks to solved, keeps reviewed, and unticks only solved marks', () => {
		const log = parseLog(JSON.stringify({ a: 'todo', b: 'reviewed', c: 'attempted', z: 'solved' }));
		const on = setDone(log, ['a', 'b', 'n'], true);
		expect(on).toEqual({ a: 'solved', b: 'reviewed', c: 'attempted', n: 'solved', z: 'solved' });
		expect(setDone(on, ['a', 'b', 'c'], false)).toEqual({ c: 'attempted', n: 'solved', z: 'solved' });
		expect(log.a).toBe('todo'); // input not mutated
	});
});

describe('pageKey', () => {
	it('shares one key between EN and VI and between route ids and URLs', () => {
		expect(pageKey('topics/data-structures/dsu')).toBe('topics/data-structures/dsu');
		expect(pageKey('vi/topics/data-structures/dsu')).toBe('topics/data-structures/dsu');
		expect(pageKey('/competitive-programming-cpp/vi/topics/data-structures/dsu/', '/competitive-programming-cpp/')).toBe('topics/data-structures/dsu');
		expect(pageKey('/competitive-programming-cpp/topics/graphs/lca/', '/competitive-programming-cpp')).toBe('topics/graphs/lca');
		expect(pageKey('/competitive-programming-cpp/video/', '/competitive-programming-cpp/')).toBe('video');
	});
});

describe('doneIds', () => {
	it('gives a ladder entry that links to a repo note the ids of the note', () => {
		const url = '../../../practice/ladders/advanced/quantum-algorithms/deutschjozsa/';
		const ids = doneIds(url, 'topics/advanced/quantum-algorithms')!;
		expect(ids[0]).toBe('r:DEUTSCHJOZSA');
		expect(ids.at(-1)).toBe(`u:${url}`); // marks saved before
		expect(doneIds(url, 'vi/topics/advanced/quantum-algorithms')).toEqual(ids);
	});
	it('keeps the ids of a judge link, plus its u: id', () => {
		const url = 'https://cses.fi/problemset/task/1144';
		const ids = doneIds(url, 'topics/data-structures/fenwick-tree')!;
		expect(ids).toEqual([...problemIds(url, buildUrlIndex(repo, external)), `u:${url}`]);
		expect(doneIds('https://example.com/none', 'topics/graphs/lca')).toBeUndefined();
	});
});

describe('progress file', () => {
	const log = { 'r:A': 'solved', 'x:a|b|c': 'todo' } as const;
	const learned = { 'topics/graphs/lca': '2026-12-01' };
	it('round-trips both logs in their stored form', () => {
		const text = progressFile(log, learned, '2026-12-27');
		expect(parseProgressFile(text)).toEqual({ log, learned });
		expect(JSON.parse(text)[LOG_KEY]).toEqual(log);
	});
	it('refuses other files and drops bad entries', () => {
		for (const text of ['', 'x', 'null', '[]', '{}', '{"version":1}']) expect(parseProgressFile(text)).toBeUndefined();
		const text = JSON.stringify({ version: 1, [LOG_KEY]: { a: 'solved', b: 'hacked', c: 1 }, [LEARNED_KEY]: { p: '2026-12-01', q: 5 } });
		expect(parseProgressFile(text)).toEqual({ log: { a: 'solved' }, learned: { p: '2026-12-01' } });
	});
	it('merges without losing a mark', () => {
		expect(mergeLog({ a: 'reviewed', b: 'todo', c: 'solved' }, { a: 'solved', b: 'attempted', d: 'todo' })).toEqual({
			a: 'reviewed',
			b: 'attempted',
			c: 'solved',
			d: 'todo',
		});
		expect(mergeLearned({ p: '2026-12-05', q: '2026-12-01' }, { p: '2026-12-02', r: '2026-12-03' })).toEqual({ p: '2026-12-02', q: '2026-12-01', r: '2026-12-03' });
		expect(parseLearned('junk')).toEqual({});
	});
});
