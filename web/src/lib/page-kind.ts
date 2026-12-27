/**
 * What kind of page a docs id is, for the pages that get their own layout, and the split of a problem note's metadata
 * list from its rendered body (overrides/MarkdownContent.astro). Pure, tested in page-kind.test.ts.
 */

export type PageKind = 'note' | 'sheet' | 'cheatsheet' | 'self-check';

/** The kind of a page id (EN or VI), or undefined. The C++ / STL reference is not a "Choose By Signal" cheatsheet. */
export function pageKind(id: string): PageKind | undefined {
	const route = id.replace(/^vi\//, '').replace(/\/$/, '');
	if (/^practice\/ladders\/[^/]+\/[^/]+\/[^/]+$/.test(route)) return 'note';
	if (/^notebook\/[^/]+-hot-sheet$/.test(route)) return 'sheet';
	if (/^notebook\/[^/]+-cheatsheet$/.test(route) && route !== 'notebook/cpp-stl-cheatsheet') return 'cheatsheet';
	if (/^practice\/self-checks\/level-\d+$/.test(route)) return 'self-check';
	return undefined;
}

export interface NoteMeta {
	/** The metadata <ul>, without its first item (the title, which is the page title). */
	list: string;
	/** The body after the list. */
	rest: string;
	judge: string;
	url: string;
	/** "easy" | "medium" | "hard" */
	difficulty: string;
}

const text = (html: string) => html.replace(/<[^>]+>/g, '').trim();

/** Split the leading metadata list off a rendered note; undefined when the body does not start with one. */
export function splitNoteMeta(html: string): NoteMeta | undefined {
	const start = html.indexOf('<ul');
	const firstHeading = html.search(/<h2[\s>]/);
	if (start < 0 || (firstHeading >= 0 && start > firstHeading)) return undefined;
	// The end of the outer list: some notes nest a list inside it.
	let depth = 0;
	let end = -1;
	for (const m of html.slice(start).matchAll(/<(\/?)ul[\s>]/g)) {
		depth += m[1] ? -1 : 1;
		if (depth === 0) {
			end = start + m.index + '</ul>'.length;
			break;
		}
	}
	if (end < 0) return undefined;
	const list = html.slice(start, end);
	const items = [...list.matchAll(/<li>([\s\S]*?)(?=<li>|<\/ul>)/g)].map((m) => m[1]);
	/** Value of the first item whose label matches. */
	const item = (label: RegExp) => items.find((i) => label.test(text(i)));
	const value = (label: RegExp) => text(item(label) ?? '').replace(label, '').trim();
	const judge = value(/^(Judge \/ source|Judge \/ nguồn):/);
	const url = /href="([^"]+)"/.exec(item(/^(Original URL|Link gốc):/) ?? '')?.[1];
	if (!judge || !url) return undefined;
	return {
		list: list.replace(/<li>\s*(?:Title|Tên bài):[\s\S]*?(?=<li>)/, ''),
		rest: html.slice(0, start) + html.slice(end),
		judge,
		url,
		difficulty: value(/^(Difficulty|Độ khó):/),
	};
}
