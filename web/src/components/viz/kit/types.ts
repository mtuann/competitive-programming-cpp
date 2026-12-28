/**
 * Visualizer kit: an algorithm is a generator that yields Steps.
 * The Player owns playback; a per-algorithm renderer only draws `step.state`.
 */

export type Lang = 'en' | 'vi';

export interface Step<S> {
	/** Everything the renderer needs to draw this moment. */
	state: S;
	/** 1-based line in the code panel that is executing, if any. */
	line?: number;
	/** Message key; resolved through the visualizer's message table for the page locale. */
	msg: string;
	/** Values for the variables panel; also interpolated into the message as {name}. */
	vars?: Record<string, string | number>;
	/** Extra values for the message only (not shown in the variables panel). */
	args?: Record<string, string | number>;
}

/** Per-locale message templates: { en: { key: 'text with {var}' }, vi: {...} }. */
export type Messages = Record<Lang, Record<string, string>>;

export function format(template: string, vars: Record<string, string | number> = {}): string {
	return template.replace(/\{(\w+(?:\[\w+\])?)\}/g, (_, name: string) => (name in vars ? String(vars[name]) : `{${name}}`));
}

/** English count noun for a message argument: `plural(1, 'block')` = "1 block". Vietnamese has no plural form. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function collect<S>(gen: Iterable<Step<S>>, limit = 10_000): Step<S>[] {
	const out: Step<S>[] = [];
	for (const step of gen) {
		out.push(step);
		if (out.length >= limit) break;
	}
	return out;
}

/** Text that is either language-neutral ("dist", "pq") or given in both page languages. */
export type LText = string | Record<Lang, string>;

export const tr = (t: LText | undefined, lang: Lang): string => (t === undefined ? '' : typeof t === 'string' ? t : t[lang]);
