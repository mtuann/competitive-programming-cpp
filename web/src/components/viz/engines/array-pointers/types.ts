/**
 * array-pointers engine: the drawing model. One frame = aligned rows of cells sharing one column grid
 * (array, prefix, diff, a pattern shifted under a text, a stack/deque strip), plus counters,
 * chip panels and a legend. A demo's generator yields `Step<ApFrame>`.
 */
import type { Mark } from '../../kit/marks';
import type { Chip, ChipPanel as Panel, LegendItem, Stat } from '../../kit/stepper/demo';

export type { Chip, LegendItem, Stat };

export interface ApPointer {
	/** 0-based position in the row's `values` (the row `offset` is added for drawing). */
	at: number;
	label: string;
	mark?: Mark;
}

/** Inclusive range [from, to] drawn as a bracket above the row; overlapping brackets stack. */
export interface ApBracket {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
}

/** Curved arrow above the row from cell `from` to cell `to` (e.g. "next greater", "j = pi[j-1]"). */
export interface ApArc {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
}

export interface ApRow {
	title?: string;
	values: (string | number)[];
	marks?: Record<number, Mark | undefined>;
	/** Small second line inside each cell (e.g. the index stored on a stack). */
	subs?: (string | number | undefined)[];
	pointers?: ApPointer[];
	brackets?: ApBracket[];
	arcs?: ApArc[];
	/** Shift the row right by this many columns (align a pattern under text[i..]). Default 0. */
	offset?: number;
	/** Number under cell 0; null hides indices. Default 0. Indices count from the row's own start. */
	indexBase?: number | null;
	/** Text shown in a dashed cell when `values` is empty (e.g. "empty stack"). */
	empty?: string;
}

export type ApPanel = Panel;

export interface ApFrame {
	rows: ApRow[];
	stats?: Stat[];
	panels?: ApPanel[];
	legend?: LegendItem[];
}

/** Marks for every index in `idx` set to `mark` (helper for generators). */
export function markAll(idx: Iterable<number>, mark: Mark, into: Record<number, Mark | undefined> = {}) {
	for (const i of idx) into[i] = mark;
	return into;
}

/** Marks for an inclusive range. */
export function markRange(from: number, to: number, mark: Mark, into: Record<number, Mark | undefined> = {}) {
	for (let i = from; i <= to; i++) into[i] = mark;
	return into;
}

// ---- layout (pure, tested) ------------------------------------------------------------------------

/** Assigns stacking levels to brackets: level 0 is closest to the cells; overlapping ones go higher. */
export function bracketLevels(brackets: ApBracket[]): number[] {
	const order = brackets.map((b, i) => ({ i, len: b.to - b.from })).sort((a, b) => a.len - b.len);
	const levels = new Array<number>(brackets.length).fill(0);
	const placed: { from: number; to: number; level: number }[] = [];
	for (const { i } of order) {
		const b = brackets[i];
		let level = 0;
		while (placed.some((p) => p.level === level && !(p.to < b.from || b.to < p.from))) level++;
		levels[i] = level;
		placed.push({ from: b.from, to: b.to, level });
	}
	return levels;
}
