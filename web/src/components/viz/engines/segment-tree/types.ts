/**
 * segment-tree engine: the tree shape (recursive 1-indexed or iterative bottom-up), its drawing layout,
 * the frame model a demo yields, and `SegCanvas`, a mutable drawing state that snapshots into frames.
 * Pure TypeScript: no Svelte, no DOM.
 */
import type { Mark } from '../../kit/marks';
import type { Chip, LegendItem, Stat } from '../../kit/stepper/demo';
import type { Panel } from '../../kit/panels';
import type { Step } from '../../kit/types';

export type { Chip, LegendItem, Mark, Panel, Stat };

/* ------------------------------------------------------------------ shape */

/**
 * `recursive`: node 1 is the root, node v has children 2v and 2v + 1, each node owns a contiguous
 * interval. `iterative`: the bottom-up layout of size 2n, leaf i is node n + i, node v = 2v ⊕ 2v + 1.
 */
export type StLayout = 'recursive' | 'iterative';
/**
 * How the recursive layout splits a node: `closed` = the repo templates' `tm = (tl + tr) / 2` on [tl, tr] (left child
 * [tl, tm]), `half` = `mid = (lx + rx) / 2` on a half-open [lx, rx). With 1-based closed ranges the split of [1, n] is the
 * same as `closed` on 0-based positions, so a 1-based tree is `shapeOf(n, 'recursive', 'closed', 1)`.
 */
export type StSplit = 'half' | 'closed';

export interface StShapeNode {
	id: number;
	/** Covered array indices, inclusive (for a wrapped iterative node: the smallest and largest one). */
	l: number;
	r: number;
	/** Every covered index, increasing (contiguous except for wrapped iterative nodes when n is not a power of two). */
	cover: number[];
	parent: number | null;
	children: number[];
	depth: number;
	leaf: boolean;
}

export interface StShape {
	layout: StLayout;
	n: number;
	split: StSplit;
	/** Index of the first array element in labels (0 or 1). Node l / r / cover stay 0-based positions. */
	base: number;
	/** In id order. */
	nodes: StShapeNode[];
	byId: Map<number, StShapeNode>;
	root: number;
}

export function shapeOf(n: number, layout: StLayout = 'recursive', split: StSplit = 'half', base = 0): StShape {
	const nodes: StShapeNode[] = [];
	if (layout === 'recursive') {
		const rec = (v: number, l: number, r: number, parent: number | null, depth: number) => {
			const leaf = l === r;
			const node: StShapeNode = { id: v, l, r, cover: range(l, r), parent, children: leaf ? [] : [2 * v, 2 * v + 1], depth, leaf };
			nodes.push(node);
			if (leaf) return;
			const m = split === 'half' ? Math.floor((l + r + 1) / 2) : Math.floor((l + r) / 2) + 1; // right child starts at m
			rec(2 * v, l, m - 1, v, depth + 1);
			rec(2 * v + 1, m, r, v, depth + 1);
		};
		if (n > 0) rec(1, 0, n - 1, null, 0);
	} else {
		const cover: number[][] = [];
		for (let v = 2 * n - 1; v >= 1; v -= 1) cover[v] = v >= n ? [v - n] : [...cover[2 * v], ...cover[2 * v + 1]].sort((a, b) => a - b);
		const bottom = Math.floor(Math.log2(Math.max(1, 2 * n - 1)));
		for (let v = 1; v < 2 * n; v += 1) {
			const leaf = v >= n;
			nodes.push({
				id: v,
				l: cover[v][0],
				r: cover[v][cover[v].length - 1],
				cover: cover[v],
				parent: v > 1 ? v >> 1 : null,
				children: leaf ? [] : [2 * v, 2 * v + 1],
				depth: leaf ? bottom : Math.floor(Math.log2(v)),
				leaf,
			});
		}
		nodes.sort((a, b) => a.id - b.id);
	}
	return { layout, n, split, base, nodes, byId: new Map(nodes.map((x) => [x.id, x])), root: 1 };
}

const range = (l: number, r: number) => Array.from({ length: r - l + 1 }, (_, i) => l + i);

/** True when the node's covered indices are one block (always, except wrapped iterative nodes). */
export const contiguous = (x: StShapeNode) => x.cover.length === x.r - x.l + 1;

