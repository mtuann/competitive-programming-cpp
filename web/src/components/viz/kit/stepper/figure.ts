import type { Mark } from '../marks';
import { format, type Lang, type Messages, type Step } from '../types';
import { clampIndex } from './code';

export const MARK_ORDER: Mark[] = ['active', 'visited', 'done', 'candidate', 'bad', 'range', 'muted'];

/** Which step a static figure shows: a 0-based index, negative from the end (-1 = last), or 'last'. */
export type StepAt = number | 'last';

/** Step `at` (negative counts from the end: -1 = last; 'last' = -1). Out-of-range indices are clamped. */
export function pickStep<T>(steps: T[], at: StepAt): T | undefined {
	if (steps.length === 0) return undefined;
	const k = at === 'last' ? -1 : at;
	return steps[clampIndex(k < 0 ? steps.length + k : k, steps.length)];
}

/** The step's message in `lang`, with {vars} filled in; the key itself when no table is given. */
export function stepCaption<S>(step: Step<S> | undefined, lang: Lang, messages?: Messages): string {
	if (!step) return '';
	return format(messages?.[lang]?.[step.msg] ?? step.msg, { ...step.vars, ...step.args });
}

/** Legend rows for the marks present, in the shared order, labelled from an engine table. */
export function legendFor(used: Iterable<Mark>, labels: Partial<Record<Mark, string>>): { mark: Mark; label: string }[] {
	const set = new Set(used);
	return MARK_ORDER.filter((m) => set.has(m)).map((m) => ({ mark: m, label: labels[m] ?? m }));
}

export type LegendItems = (Mark | { mark: Mark; label: string })[];

/** Normalise a page-supplied legend (bare marks get the engine label). */
export function normaliseLegend(items: LegendItems, labels: Partial<Record<Mark, string>>): { mark: Mark; label: string }[] {
	return items.map((it) => (typeof it === 'string' ? { mark: it, label: labels[it] ?? it } : it));
}
