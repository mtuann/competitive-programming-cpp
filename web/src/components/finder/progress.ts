/**
 * Reader progress kept in this browser only (localStorage), shared by the Problem Finder, the ProblemList "Done"
 * boxes on topic pages, the ladder belt and the "learned" toggle at the end of topic pages.
 *
 * - LOG_KEY "cp-finder-log-v1": `{ [itemId]: "todo" | "attempted" | "solved" | "reviewed" }`.
 *   Item ids: `r:<CODE>` (repo note), `x:<slug>|<title>|<url>` (external catalog), `c:<id>` (official contest task),
 *   and `u:<canonical url>`, written next to them by every Done box and every Finder mark.
 *   A problem can have several ids: its status is the strongest one (`stronger`).
 * - LEARNED_KEY "cp-learned-v1": `{ [pageKey]: "YYYY-MM-DD" }`, pageKey = route without locale and slashes,
 *   e.g. "topics/data-structures/dsu" (EN and VI share it).
 *
 * Kept free of other imports so the small page scripts that use it stay small.
 */
export type Status = 'todo' | 'attempted' | 'solved' | 'reviewed';
export type StatusLog = Record<string, Status>;

export const STATUSES: Status[] = ['todo', 'attempted', 'solved', 'reviewed'];
export const LOG_KEY = 'cp-finder-log-v1';
export const LEARNED_KEY = 'cp-learned-v1';
/** Fired on window after a page script changes LOG_KEY (the `storage` event only reaches other tabs). */
export const PROGRESS_EVENT = 'cp-progress';

/** The Finder id of a repo note (problem-catalog.json row). Changing this loses every reader's marks. */
export const repoId = (row: { code: string }) => `r:${row.code}`;
/** The Finder id of an external catalog row. Changing this loses every reader's marks. */
export const externalId = (row: { slug: string; title: string; url?: string }) => `x:${row.slug}|${row.title}|${row.url ?? ''}`;

/** Same problem, same key: lowercase scheme and host, http → https, no trailing slash, no fragment. */
export function canonicalUrl(url: string): string {
	try {
		const u = new URL(url.trim());
		const path = u.pathname.replace(/\/+$/, '') || '/';
		return `https://${u.host.toLowerCase()}${path}${u.search}`;
	} catch {
		return url.trim();
	}
}

/** Before 2026-12-27 the Done box of a ladder entry that links to a repo note saved the relative link. Read only. */
export function legacyNoteIds(notePath: string | undefined): string[] {
	return notePath ? ['../../../', '../../../../'].map((up) => `u:${up}${notePath}/`) : [];
}

const RANK: Record<Status | '', number> = { '': 0, todo: 1, attempted: 2, solved: 3, reviewed: 4 };
export const stronger = <A extends Status | '', B extends Status | ''>(a: A, b: B): A | B => (RANK[b] > RANK[a] ? b : a);

/** canonical URL → every Finder id with that URL (a problem can sit in several topics' pools). */
export function buildUrlIndex(repo: { code: string; judge_url?: string }[], external: { slug: string; title: string; url?: string }[]): Map<string, string[]> {
	const index = new Map<string, string[]>();
	const add = (url: string | undefined, id: string) => {
		if (!url) return;
		const k = canonicalUrl(url);
		const ids = index.get(k);
		if (!ids) index.set(k, [id]);
		else if (!ids.includes(id)) ids.push(id);
	};
	for (const r of repo) add(r.judge_url, repoId(r));
	for (const r of external) add(r.url, externalId(r));
	return index;
}

/** The ids a ProblemList "Done" box writes: the Finder ids of its URL, or one `u:` id when no catalog has it. */
export function problemIds(url: string, index: Map<string, string[]>): string[] {
	return index.get(canonicalUrl(url)) ?? [`u:${canonicalUrl(url)}`];
}

export const isDone = (s: string | undefined) => s === 'solved' || s === 'reviewed';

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

/** Tick: every id not yet solved becomes "solved" ("reviewed" stays). Untick: solved/reviewed ids are cleared. */
export function setDone(log: StatusLog, ids: string[], done: boolean): StatusLog {
	const next = { ...log };
	for (const id of ids) {
		if (done && !isDone(next[id])) next[id] = 'solved';
		else if (!done && isDone(next[id])) delete next[id];
	}
	return next;
}

/** "vi/topics/graphs/lca/" or "/base/vi/topics/graphs/lca/" (with `base`) → "topics/graphs/lca". */
export function pageKey(path: string, base = '/'): string {
	let p = path;
	const b = base.replace(/\/+$/, '');
	if (b && p.startsWith(b + '/')) p = p.slice(b.length);
	return p.replace(/^\/+|\/+$/g, '').replace(/^vi(?:\/|$)/, '');
}

// ------------------------------------------------------------------ learned pages, export and import

/** pageKey → date the reader pressed "Learned this page". */
export type LearnedLog = Record<string, string>;

export function parseLearned(raw: string | null): LearnedLog {
	try {
		return cleanLearned(JSON.parse(raw || '{}'));
	} catch {
		return {};
	}
}

function cleanLearned(data: unknown): LearnedLog {
	const out: LearnedLog = {};
	if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
	for (const [key, date] of Object.entries(data)) if (typeof date === 'string' && date) out[key] = date;
	return out;
}

/** The file of the "Download" button. It holds the two logs as they are stored. */
export function progressFile(log: StatusLog, learned: LearnedLog, date: string): string {
	return JSON.stringify({ app: 'competitive-programming-cpp', version: 1, saved: date, [LOG_KEY]: log, [LEARNED_KEY]: learned }, null, '\t');
}

/** Reads such a file; undefined when it is not one. Unknown entries are dropped. */
export function parseProgressFile(text: string): { log: StatusLog; learned: LearnedLog } | undefined {
	try {
		const data = JSON.parse(text) as Record<string, unknown> | null;
		if (!data || typeof data !== 'object' || data.version !== 1 || !data[LOG_KEY] || !data[LEARNED_KEY]) return undefined;
		return { log: parseLog(JSON.stringify(data[LOG_KEY])), learned: cleanLearned(data[LEARNED_KEY]) };
	} catch {
		return undefined;
	}
}

/** Union of two logs; an id in both keeps the stronger status, so loading a file never takes a mark away. */
export function mergeLog(a: StatusLog, b: StatusLog): StatusLog {
	const out = { ...a };
	for (const [id, s] of Object.entries(b)) out[id] = out[id] ? stronger(out[id], s) : s;
	return out;
}

/** Union; a page in both keeps the earlier date. */
export function mergeLearned(a: LearnedLog, b: LearnedLog): LearnedLog {
	const out = { ...a };
	for (const [key, date] of Object.entries(b)) if (!out[key] || date < out[key]) out[key] = date;
	return out;
}