/** The interval text of a node: `[l,r]` (closed), `[l,r+1)` (half), a leaf's index, or `{0,3,4}` when wrapped; indices shifted by `base`. */
export function intervalText(x: StShapeNode, style: 'closed' | 'half', base = 0): string {
	const l = x.l + base;
	const r = x.r + base;
	if (x.leaf) return String(l);
	if (!contiguous(x)) return `{${x.cover.map((i) => i + base).join(',')}}`;
	return style === 'half' ? `[${l},${r + 1})` : `[${l},${r}]`;
}

/* ------------------------------------------------------------------ layout (pure, tested) */

/** Gap between array cells; equal to kit/ArrayStrip's so the leaves line up over the strip. */
export const CELL_GAP = 6;
export const NODE_H = 40;
export const LEVEL_H = 66;
/** Room above the first level for the title and the tag / id row. */
export const TOP = 34;

export interface NodeBox {
	x: number;
	y: number;
	w: number;
}
export interface StLayoutResult {
	cellW: number;
	boxes: Map<number, NodeBox>;
	width: number;
	height: number;
	/** Width of the array strip under the tree (≤ width). */
	stripWidth: number;
	/** x of the left edge of array cell i. */
	cellX: (i: number) => number;
}

const textW = (s: string, px: number) => s.length * px;

/**
 * Positions every node: leaves centered over their array cell, recursive nodes centered over their interval
 * (width capped by the interval so one level never overlaps), iterative inner nodes over their children's
 * mean x with a left-to-right sweep that separates wrapped nodes.
 */
export function layoutShape(shape: StShape, values: Record<number, string | number | undefined>, array: (string | number)[], interval: 'closed' | 'half'): StLayoutResult {
	const widest = Math.max(1, ...array.map((v) => String(v).length), ...shape.nodes.filter((x) => x.leaf).map((x) => String(values[x.id] ?? '').length));
	const W = Math.max(34, Math.ceil(14 + widest * 8.6));
	const cellX = (i: number) => 1 + i * (W + CELL_GAP);
	const span = (l: number, r: number) => (r - l + 1) * (W + CELL_GAP) - CELL_GAP;
	const need = (x: StShapeNode) => Math.ceil(Math.max(W, textW(String(values[x.id] ?? ''), 8.8) + 12, textW(intervalText(x, interval, shape.base), 6.3) + 12, 56));
	const boxes = new Map<number, NodeBox>();
	const yOf = (d: number) => TOP + d * LEVEL_H;
	if (shape.layout === 'recursive') {
		for (const x of shape.nodes) {
			const w = x.leaf ? W : Math.min(span(x.l, x.r), need(x));
			boxes.set(x.id, { x: cellX(x.l) + span(x.l, x.r) / 2, y: yOf(x.depth), w });
		}
	} else {
		for (let v = 2 * shape.n - 1; v >= 1; v -= 1) {
			const x = shape.byId.get(v)!;
			if (x.leaf) boxes.set(v, { x: cellX(x.l) + W / 2, y: yOf(x.depth), w: W });
			else {
				const a = boxes.get(2 * v)!;
				const b = boxes.get(2 * v + 1)!;
				const w = contiguous(x) ? Math.min(span(x.l, x.r), need(x)) : need(x);
				boxes.set(v, { x: (a.x + b.x) / 2, y: yOf(x.depth), w });
			}
		}
		// separate nodes of one level (only wrapped nodes can collide)
		const levels = new Map<number, number[]>();
		for (const x of shape.nodes) levels.set(x.depth, [...(levels.get(x.depth) ?? []), x.id]);
		for (const ids of levels.values()) {
			const row = ids.map((id) => boxes.get(id)!).sort((p, q) => p.x - q.x);
			for (let k = 1; k < row.length; k += 1) {
				const min = row[k - 1].x + row[k - 1].w / 2 + 4 + row[k].w / 2;
				if (row[k].x < min) row[k].x = min;
			}
		}
	}
	const stripWidth = shape.n * (W + CELL_GAP) - CELL_GAP + 2;
	let right = stripWidth;
	let depth = 0;
	for (const b of boxes.values()) right = Math.max(right, b.x + b.w / 2 + 1);
	for (const x of shape.nodes) depth = Math.max(depth, x.depth);
	return { cellW: W, boxes, width: Math.ceil(right), height: yOf(depth) + NODE_H + 4, stripWidth, cellX };
}

/* ------------------------------------------------------------------ frame */

export interface StNodeTag {
	text: string;
	mark?: Mark;
}

