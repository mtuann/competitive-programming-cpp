/**
 * dp-table engine: types and helpers for "fill a DP table step by step".
 * A page writes a generator that yields Step<DpTableState>; DpTable.svelte plays it, DpTableView.svelte
 * draws one state (also without JS), DpTableFigure.svelte draws one chosen step as a static figure.
 */
import type { Mark } from '../../kit/marks';

/** [row, col]; a 1D table is a single row (row 0). */
export type Cell = readonly [number, number];

export interface DpRead {
	at: Cell;
	/** Short text on the arrow (e.g. "+v", "skip", "+1"). */
	label?: string;
	/** Cell mark; defaults to 'visited'. Use 'bad' for an option that is impossible. */
	mark?: Mark;
	/** The option the max/min picked: the cell stays 'visited', its arrow is drawn green ('done'). */
	chosen?: boolean;
	/**
	 * Mark of this read's arrow only (the cell keeps `mark`). Default: 'done' when `chosen`, else `mark`
	 * ('visited'). E.g. a blue cell whose arrow is drawn red because the option was rejected.
	 */
	arrowMark?: Mark;
}

export interface DpArrow {
	from: Cell;
	to: Cell;
	label?: string;
	mark?: Mark;
}

export interface DpTableState {
	/** cells[r][c]; null = not computed yet (drawn empty). */
	cells: (string | number | null)[][];
	rowHeaders?: (string | number)[];
	colHeaders?: (string | number)[];
	/** Axis names drawn in the top-left corner, e.g. "i \\ w". */
	corner?: string;
	title?: string;
	/** The cell being computed now (amber). */
	active?: Cell | null;
	/** Cells the transition reads (blue); an arrow is drawn from each to `active` unless `arrows` is given. */
	reads?: DpRead[];
	/** Explicit arrows (replace the automatic read -> active arrows). */
	arrows?: DpArrow[];
	/** Answer path / final answer cells (green). */
	path?: Cell[];
	/** Rejected cells (red), e.g. an option that does not fit. */
	bad?: Cell[];
	/** Highlight a whole row / column as the range in focus (e.g. the current item). */
	focusRow?: number | null;
	focusCol?: number | null;
	/** Fade out cells that are not part of the problem (e.g. j < w[i] in 1D knapsack). */
	muted?: Cell[];
	/** Any other per-cell mark, keyed "r,c" (wins over everything above except active). */
	marks?: Record<string, Mark | undefined>;
}

export const key = (c: Cell) => `${c[0]},${c[1]}`;

/** Per-cell mark with a fixed precedence: active > marks > path > bad > reads > muted > focus. */
export function cellMarks(s: DpTableState): Record<string, Mark> {
	const out: Record<string, Mark> = {};
	const rows = s.cells.length;
	const cols = Math.max(0, ...s.cells.map((r) => r.length));
	if (s.focusRow !== undefined && s.focusRow !== null) for (let c = 0; c < cols; c++) out[`${s.focusRow},${c}`] = 'range';
	if (s.focusCol !== undefined && s.focusCol !== null) for (let r = 0; r < rows; r++) out[`${r},${s.focusCol}`] = 'range';
	for (const c of s.muted ?? []) out[key(c)] = 'muted';
	for (const r of s.reads ?? []) out[key(r.at)] = r.mark ?? 'visited';
	for (const c of s.bad ?? []) out[key(c)] = 'bad';
	for (const c of s.path ?? []) out[key(c)] = 'done';
	for (const [k, m] of Object.entries(s.marks ?? {})) if (m) out[k] = m;
	if (s.active) out[key(s.active)] = 'active';
	return out;
}

/** Arrows to draw: explicit ones, else one per read pointing at the active cell. */
export function arrowsOf(s: DpTableState): DpArrow[] {
	if (s.arrows) return s.arrows;
	if (!s.active) return [];
	return (s.reads ?? []).map((r) => ({ from: r.at, to: s.active!, label: r.label, mark: r.arrowMark ?? (r.chosen ? 'done' : (r.mark ?? 'visited')) }));
}

/** An empty rows × cols table. */
export function emptyTable(rows: number, cols: number): (string | number | null)[][] {
	return Array.from({ length: rows }, () => Array<string | number | null>(cols).fill(null));
}

/** Deep copy of a table (states must be snapshots). */
export const copyTable = <T>(t: T[][]): T[][] => t.map((r) => [...r]);

/** Marks that a state uses, in legend order (so pages can build a Legend that lists only what is drawn). */
export function marksUsed(steps: { state: DpTableState }[]): Mark[] {
	const used = new Set<Mark>();
	for (const st of steps) for (const m of Object.values(cellMarks(st.state))) used.add(m);
	return (['active', 'visited', 'done', 'bad', 'range', 'candidate', 'muted'] as Mark[]).filter((m) => used.has(m));
}
