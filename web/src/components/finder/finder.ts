/**
 * Problem Finder: pure data logic (normalize catalogs, filter, sort, presets, training log, URL state).
 * The Svelte component only renders what these functions return.
 */

export type Lang = 'en' | 'vi';
export type Kind = 'repo' | 'external';
export type Status = 'todo' | 'attempted' | 'solved' | 'reviewed';
export type StatusFilter = '' | 'new' | 'logged' | Status;
export type SortKey = 'queue' | 'difficulty' | 'topic' | 'source' | 'random';
export type LinkKey = 'note' | 'tutorial' | 'ladder' | 'judge' | 'code' | 'problem';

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
}

export interface FinderState {
	q: string;
	kind: '' | Kind;
	status: StatusFilter;
	area: string;
	topic: string;
	difficulty: string;
	source: string;
	bucket: string;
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
		id: `r:${row.code}`,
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
		id: `x:${slug}|${row.title}|${row.url ?? ''}`,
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

export function buildItems(repo: RepoRow[], external: ExternalRow[], base: string, lang: Lang): Item[] {
	return [...repo.map((r) => normalizeRepo(r, base, lang)), ...external.map((r) => normalizeExternal(r))];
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
	if (state.source && item.sourceGroup !== state.source) return false;
	if (state.bucket && item.bucketGroup !== state.bucket) return false;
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
	// Repo notes are worked examples: queue them with the core set.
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
		(a.kind === b.kind ? 0 : a.kind === 'repo' ? -1 : 1) ||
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
 * Topics (by slug) inside the selected area, labelled by their human topic name. A problem counts for every topic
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

const FILTER_KEYS = ['q', 'kind', 'status', 'area', 'topic', 'difficulty', 'source', 'bucket'] as const;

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

// ------------------------------------------------------------------ status log

export const LOG_KEY = 'cp-finder-log-v1';

export function parseLog(raw: string | null): StatusLog {
	if (!raw) return {};
	try {
		const data = JSON.parse(raw) as unknown;
		if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
		const out: StatusLog = {};
		for (const [id, s] of Object.entries(data as Record<string, unknown>)) {
			if (typeof s === 'string' && (STATUSES as string[]).includes(s)) out[id] = s as Status;
		}
		return out;
	} catch {
		return {};
	}
}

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
		kind: pick('kind', ['', 'repo', 'external'] as const, ''),
		status: pick('status', ['', 'new', 'logged', ...STATUSES] as const, ''),
		area: params.get('area') ?? '',
		topic: params.get('topic') ?? '',
		difficulty: params.get('difficulty') ?? '',
		source: params.get('source') ?? '',
		bucket: params.get('bucket') ?? '',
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
