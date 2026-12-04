/**
 * Static top tree figures of the Dynamic DP page (section "The Static Top Tree"). `TopTree` mirrors
 * templates/dp/static-top-tree.cpp (heavy child = largest subtree, first on ties; the weighted-median merge;
 * the five cluster kinds) with the demo DP of ABC351 G: a Path is the map x -> a x + b, a Point a product.
 * top-tree.test.ts checks it against a brute force and asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const MOD = 998244353;
const mulmod = (x: number, y: number) => Number((BigInt(x) * BigInt(y)) % BigInt(MOD));

export type Kind = 'vertex' | 'add_vertex' | 'add_edge' | 'compress' | 'rake';
export interface Cluster {
	id: number;
	kind: Kind;
	left: number;
	right: number;
	up: number;
	v: number; // the vertex of a vertex / add_vertex cluster, else 0
	weight: number;
	verts: number[]; // tree vertices inside the cluster
	a: number; // Path: x -> a x + b; Point: the product is kept in b
	b: number;
}

/** Example: the tree of the page's worked example (edges 1-2, 1-3, 2-4, 2-5, 3-6), values A = 3 2 5 4 6 7. */
export const EXAMPLE = { parent: [0, 0, 1, 1, 2, 2, 3], A: [0, 3, 2, 5, 4, 6, 7], update: { v: 5, x: 1 } };

export class TopTree {
	n: number;
	A: number[];
	parent: number[];
	children: number[][];
	heavy: number[];
	sz: number[];
	cl: Cluster[] = [];
	nodeOf: number[];
	root: number;

	/** parent[v] for v = 1..n (parent[1] = 0, parent[v] < v). */
	constructor(parent: number[], A: number[]) {
		this.n = parent.length - 1;
		this.parent = parent.slice();
		this.A = A.slice();
		this.children = Array.from({ length: this.n + 1 }, () => [] as number[]);
		for (let v = 2; v <= this.n; v++) this.children[parent[v]].push(v);
		this.sz = new Array(this.n + 1).fill(1);
		for (let v = this.n; v >= 2; v--) this.sz[parent[v]] += this.sz[v];
		this.heavy = new Array(this.n + 1).fill(0);
		for (let v = 1; v <= this.n; v++)
			for (const c of this.children[v]) if (this.heavy[v] === 0 || this.sz[c] > this.sz[this.heavy[v]]) this.heavy[v] = c;
		this.nodeOf = new Array(this.n + 1).fill(-1);
		this.root = this.buildPath(1);
	}

	private pull(x: number) {
		const c = this.cl[x];
		const L = this.cl[c.left];
		const R = this.cl[c.right];
		if (c.kind === 'vertex') [c.a, c.b] = [1, this.A[c.v]];
		else if (c.kind === 'add_vertex') [c.a, c.b] = [L.b, this.A[c.v]];
		else if (c.kind === 'add_edge') [c.a, c.b] = [0, L.b];
		else if (c.kind === 'compress') [c.a, c.b] = [mulmod(L.a, R.a), (mulmod(L.a, R.b) + L.b) % MOD];
		else [c.a, c.b] = [0, mulmod(L.b, R.b)];
	}

	private make(kind: Kind, left: number, right: number, v: number, weight: number) {
		const id = this.cl.length;
		const verts = [...(left >= 0 ? this.cl[left].verts : []), ...(v ? [v] : []), ...(right >= 0 ? this.cl[right].verts : [])].sort((p, q) => p - q);
		this.cl.push({ id, kind, left, right, up: -1, v, weight, verts, a: 0, b: 0 });
		if (left >= 0) this.cl[left].up = id;
		if (right >= 0) this.cl[right].up = id;
		this.pull(id);
		return id;
	}

