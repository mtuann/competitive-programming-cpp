/**
 * tree-ops engine: shared types and helpers for rooted-tree algorithms (DFS order, subtree DP, LCA, rerooting).
 * Panels and LText come from the kit (via graph-algo/types); code helpers from kit/stepper/code.
 */
import type { Mark } from '../../kit/marks';
import type { Lang, Messages, Step } from '../../kit/types';
import { clone, type LText, type LegendItem, type Panel, type Selector } from '../graph-algo/types';

export type { Lang, LText, LegendItem, Mark, Messages, Panel, Selector, Step };
export { tr } from '../graph-algo/types';

export interface TreeInput {
	n: number;
	/** parent[root] = -1. */
	parent: number[];
	root: number;
}

export interface TONode {
	mark?: Mark;
	/** Second line inside the node (dp value, "sz=3"). */
	sub?: string;
	/** Small tag above the node (tin/tout, depth). */
	badge?: string;
	/** Mark of the edge parent → this node. */
	edgeMark?: Mark;
}

export interface TOState {
	nodes: TONode[];
	/** Dashed arrows (binary-lifting jumps, "go to" hints). */
	extra?: { from: number; to: number; mark?: Mark; label?: string }[];
	panels: Panel[];
	legend?: LegendItem[];
	/** Machine-readable results for tests and pages. Not drawn. */
	result?: Record<string, unknown>;
}

export type TOStep = Step<TOState>;

export interface TreeOpsDef {
	/** Share hash key (`#to-<key>=`), unique per page. */
	key: string;
	title?: LText;
	code: string;
	messages: Messages;
	example: TreeInput;
	/** Node pickers (e.g. the two query nodes of LCA). */
	selectors?: Selector[];
	/** Extra check of an input tree; return a message or null. */
	check?: (t: TreeInput) => LText | null;
	random?: (rand: () => number) => TreeInput;
	legend: LegendItem[];
	/**
	 * Label of node 0 (default 0). With 1 the drawing, the node pickers and the tree editor show 1..n (root's parent 0),
	 * matching a page whose code uses vertices 1..n; `run` still receives 0-based ids.
	 */
	base?: 0 | 1;
	run: (t: TreeInput, sel: Record<string, number>) => Iterable<TOStep>;
}

/* ------------------------------------------------------------------ tree helpers */

/** Children lists in increasing id order. */
export function childrenOf(t: TreeInput): number[][] {
	const ch: number[][] = Array.from({ length: t.n }, () => []);
	t.parent.forEach((p, v) => p >= 0 && ch[p].push(v));
	return ch;
}

/** Neighbours (children and parent) in increasing id order, like an adjacency list built from sorted edges. */
export function neighboursOf(t: TreeInput): number[][] {
	const nb: number[][] = Array.from({ length: t.n }, () => []);
	t.parent.forEach((p, v) => {
		if (p >= 0) {
			nb[p].push(v);
			nb[v].push(p);
		}
	});
	return nb.map((l) => l.sort((a, b) => a - b));
}

export function depthsOf(t: TreeInput): number[] {
	const d = Array(t.n).fill(-1);
	const get = (v: number): number => (d[v] >= 0 ? d[v] : (d[v] = t.parent[v] < 0 ? 0 : get(t.parent[v]) + 1));
	for (let v = 0; v < t.n; v += 1) get(v);
	return d;
}

/** Path a → b through the LCA: the node list, its LCA, and the child ids whose parent edge is on the path. */
export function pathBetween(t: TreeInput, a: number, b: number): { nodes: number[]; lca: number; edges: number[] } {
	const d = depthsOf(t);
	const left: number[] = [];
	const right: number[] = [];
	let x = a;
	let y = b;
	while (d[x] > d[y]) (left.push(x), (x = t.parent[x]));
	while (d[y] > d[x]) (right.push(y), (y = t.parent[y]));
	while (x !== y) {
		left.push(x);
		right.push(y);
		x = t.parent[x];
		y = t.parent[y];
	}
	return { nodes: [...left, x, ...right.reverse()], lca: x, edges: [...left, ...right] };
}

/** Mutable drawing state for a generator; `step()` snapshots it. */
export class TreeCanvas {
	mark: (Mark | undefined)[];
	sub: (string | undefined)[];
	badge: (string | undefined)[];
	edgeMark: (Mark | undefined)[];
	constructor(public t: TreeInput) {
		this.mark = Array(t.n).fill(undefined);
		this.sub = Array(t.n).fill(undefined);
		this.badge = Array(t.n).fill(undefined);
		this.edgeMark = Array(t.n).fill(undefined);
	}
	/** Marks every node and parent edge on the path a → b. */
	markPath(a: number, b: number, mark: Mark) {
		const p = pathBetween(this.t, a, b);
		p.nodes.forEach((v) => (this.mark[v] = mark));
		p.edges.forEach((v) => (this.edgeMark[v] = mark));
		return p;
	}
	step(
		msg: string,
		opt: {
			line?: number;
			vars?: Record<string, string | number>;
			args?: Record<string, string | number>;
			panels?: Panel[];
			extra?: TOState['extra'];
			legend?: LegendItem[];
			result?: Record<string, unknown>;
			/** Marks for this step only. */
			nodeMarks?: Record<number, Mark | undefined>;
			edgeMarks?: Record<number, Mark | undefined>;
		} = {},
	): TOStep {
		const nodes = this.mark.map((m, v) => ({
			mark: opt.nodeMarks && v in opt.nodeMarks ? opt.nodeMarks[v] : m,
			sub: this.sub[v],
			badge: this.badge[v],
			edgeMark: opt.edgeMarks && v in opt.edgeMarks ? opt.edgeMarks[v] : this.edgeMark[v],
		}));
		return {
			state: { nodes, extra: opt.extra && clone(opt.extra), panels: clone(opt.panels ?? []), legend: opt.legend, result: opt.result && clone(opt.result) },
			line: opt.line,
			msg,
			vars: opt.vars,
			args: opt.args,
		};
	}
}
