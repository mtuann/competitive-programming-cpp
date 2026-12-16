/**
 * Problem Finder: pure data logic (normalize catalogs, filter, sort, presets, training log, URL state).
 * The Svelte component only renders what these functions return.
 */
import { externalId, repoId } from './progress';

export type Lang = 'en' | 'vi';
export type Kind = 'repo' | 'external' | 'contest';
export const KINDS: Kind[] = ['repo', 'external', 'contest'];
export type Status = 'todo' | 'attempted' | 'solved' | 'reviewed';
export type StatusFilter = '' | 'new' | 'logged' | Status;
export type SortKey = 'queue' | 'difficulty' | 'topic' | 'source' | 'random';
export type LinkKey = 'note' | 'tutorial' | 'ladder' | 'judge' | 'code' | 'problem' | 'statement' | 'solution' | 'archive';

export const STATUSES: Status[] = ['todo', 'attempted', 'solved', 'reviewed'];
export const DIFFICULTIES = ['easy', 'easy-medium', 'medium', 'medium-hard', 'hard', 'very-hard', 'theory'] as const;
export const SORTS: SortKey[] = ['queue', 'difficulty', 'topic', 'source', 'random'];
export const SIZES = ['5', '10', '20', '50', 'all'] as const;
/** Buckets with their own filter option; every other (ladder-specific) bucket is grouped as "other". */
export const MAIN_BUCKETS = [
	'warm-up',
	'core',
	'classic',
	'practice',
	'bridge',
	'variants',
	'compare',
	'cross-topic',
	'stretch',
	'advanced',
	'challenge',
	'theory',
	'ladder',
] as const;

export interface RepoRow {
	code: string;
	title: string;
	full_title?: string;
	judge?: string;
	judge_url?: string;
	main_topic?: string;
	secondary_topics?: string[];
	difficulty?: string;
	primary_slug: string;
	/** Every topic slug the note is tagged with (primary first), e.g. ["graphs/flow", "graphs/min-cut-modeling"]. */
	topic_tags?: string[];
	patterns?: string[];
	tracks?: string[];
	/** Site routes (e.g. `practice/ladders/graphs/flow/policechase`), emitted by scripts/generate_problem_catalog.py. */
	note_path?: string;
	ladder_path?: string;
	tutorial_path?: string;
	solution_url?: string;
	/** Vietnamese statement (VNOJ, VN SPOJ, VOI source): set by scripts/generate_problem_catalog.py. */
	vi?: boolean;
}

export interface ExternalRow {
	slug: string;
	topic?: string;
	title: string;
	url?: string;
	source?: string;
	difficulty?: string;
	tracks?: string[];
	tags?: string[];
	styles?: string[];
	prerequisites?: string[];
	bucket?: string;
	why_fit?: string;
	vi?: boolean;
}

export interface Link {
	key: LinkKey;
	href: string;
	external: boolean;
}

export interface Item {
	id: string;
	kind: Kind;
	title: string;
	area: string;
	/** Primary topic slug, e.g. "graphs/shortest-paths". */
	slug: string;
	/** Every topic slug the problem counts for (primary first); the Topic filter matches any of them. */
	slugs: string[];
	/** Topic label without the area prefix, e.g. "Shortest Paths". */
	topic: string;
	difficulty: string;
	source: string;
	sourceGroup: string;
	bucket: string;
	bucketGroup: string;
	why: string;
	tags: string[];
	href: string;
	links: Link[];
	search: string;
	/** Official contest tasks only: the contest year (season), topic labels parallel to `slugs`, difficulty signal. */
	year?: number;
	topics?: string[];
	stat?: ContestStat;
	/** The statement is in Vietnamese (the "Vietnamese statement" source option). */
	vi?: boolean;
}

/** Source filter value that keeps every problem with a Vietnamese statement, whatever its source. */
export const VI_SOURCE = 'vi';

export interface FinderState {
	q: string;
	kind: '' | Kind;
	status: StatusFilter;
	area: string;
	topic: string;
	difficulty: string;
	source: string;
	bucket: string;
	year: string;
	sort: SortKey;
	size: string;
	seed: number;
}

