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