	private merge(c: number[], lo: number, hi: number, kind: 'compress' | 'rake'): number {
		if (hi - lo === 1) return c[lo];
		let total = 0;
		for (let i = lo; i < hi; i++) total += this.cl[c[i]].weight;
		let k = lo;
		let prefix = this.cl[c[lo]].weight;
		while (2 * prefix < total) prefix += this.cl[c[++k]].weight;
		let x = c[k];
		if (lo < k) {
			const l = this.merge(c, lo, k, kind);
			x = this.make(kind, l, x, 0, this.cl[l].weight + this.cl[x].weight);
		}
		if (k + 1 < hi) {
			const r = this.merge(c, k + 1, hi, kind);
			x = this.make(kind, x, r, 0, this.cl[x].weight + this.cl[r].weight);
		}
		return x;
	}

	private buildPath(h: number): number {
		const pieces: number[] = [];
		for (let v = h; v !== 0; v = this.heavy[v]) pieces.push(this.buildVertex(v));
		return this.merge(pieces, 0, pieces.length, 'compress');
	}

	private buildVertex(v: number): number {
		const light = this.children[v].filter((c) => c !== this.heavy[v]);
		if (light.length === 0) return (this.nodeOf[v] = this.make('vertex', -1, -1, v, 1));
		const pieces = light.map((c) => {
			const p = this.buildPath(c);
			return this.make('add_edge', p, -1, 0, this.cl[p].weight);
		});
		const l = this.merge(pieces, 0, pieces.length, 'rake');
		return (this.nodeOf[v] = this.make('add_vertex', l, -1, v, this.cl[l].weight + 1));
	}

	/** Set A[v] = x and recompute the clusters from v's cluster up to the root; returns the recomputed ids. */
	set(v: number, x: number): number[] {
		this.A[v] = x;
		const path: number[] = [];
		for (let c = this.nodeOf[v]; c !== -1; c = this.cl[c].up) this.pull(c), path.push(c);
		return path;
	}

	answer() {
		return this.cl[this.root].b;
	}

	depth() {
		let best = 0;
		for (const c of this.cl) {
			let d = 0;
			for (let y = c.id; this.cl[y].up !== -1; y = this.cl[y].up) d++;
			best = Math.max(best, d);
		}
		return best;
	}
}

/** f(1) straight from the definition (f(leaf) = A, else A + product of the children). */
export function bruteHash(parent: number[], A: number[]) {
	const n = parent.length - 1;
	const prod = new Array(n + 1).fill(1);
	const leaf = new Array(n + 1).fill(true);
	const f = new Array(n + 1).fill(0);
	for (let v = n; v >= 1; v--) {
		f[v] = leaf[v] ? A[v] % MOD : (A[v] + prod[v]) % MOD;
		if (v > 1) (prod[parent[v]] = mulmod(prod[parent[v]], f[v])), (leaf[parent[v]] = false);
	}
	return f[1];
}

const TEXT = {
	en: {
		heavy: 'heavy',
		treeCaption:
			'The worked example with A = 3 2 5 4 6 7 (the number under each vertex). Edges labeled "heavy" form the heavy paths 1–2–4, 3–6 and 5; the other two edges are light.',
		clusterCaption:
			'Its static top tree: 11 clusters, depth 4. Each box names the operation and lists the tree vertices inside the cluster. Path clusters (vertex, add_vertex, compress) store the map x ↦ a x + b; point clusters (add_edge, rake) store a product. The root reads f(1) = b = 315.',
		updateCaption:
			'After A_5 = 1 only the five clusters on the way from vertex 5 to the root are recomputed (badge "new"); the root now gives f(1) = 75. Every other cluster keeps its value.',
		recomputed: 'recomputed after A_5 = 1',
		heavyEdge: 'heavy edge (also labeled)',
		fresh: 'new',
		cols: ['cluster', 'vertices', 'before', 'after A_5 = 1'],
	},
	vi: {
		heavy: 'nặng',
		treeCaption:
			'Ví dụ minh họa với A = 3 2 5 4 6 7 (số dưới mỗi đỉnh). Các cạnh ghi "nặng" tạo thành các đường nặng 1–2–4, 3–6 và 5; hai cạnh còn lại là cạnh nhẹ.',
		clusterCaption:
			'Cây top tĩnh của nó: 11 cụm, độ sâu 4. Mỗi ô ghi tên phép toán và các đỉnh của cây nằm trong cụm. Cụm đường (vertex, add_vertex, compress) lưu ánh xạ x ↦ a x + b; cụm điểm (add_edge, rake) lưu một tích. Gốc cho f(1) = b = 315.',
		updateCaption:
			'Sau A_5 = 1 chỉ năm cụm trên đường từ đỉnh 5 lên gốc được tính lại (nhãn "mới"); gốc bây giờ cho f(1) = 75. Mọi cụm khác giữ nguyên giá trị.',
		recomputed: 'tính lại sau A_5 = 1',
		heavyEdge: 'cạnh nặng (có ghi chữ)',
		fresh: 'mới',
		cols: ['cụm', 'các đỉnh', 'trước', 'sau A_5 = 1'],
	},
} satisfies Record<Lang, Record<string, string | string[]>>;

