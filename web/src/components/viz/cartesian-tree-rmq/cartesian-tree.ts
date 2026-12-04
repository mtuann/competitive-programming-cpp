/**
 * Cartesian tree (minimum at the root) for the Cartesian Tree And RMQ page: the stack build of
 * templates/data-structures/cartesian-tree.cpp as a step generator (the visualizer and the step figures),
 * plus the pure facts the page prints (parents, ranges, LCA = leftmost range minimum, Euler tour,
 * contributions of the divide and conquer). Indices are 1-based like the template: node v is a[v], arrays
 * here hold a[1..n] by position (a[v - 1]); par / lc / rc / lo / hi have length n + 1, 0 = none.
 */
import template from '../../../../../templates/data-structures/cartesian-tree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';

export const CT_CODE = extractBlock(template, 'explicit CartesianTree(');
export const CT_LINES = lineTable(CT_CODE, {
	loop: 'for (int i = 1; i <= n; ++i)',
	pop: 'hi[last] = i - 1;',
	left: 'lc[i] = last;',
	right: 'rc[st.back()] = i;',
	lo: 'lo[i] = st.empty()',
	rest: 'for (int v : st) hi[v] = n;',
	root: 'root = st.empty()',
});

/** The worked example of the page. */
export const CT_EXAMPLE = [5, 2, 7, 1, 3, 6, 4];
export const MAX_N = 12;

export interface CT {
	n: number;
	root: number;
	par: number[];
	lc: number[];
	rc: number[];
	lo: number[];
	hi: number[];
}

/** The template's build, without steps. */
export function buildCT(a: number[]): CT {
	const n = a.length;
	const av = (i: number) => a[i - 1];
	const z = () => new Array<number>(n + 1).fill(0);
	const [par, lc, rc, lo, hi] = [z(), z(), z(), z(), z()];
	const st: number[] = [];
	for (let i = 1; i <= n; i++) {
		let last = 0;
		while (st.length && av(st[st.length - 1]) > av(i)) {
			last = st.pop()!;
			hi[last] = i - 1;
		}
		lc[i] = last;
		if (last) par[last] = i;
		if (st.length) {
			par[i] = st[st.length - 1];
			rc[st[st.length - 1]] = i;
		}
		lo[i] = st.length ? st[st.length - 1] + 1 : 1;
		st.push(i);
	}
	for (const v of st) hi[v] = n;
	return { n, root: st.length ? st[0] : 0, par, lc, rc, lo, hi };
}

/** Depth of every node (root 0) from a parent array (0 = none); nodes listed in `nodes` only. */
export function depthsFrom(par: number[], nodes: number[]): number[] {
	const d = new Array<number>(par.length).fill(0);
	const get = (v: number): number => (par[v] ? get(par[v]) + 1 : 0);
	for (const v of nodes) d[v] = get(v);
	return d;
}

export function depthsOf(ct: CT): number[] {
	return depthsFrom(ct.par, Array.from({ length: ct.n }, (_, k) => k + 1));
}

/** LCA by walking up (small trees only). */
export function lcaOf(ct: CT, u: number, v: number): number {
	const d = depthsOf(ct);
	while (d[u] > d[v]) u = ct.par[u];
	while (d[v] > d[u]) v = ct.par[v];
	while (u !== v) (u = ct.par[u]), (v = ct.par[v]);
	return u;
}

/** Path u -> v through the LCA: nodes, and the child ids whose parent edge is on the path. */
export function pathOf(ct: CT, u: number, v: number): { nodes: number[]; edges: number[]; lca: number } {
	const w = lcaOf(ct, u, v);
	const up = (x: number) => {
		const ns: number[] = [];
		while (x !== w) (ns.push(x), (x = ct.par[x]));
		return ns;
	};
	const a = up(u);
	const b = up(v);
	return { nodes: [...a, w, ...b.reverse()], edges: [...a, ...b], lca: w };
}

/** Leftmost position of the minimum of a[l..r] (1-based, inclusive). */
export function leftmostArgmin(a: number[], l: number, r: number): number {
	let m = l;
	for (let i = l + 1; i <= r; i++) if (a[i - 1] < a[m - 1]) m = i;
	return m;
}

/** Euler tour of the tree (a node written on entry and after each child), its depths, first occurrences (1-based). */
export function eulerTour(ct: CT): { E: number[]; D: number[]; first: number[] } {
	const d = depthsOf(ct);
	const E: number[] = [];
	const first = new Array<number>(ct.n + 1).fill(0);
	const go = (v: number) => {
		E.push(v);
		if (!first[v]) first[v] = E.length;
		for (const c of [ct.lc[v], ct.rc[v]])
			if (c) {
				go(c);
				E.push(v);
			}
	};
	if (ct.root) go(ct.root);
	return { E, D: E.map((v) => d[v]), first };
}

