import { engineLabels, type InputError } from './labels';
import type { GraphInput } from './types';

export const MAX_N = 10;
export const MAX_M = 20;

export interface ParseOptions {
	directed: boolean;
	weighted: boolean;
	maxN?: number;
	maxM?: number;
	weightRange?: [number, number];
	/** Label of node 0 in the text (0 by default; 1 for pages whose vertices are 1..n). */
	base?: 0 | 1;
}

export type ParseResult = { ok: true; graph: GraphInput } | { ok: false; error: InputError };

const fail = (error: InputError): ParseResult => ({ ok: false, error });

/**
 * Parses an edge list: tokens `u-v` (or `u>v`) and, for weighted graphs, `u-v:w`, separated by spaces,
 * commas, semicolons or new lines. An optional `n=7` token adds isolated nodes up to 6.
 * Directed graphs read `u-v` as u → v. Errors are returned (never thrown) in both page languages.
 * With `base: 1` the text uses labels 1..n (`1-2 2-3`); the returned graph is always 0-based inside.
 */
export function parseGraph(text: string, opt: ParseOptions): ParseResult {
	const maxN = opt.maxN ?? MAX_N;
	const maxM = opt.maxM ?? MAX_M;
	const [lo, hi] = opt.weightRange ?? [1, 20];
	const b = opt.base ?? 0;
	const tokens = text.split(/[\s,;]+/).filter(Boolean);
	let n = 0;
	const edges: GraphInput['edges'] = [];
	const seen = new Set<string>();
	for (const t of tokens) {
		const nm = /^n=(\d+)$/i.exec(t);
		if (nm) {
			const v = Number(nm[1]);
			if (v < 1 || v > maxN) return fail((l) => engineLabels[l].err.badN(maxN));
			n = Math.max(n, v);
			continue;
		}
		const m = /^(\d+)\s*[->]\s*(\d+)(?::(-?\d+))?$/.exec(t);
		if (!m) {
			if (/^(\d+)[->](\d+):/.test(t)) return fail((l) => engineLabels[l].err.weight(t, lo, hi));
			return fail((l) => engineLabels[l].err.badToken(t, opt.weighted, b));
		}
		const u = Number(m[1]) - b;
		const v = Number(m[2]) - b;
		for (const x of [u, v]) if (x < 0 || x >= maxN) return fail((l) => engineLabels[l].err.nodeRange(x + b, maxN, b));
		if (u === v) return fail((l) => engineLabels[l].err.selfLoop(t));
		let w = 1;
		if (opt.weighted) {
			if (m[3] === undefined) return fail((l) => engineLabels[l].err.missingWeight(t));
			w = Number(m[3]);
			if (!Number.isInteger(w) || w < lo || w > hi) return fail((l) => engineLabels[l].err.weight(t, lo, hi));
		}
		const key = opt.directed ? `${u}>${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`;
		if (seen.has(key)) return fail((l) => engineLabels[l].err.duplicate(t));
		seen.add(key);
		edges.push({ u, v, w });
		if (edges.length > maxM) return fail((l) => engineLabels[l].err.tooMany(maxM));
		n = Math.max(n, u + 1, v + 1);
	}
	if (edges.length === 0) return fail((l) => engineLabels[l].err.empty(b));
	return { ok: true, graph: { n, directed: opt.directed, weighted: opt.weighted, edges } };
}

/** Inverse of parseGraph (adds `n=` only when the last nodes are isolated); `base` as in ParseOptions. */
export function formatGraph(g: GraphInput, base: 0 | 1 = 0): string {
	const body = g.edges.map((e) => `${e.u + base}-${e.v + base}${g.weighted ? `:${e.w}` : ''}`);
	const used = Math.max(0, ...g.edges.map((e) => Math.max(e.u, e.v) + 1));
	if (g.n > used) body.unshift(`n=${g.n}`);
	return body.join(' ');
}

export const sameGraph = (a: GraphInput, b: GraphInput) => formatGraph(a) === formatGraph(b) && a.directed === b.directed;

/**
 * Default random input: a connected graph on 5..8 nodes (random spanning tree + a few extra edges).
 * Directed graphs orient every edge from the smaller id to the larger one: a DAG in which node 0 reaches
 * every node (so a source-0 run is never degenerate); `cyclic` adds one back edge.
 */
export function randomGraph(rand: () => number, opt: ParseOptions & { cyclic?: boolean }): GraphInput {
	const n = 5 + Math.floor(rand() * 4);
	const r = (k: number) => Math.floor(rand() * k);
	const [lo, hi] = opt.weightRange ?? [1, 20];
	const pairs = new Map<string, [number, number]>();
	const add = (a: number, b: number) => {
		if (a === b) return;
		const [x, y] = [Math.min(a, b), Math.max(a, b)];
		pairs.set(`${Math.min(x, y)}-${Math.max(x, y)}`, [x, y]);
	};
	for (let i = 1; i < n; i += 1) add(i, Math.max(0, i - 1 - r(3)));
	const extra = 2 + r(3);
	for (let k = 0; k < extra; k += 1) add(r(n), r(n));
	const edges = [...pairs.values()]
		.slice(0, opt.maxM ?? MAX_M)
		.sort((a, b) => a[0] - b[0] || a[1] - b[1])
		.map(([u, v]) => ({ u, v, w: opt.weighted ? lo + r(Math.min(hi, 9) - lo + 1) : 1 }));
	if (opt.directed && opt.cyclic && edges.length) {
		const e = edges[r(edges.length)];
		edges.push({ u: e.v, v: e.u, w: e.w });
	}
	return { n, directed: opt.directed, weighted: opt.weighted, edges };
}
