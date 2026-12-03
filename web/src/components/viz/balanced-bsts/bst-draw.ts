/**
 * Drawing of binary search trees for the Balanced BSTs, Splay Tree and Persistent Treap pages: every node sits at
 * x = its in-order rank and y = its depth, so the keys read left to right in sorted (or sequence) order and a
 * rotation visibly keeps that order. Pure data for kit/GraphView; several trees can share one row.
 */
import type { Mark } from '../kit/marks';

export interface BNode {
	id: number | string;
	label: string;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
export interface BEdge {
	from: number | string;
	to: number | string;
	mark?: Mark;
	dashed?: boolean;
}
export interface BTree {
	nodes: BNode[];
	edges: BEdge[];
	/** height to give GraphView (px before scaling) */
	height: number;
	depth: number;
}

/** Child accessors of one tree; `0` (or null/undefined) is the empty tree. */
export interface TreeSpec<K> {
	root: K;
	left: (v: K) => K;
	right: (v: K) => K;
	label: (v: K) => string;
	id: (v: K) => number | string;
	sub?: (v: K) => string | undefined;
	mark?: (v: K) => Mark | undefined;
	edgeMark?: (parent: K, child: K) => Mark | undefined;
	empty: (v: K) => boolean;
}

/** In-order of a tree (iterative, so a path-shaped tree is fine). */
export function inorder<K>(t: TreeSpec<K>, v: K = t.root): K[] {
	const out: K[] = [];
	const st: K[] = [];
	let cur = v;
	while (!t.empty(cur) || st.length) {
		while (!t.empty(cur)) {
			st.push(cur);
			cur = t.left(cur);
		}
		cur = st.pop()!;
		out.push(cur);
		cur = t.right(cur);
	}
	return out;
}

/**
 * Lays out several trees side by side (a gap of `gap` slots between them) in one drawing.
 * Returns one node/edge list; x and y are in [0, 1].
 */
export function drawForest<K>(trees: TreeSpec<K>[], gap = 0.8, levelPx = 56): BTree {
	const nodes: BNode[] = [];
	const edges: BEdge[] = [];
	const orders = trees.map((t) => (t.empty(t.root) ? [] : inorder(t)));
	const nonEmpty = orders.filter((o) => o.length).length;
	const slots = orders.reduce((s, o) => s + o.length, 0) + Math.max(0, nonEmpty - 1) * gap;
	let slot = 0;
	let maxD = 1;
	const depths: Map<K, number>[] = [];
	trees.forEach((t, i) => {
		const d = new Map<K, number>();
		const st: [K, number][] = t.empty(t.root) ? [] : [[t.root, 0]];
		while (st.length) {
			const [v, k] = st.pop()!;
			d.set(v, k);
			maxD = Math.max(maxD, k + 1);
			for (const c of [t.left(v), t.right(v)]) if (!t.empty(c)) st.push([c, k + 1]);
		}
		depths.push(d);
		if (!orders[i].length) return;
		for (const v of orders[i]) {
			nodes.push({ id: t.id(v), label: t.label(v), x: slots <= 1 ? 0.5 : (slot + 0.5) / slots, y: d.get(v)!, sub: t.sub?.(v), mark: t.mark?.(v) });
			slot += 1;
		}
		slot += gap;
		for (const v of orders[i])
			for (const c of [t.left(v), t.right(v)]) if (!t.empty(c)) edges.push({ from: t.id(v), to: t.id(c), mark: t.edgeMark?.(v, c) });
	});
	for (const n of nodes) n.y = maxD <= 1 ? 0 : n.y / (maxD - 1);
	return { nodes, edges, height: 30 + Math.max(1, maxD) * levelPx, depth: nodes.length ? maxD : 0 };
}
