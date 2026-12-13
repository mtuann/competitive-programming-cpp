/**
 * Build-time only: judge URL → the repo's solved note of that problem, with the note's own statement summary
 * (EN "## Statement Summary", VI "## Tóm tắt đề"). ProblemList uses it so every listed problem shows a summary
 * from one source: the note when the problem has one, data/problem-summaries.json otherwise.
 */
import catalog from '../../../../data/problem-catalog.json';
import { canonicalUrl } from '../finder/progress';

const raw = import.meta.glob('/src/content/docs/**/practice/ladders/**/*.mdx', { query: '?raw', import: 'default', eager: true }) as Record<
	string,
	string
>;

const HEADING = { en: '## Statement Summary', vi: '## Tóm tắt đề' } as const;

/** The body of the `## Statement Summary` section (up to the next H2), or undefined. */
export function statementSummary(src: string, lang: 'en' | 'vi'): string | undefined {
	const lines = src.split('\n');
	const start = lines.findIndex((l) => l.trim() === HEADING[lang]);
	if (start < 0) return undefined;
	let end = lines.length;
	for (let i = start + 1; i < lines.length; i++)
		if (lines[i].startsWith('## ')) {
			end = i;
			break;
		}
	const body = lines.slice(start + 1, end).join('\n').trim();
	return body || undefined;
}

export interface NoteInfo {
	path: string; // e.g. practice/ladders/foundations/binary-search/factorymachines
	summary?: string;
}

const cache: Partial<Record<'en' | 'vi', Map<string, NoteInfo>>> = {};

export function notesByUrl(lang: 'en' | 'vi'): Map<string, NoteInfo> {
	const hit = cache[lang];
	if (hit) return hit;
	const map = new Map<string, NoteInfo>();
	for (const row of catalog as { judge_url?: string; note_path?: string }[]) {
		if (!row.judge_url || !row.note_path) continue;
		const file = `/src/content/docs/${lang === 'vi' ? 'vi/' : ''}${row.note_path}.mdx`;
		const src = raw[file] ?? raw[`/src/content/docs/${row.note_path}.mdx`];
		map.set(canonicalUrl(row.judge_url), { path: row.note_path, summary: src ? statementSummary(src, lang) : undefined });
	}
	cache[lang] = map;
	return map;
}
