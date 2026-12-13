/**
 * Kinds of notebook pages, decided by the file name (web/src/content/docs/notebook/<name>.mdx):
 * `*-cheatsheet` = cheatsheet, `*-hot-sheet` = hot sheet, anything else = workflow.
 * scripts/build_sidebar.py uses the same rule and the same order file (src/lib/notebook-order.json).
 */
import order from '../../lib/notebook-order.json';

export type NotebookKind = 'cheatsheet' | 'hot-sheet' | 'workflow';

export function notebookKind(name: string): NotebookKind {
	if (name.endsWith('-cheatsheet')) return 'cheatsheet';
	if (name.endsWith('-hot-sheet')) return 'hot-sheet';
	return 'workflow';
}

/** Listed pages first, in notebook-order.json order; the rest alphabetically. */
export function notebookSort(kind: NotebookKind, names: string[]): string[] {
	const listed: string[] = kind === 'cheatsheet' ? order.cheatsheet : kind === 'workflow' ? order.workflow : [];
	const rank = (n: string) => (listed.includes(n) ? listed.indexOf(n) : listed.length);
	return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export interface AreaDef {
	slug: string;
	en: string;
	vi: string;
	folders: string[];
	cheatsheet?: string;
	parts?: { cheatsheet?: string }[];
}

export interface AreaRow {
	slug: string;
	label: string;
	/** Area overview route, e.g. "topics/graphs". */
	overview: string;
	/** Cheatsheet page names (notebook/<name>) that exist: the area's own, then those of its parts. */
	cheatsheets: string[];
}

/**
 * One row per Learn area of levels.json, in its order: the label, the overview of its first topic folder and the
 * cheatsheets that exist (`exists(name)`), so an area whose cheatsheet is not written yet still gets a row.
 */
export function areaRows(areas: AreaDef[], lang: 'en' | 'vi', exists: (name: string) => boolean): AreaRow[] {
	return areas.map((a) => {
		const names = [a.cheatsheet, ...(a.parts ?? []).map((p) => p.cheatsheet)].filter((n): n is string => !!n);
		return {
			slug: a.slug,
			label: lang === 'vi' ? a.vi : a.en,
			overview: `topics/${a.folders[0]}`,
			cheatsheets: [...new Set(names)].filter(exists),
		};
	});
}