export type StatusLog = Record<string, Status>;

export const DEFAULT_STATE: FinderState = {
	q: '',
	kind: '',
	status: '',
	area: '',
	topic: '',
	difficulty: '',
	source: '',
	bucket: '',
	year: '',
	sort: 'queue',
	size: '10',
	seed: 1,
};

// ------------------------------------------------------------------ routes

/** Site URL for a route such as `topics/graphs/flow`: `${base}/[vi/]route/` (trailing slash, as the site is configured). */
export function docHref(route: string | undefined, base: string, lang: Lang): string {
	if (!route) return '';
	const root = base.replace(/\/+$/, '');
	const parts = [root, lang === 'vi' ? 'vi' : '', route].filter(Boolean).join('/');
	return `${parts.startsWith('/') ? '' : '/'}${parts}/`.replace(/\/+/g, '/');
}

// ------------------------------------------------------------------ normalize

export function fold(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/đ/g, 'd')
		.replace(/Đ/g, 'D')
		.toLowerCase();
}

export function normalizeDifficulty(raw: string | undefined): string {
	const value = (raw ?? '').trim().toLowerCase().replace(/\s+/g, '-');
	if (/^\d+$/.test(value)) {
		const rating = Number(value);
		if (rating <= 1200) return 'easy';
		if (rating <= 1600) return 'medium';
		if (rating <= 2100) return 'hard';
		return 'very-hard';
	}
	return value;
}

export function sourceGroup(raw: string | undefined): string {
	const s = (raw ?? '').trim();
	const prefixes = ['AtCoder', 'Codeforces', 'USACO', 'AOJ', 'POJ', 'Library Checker', 'CSES', 'LeetCode', 'SPOJ'];
	if (/^VN SPOJ|VNOI/.test(s)) return 'VNOI';
	if (/^Canonical/i.test(s)) return 'Canonical';
	for (const p of prefixes) if (s.startsWith(p)) return p;
	return s || '-';
}

export function bucketGroup(bucket: string): string {
	if (!bucket) return '';
	return (MAIN_BUCKETS as readonly string[]).includes(bucket) ? bucket : 'other';
}

function topicLabel(topic: string | undefined, slug: string): string {
	const text = (topic ?? '').split('->').pop()?.trim();
	return text || slug.split('/').pop() || slug;
}

function buildSearch(parts: (string | undefined)[]): string {
	return fold(parts.filter(Boolean).join(' '));
}

function link(key: LinkKey, href: string | undefined, external: boolean): Link[] {
	return href ? [{ key, href, external }] : [];
}

export function normalizeRepo(row: RepoRow, base: string, lang: Lang): Item {
	const slug = row.primary_slug;
	const note = docHref(row.note_path, base, lang);
	const source = row.judge ?? '';
	const topic = topicLabel(row.main_topic, slug);
	return {
		id: repoId(row),
		kind: 'repo',
		title: row.title,
		area: slug.split('/')[0],
		slug,
		slugs: [slug, ...(row.topic_tags ?? []).filter((s) => s !== slug)],
		topic,
		difficulty: normalizeDifficulty(row.difficulty),
		source,
		sourceGroup: sourceGroup(source),
		bucket: '',
		bucketGroup: '',
		why: '',
		tags: row.secondary_topics ?? [],
		vi: row.vi,
		href: note || row.judge_url || '',
		links: [
			...link('note', note, false),
			...link('tutorial', docHref(row.tutorial_path, base, lang), false),
			...link('ladder', docHref(row.ladder_path, base, lang), false),
			...link('judge', row.judge_url, true),
			...link('code', row.solution_url, true),
		],
		search: buildSearch([
			row.title,
			row.full_title,
			row.code,
			row.main_topic,
			slug,
			source,
			...(row.secondary_topics ?? []),
			...(row.patterns ?? []),
			...(row.tracks ?? []),
		]),
	};
}

