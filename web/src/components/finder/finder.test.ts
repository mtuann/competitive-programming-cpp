import { describe, expect, it } from 'vitest';
import repoData from '../../../../data/problem-catalog.json';
import externalData from '../../../../data/external-problem-catalog.json';
import topicData from '../../../../data/topic-catalog.json';
import {
	DEFAULT_STATE,
	activeFilterCount,
	activePreset,
	applyPreset,
	buildItems,
	clearFilters,
	docHref,
	filterAndSort,
	logCounts,
	normalizeDifficulty,
	parseLog,
	presetCount,
	setStatus,
	sizeLimit,
	sourceGroup,
	stateFromParams,
	stateToParams,
	topicOptions,
	type ExternalRow,
	type FinderState,
	type RepoRow,
	type TopicCard,
} from './finder';

const BASE = '/competitive-programming-cpp';
const repo = repoData as RepoRow[];
const external = externalData as ExternalRow[];
const topics = topicData as Record<string, TopicCard>;
const items = buildItems(repo, external, BASE, 'en');
const st = (patch: Partial<FinderState>): FinderState => ({ ...DEFAULT_STATE, ...patch });

describe('routes', () => {
	it('builds base-prefixed URLs with trailing slash, /vi/ for Vietnamese', () => {
		expect(docHref('topics/graphs', BASE, 'en')).toBe('/competitive-programming-cpp/topics/graphs/');
		expect(docHref('topics/graphs', BASE + '/', 'vi')).toBe('/competitive-programming-cpp/vi/topics/graphs/');
		expect(docHref('notebook/a', '/', 'en')).toBe('/notebook/a/');
		expect(docHref(undefined, BASE, 'en')).toBe('');
	});
	it('catalog paths are site routes with a page behind them', () => {
		const pages = new Set(
			Object.keys(import.meta.glob('../../content/docs/**/*.mdx')).map((f) => f.replace('../../content/docs/', '').replace(/\.mdx$/, '')),
		);
		for (const row of repo) {
			for (const route of [row.note_path, row.ladder_path, row.tutorial_path]) {
				if (!route) continue;
				expect(route).not.toMatch(/\.mdx?$|^\/|\/$/);
				expect(pages.has(route), route).toBe(true);
			}
			expect(topics[row.primary_slug], row.primary_slug).toBeDefined();
		}
		for (const [slug, card] of Object.entries(topics)) {
			for (const route of [card.topic_path, card.ladder_path, ...(card.companions ?? []).map((c) => c.path)]) {
				if (!route) continue;
				expect(pages.has(route.replace(/#.*$/, '')), `${slug}: ${route}`).toBe(true);
			}
		}
	});
});

describe('normalize', () => {
	it('loads both catalogs with unique ids', () => {
		expect(items.length).toBe(repo.length + external.length);
		expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
	});
	it('normalizes difficulty and source', () => {
		expect(normalizeDifficulty('very hard')).toBe('very-hard');
		expect(normalizeDifficulty('2200')).toBe('very-hard');
		expect(normalizeDifficulty('1100')).toBe('easy');
		expect(normalizeDifficulty(' Medium ')).toBe('medium');
		expect(sourceGroup('AtCoder Beginner Contest 154')).toBe('AtCoder');
		expect(sourceGroup('VN SPOJ / VNOI')).toBe('VNOI');
		expect(sourceGroup('Canonical perceptron benchmark')).toBe('Canonical');
		expect(sourceGroup('Kattis')).toBe('Kattis');
	});
	it('gives repo notes site links and external problems their judge link first', () => {
		const r = items.find((i) => i.kind === 'repo')!;
		expect(r.href.startsWith(BASE + '/practice/')).toBe(true);
		expect(r.href.endsWith('/')).toBe(true);
		expect(r.links.map((l) => l.key)).toContain('ladder');
		const x = items.find((i) => i.kind === 'external')!;
		expect(x.links[0].key).toBe('problem');
		expect(x.links[0].external).toBe(true);
	});
});

describe('filter + sort', () => {
	it('filters by kind, area, topic, difficulty', () => {
		const out = filterAndSort(items, st({ kind: 'external', area: 'graphs', difficulty: 'easy' }), {});
		expect(out.length).toBeGreaterThan(0);
		expect(out.every((i) => i.kind === 'external' && i.area === 'graphs' && i.difficulty === 'easy')).toBe(true);
		const topic = out[0].slug;
		expect(filterAndSort(items, st({ topic }), {}).every((i) => i.slugs.includes(topic))).toBe(true);
	});
	it('a topic also matches notes that carry it as a secondary tag', () => {
		const tagged = items.find((i) => i.kind === 'repo' && i.slugs.length > 1)!;
		const secondary = tagged.slugs[1];
		const out = filterAndSort(items, st({ area: tagged.area, topic: secondary, size: 'all' }), {});
		expect(out.map((i) => i.id)).toContain(tagged.id);
		const opt = topicOptions(items, '').find((o) => o.value === secondary)!;
		expect(opt.count).toBe(filterAndSort(items, st({ topic: secondary, size: 'all' }), {}).length);
	});
	it('every topic in the topic catalog has problems in the finder', () => {
		const counted = new Set(topicOptions(items, '').map((o) => o.value));
		for (const slug of Object.keys(topics)) expect(counted.has(slug), slug).toBe(true);
	});
	it('search is multi-word and accent-insensitive', () => {
		const a = filterAndSort(items, st({ q: 'fenwick' }), {});
		expect(a.length).toBeGreaterThan(0);
		expect(filterAndSort(items, st({ q: 'FÉNWICK' }), {}).length).toBe(a.length);
		expect(filterAndSort(items, st({ q: 'fenwick zzzqqq' }), {}).length).toBe(0);
	});
	it('status filter uses the personal log', () => {
		const log = setStatus({}, items[3].id, 'attempted');
		expect(filterAndSort(items, st({ status: 'attempted' }), log).map((i) => i.id)).toEqual([items[3].id]);
		expect(filterAndSort(items, st({ status: 'new' }), log).length).toBe(items.length - 1);
		expect(filterAndSort(items, st({ status: 'logged' }), log).length).toBe(1);
	});
	it('queue order puts attempted work first, then easier problems', () => {
		const log = setStatus({}, items[100].id, 'attempted');
		const out = filterAndSort(items, st({}), log);
		expect(out[0].id).toBe(items[100].id);
		const fresh = filterAndSort(items, st({ kind: 'external', bucket: 'core', area: 'dp' }), {});
		const ranks = fresh.map((i) => ['easy', 'easy-medium', 'medium', 'medium-hard', 'hard', 'very-hard', 'theory'].indexOf(i.difficulty));
		expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
	});
	it('random order is stable per seed and changes with the seed', () => {
		const a = filterAndSort(items, st({ sort: 'random', seed: 7 }), {}).map((i) => i.id);
		const b = filterAndSort(items, st({ sort: 'random', seed: 7 }), {}).map((i) => i.id);
		const c = filterAndSort(items, st({ sort: 'random', seed: 8 }), {}).map((i) => i.id);
		expect(a).toEqual(b);
		expect(a).not.toEqual(c);
	});
	it('session size limits', () => {
		expect(sizeLimit('5', 100)).toBe(5);
		expect(sizeLimit('all', 100)).toBe(100);
		expect(sizeLimit('junk', 100)).toBe(10);
	});
	it('topic options are scoped to the area', () => {
		const opts = topicOptions(items, 'graphs');
		expect(opts.length).toBeGreaterThan(3);
		expect(opts.every((o) => o.value.startsWith('graphs/'))).toBe(true);
	});
});

describe('presets', () => {
	it('apply, detect and count', () => {
		const s = applyPreset('core', st({ q: 'x', size: '20', sort: 'topic' }));
		expect(s.q).toBe('');
		expect(s.size).toBe('20');
		expect(s.sort).toBe('topic');
		expect(activePreset(s)).toBe('core');
		expect(activePreset(st({ ...s, area: 'dp' }))).toBe('');
		expect(presetCount('core', items, {})).toBeGreaterThan(100);
		expect(presetCount('attempted', items, {})).toBe(0);
		expect(activeFilterCount(s)).toBe(3);
		expect(activeFilterCount(clearFilters(s))).toBe(0);
	});
});

describe('status log', () => {
	it('parses defensively', () => {
		expect(parseLog(null)).toEqual({});
		expect(parseLog('not json')).toEqual({});
		expect(parseLog('[1,2]')).toEqual({});
		expect(parseLog('{"a":"solved","b":"bogus","c":3}')).toEqual({ a: 'solved' });
	});
	it('sets, clears and counts', () => {
		let log = setStatus({}, items[0].id, 'todo');
		log = setStatus(log, items[1].id, 'solved');
		log = setStatus(log, 'stale-id', 'solved');
		expect(logCounts(log, items)).toEqual({ todo: 1, attempted: 0, solved: 1, reviewed: 0 });
		log = setStatus(log, items[0].id, '');
		expect(items[0].id in log).toBe(false);
	});
});

describe('URL state', () => {
	it('round-trips and drops defaults', () => {
		const s = st({ q: 'dp', kind: 'external', bucket: 'core', size: '20' });
		const params = stateToParams(s);
		expect(params.has('sort')).toBe(false);
		expect(stateFromParams(params)).toEqual(s);
		expect(stateToParams(DEFAULT_STATE).toString()).toBe('');
	});
	it('rejects unknown enum values', () => {
		const s = stateFromParams(new URLSearchParams('kind=bogus&sort=nope&size=7&status=x'));
		expect(s.kind).toBe('');
		expect(s.sort).toBe('queue');
		expect(s.size).toBe('10');
		expect(s.status).toBe('');
	});
});
