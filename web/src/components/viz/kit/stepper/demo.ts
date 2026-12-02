/**
 * Field-based demos: the contract between an engine (array-pointers, timeline, geometry, ...) and a page.
 *
 * A page writes an `EngineDemo`: how to parse/format its input fields, an example, a random input, and a
 * generator yielding `Step<Frame>` where `Frame` is the engine's drawing model. `DemoPlayer.svelte` owns
 * the input editor, validation messages, the share link and playback; `DemoFigure.svelte` draws one step
 * statically. Engines that build their own controls use `StepPlayer.svelte` directly instead.
 */
import type { Mark } from '../marks';
import type { Lang, Messages, Step } from '../types';
import { collect } from '../types';
import { stepCaption } from './figure';

export { extractBlock, lineOf, lineTable, lineFinder } from './code';
export { pickStep } from './figure';
export { randInt, seeded } from './rng';

export type Localized = Record<Lang, string>;

/** One text input above the visual. */
export interface Field {
	key: string;
	label: Localized;
	/** Short format hint shown after the label, e.g. "integers, up to 16". */
	hint?: Localized;
	/** Layout: `narrow` for a single number, `grow` (default) for a list. */
	size?: 'narrow' | 'grow';
}

export type ParseResult<I> = { ok: true; value: I } | { ok: false; error: string };

export interface EngineDemo<I, F> {
	/** Hash key for the share link (`#<id>=<field1>~...~<step>`); unique on a page, [a-z0-9-]. */
	id: string;
	/** Code panel text; Step.line is 1-based into it. */
	code: string;
	/** Step messages (`en` and `vi` with identical keys). */
	messages: Messages;
	/** Validation error texts, keyed by the `error` returned from `parse`. */
	errors: Messages;
	fields: Field[];
	example: I;
	/** Random input; `rnd` returns floats in [0, 1) (Math.random in the browser, `seeded` in tests). */
	random: (rnd: () => number) => I;
	/** Input -> field texts (inverse of parse). */
	format: (input: I) => Record<string, string>;
	/** Field texts -> input or an error key. Must never throw. */
	parse: (raw: Record<string, string>) => ParseResult<I>;
	/** The algorithm: yields one Step per idea. `lang` lets frames carry localized titles. */
	run: (input: I, lang: Lang) => Iterable<Step<F>>;
}

/** Steps for an input, capped so a bad generator can never hang the page. */
export function stepsOf<I, F>(demo: EngineDemo<I, F>, input: I, lang: Lang, limit = 400): Step<F>[] {
	return collect(demo.run(input, lang), limit);
}

/** The narration line for a step in a language. */
export function captionOf<F>(messages: Messages, step: Step<F> | undefined, lang: Lang): string {
	return stepCaption(step, lang, messages);
}

/** The field texts of a demo input in field order (the parts of its share link). */
export const fieldParts = (fields: Field[], raw: Record<string, string>) => fields.map((f) => raw[f.key] ?? '');

/** Inverse of `fieldParts`; null when the count does not match the demo's fields. */
export function partsToFields(fields: Field[], parts: string[] | null): Record<string, string> | null {
	if (!parts || parts.length !== fields.length) return null;
	return Object.fromEntries(fields.map((f, i) => [f.key, parts[i].slice(0, 400)]));
}

// ---- parsing helpers shared by demos ------------------------------------------------------------

/** Splits "1, 2 3;4" into numbers; returns null on any non-number token. */
export function parseNumbers(raw: string): number[] | null {
	const tokens = raw.split(/[\s,;]+/).filter(Boolean);
	const out = tokens.map(Number);
	return out.some((v) => !Number.isFinite(v)) ? null : out;
}

/** Integer list with count and range limits; error keys: `empty`, `count`, `integer`, `range`. */
export function parseIntList(raw: string, opts: { min: number; max: number; minCount?: number; maxCount: number }): ParseResult<number[]> {
	const nums = parseNumbers(raw);
	if (nums === null) return { ok: false, error: 'integer' };
	if (nums.length === 0) return { ok: false, error: 'empty' };
	if (nums.length < (opts.minCount ?? 1) || nums.length > opts.maxCount) return { ok: false, error: 'count' };
	if (nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.some((v) => v < opts.min || v > opts.max)) return { ok: false, error: 'range' };
	return { ok: true, value: nums };
}

// ---- small shared drawing types (kit/Stats.svelte, kit/Chips.svelte) ----------------------------

/** A "label = value" counter under a visual. */
export interface Stat {
	label: string;
	value: string | number;
	mark?: Mark;
}

/** One chip in a chip panel (a stack entry, a deque entry, an active interval). */
export interface Chip {
	text: string;
	/** Small text under the chip (an index, a coordinate). */
	sub?: string;
	mark?: Mark;
}

/** A titled chip panel (stack, deque, active set). */
export interface ChipPanel {
	title: string;
	items: Chip[];
	/** Labels for the two ends, e.g. ["bottom", "top"]. */
	ends?: [string, string];
	empty?: string;
}

export type LegendItem = Mark | { mark: Mark; label: string };
