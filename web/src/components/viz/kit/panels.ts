/**
 * Side panels drawn by kit/Panels.svelte next to an engine's main picture: queue, stack, priority queue,
 * array, table, forest, chips, text. Titles are `LText` ('dist' or { en, vi }).
 */
import type { Mark } from './marks';
import type { LText } from './types';
import type { Chip } from './stepper/demo';

export interface QueuePanel {
	/** queue: front on the left; stack: top on the right. */
	kind: 'queue' | 'stack';
	title: LText;
	items: (string | number)[];
	marks?: (Mark | undefined)[];
}
/** Priority queue drawn as a list sorted by key (smallest first, the top of a min-heap). */
export interface PqPanel {
	kind: 'pq';
	title: LText;
	/** Already in pop order; `key` is drawn big, `value` under it (e.g. key = dist, value = "→ 3"). */
	items: { key: string | number; value: string | number; mark?: Mark }[];
}
/** One labelled array (ArrayStrip). */
export interface ArrayPanel {
	kind: 'array';
	title: LText;
	values: (string | number)[];
	marks?: Record<number, Mark | undefined>;
	subs?: (string | number | undefined)[];
	/** Index under cell 0 (default 0); null hides indices. */
	indexBase?: number | null;
	pointers?: { at: number; label: string; mark?: Mark }[];
}
/** Several aligned arrays (dist / parent, tin / tout / sz, a jump table). Columns are usually nodes. */
export interface TablePanel {
	kind: 'table';
	title: LText;
	rows: (string | number)[][];
	rowHeaders: (string | number)[];
	/** Defaults to 0..cols-1. */
	colHeaders?: (string | number)[];
	/** Cell marks keyed "r,c". */
	marks?: Record<string, Mark | undefined>;
	colMarks?: Record<number, Mark | undefined>;
}
/** A forest (DSU parent pointers, a DFS tree). `directed: 'up'` draws child → parent arrows. */
export interface ForestPanel {
	kind: 'forest';
	title: LText;
	nodes: { id: number; parent: number | null; label: string | number; sub?: string; mark?: Mark; edgeMark?: Mark }[];
	directed?: boolean | 'down' | 'up';
}
/** Chips (wrapping HTML): a stack, a deque, an active set with long entries. */
export interface ChipsPanel {
	kind: 'chips';
	title: LText;
	items: Chip[];
	ends?: [string, string];
}
export interface TextPanel {
	kind: 'text';
	title: LText;
	text: LText;
}
export type Panel = QueuePanel | PqPanel | ArrayPanel | TablePanel | ForestPanel | ChipsPanel | TextPanel;
