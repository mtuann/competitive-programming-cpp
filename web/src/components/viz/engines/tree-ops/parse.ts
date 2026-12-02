import { engineLabels, type InputError } from '../graph-algo/labels';
import type { TreeInput } from './types';

export const MAX_TREE_N = 15;

export type TreeParseResult = { ok: true; tree: TreeInput } | { ok: false; error: InputError };
const fail = (error: InputError): TreeParseResult => ({ ok: false, error });

/**
 * Parses a rooted tree, either as a parent array ("-1 0 0 1 1", the root has -1) or as an edge list
 * ("0-1 0-2 1-3", rooted at 0). Errors come back in both page languages; nothing throws.
 * With `base = 1` the text uses labels 1..n and the root's parent is 0 ("0 1 1 2", edges "1-2 1-3" rooted at 1);
 * the returned tree is always 0-based inside.
 */
export function parseTree(text: string, maxN = MAX_TREE_N, base: 0 | 1 = 0): TreeParseResult {
	const tokens = text.replace(/^\s*p\s*:/i, '').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length === 0) return fail((l) => engineLabels[l].err.treeSize(maxN));
	if (tokens.some((t) => /^\d+-\d+$/.test(t))) return parseEdgeList(tokens, maxN, base);
	const parent: number[] = [];
	for (const t of tokens) {
		if (!/^-?\d+$/.test(t)) return fail((l) => engineLabels[l].err.badToken(t, false, base));
		if (base && Number(t) < 0) return fail((l) => engineLabels[l].err.treeParents(base));
		parent.push(Number(t) - base);
	}
	const n = parent.length;
	if (n > maxN) return fail((l) => engineLabels[l].err.treeSize(maxN));
	const roots = parent.filter((p) => p === -1).length;
	if (roots !== 1 || parent.some((p) => p < -1 || p >= n)) return fail((l) => engineLabels[l].err.treeParents(base));
	// every node must reach the root without repeating
	for (let v = 0; v < n; v += 1) {
		let x = v;
		for (let k = 0; k <= n && parent[x] !== -1; k += 1) x = parent[x];
		if (parent[x] !== -1) return fail((l) => engineLabels[l].err.treeCycle);
	}
	return { ok: true, tree: { n, parent, root: parent.indexOf(-1) } };
}

function parseEdgeList(tokens: string[], maxN: number, base: 0 | 1): TreeParseResult {
	const edges: [number, number][] = [];
	const seen = new Set<string>();
	let n = 0;
	for (const t of tokens) {
		const m = /^(\d+)-(\d+)$/.exec(t);
		if (!m) return fail((l) => engineLabels[l].err.badToken(t, false, base));
		const a = Number(m[1]) - base;
		const b = Number(m[2]) - base;
		for (const x of [a, b]) if (x < 0 || x >= maxN) return fail((l) => engineLabels[l].err.nodeRange(x + base, maxN, base));
		if (a === b) return fail((l) => engineLabels[l].err.selfLoop(t));
		const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
		if (seen.has(key)) return fail((l) => engineLabels[l].err.duplicate(t));
		seen.add(key);
		edges.push([a, b]);
		n = Math.max(n, a + 1, b + 1);
	}
	if (edges.length !== n - 1) return fail((l) => engineLabels[l].err.treeEdges(n));
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of edges) (adj[a].push(b), adj[b].push(a));
	const parent = Array(n).fill(-2);
	parent[0] = -1;
	const stack = [0];
	while (stack.length) {
		const u = stack.pop()!;
		for (const v of adj[u]) if (parent[v] === -2) ((parent[v] = u), stack.push(v));
	}
	if (parent.includes(-2)) return fail((l) => engineLabels[l].err.treeDisconnected);
	return { ok: true, tree: { n, parent, root: 0 } };
}

/** Inverse of parseTree's parent-array form; with `base = 1` ids are 1..n and the root's parent is 0. */
export const formatTree = (t: TreeInput, base: 0 | 1 = 0) => t.parent.map((p) => p + base).join(' ');
export const sameTree = (a: TreeInput, b: TreeInput) => formatTree(a) === formatTree(b);

/** Random rooted tree on 7..12 nodes, root 0, parent[i] < i (so ids grow downwards). */
export function randomTree(rand: () => number, min = 7, max = 12): TreeInput {
	const n = min + Math.floor(rand() * (max - min + 1));
	const parent = [-1];
	// sometimes extend the newest branch, so trees are not all shallow stars
	for (let i = 1; i < n; i += 1) parent.push(rand() < 0.35 ? i - 1 : Math.floor(rand() * i));
	return { n, parent, root: 0 };
}
