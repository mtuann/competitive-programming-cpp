/**
 * Figures of the Splay Tree page (EN and VI import the same functions). The worked-example figures are steps of the
 * visualizer's generator (splay.ts) on the Luogu P3391 sample; the path figure and the cost table come from a small
 * key-based splay / move-to-root simulation below. figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { Stat } from '../kit/stepper/demo';
import { drawForest, type BTree } from '../balanced-bsts/bst-draw';
import { EXAMPLE, splaySteps, type SplayInput } from './splay';

export { EXAMPLE };

export const runSplay = (input: SplayInput = EXAMPLE, lang: Lang = 'en') => collect(splaySteps(input, lang), 2000);

const find = (msg: string, nth = 0) => {
	const st = runSplay();
	let seen = 0;
	for (let i = 0; i < st.length; i += 1)
		if (st[i].msg === msg) {
			if (seen === nth) return i;
			seen += 1;
		}
	throw new Error(`no step ${msg} #${nth}`);
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		start: 0,
		zigzig: find('zigzig'),
		afterZigzig: find('zigzig') + 1,
		zigzag: find('zigzag'),
		afterZigzag: find('zigzag') + 1,
		zig: find('zig'),
		afterZig: find('zig') + 1,
		tagged: find('tagged'),
		tagged3: find('tagged', 2),
		last: runSplay().length - 1,
	};
}

/** A key-based BST with parent pointers: rotate, splay (zig-zig rule) and move-to-root (always rotate x). */
export class SimTree {
	ch: [number, number][] = [[0, 0]];
	par: number[] = [0];
	root = 0;
	rotations = 0;
	/** the left path n, n−1, ..., 1 (what inserting 1..n in order into a splay tree leaves) */
	static leftPath(n: number) {
		const t = new SimTree();
		for (let k = 1; k <= n; k += 1) t.ch.push([0, 0]), t.par.push(0);
		for (let k = 2; k <= n; k += 1) (t.ch[k][0] = k - 1), (t.par[k - 1] = k);
		t.root = n;
		return t;
	}
	side(x: number) {
		return this.ch[this.par[x]][1] === x ? 1 : 0;
	}
	rotate(x: number) {
		const p = this.par[x];
		const g = this.par[p];
		const d = this.side(x);
		const b = this.ch[x][d ^ 1];
		if (g) this.ch[g][this.side(p)] = x;
		else this.root = x;
		this.par[x] = g;
		this.ch[x][d ^ 1] = p;
		this.par[p] = x;
		this.ch[p][d] = b;
		if (b) this.par[b] = p;
		this.rotations += 1;
	}
	splay(x: number) {
		while (this.par[x]) {
			const p = this.par[x];
			if (this.par[p]) this.rotate(this.side(x) === this.side(p) ? p : x);
			this.rotate(x);
		}
	}
	moveToRoot(x: number) {
		while (this.par[x]) this.rotate(x);
	}
	depth(x: number) {
		let d = 0;
		while (this.par[x]) (d += 1), (x = this.par[x]);
		return d;
	}
	height(v = this.root): number {
		let best = 0;
		const st: [number, number][] = v ? [[v, 1]] : [];
		while (st.length) {
			const [u, d] = st.pop()!;
			best = Math.max(best, d);
			for (const c of this.ch[u]) if (c) st.push([c, d + 1]);
		}
		return best;
	}
}

/** Total rotations of `passes` sequential passes access(1), ..., access(n), starting from the left path. */
export function sequentialCost(n: number, passes: number, rule: 'splay' | 'mtr') {
	const t = SimTree.leftPath(n);
	const perPass: number[] = [];
	for (let k = 0; k < passes; k += 1) {
		const before = t.rotations;
		for (let x = 1; x <= n; x += 1) (rule === 'splay' ? t.splay(x) : t.moveToRoot(x));
		perPass.push(t.rotations - before);
	}
	return { total: t.rotations, perPass, height: t.height() };
}

/** n and the per-pass costs printed in the cost table of the page */
export const COST_NS = [1000, 10000];

const TXT = {
	en: {
		before: 'a path of 7 nodes; access 1 (depth 6)',
		splay: 'after splay(1): zig-zig three times',
		mtr: 'after move-to-root(1): six single rotations',
		x: 'accessed node',
		h: 'height',
	},
	vi: {
		before: 'một đường đi 7 nút; truy cập 1 (độ sâu 6)',
		splay: 'sau splay(1): ba lần zig-zig',
		mtr: 'sau move-to-root(1): sáu phép quay đơn',
		x: 'nút được truy cập',
		h: 'chiều cao',
	},
} as const;

export interface TreesFig {
	panels: { title: string; tree: BTree }[];
	stats: Stat[];
	legend: { mark: Mark; label: string }[];
}

const drawSim = (t: SimTree, mark: number): BTree =>
	drawForest([
		{
			root: t.root,
			left: (v: number) => t.ch[v][0],
			right: (v: number) => t.ch[v][1],
			label: (v: number) => String(v),
			id: (v: number) => v,
			mark: (v: number) => (v === mark ? 'active' : undefined),
			empty: (v: number) => !v,
		},
	]);

/** The path figure: splay(1) roughly halves the depth of every node on the path; move-to-root leaves a path. */
export function pathFigure(lang: Lang): TreesFig & { heights: number[] } {
	const tx = TXT[lang];
	const a = SimTree.leftPath(7);
	const b = SimTree.leftPath(7);
	b.splay(1);
	const c = SimTree.leftPath(7);
	c.moveToRoot(1);
	const heights = [a.height(), b.height(), c.height()];
	return {
		panels: [
			{ title: `${tx.before} — ${tx.h} ${heights[0]}`, tree: drawSim(a, 1) },
			{ title: `${tx.splay} — ${tx.h} ${heights[1]}`, tree: drawSim(b, 1) },
			{ title: `${tx.mtr} — ${tx.h} ${heights[2]}`, tree: drawSim(c, 1) },
		],
		stats: [],
		legend: [{ mark: 'active', label: tx.x }],
		heights,
	};
}
