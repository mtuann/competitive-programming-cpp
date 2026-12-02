/**
 * Code-panel helpers shared by every step engine: cut a block out of a repository template, find the
 * line a step executes, check message tables. Pure TypeScript, no DOM.
 */

/** 1-based line of the first line containing `needle` at or after line `after` (1-based); 0 when absent. */
export function lineOf(code: string, needle: string, after = 0): number {
	const lines = code.split('\n');
	for (let i = Math.max(0, after - 1); i < lines.length; i += 1) if (lines[i].includes(needle)) return i + 1;
	return 0;
}

/**
 * Builds a `line(needle)` lookup that throws on a missing needle, so a template edit that breaks the code
 * panel fails loudly in vitest instead of silently highlighting nothing.
 */
export function lineFinder(code: string): (needle: string) => number {
	return (needle: string) => {
		const line = lineOf(code, needle);
		if (line === 0) throw new Error(`code panel: needle not found: ${needle}`);
		return line;
	};
}

/** Builds a `{ name: line }` table from `{ name: needle }`; `[a, b]` finds `b` at or after the line of `a`. */
export function lineTable<K extends string>(code: string, needles: Record<K, string | [string, string]>): Record<K, number> {
	const out = {} as Record<K, number>;
	for (const [k, n] of Object.entries(needles) as [K, string | [string, string]][]) {
		out[k] = typeof n === 'string' ? lineOf(code, n) : lineOf(code, n[1], lineOf(code, n[0]));
	}
	return out;
}

/** Removes the common leading indentation (for a method cut out of a struct). */
export function dedent(code: string): string {
	const lines = code.split('\n');
	const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
	return lines.map((l) => l.slice(Number.isFinite(pad) ? pad : 0)).join('\n');
}

/**
 * Cuts a block out of a template and removes its common indentation.
 *
 * - `extractBlock(t, start)`: from the line containing `start` to the brace that closes the first `{`
 *   opened from there (one function, struct or method).
 * - `extractBlock(t, start, end, inclusive?)`: from the line containing `start` up to the first later line
 *   containing `end` (that line included only when `inclusive`); trailing blank lines are dropped.
 *
 * Returns the whole template when a needle is missing, so a renamed template still shows something
 * (tests catch it through `lineFinder`).
 */
export function extractBlock(template: string, start: string, end?: string, inclusive = false): string {
	const lines = template.split('\n');
	const a = lines.findIndex((l) => l.includes(start));
	if (a < 0) return template;
	let body: string[] | undefined;
	if (end !== undefined) {
		const b = lines.findIndex((l, i) => i > a && l.includes(end));
		if (b < 0) return template;
		body = lines.slice(a, inclusive ? b + 1 : b);
		while (body.length && body[body.length - 1].trim() === '') body.pop();
	} else {
		let depth = 0;
		let seen = false;
		for (let i = a; i < lines.length && !body; i++) {
			for (const ch of lines[i]) {
				if (ch === '{') (depth += 1), (seen = true);
				else if (ch === '}') depth -= 1;
			}
			if (seen && depth === 0) body = lines.slice(a, i + 1);
		}
		body ??= lines.slice(a);
	}
	return dedent(body.join('\n'));
}

/** Clamp an index into [0, length - 1]. */
export const clampIndex = (i: number, length: number) => Math.min(Math.max(Math.trunc(i) || 0, 0), Math.max(length - 1, 0));

/** Every message key used by `steps` must exist in both tables; returns the missing keys (for tests). */
export function missingMessages(steps: { msg: string }[], messages: Record<'en' | 'vi', Record<string, string>>): string[] {
	const out = new Set<string>();
	for (const s of steps) for (const lang of ['en', 'vi'] as const) if (!(s.msg in messages[lang])) out.add(`${lang}:${s.msg}`);
	const en = Object.keys(messages.en).sort().join('|');
	const vi = Object.keys(messages.vi).sort().join('|');
	if (en !== vi) out.add('en/vi key sets differ');
	return [...out];
}