/** Divide and conquer on the tree: node v is the minimum of (v - lo + 1) * (hi - v + 1) subarrays. */
export function minSum(a: number[]) {
	const ct = buildCT(a);
	const rows = Array.from({ length: ct.n }, (_, k) => {
		const v = k + 1;
		const left = v - ct.lo[v] + 1;
		const right = ct.hi[v] - v + 1;
		return { v, lo: ct.lo[v], hi: ct.hi[v], left, right, c: a[v - 1] * left * right };
	});
	return { ct, rows, total: rows.reduce((s, r) => s + r.c, 0) };
}

/** O(n^2) sum of subarray minimums (reference). */
export function bruteMinSum(a: number[]): number {
	let s = 0;
	for (let l = 0; l < a.length; l++) {
		let m = Infinity;
		for (let r = l; r < a.length; r++) (m = Math.min(m, a[r])), (s += m);
	}
	return s;
}

/* ------------------------------------------------------------------ the build as steps */

export interface CTState {
	a: number[];
	/** Current index (0 before the first, n + 1 after the end). */
	i: number;
	st: number[];
	par: number[];
	lo: number[];
	hi: number[];
	/** Nodes read so far. */
	inserted: number[];
	marks: Record<number, Mark | undefined>;
	/** Final depth of the deepest node: the vertical scale of the drawing. */
	maxDepth: number;
	root: number;
}

export const ctMessages: Messages = {
	en: {
		start: 'The stack will hold the right spine of the tree built so far (from the root down). It starts empty.',
		pop: 'a[{top}] = {vt} > a[{i}] = {vi}: node {top} cannot stay above {i} on the spine. Pop it; a[{i}] is the first smaller value to its right, so its range ends at hi[{top}] = {h}.',
		first: 'Node {i} (a[{i}] = {vi}) is the first node: it becomes the root. lo[{i}] = 1, then push {i}.',
		right: 'Nothing to pop: {i} becomes the right child of the top {p} (a[{p}] = {vp} ≤ {vi}). lo[{i}] = {lo}, then push {i}.',
		both: 'The last popped node {last} becomes the left child of {i}, and {i} becomes the right child of the top {p} (a[{p}] = {vp} ≤ {vi}). lo[{i}] = {lo}, then push {i}.',
		newroot: 'The stack is empty: a[{i}] = {vi} is the smallest so far, so {i} is the new root and the old root {last} becomes its left child. lo[{i}] = 1, then push {i}.',
		finish: 'End of the array. The nodes left on the stack ({spine}) have nothing smaller to their right: hi = {n}. The root is the bottom of the stack, node {root}.',
	},
	vi: {
		start: 'Ngăn xếp sẽ giữ xương sống phải của cây đã dựng (từ gốc đi xuống). Ban đầu nó rỗng.',
		pop: 'a[{top}] = {vt} > a[{i}] = {vi}: nút {top} không thể đứng trên {i} trong xương sống phải. Lấy nó ra; a[{i}] là giá trị nhỏ hơn đầu tiên bên phải nó, nên đoạn của nó kết thúc tại hi[{top}] = {h}.',
		first: 'Nút {i} (a[{i}] = {vi}) là nút đầu tiên: nó là gốc. lo[{i}] = 1, rồi đẩy {i} vào.',
		right: 'Không có gì để lấy ra: {i} thành con phải của đỉnh ngăn xếp {p} (a[{p}] = {vp} ≤ {vi}). lo[{i}] = {lo}, rồi đẩy {i} vào.',
		both: 'Nút vừa lấy ra cuối cùng, {last}, thành con trái của {i}, và {i} thành con phải của đỉnh ngăn xếp {p} (a[{p}] = {vp} ≤ {vi}). lo[{i}] = {lo}, rồi đẩy {i} vào.',
		newroot: 'Ngăn xếp rỗng: a[{i}] = {vi} nhỏ nhất từ đầu đến giờ, nên {i} là gốc mới và gốc cũ {last} thành con trái của nó. lo[{i}] = 1, rồi đẩy {i} vào.',
		finish: 'Hết mảng. Các nút còn trong ngăn xếp ({spine}) không có giá trị nhỏ hơn bên phải: hi = {n}. Gốc là đáy ngăn xếp, nút {root}.',
	},
};

