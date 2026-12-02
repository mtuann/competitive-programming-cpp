/**
 * graph-algo engine: shared types.
 *
 * A page describes one algorithm with a `GraphAlgoDef` (code, messages, example, a generator `run`)
 * and the engine draws everything else: the graph, the side panels, the legend, the input editor,
 * the share link and the static (no-JS) frame. See README.md.
 */
import type { Mark } from '../../kit/marks';
import type { Lang, LText, Messages, Step } from '../../kit/types';
import type { Panel } from '../../kit/panels';

export type { Lang, Mark, Messages, Step };

export type { LText } from '../../kit/types';
export { tr } from '../../kit/types';
/* Panels are shared by every engine: kit/panels.ts, drawn by kit/Panels.svelte. */
export type { ArrayPanel, ChipsPanel, ForestPanel, Panel, PqPanel, QueuePanel, TablePanel, TextPanel } from '../../kit/panels';

export interface LegendItem {
	mark: Mark;
	label: LText;
}

/* ------------------------------------------------------------------ graph input and state */

export interface GEdgeIn {
	u: number;
	v: number;
	/** Weight (1 for unweighted graphs). */
	w: number;
}

export interface GraphInput {
	n: number;
	directed: boolean;
	weighted: boolean;
	edges: GEdgeIn[];
}

export interface GAState {
	/** One entry per node 0..n-1. */
	nodes: { mark?: Mark; sub?: string }[];
	/** One entry per input edge (same index as GraphInput.edges). `label` overrides the weight text. */
	edges: { mark?: Mark; label?: string; dashed?: boolean }[];
	/** Side panels, drawn in order (next to the graph when wide, under it on phones). */
	panels: Panel[];
	/** Replaces the definition's legend for this step. */
	legend?: LegendItem[];
	/** Machine-readable results (tests, pages that print the answer). Not drawn. */
	result?: Record<string, unknown>;
}

export type GAStep = Step<GAState>;

export interface Selector {
	/** Key in the `sel` object passed to `run` (e.g. "source"). */
	id: string;
	label: LText;
	default?: number;
}

export interface GraphAlgoDef {
	/** Short id, used in the share hash (`#ga-<key>=...`). Unique per page. */
	key: string;
	title?: LText;
	/** Code panel text (extract it from templates/ with `extractBlock`). */
	code: string;
	messages: Messages;
	directed: boolean;
	weighted: boolean;
	/** Example from the article. */
	example: GraphInput;
	/** Hand positions in [0,1]² for the example (used only while the example is shown). */
	positions?: { x: number; y: number }[];
	/** auto: layered for DAGs, circle otherwise. bfs: BFS layers from the first selector. */
	layout?: 'auto' | 'bfs' | 'circle';
	/** Node pickers (source, target, ...). Values are node ids. */
	selectors?: Selector[];
	/** Extra input check (e.g. "weights must be ≥ 0"); return a message or null. */
	check?: (g: GraphInput) => LText | null;
	/** Random input; defaults to a small connected graph respecting directed/weighted/check. */
	random?: (rand: () => number) => GraphInput;
	legend: LegendItem[];
	/**
	 * Label of node 0 (default 0). With 1 the drawing, the node pickers and the edge editor show 1..n, matching a
	 * page whose code uses vertices 1..n; `run` still receives 0-based ids, so messages and panels add the base themselves.
	 */
	base?: 0 | 1;
	/** Weight range accepted by the editor (default 1..20 for weighted graphs). */
	weightRange?: [number, number];
	run: (g: GraphInput, sel: Record<string, number>) => Iterable<GAStep>;
}

/* ------------------------------------------------------------------ helpers for generators */

export interface Arc {
	to: number;
	w: number;
	/** Index of the input edge (for edge marks). */
	id: number;
}

/** Adjacency lists in input order; undirected edges appear in both lists. */
export function adjacency(g: GraphInput): Arc[][] {
	const adj: Arc[][] = Array.from({ length: g.n }, () => []);
	g.edges.forEach((e, id) => {
		adj[e.u].push({ to: e.v, w: e.w, id });
		if (!g.directed) adj[e.v].push({ to: e.u, w: e.w, id });
	});
	return adj;
}

/**
 * Mutable drawing state for a generator: set marks / subs, then `yield c.step(...)`, which snapshots
 * everything (arrays are copied, so later changes do not leak into earlier steps).
 */
export class Canvas {
	mark: (Mark | undefined)[];
	sub: (string | undefined)[];
	edgeMark: (Mark | undefined)[];
	edgeLabel: (string | undefined)[];
	constructor(public g: GraphInput) {
		this.mark = Array(g.n).fill(undefined);
		this.sub = Array(g.n).fill(undefined);
		this.edgeMark = Array(g.edges.length).fill(undefined);
		this.edgeLabel = Array(g.edges.length).fill(undefined);
	}
	step(
		msg: string,
		opt: {
			line?: number;
			vars?: Record<string, string | number>;
			args?: Record<string, string | number>;
			panels?: Panel[];
			legend?: LegendItem[];
			result?: Record<string, unknown>;
			/** Temporary marks for this step only (do not change the canvas). */
			nodeMarks?: Record<number, Mark | undefined>;
			edgeMarks?: Record<number, Mark | undefined>;
		} = {},
	): GAStep {
		const nodes = this.mark.map((m, v) => ({ mark: opt.nodeMarks && v in opt.nodeMarks ? opt.nodeMarks[v] : m, sub: this.sub[v] }));
		const edges = this.edgeMark.map((m, i) => ({ mark: opt.edgeMarks && i in opt.edgeMarks ? opt.edgeMarks[i] : m, label: this.edgeLabel[i] }));
		return {
			state: { nodes, edges, panels: clone(opt.panels ?? []), legend: opt.legend, result: opt.result && clone(opt.result) },
			line: opt.line,
			msg,
			vars: opt.vars,
			args: opt.args,
		};
	}
}

export function clone<T>(x: T): T {
	return structuredClone(x);
}

/** Format a distance: INF for unreachable. */
export const fmtDist = (d: number) => (Number.isFinite(d) ? String(d) : '∞');
