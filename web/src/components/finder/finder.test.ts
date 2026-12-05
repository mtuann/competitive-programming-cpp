import { describe, expect, it } from 'vitest';
import repoData from '../../../../data/problem-catalog.json';
import externalData from '../../../../data/external-problem-catalog.json';
import topicData from '../../../../data/topic-catalog.json';
import {
	DEFAULT_STATE,
	CONTEST_SERIES,
	activeFilterCount,
	activePreset,
	areaOptions,
	applyPreset,
	buildItems,
	clearFilters,
	docHref,
	emptyKind,
	filterAndSort,
	logCounts,
	normalizeContest,
	normalizeDifficulty,
	parseLog,
	presetCount,
	setStatus,
	sizeLimit,
	sourceGroup,
	sourceOptions,
	stateFromParams,
	stateToParams,
	topicOptions,
	yearOptions,
	VI_SOURCE,
	type ExternalRow,
	type FinderState,
	type RepoRow,
	type TopicCard,
} from './finder';
import { CONTEST_ROWS } from './contest-data';
import { SERIES } from '../../lib/contests';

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

describe('official contest tasks', () => {
	const all = buildItems(repo, external, BASE, 'en', CONTEST_ROWS);
	const contest = all.filter((i) => i.kind === 'contest');
	const files = import.meta.glob<{ problems: unknown[] }>('../../../../data/contests/*.json', { eager: true, import: 'default' });

	it('the series table matches src/lib/contests.ts and every archive file is loaded', () => {
		expect(CONTEST_SERIES.map((s) => [s.key, s.short, s.page])).toEqual(SERIES.filter((s) => s.data).map((s) => [s.key, s.short, s.page]));
		const total = Object.values(files).reduce((n, f) => n + f.problems.length, 0);
		expect(CONTEST_ROWS.length).toBe(total);
		expect(contest.length).toBe(total);
		expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
	});
	it('links each task to its judge or statement and to its row on the archive page', () => {
		const pages = new Set(Object.keys(import.meta.glob('../../content/docs/**/*.mdx')).map((f) => f.replace('../../content/docs/', '').replace(/\.mdx$/, '')));
		for (const it of contest) {
			expect(it.links[0].external, it.id).toBe(true);
			const archive = it.links.find((l) => l.key === 'archive')!;
			expect(archive.href).toBe(`${archive.href.split('#')[0]}#${it.id.slice(2)}`);
			const route = archive.href.slice(BASE.length + 1).split('#')[0].replace(/\/$/, '');
			expect(pages.has(route), route).toBe(true);
			expect(pages.has(`vi/${route}`), route).toBe(true);
		}
		const ioi = contest.find((i) => i.id === 'c:ioi-2026-1')!;
		expect(ioi.links.map((l) => l.key)).toEqual(['judge', 'statement', 'archive']);
		expect(ioi.source).toBe('IOI 2026 Day 1');
		expect(ioi.stat?.avg).toBeTypeOf('number');
		const vi = normalizeContest(CONTEST_ROWS.find((r) => r.id === 'ioi-2026-1')!, BASE, 'vi');
		expect(vi.links.at(-1)!.href).toBe(`${BASE}/vi/contests/ioi/#ioi-2026-1`);
		expect(vi.source).toBe('IOI 2026 Ngày 1');
	});
	it('mapped tasks join their topic queues, unmapped tasks never do', () => {
		const mapped = contest.filter((i) => i.slugs.length > 0);
		const unmapped = contest.filter((i) => i.slugs.length === 0);
		expect(mapped.length).toBeGreaterThan(0);
		expect(unmapped.length).toBeGreaterThan(0);
		for (const it of unmapped) {
			expect(it.area).toBe('');
			expect(it.topic).toBe('');
		}
		const known = new Set(items.flatMap((i) => i.slugs));
		for (const it of mapped) {
			expect(it.topics).toHaveLength(it.slugs.length);
			for (const s of it.slugs) expect(known.has(s), s).toBe(true);
		}
		const sample = mapped[0];
		const byTopic = filterAndSort(all, st({ topic: sample.slug, size: 'all' }), {});
		expect(byTopic.map((i) => i.id)).toContain(sample.id);
		for (const o of topicOptions(all, '')) {
			const out = filterAndSort(all, st({ topic: o.value }), {});
			expect(out.every((i) => i.slugs.includes(o.value))).toBe(true);
		}
		for (const a of areaOptions(all)) expect(a.value).not.toBe('');
		const unmappedIds = new Set(unmapped.map((i) => i.id));
		for (const a of areaOptions(all)) expect(filterAndSort(all, st({ area: a.value }), {}).some((i) => unmappedIds.has(i.id))).toBe(false);
	});
	it('unmapped tasks are found by name, series and year', () => {
		const t = contest.find((i) => i.slugs.length === 0)!;
		expect(filterAndSort(all, st({ q: t.title }), {}).map((i) => i.id)).toContain(t.id);
		const bySeries = filterAndSort(all, st({ kind: 'contest', source: t.sourceGroup, year: String(t.year) }), {});
		expect(bySeries.map((i) => i.id)).toContain(t.id);
		expect(bySeries.every((i) => i.sourceGroup === t.sourceGroup && i.year === t.year)).toBe(true);
		expect(filterAndSort(all, st({ q: `ioi ${t.year}` }), {}).length).toBeGreaterThan(0);
	});
	it('filters by kind, series source and year', () => {
		expect(filterAndSort(all, st({ kind: 'contest' }), {}).length).toBe(contest.length);
		expect(sourceOptions(all).map((o) => o.value)).toEqual(expect.arrayContaining(['IOI', 'APIO', 'ICPC APC', 'ICPC WF']));
		const ioi = filterAndSort(all, st({ source: 'IOI' }), {});
		expect(ioi.length).toBe(contest.filter((i) => i.id.startsWith('c:ioi-')).length);
		const years = yearOptions(all);
		expect(years.map((o) => Number(o.value))).toEqual([...years.map((o) => Number(o.value))].sort((a, b) => b - a));
		const y2024 = filterAndSort(all, st({ year: '2024' }), {});
		expect(y2024.length).toBe(years.find((o) => o.value === '2024')!.count);
		expect(y2024.every((i) => i.kind === 'contest' && i.year === 2024)).toBe(true);
		// ICPC WF 2023 was held in 2024: the Finder uses the year in the contest's name.
		expect(filterAndSort(all, st({ source: 'ICPC WF', year: '2023' }), {}).length).toBeGreaterThan(0);
	});
	it('keeps the existing queues and URLs as they were', () => {
		for (const p of ['warmup', 'core', 'challenge'] as const) expect(presetCount(p, all, {})).toBe(presetCount(p, items, {}));
		const cses = filterAndSort(all, stateFromParams(new URLSearchParams('source=CSES&size=all')), {});
		expect(cses.length).toBe(filterAndSort(items, st({ source: 'CSES', size: 'all' }), {}).length);
		const def = filterAndSort(all, st({}), {}).slice(0, 10);
		expect(def.every((i) => i.kind !== 'contest')).toBe(true);
		const s = st({ kind: 'contest', source: 'APIO', year: '2025' });
		expect(stateToParams(s).toString()).toBe('kind=contest&source=APIO&year=2025');
		expect(stateFromParams(stateToParams(s))).toEqual(s);
		expect(stateFromParams(new URLSearchParams('year=20x5')).year).toBe('');
		expect(activeFilterCount(s)).toBe(3);
	});
});

