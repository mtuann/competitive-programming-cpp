/**
 * timeline engine: intervals and events on a number line. One frame = labelled bars (one row per item),
 * an optional sweep line, vertical markers (e.g. last_finish), a row of event ticks (start ▲ / end ▼,
 * stacked in processing order at equal times), a result band row (merged intervals, coverage), chip
 * panels (active set), counters and a legend.
 */
import type { Mark } from '../../kit/marks';
import type { ChipPanel as Panel, LegendItem, Stat } from '../../kit/stepper/demo';

export type { LegendItem, Panel, Stat };

export interface TlItem {
	/** Short name drawn in the bar and the label column (e.g. "A"). */
	id: string;
	from: number;
	to: number;
	mark?: Mark;
	/** Text in the right-hand column (a key value, ✓ / ✗). */
	note?: string;
	noteMark?: Mark;
	/** Thin underline under the bar (e.g. "part of an optimal answer"). */
	underline?: Mark;
}

export interface TlMarker {
	at: number;
	label: string;
	mark?: Mark;
}

export interface TlEvent {
	at: number;
	kind: 'start' | 'end';
	/** Item id, drawn next to the tick. */
	item?: string;
	mark?: Mark;
}

export interface TlBand {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
}

export interface TlFrame {
	title?: string;
	items: TlItem[];
	/** true: labels read [a, b]; false (default): half-open [a, b). */
	closed?: boolean;
	/** Fixed axis range; default fits all items, markers and bands. */
	domain?: [number, number];
	/** The sweep line (drawn solid, labelled "t = ..."). */
	sweep?: TlMarker | null;
	markers?: TlMarker[];
	/** Events in processing order; equal times stack top-down in that order. */
	events?: TlEvent[];
	eventsTitle?: string;
	bands?: TlBand[];
	bandsTitle?: string;
	/** Header of the right-hand note column. */
	noteTitle?: string;
	/**
	 * Width of the right-hand note column in drawing units (default 34 when any note or noteTitle is set,
	 * else 10); 'auto' fits the longest note / noteTitle (at least 34).
	 */
	noteWidth?: number | 'auto';
	panels?: Panel[];
	stats?: Stat[];
	legend?: LegendItem[];
}

// ---- layout helpers (pure, tested) ------------------------------------------------------------------

export function domainOf(f: TlFrame): [number, number] {
	if (f.domain) return f.domain;
	const xs = [
		...f.items.flatMap((i) => [i.from, i.to]),
		...(f.markers ?? []).map((m) => m.at),
		...(f.bands ?? []).flatMap((b) => [b.from, b.to]),
		...(f.events ?? []).map((e) => e.at),
		...(f.sweep ? [f.sweep.at] : []),
	];
	if (!xs.length) return [0, 1];
	const lo = Math.min(...xs);
	const hi = Math.max(...xs);
	return hi > lo ? [lo, hi] : [lo - 1, hi + 1];
}

/** A "nice" tick step so ticks are at least `minPx` apart. */
export function tickStep(span: number, axisPx: number, minPx = 22): number {
	for (const base of [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]) if ((base / span) * axisPx >= minPx) return base;
	return Math.max(1, Math.ceil(span / 4));
}

/** Stack index of each event among earlier events at the same time. */
export function eventStacks(events: TlEvent[]): number[] {
	const seen = new Map<number, number>();
	return events.map((e) => {
		const k = seen.get(e.at) ?? 0;
		seen.set(e.at, k + 1);
		return k;
	});
}