/** External problems link only to their judge; the topic card in the Finder replaces the old topic-map link. */
export function normalizeExternal(row: ExternalRow): Item {
	const slug = row.slug;
	const source = row.source ?? '';
	const bucket = (row.bucket ?? '').trim().toLowerCase();
	return {
		id: externalId(row),
		kind: 'external',
		title: row.title,
		area: slug.split('/')[0],
		slug,
		slugs: [slug],
		topic: topicLabel(row.topic, slug),
		difficulty: normalizeDifficulty(row.difficulty),
		source,
		sourceGroup: sourceGroup(source),
		bucket,
		bucketGroup: bucketGroup(bucket),
		why: row.why_fit ?? '',
		tags: row.tags ?? [],
		vi: row.vi,
		href: row.url ?? '',
		links: link('problem', row.url, true),
		search: buildSearch([
			row.title,
			row.topic,
			slug,
			source,
			bucket,
			...(row.tracks ?? []),
			...(row.tags ?? []),
			...(row.styles ?? []),
			...(row.prerequisites ?? []),
			row.why_fit,
		]),
	};
}

// ------------------------------------------------------------------ official contests

/**
 * The official contest archives (data/contests/<key>.json). Kept here, not imported from src/lib/contests.ts, so the
 * Finder bundle does not pull every archive and the USACO index in eagerly; a test checks it matches SERIES there.
 * USACO is not listed: its problems already reach the Finder through the curated external catalog.
 * `vi`: the statements are in Vietnamese (ICPC Vietnam is not: its statements are in English).
 */
export const CONTEST_SERIES = [
	{ key: 'ioi', short: 'IOI', name: 'International Olympiad in Informatics', page: 'contests/ioi' },
	{ key: 'apio', short: 'APIO', name: 'Asia-Pacific Informatics Olympiad', page: 'contests/apio' },
	{ key: 'voi', short: 'VOI', name: 'Vietnam Olympiad in Informatics', page: 'contests/voi', vi: true },
	{ key: 'voi-tst', short: 'VOI TST', name: 'Vietnam Olympiad Team Selection Test', page: 'contests/voi-tst', vi: true },
	{ key: 'vnoi-cup', short: 'VNOI Cup', name: 'VNOI Cup', page: 'contests/vnoi-cup', vi: true },
	{ key: 'joi', short: 'JOI', name: 'Japanese Olympiad in Informatics (Final Round and Spring Camp)', page: 'contests/joi' },
	{ key: 'boi', short: 'BOI', name: 'Baltic Olympiad in Informatics', page: 'contests/boi' },
	{ key: 'ceoi', short: 'CEOI', name: 'Central European Olympiad in Informatics', page: 'contests/ceoi' },
	{ key: 'egoi', short: 'EGOI', name: "European Girls' Olympiad in Informatics", page: 'contests/egoi' },
	{ key: 'ejoi', short: 'EJOI', name: 'European Junior Olympiad in Informatics', page: 'contests/ejoi' },
	{ key: 'icpc-vn', short: 'ICPC VN', name: 'ICPC Vietnam (National and Regional)', page: 'contests/icpc-vietnam' },
	{ key: 'apc', short: 'ICPC APC', name: 'ICPC Asia Pacific Championship', page: 'contests/icpc-apc' },
	{ key: 'icpc-wf', short: 'ICPC WF', name: 'ICPC World Finals', page: 'contests/icpc-world-finals' },
] as const;

/** ioi-average: average score of all contestants (0-100); teams-solved: teams that solved it out of all teams. */
export interface ContestStat {
	avg?: number;
	solved?: number;
	teams?: number;
}

/** The parts of data/contests/<key>.json the Finder reads (see ContestData in src/lib/contests.ts). */
export interface ContestFile {
	editions: { year: number; season?: number; section?: string; short?: string; rounds: { id: string; label: string }[] }[];
	problems: {
		id: string;
		year: number;
		round: string;
		number: number | string;
		letter?: string;
		name: string;
		links: { judge?: string; statement?: string; solution?: string };
		difficulty?: Record<string, number>;
		topics: { slug: string }[];
	}[];
}