describe('empty state', () => {
	const state = (status: FinderState['status']): FinderState => ({ ...DEFAULT_STATE, status });
	it('says "nothing marked yet" when the reader filters by their own marks and has none', () => {
		for (const s of ['todo', 'attempted', 'logged'] as const) expect(emptyKind(state(s), {})).toBe('empty');
	});
	it('says "no results" once anything is marked, or for other filters', () => {
		expect(emptyKind(state('todo'), { x: 'solved' })).toBe('no-results');
		expect(emptyKind(state('logged'), { x: 'todo' })).toBe('no-results');
		for (const s of ['', 'new', 'solved', 'reviewed'] as const) expect(emptyKind(state(s), {})).toBe('no-results');
	});
});

describe('Vietnamese statement filter', () => {
	const items = buildItems(repo, external, BASE, 'en', CONTEST_ROWS);
	const state = { ...DEFAULT_STATE, source: VI_SOURCE, size: 'all' };

	it('keeps VNOJ / VN SPOJ notes and pool problems and VOI, VOI TST, VNOI Cup tasks, nothing else', () => {
		const vi = filterAndSort(items, state, {});
		expect(vi.length).toBe(items.filter((i) => i.vi).length);
		expect(vi.length).toBeGreaterThan(50);
		const groups = new Set(vi.map((i) => i.sourceGroup));
		for (const g of ['VNOJ', 'VNOI', 'VOI', 'VOI TST', 'VNOI Cup']) expect(groups).toContain(g);
		for (const g of groups) expect(['VNOJ', 'VNOI', 'VOI', 'VOI TST', 'VNOI Cup']).toContain(g);
		expect(items.some((i) => i.sourceGroup === 'ICPC VN' && i.vi)).toBe(false);
	});

	it('flags every catalog row from a Vietnamese judge (generator output)', () => {
		for (const r of repo) expect(Boolean(r.vi)).toBe(/^(VNOJ|VN SPOJ)/.test(r.judge ?? ''));
		for (const r of external) expect(Boolean(r.vi)).toBe(/^(VNOJ|VN SPOJ)/.test(r.source ?? ''));
	});

	it('round-trips through the URL', () => {
		expect(stateFromParams(stateToParams(state)).source).toBe(VI_SOURCE);
	});
});