const isPath = (k: Kind) => k === 'vertex' || k === 'add_vertex' || k === 'compress';
const opName = (c: Cluster) => (c.v ? `${c.kind} ${c.v}` : c.kind);
const value = (c: Cluster) => (isPath(c.kind) ? `(a, b) = (${c.a}, ${c.b})` : `∏ = ${c.b}`);

/** Everything the section draws and prints, in one language. */
export function topTreeFigures(lang: Lang) {
	const t = TEXT[lang];
	const { parent, A, update } = EXAMPLE;
	const tt = new TopTree(parent, A);
	const before = tt.cl.map((c) => ({ ...c }));
	const answerBefore = tt.answer();
	const recomputed = tt.set(update.v, update.x);
	const fresh = new Set(recomputed);
	const tree = {
		nodes: parent.slice(1).map((p, i) => {
			const v = i + 1;
			const heavyEdge = p !== 0 && tt.heavy[p] === v;
			return {
				id: v,
				parent: p || null,
				label: v,
				sub: `A=${A[v]}`,
				edgeMark: heavyEdge ? ('visited' as Mark) : undefined,
				edgeLabel: heavyEdge ? t.heavy : undefined,
			};
		}),
		caption: t.treeCaption,
		levelHeight: 64,
	};
	const clusterNodes = (after: boolean) =>
		(after ? tt.cl : before).map((c) => ({
			id: c.id,
			parent: c.up === -1 ? null : c.up,
			label: opName(c),
			sub: `{${c.verts.join(',')}}`,
			badge: after && fresh.has(c.id) ? t.fresh : undefined,
			mark: after && fresh.has(c.id) ? ('active' as Mark) : undefined,
		}));
	const clusters = { nodes: clusterNodes(false), caption: t.clusterCaption, levelHeight: 64 };
	const updated = { nodes: clusterNodes(true), caption: t.updateCaption, levelHeight: 64 };
	// table: the clusters on the update path, bottom first, before and after
	const rows = recomputed.map((id) => [opName(before[id]), `{${before[id].verts.join(', ')}}`, value(before[id]), value(tt.cl[id])]);
	return {
		tree,
		clusters,
		updated,
		table: { rows, colHeaders: t.cols.slice(1), rowHeaders: rows.map((r) => r[0]), cells: rows.map((r) => r.slice(1)) },
		legend: [
			{ mark: 'visited' as Mark, label: t.heavyEdge },
			{ mark: 'active' as Mark, label: t.recomputed },
		],
		numbers: {
			answerBefore,
			answerAfter: tt.answer(),
			clusters: tt.cl.length,
			depth: tt.depth(),
			recomputed: recomputed.length,
			heavy: [tt.heavy[1], tt.heavy[2], tt.heavy[3]],
			rootBefore: [before[tt.root].a, before[tt.root].b],
			rootAfter: [tt.cl[tt.root].a, tt.cl[tt.root].b],
		},
	};
}