/** One official contest task, flattened and trimmed for the Finder. */
export interface ContestRow {
	id: string;
	series: string;
	short: string;
	seriesName: string;
	page: string;
	/** The year in the contest's name (ICPC WF 2023 was held in 2024). */
	year: number;
	/** Short name of the task's contest when it differs from the series' (JOI camp: "JOI SC"). */
	contestShort?: string;
	/** Round label when the contest has several (IOI Day 1 / Day 2), else ''. */
	round: string;
	/** Statement in Vietnamese (from the series). */
	vi?: boolean;
	/** Task letter (ICPC) or number. */
	num: string;
	name: string;
	judge?: string;
	statement?: string;
	solution?: string;
	topics: string[];
	stat?: ContestStat;
}

export function flattenContest(series: (typeof CONTEST_SERIES)[number], file: ContestFile): ContestRow[] {
	return file.problems.map((p) => {
		const ed = file.editions.find((e) => e.year === p.year && e.rounds.some((r) => r.id === p.round));
		// Name the round when an edition has several (IOI days) or the series is split into sections (ICPC VN).
		const round = ed && (ed.rounds.length > 1 || ed.section) ? (ed.rounds.find((r) => r.id === p.round)?.label ?? '') : '';
		const d = p.difficulty;
		const stat = d && typeof d.avg === 'number' ? { avg: d.avg } : d && typeof d.solved === 'number' ? { solved: d.solved, teams: d.teams } : undefined;
		return {
			id: p.id,
			series: series.key,
			short: series.short,
			seriesName: series.name,
			page: series.page,
			year: ed?.season ?? p.year,
			...(ed?.short ? { contestShort: ed.short } : {}),
			round,
			...('vi' in series ? { vi: true } : {}),
			num: String(p.letter ?? p.number),
			name: p.name,
			judge: p.links.judge,
			statement: p.links.statement,
			solution: p.links.solution,
			topics: p.topics.map((t) => t.slug),
			...(stat ? { stat } : {}),
		};
	});
}

function titleCase(slug: string): string {
	return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * A task with topics counts for each of them, like a note with secondary tags; its area is that of its first topic.
 * A task without topics gets no area and no topic, so area and topic filters (and the topic queues) never show it;
 * it is still found by name, series, year and source.
 */
export function normalizeContest(row: ContestRow, base: string, lang: Lang, labels: Map<string, string> = new Map()): Item {
	const slug = row.topics[0] ?? '';
	const topics = row.topics.map((s) => labels.get(s) ?? titleCase(s.split('/').pop() ?? s));
	const archive = docHref(row.page, base, lang);
	const round = lang === 'vi' ? row.round.replace(/^Day /, 'Ngày ').replace(/^Round (\d+)$/, 'Vòng loại $1').replace(/^Final$/, 'Chung kết') : row.round;
	const source = [`${row.contestShort ?? row.short} ${row.year}`, round].filter(Boolean).join(' ');
	return {
		id: `c:${row.id}`,
		kind: 'contest',
		title: row.name,
		area: slug ? slug.split('/')[0] : '',
		slug,
		slugs: [...row.topics],
		topic: topics[0] ?? '',
		difficulty: '',
		source,
		sourceGroup: row.short,
		bucket: '',
		bucketGroup: '',
		why: '',
		tags: [],
		vi: row.vi,
		href: row.judge ?? row.statement ?? archive,
		links: [
			...link('judge', row.judge, true),
			...link('statement', row.statement, true),
			...link('solution', row.solution, true),
			...link('archive', archive && `${archive}#${row.id}`, false),
		],
		search: buildSearch([
			row.name,
			row.short,
			row.seriesName,
			String(row.year),
			row.round,
			round,
			`${row.short} ${row.year}`,
			...(row.contestShort ? [row.contestShort, `${row.contestShort} ${row.year}`] : []),
			row.num,
			'official contest',
			...row.topics,
			...topics,
		]),
		year: row.year,
		topics,
		...(row.stat ? { stat: row.stat } : {}),
	};
}

export function buildItems(repo: RepoRow[], external: ExternalRow[], base: string, lang: Lang, contest: ContestRow[] = []): Item[] {
	const items = [...repo.map((r) => normalizeRepo(r, base, lang)), ...external.map((r) => normalizeExternal(r))];
	// Contest tasks name their topics by the labels the notes and external problems already use.
	const labels = new Map<string, string>();
	for (const i of items) if (!labels.has(i.slug)) labels.set(i.slug, i.topic);
	return [...items, ...contest.map((r) => normalizeContest(r, base, lang, labels))];
}

// ------------------------------------------------------------------ filter + sort

export function statusOf(item: Item, log: StatusLog): Status | '' {
	return log[item.id] ?? '';
}

function matchStatus(filter: StatusFilter, status: Status | ''): boolean {
	if (!filter) return true;
	if (filter === 'new') return status === '';
	if (filter === 'logged') return status !== '';
	return status === filter;
}

export function matches(item: Item, state: FinderState, log: StatusLog, terms = searchTerms(state.q)): boolean {
	if (state.kind && item.kind !== state.kind) return false;
	// A topic counts every problem tagged with it, also notes whose primary topic is in another area.
	if (state.topic) {
		if (!item.slugs.includes(state.topic)) return false;
	} else if (state.area && item.area !== state.area) return false;
	if (state.difficulty && item.difficulty !== state.difficulty) return false;
	if (state.source && (state.source === VI_SOURCE ? !item.vi : item.sourceGroup !== state.source)) return false;
	if (state.bucket && item.bucketGroup !== state.bucket) return false;
	if (state.year && String(item.year ?? '') !== state.year) return false;
	if (!matchStatus(state.status, statusOf(item, log))) return false;
	return terms.every((t) => item.search.includes(t));
}

export function searchTerms(q: string): string[] {
	return fold(q).split(/\s+/).filter(Boolean);
}

function rank(list: readonly string[], value: string): number {
	const i = list.indexOf(value);
	return i === -1 ? list.length : i;
}

/** Resume first (attempted, todo), then fresh problems, then review material. */
const QUEUE_STATUS: (Status | '')[] = ['attempted', 'todo', '', 'solved', 'reviewed'];

export function difficultyRank(d: string): number {
	return rank(DIFFICULTIES, d);
}

function bucketRank(item: Item): number {
	// Repo notes are worked examples: queue them with the core set. Official contest tasks are full-strength
	// contest problems with no practice set: they come after every set, "other" included.
	if (item.kind === 'contest') return MAIN_BUCKETS.length + 1;
	return item.kind === 'repo' ? rank(MAIN_BUCKETS, 'core') : rank(MAIN_BUCKETS, item.bucketGroup);
}

function byTopic(a: Item, b: Item): number {
	return a.area.localeCompare(b.area) || a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title);
}