export interface StFrame {
	shape: StShape;
	/** Title above the tree ("sum tree", "max tree"). */
	title?: string;
	/** Sub-label style of inner nodes (match the code: the repo templates are half-open). */
	interval?: 'closed' | 'half';
	/** Node value by id; a missing value draws an empty box (not built yet). */
	values: Record<number, string | number>;
	marks?: Record<number, Mark | undefined>;
	/** Mark of the edge parent → node, keyed by the child id. */
	edgeMarks?: Record<number, Mark | undefined>;
	/** Lazy tag badge above the node's top-right corner ("+3"). */
	tags?: Record<number, StNodeTag | undefined>;
	/** Text replacing the node id above its top-left corner (e.g. the iterative pointers "l", "r"). */
	pointers?: Record<number, StNodeTag | undefined>;
	array: {
		title?: string;
		values: (string | number)[];
		marks?: Record<number, Mark | undefined>;
		/** Inclusive cell range drawn as a bracket (the query). */
		bracket?: { from: number; to: number; label?: string; mark?: Mark } | null;
		pointers?: { at: number; label: string; mark?: Mark }[];
	};
	/** The answer accumulator: one chip per used node, plus the running value in the title. */
	acc?: { title: string; items: Chip[] };
	/** The recursion stack, bottom first. */
	stack?: { title: string; items: Chip[] };
	panels?: Panel[];
	stats?: Stat[];
	legend?: LegendItem[];
	/** Machine-readable results for tests and pages. Not drawn. */
	result?: Record<string, unknown>;
}

export type StStep = Step<StFrame>;

/** Mutable drawing state for a generator; `frame()` snapshots it (arrays and records are copied). */
export class SegCanvas {
	values: Record<number, string | number> = {};
	marks: Record<number, Mark | undefined> = {};
	edgeMarks: Record<number, Mark | undefined> = {};
	tags: Record<number, StNodeTag | undefined> = {};
	constructor(
		public shape: StShape,
		public base: Pick<StFrame, 'title' | 'interval' | 'legend'> = {},
	) {}
	node(id: number) {
		return this.shape.byId.get(id)!;
	}
	/** Clears node and edge marks (values and tags stay). */
	clearMarks() {
		this.marks = {};
		this.edgeMarks = {};
	}
	/** Marks the node and (unless `edge` is false) the edge parent → node with the same mark. */
	mark(id: number, m: Mark | undefined, edge = true) {
		this.marks[id] = m;
		if (edge) this.edgeMarks[id] = m;
	}
	frame(rest: Omit<StFrame, 'shape' | 'values'> & { values?: StFrame['values'] }): StFrame {
		return {
			...this.base,
			...rest,
			shape: this.shape,
			values: { ...(rest.values ?? this.values) },
			marks: { ...this.marks, ...rest.marks },
			edgeMarks: { ...this.edgeMarks, ...rest.edgeMarks },
			tags: { ...this.tags, ...rest.tags },
			array: { ...rest.array, values: [...rest.array.values], marks: { ...rest.array.marks } },
			acc: rest.acc && { title: rest.acc.title, items: rest.acc.items.map((c) => ({ ...c })) },
			stack: rest.stack && { title: rest.stack.title, items: rest.stack.items.map((c) => ({ ...c })) },
		};
	}
}

/* ------------------------------------------------------------------ helpers for demos and tests */

export type Op = 'sum' | 'min' | 'max';
export const combine = (op: Op, a: number, b: number) => (op === 'sum' ? a + b : op === 'min' ? Math.min(a, b) : Math.max(a, b));
export const identity = (op: Op) => (op === 'sum' ? 0 : op === 'min' ? Infinity : -Infinity);
export const showNum = (v: number) => (v === Infinity ? '∞' : v === -Infinity ? '-∞' : String(v));

/** Brute-force fold of a[l..r) (half-open). */
export function bruteFold(op: Op, a: number[], l: number, r: number): number {
	let acc = identity(op);
	for (let i = l; i < r; i += 1) acc = combine(op, acc, a[i]);
	return acc;
}

/** Every node value of a recursive or iterative tree built over `a`. */
export function buildValues(shape: StShape, op: Op, a: number[]): Record<number, number> {
	const out: Record<number, number> = {};
	for (const x of shape.nodes) out[x.id] = x.cover.reduce((acc, i) => combine(op, acc, a[i]), identity(op));
	return out;
}
