/**
 * Reads the header comment of a template file (templates/<area>/<name>.cpp):
 *
 *     // Template: BFS
 *     // Signal: unweighted shortest path or layer exploration on a graph/grid.
 *     // Assumes: ...            (a field may continue on the next comment lines)
 *     // Complexity: O(n + m).
 *
 * A line with another label ("State: ...", "Note: ...") starts a field of its own, which the library does not show.
 * `Use when` may stand without a colon ("// Use when the array is static ..."). A file without `Signal:` is described by it.
 * Files without a `Template:` line still get a summary: the first sentences of their first comment block.
 * Used by TemplateCatalog.astro, so the Template Library lists every template without a hand-kept list.
 */

export interface TemplateHeader {
	/** `Template:` value, or '' when the file has none. */
	name: string;
	/** `Signal:` value, else the `Use when` value, else the first sentences of the first comment block. */
	signal: string;
	complexity: string;
	/** Site routes from `Topic:` links (e.g. "topics/graphs/bfs-dfs"). */
	topics: string[];
}

const KEYS = ['Template', 'Signal', 'Use when', 'Assumes', 'Exposes', 'Complexity', 'Main trap', 'Demo input', 'Demo output', 'Links'];
const FIELD = new RegExp(`^(?:(${KEYS.join('|')}):|(Use when)\\b)\\s*(.*)$`);
/** Any other label at the start of a comment line ("State:", "Recurrence (0/1):") also ends the field above it. */
const OTHER = /^([A-Z][\w' ]{2,30}(?:\([^)]*\))?):\s*(.*)$/;
const SITE = /https:\/\/mtuann\.github\.io\/competitive-programming-cpp\/([^\s)]*)/;

/** The first run of `//` comment lines, without the `//` and with blank-looking lines kept as ''. */
function firstCommentBlock(code: string): string[] {
	const lines = code.replace(/\r\n/g, '\n').split('\n');
	const out: string[] = [];
	let started = false;
	for (const raw of lines.slice(0, 80)) {
		const line = raw.trim();
		if (line.startsWith('//')) {
			started = true;
			out.push(line.replace(/^\/\/\s?/, ''));
		} else if (started) break;
	}
	return out;
}

function clip(text: string, max = 220): string {
	const t = text.replace(/\s+/g, ' ').trim();
	if (t.length <= max) return t;
	const cut = t.slice(0, max);
	const stop = cut.lastIndexOf('. ');
	return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** A name in two parts, for a list one can scan: "prefix sum 2D", or "hash map" + " (open addressing)" / ", with ...". */
export function splitName(name: string): [string, string] {
	const m = /^(.{3,}?)((?:,| \(|:| with ).*)$/.exec(name);
	return m ? [m[1], m[2]] : [name, ''];
}

export function parseTemplateHeader(code: string): TemplateHeader {
	const block = firstCommentBlock(code);
	const fields = new Map<string, string>();
	const intro: string[] = [];
	const topics: string[] = [];
	let current = '';
	for (const line of block) {
		const site = SITE.exec(line);
		if (/^\s*Topic:/.test(line) && site) topics.push(site[1].replace(/\/+$/, '').split('#')[0]);
		const m = FIELD.exec(line);
		const other = m || !current ? null : OTHER.exec(line);
		if (m && !/^\s/.test(line)) {
			current = m[1] ?? m[2];
			fields.set(current, m[3]);
		} else if (other) {
			current = other[1];
			fields.set(current, other[2]);
		} else if (current) {
			if (current !== 'Links') fields.set(current, `${fields.get(current)} ${line.trim()}`);
		} else intro.push(line);
	}
	const name = (fields.get('Template') ?? '').trim();
	const signal = fields.get('Signal') ?? fields.get('Use when') ?? (name ? '' : intro.join(' '));
	return { name: clip(name, 240), signal: clip(signal), complexity: clip(fields.get('Complexity') ?? '', 120), topics };
}