/** Small deterministic hash so "random" order is stable until the user reshuffles. */
export function hash(text: string, seed: number): number {
	let h = (seed ^ 0x9e3779b9) >>> 0;
	for (let i = 0; i < text.length; i++) {
		h = Math.imul(h ^ text.charCodeAt(i), 0x5bd1e995) >>> 0;
		h ^= h >>> 15;
	}
	return h >>> 0;
}

export function sortItems(items: Item[], state: FinderState, log: StatusLog): Item[] {
	const queue = (a: Item, b: Item) =>
		rank(QUEUE_STATUS, statusOf(a, log)) - rank(QUEUE_STATUS, statusOf(b, log)) ||
		bucketRank(a) - bucketRank(b) ||
		difficultyRank(a.difficulty) - difficultyRank(b.difficulty) ||
		rank(KINDS, a.kind) - rank(KINDS, b.kind) ||
		(b.year ?? 0) - (a.year ?? 0) ||
		byTopic(a, b);
	const cmp: Record<SortKey, (a: Item, b: Item) => number> = {
		queue,
		difficulty: (a, b) => difficultyRank(a.difficulty) - difficultyRank(b.difficulty) || byTopic(a, b),
		topic: byTopic,
		source: (a, b) => a.sourceGroup.localeCompare(b.sourceGroup) || queue(a, b),
		random: (a, b) => hash(a.id, state.seed) - hash(b.id, state.seed) || a.id.localeCompare(b.id),
	};
	return [...items].sort(cmp[state.sort] ?? queue);
}

export function filterAndSort(items: Item[], state: FinderState, log: StatusLog): Item[] {
	const terms = searchTerms(state.q);
	return sortItems(
		items.filter((it) => matches(it, state, log, terms)),
		state,
		log,
	);
}