export function* ctBuild(a: number[]): Generator<Step<CTState>> {
	const n = a.length;
	const av = (i: number) => a[i - 1];
	const final = buildCT(a);
	const maxDepth = Math.max(0, ...depthsOf(final).slice(1));
	const par = new Array<number>(n + 1).fill(0);
	const lo = new Array<number>(n + 1).fill(0);
	const hi = new Array<number>(n + 1).fill(0);
	const st: number[] = [];
	const inserted: number[] = [];
	const popped = new Set<number>();
	const snap = (i: number, extra: Record<number, Mark | undefined> = {}): CTState => {
		const marks: Record<number, Mark | undefined> = {};
		for (const v of popped) marks[v] = 'done';
		for (const v of st) marks[v] = 'candidate';
		Object.assign(marks, extra);
		return { a: [...a], i, st: [...st], par: [...par], lo: [...lo], hi: [...hi], inserted: [...inserted], marks, maxDepth, root: st.length ? st[0] : 0 };
	};
	yield { state: snap(0), line: CT_LINES.loop, msg: 'start' };
	for (let i = 1; i <= n; i++) {
		let last = 0;
		while (st.length && av(st[st.length - 1]) > av(i)) {
			const top = st.pop()!;
			last = top;
			hi[top] = i - 1;
			popped.add(top);
			yield {
				state: snap(i, { [top]: 'bad', [i]: 'active' }),
				line: CT_LINES.pop,
				msg: 'pop',
				vars: { i, 'a[i]': av(i), top, [`hi[${top}]`]: i - 1 },
				args: { vt: av(top), vi: av(i), h: i - 1 },
			};
		}
		if (last) par[last] = i;
		const p = st.length ? st[st.length - 1] : 0;
		if (p) par[i] = p;
		lo[i] = p ? p + 1 : 1;
		st.push(i);
		inserted.push(i);
		const msg = !p && !last ? 'first' : !p ? 'newroot' : last ? 'both' : 'right';
		yield {
			state: snap(i, { [i]: 'active' }),
			line: p ? CT_LINES.right : CT_LINES.left,
			msg,
			vars: { i, 'a[i]': av(i), [`par[${i}]`]: p, [`lc[${i}]`]: last, [`lo[${i}]`]: lo[i] },
			args: { vi: av(i), p, vp: p ? av(p) : 0, last, lo: lo[i] },
		};
	}
	for (const v of st) hi[v] = n;
	yield {
		state: snap(n + 1),
		line: CT_LINES.rest,
		msg: 'finish',
		vars: { root: st.length ? st[0] : 0 },
		args: { spine: st.join(', '), n, root: st.length ? st[0] : 0 },
	};
}

/** Parses "5 2 7 1 3 6 4": 1 to MAX_N integers from 0 to 99. */
export function parseValues(text: string): number[] | null {
	const parts = text.trim().split(/[\s,]+/).filter(Boolean);
	if (parts.length < 1 || parts.length > MAX_N) return null;
	const v = parts.map(Number);
	if (v.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return null;
	return v;
}

export function randomValues(rand: () => number): number[] {
	const n = 5 + Math.floor(rand() * 6);
	return Array.from({ length: n }, () => 1 + Math.floor(rand() * 9));
}

/* ------------------------------------------------------------------ drawing helpers (GraphView props) */

/** Nodes at x = index, y = depth: the in-order picture. `nodes` limits the drawing to inserted nodes. */
export function treeGraph(
	a: number[],
	par: number[],
	opts: { nodes?: number[]; marks?: Record<number, Mark | undefined>; edgeMarks?: Record<number, Mark | undefined>; sub?: (v: number) => string | undefined; maxDepth?: number },
) {
	const n = a.length;
	const nodes = opts.nodes ?? Array.from({ length: n }, (_, k) => k + 1);
	const d = depthsFrom(par, nodes);
	const maxDepth = Math.max(1, opts.maxDepth ?? Math.max(0, ...nodes.map((v) => d[v])));
	return {
		nodes: nodes.map((v) => ({
			id: v,
			label: a[v - 1],
			x: n === 1 ? 0.5 : (v - 1) / (n - 1),
			y: d[v] / maxDepth,
			sub: opts.sub ? opts.sub(v) : `#${v}`,
			mark: opts.marks?.[v],
		})),
		edges: nodes.filter((v) => par[v]).map((v) => ({ from: par[v], to: v, mark: opts.edgeMarks?.[v] })),
		width: Math.max(300, 52 * n),
		height: 70 + 62 * maxDepth,
	};
}

export const viewText = {
	en: {
		a: 'array a[1..n] (index below)',
		st: 'stack: the right spine (bottom = root)',
		tree: 'tree so far (x = index, y = depth)',
		legend: [
			{ mark: 'active' as Mark, label: 'a[i] being inserted' },
			{ mark: 'candidate' as Mark, label: 'on the stack (right spine)' },
			{ mark: 'bad' as Mark, label: 'popped now' },
			{ mark: 'done' as Mark, label: 'popped earlier: range [lo, hi] final' },
		],
		input: 'values a1 … an',
		err: 'Write 1 to 12 integers from 0 to 99, separated by spaces.',
		empty: 'empty',
	},
	vi: {
		a: 'mảng a[1..n] (chỉ số ở dưới)',
		st: 'ngăn xếp: xương sống phải (đáy = gốc)',
		tree: 'cây đã dựng (x = chỉ số, y = độ sâu)',
		legend: [
			{ mark: 'active' as Mark, label: 'a[i] đang được chèn' },
			{ mark: 'candidate' as Mark, label: 'trong ngăn xếp (xương sống phải)' },
			{ mark: 'bad' as Mark, label: 'vừa bị lấy ra' },
			{ mark: 'done' as Mark, label: 'đã lấy ra trước đó: đoạn [lo, hi] đã chốt' },
		],
		input: 'các giá trị a1 … an',
		err: 'Hãy viết 1 đến 12 số nguyên từ 0 đến 99, cách nhau bởi dấu cách.',
		empty: 'rỗng',
	},
} satisfies Record<Lang, unknown>;