export function sizeLimit(size: string, total: number): number {
	if (size === 'all') return total;
	const n = Number.parseInt(size, 10);
	return Number.isFinite(n) && n > 0 ? n : 10;
}

// ------------------------------------------------------------------ facets

export interface Option {
	value: string;
	count: number;
	label: string;
}

export function countBy<T>(items: T[], key: (item: T) => string): Map<string, number> {
	const out = new Map<string, number>();
	for (const it of items) {
		const k = key(it);
		if (k) out.set(k, (out.get(k) ?? 0) + 1);
	}
	return out;
}

export function areaOptions(items: Item[]): Option[] {
	return [...countBy(items, (i) => i.area)].map(([value, count]) => ({ value, count, label: value })).sort((a, b) => a.value.localeCompare(b.value));
}

/**
 * Topics (by slug) inside the selected area, labeled by their human topic name. A problem counts for every topic
 * it is tagged with, so the counts match what the Topic filter shows. `names` (slug -> label) labels topics that
 * only appear as secondary tags.
 */
export function topicOptions(items: Item[], area: string, names: Map<string, string> = new Map()): Option[] {
	const labels = new Map<string, string>();
	const counts = new Map<string, number>();
	for (const i of items) {
		if (!labels.has(i.slug)) labels.set(i.slug, i.topic);
		for (const s of i.slugs) {
			if (area && s.split('/')[0] !== area) continue;
			counts.set(s, (counts.get(s) ?? 0) + 1);
		}
	}
	return [...counts]
		.map(([value, count]) => ({ value, count, label: labels.get(value) ?? names.get(value) ?? value.split('/').pop() ?? value }))
		.sort((a, b) => a.label.localeCompare(b.label));
}

// ------------------------------------------------------------------ topic cards

export interface TopicSource {
	label: string;
	url: string;
	kind: string;
}

/** One entry of data/topic-catalog.json (scripts/generate_problem_catalog.py). */
export interface TopicCard {
	title: string;
	summary?: string;
	topic_path?: string;
	ladder_path?: string;
	microtopics?: string[];
	learning?: TopicSource[];
	practice?: TopicSource[];
	follow_up?: TopicSource[];
	companions?: { label: string; path: string; kind: string }[];
	repo_problems?: number;
	external_problems?: number;
}

/** "Graphs -> BFS And DFS" -> "BFS And DFS". */
export function topicCardName(card: TopicCard | undefined, slug: string): string {
	return topicLabel(card?.title, slug);
}

export function sourceOptions(items: Item[]): Option[] {
	return [...countBy(items, (i) => i.sourceGroup)]
		.map(([value, count]) => ({ value, count, label: value }))
		.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export function difficultyOptions(items: Item[]): Option[] {
	const counts = countBy(items, (i) => i.difficulty);
	return [...counts]
		.map(([value, count]) => ({ value, count, label: value }))
		.sort((a, b) => difficultyRank(a.value) - difficultyRank(b.value) || a.value.localeCompare(b.value));
}

/** Contest years, newest first (only official contest tasks carry a year). */
export function yearOptions(items: Item[]): Option[] {
	return [...countBy(items, (i) => (i.year ? String(i.year) : ''))]
		.map(([value, count]) => ({ value, count, label: value }))
		.sort((a, b) => Number(b.value) - Number(a.value));
}

export function bucketOptions(items: Item[]): Option[] {
	const counts = countBy(items, (i) => i.bucketGroup);
	const order = [...MAIN_BUCKETS, 'other'] as string[];
	return [...counts].map(([value, count]) => ({ value, count, label: value })).sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value));
}

// ------------------------------------------------------------------ presets

export type PresetName = 'attempted' | 'todo' | 'review' | 'warmup' | 'core' | 'challenge';
export const PRESETS: PresetName[] = ['attempted', 'todo', 'review', 'warmup', 'core', 'challenge'];

const PRESET_FILTERS: Record<PresetName, Partial<FinderState>> = {
	attempted: { status: 'attempted' },
	todo: { status: 'todo' },
	review: { status: 'solved' },
	warmup: { difficulty: 'easy', status: 'new' },
	core: { kind: 'external', bucket: 'core', status: 'new' },
	challenge: { kind: 'external', bucket: 'challenge' },
};

const FILTER_KEYS = ['q', 'kind', 'status', 'area', 'topic', 'difficulty', 'source', 'bucket', 'year'] as const;

/** A preset clears every filter, then sets its own; sort and session size are kept. */
export function applyPreset(name: PresetName, current: FinderState): FinderState {
	return { ...clearFilters(current), ...PRESET_FILTERS[name] };
}

export function clearFilters(current: FinderState): FinderState {
	return { ...DEFAULT_STATE, sort: current.sort, size: current.size, seed: current.seed };
}

export function activePreset(state: FinderState): PresetName | '' {
	for (const name of PRESETS) {
		const p = PRESET_FILTERS[name];
		if (FILTER_KEYS.every((k) => (state[k] || '') === ((p[k] as string | undefined) ?? ''))) return name;
	}
	return '';
}

export function presetCount(name: PresetName, items: Item[], log: StatusLog): number {
	const state = { ...DEFAULT_STATE, ...PRESET_FILTERS[name] };
	return items.reduce((n, it) => n + (matches(it, state, log, []) ? 1 : 0), 0);
}

export function activeFilterCount(state: FinderState): number {
	return FILTER_KEYS.filter((k) => state[k]).length;
}

/**
 * Which empty state to show when the list has no results: 'empty' when the reader filters by their own marks
 * (To do, Attempted, or anything marked) but has not marked any problem yet, so there is nothing to clear;
 * 'no-results' otherwise (a filter combination matched nothing).
 */
export function emptyKind(state: FinderState, log: StatusLog): 'empty' | 'no-results' {
	const ownList = state.status === 'todo' || state.status === 'attempted' || state.status === 'logged';
	return ownList && Object.keys(log).length === 0 ? 'empty' : 'no-results';
}

// ------------------------------------------------------------------ status log

// LOG_KEY and parseLog live in progress.ts, shared with the ProblemList "Done" boxes and the ladder belt.
export { LOG_KEY, parseLog } from './progress';

export function setStatus(log: StatusLog, id: string, status: Status | ''): StatusLog {
	const next = { ...log };
	if (status) next[id] = status;
	else delete next[id];
	return next;
}

export function logCounts(log: StatusLog, items: Item[]): Record<Status, number> {
	const ids = new Set(items.map((i) => i.id));
	const out: Record<Status, number> = { todo: 0, attempted: 0, solved: 0, reviewed: 0 };
	for (const [id, s] of Object.entries(log)) if (ids.has(id)) out[s]++;
	return out;
}

// ------------------------------------------------------------------ URL state

export function stateFromParams(params: URLSearchParams): FinderState {
	const pick = <T extends string>(key: string, allowed: readonly T[] | null, fallback: T): T => {
		const v = params.get(key);
		if (v === null) return fallback;
		return allowed && !allowed.includes(v as T) ? fallback : (v as T);
	};
	return {
		q: params.get('q') ?? '',
		kind: pick('kind', ['', ...KINDS] as const, ''),
		status: pick('status', ['', 'new', 'logged', ...STATUSES] as const, ''),
		area: params.get('area') ?? '',
		topic: params.get('topic') ?? '',
		difficulty: params.get('difficulty') ?? '',
		source: params.get('source') ?? '',
		bucket: params.get('bucket') ?? '',
		year: /^\d{4}$/.test(params.get('year') ?? '') ? params.get('year')! : '',
		sort: pick('sort', SORTS, 'queue'),
		size: pick('size', SIZES, '10'),
		seed: Number.parseInt(params.get('seed') ?? '', 10) || 1,
	};
}

export function stateToParams(state: FinderState): URLSearchParams {
	const params = new URLSearchParams();
	for (const k of FILTER_KEYS) if (state[k]) params.set(k, state[k]);
	if (state.sort !== DEFAULT_STATE.sort) params.set('sort', state.sort);
	if (state.size !== DEFAULT_STATE.size) params.set('size', state.size);
	if (state.sort === 'random') params.set('seed', String(state.seed));
	return params;
}
