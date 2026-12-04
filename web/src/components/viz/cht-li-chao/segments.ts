/**
 * Static figures for the Going Deeper sections "Line Segments" and "Merging Li Chao Trees" of the CHT / Li Chao
 * page. A tiny Li Chao tree over x in [1, 8] with heap ids (root 1, children 2v, 2v + 1, mid = l + (r - l) / 2),
 * the same rules as LiChaoMin in templates/dp/li-chao-tree.cpp: add_line (swap at mid, loser to one side),
 * add_segment (insert on the canonical nodes of [ql, qr]) and merge (children first, then the line of b's node
 * is inserted into a's node at the same position). segments.test.ts checks it against the brute force.
 */
import { shapeOf, SegCanvas, type Mark, type StFrame } from '../engines/segment-tree/types';
import type { Lang } from '../kit/types';
import { fmtLine, HI, LO } from './lichao';

export type Ln = [number, number];
/** One Li Chao tree: node id -> stored line (missing = no line / node not created). */
export type LcTree = Record<number, Ln>;

const ev = (L: Ln, x: number) => L[0] * x + L[1];
const midOf = (l: number, r: number) => l + Math.floor((r - l) / 2);

/** Inserts L into node v over [l, r]; returns the number of one-level push-downs (the merge potential). */
export function addLine(t: LcTree, L: Ln, v = 1, l = LO, r = HI): number {
	let steps = 0;
	for (;;) {
		const W = t[v];
		if (!W) {
			t[v] = L;
			return steps;
		}
		const mid = midOf(l, r);
		const leftBetter = ev(L, l) < ev(W, l);
		const midBetter = ev(L, mid) < ev(W, mid);
		if (midBetter) [t[v], L] = [L, W];
		if (l === r) return steps;
		steps++;
		if (leftBetter !== midBetter) [v, r] = [2 * v, mid];
		else [v, l] = [2 * v + 1, mid + 1];
	}
}

/** Canonical nodes of [ql, qr] (closed) in the tree over [l, r], left to right; `inner` = partly covered nodes. */
export function canonical(ql: number, qr: number, v = 1, l = LO, r = HI, inner: number[] = []): { nodes: number[]; inner: number[] } {
	const nodes: number[] = [];
	const go = (v: number, l: number, r: number) => {
		if (qr < l || r < ql) return;
		if (ql <= l && r <= qr) {
			nodes.push(v);
			return;
		}
		inner.push(v);
		const mid = midOf(l, r);
		go(2 * v, l, mid);
		go(2 * v + 1, mid + 1, r);
	};
	go(v, l, r);
	return { nodes, inner };
}

const rangeOf = (v: number): [number, number] => {
	let [l, r] = [LO, HI];
	const path: number[] = [];
	for (let u = v; u > 1; u = Math.floor(u / 2)) path.push(u);
	for (const u of path.reverse()) {
		const mid = midOf(l, r);
		if (u % 2 === 0) r = mid;
		else l = mid + 1;
	}
	return [l, r];
};

export function addSegment(t: LcTree, ql: number, qr: number, L: Ln): number[] {
	const { nodes } = canonical(Math.max(ql, LO), Math.min(qr, HI));
	for (const v of nodes) addLine(t, L, v, ...rangeOf(v));
	return nodes;
}

/** Merges b into a (a is changed); returns the total number of push-downs done by the insertions. */
export function mergeTrees(a: LcTree, b: LcTree, v = 1, l = LO, r = HI): number {
	const has = (t: LcTree, u: number) => Object.keys(t).some((k) => {
		let x = Number(k);
		while (x > u) x = Math.floor(x / 2);
		return x === u;
	});
	if (!has(b, v)) return 0;
	let steps = 0;
	if (l < r) {
		const mid = midOf(l, r);
		steps += mergeTrees(a, b, 2 * v, l, mid);
		steps += mergeTrees(a, b, 2 * v + 1, mid + 1, r);
	}
	if (b[v]) steps += addLine(a, b[v], v, l, r);
	return steps;
}

/** Minimum at x over the root-to-leaf path (Infinity if none). */
export function queryTree(t: LcTree, x: number): number {
	let [v, l, r] = [1, LO, HI];
	let best = Infinity;
	for (;;) {
		if (t[v]) best = Math.min(best, ev(t[v], x));
		if (l === r) return best;
		const mid = midOf(l, r);
		if (x <= mid) [v, r] = [2 * v, mid];
		else [v, l] = [2 * v + 1, mid + 1];
	}
}

/** Sum over stored lines of their depth (root = 0): the potential of the merge argument. */
export const potential = (t: LcTree) => Object.keys(t).reduce((s, k) => s + Math.floor(Math.log2(Number(k))), 0);

const N = HI - LO + 1;
const xsAll = Array.from({ length: N }, (_, i) => LO + i);
const show = (v: number) => (v === Infinity ? '∞' : v);

/* ------------------------------------------------------------------ the two examples */

/** Segment example: lines x and -x + 9 on the whole domain, then y = 0 only on [3, 6]. */
export const SEG = { lines: [[1, 0], [-1, 9]] as Ln[], seg: { l: 3, r: 6, line: [0, 0] as Ln } };
/** Merge example: tree A gets x and -x + 9, tree B gets 5, -2x + 14, 2x - 3 (all on the whole domain). */
export const MERGE = { a: [[1, 0], [-1, 9]] as Ln[], b: [[0, 5], [-2, 14], [2, -3]] as Ln[] };

const build = (lines: Ln[]) => {
	const t: LcTree = {};
	for (const L of lines) addLine(t, L);
	return t;
};

const text = {
	en: {
		segTitle: 'Segment y = 0 on [3, 6] inserted into a Li Chao tree on [1, 8]',
		mergeTitle: 'Tree A after merging tree B into it (node = the line it keeps)',
		strip: 'min at x = 1..8',
		canon: 'canonical node: usual insertion here',
		inner: 'partly covered: only passed through',
		seg: 'segment [3, 6]',
		fromB: 'line of tree B, at the same node as in B',
		moved: 'line pushed deeper (+1 potential per level)',
	},
	vi: {
		segTitle: 'Đoạn y = 0 trên [3, 6] được thêm vào cây Li Chao trên [1, 8]',
		mergeTitle: 'Cây A sau khi gộp cây B vào (nút = đường nó giữ)',
		strip: 'min tại x = 1..8',
		canon: 'nút chính tắc: chèn như thường ở đây',
		inner: 'bị phủ một phần: chỉ đi qua',
		seg: 'đoạn [3, 6]',
		fromB: 'đường của cây B, ở đúng nút như trong B',
		moved: 'đường bị đẩy xuống sâu hơn (+1 thế năng mỗi tầng)',
	},
} satisfies Record<Lang, Record<string, string>>;

export function segmentFigure(lang: Lang = 'en'): StFrame {
	const t = text[lang];
	const tree = build(SEG.lines);
	const inner: number[] = [];
	const { nodes } = canonical(SEG.seg.l, SEG.seg.r, 1, LO, HI, inner);
	for (const v of nodes) addLine(tree, SEG.seg.line, v, ...rangeOf(v));
	const c = new SegCanvas(shapeOf(N, 'recursive', 'closed', LO), {
		title: t.segTitle,
		interval: 'closed',
		legend: [
			{ mark: 'done', label: t.canon },
			{ mark: 'candidate', label: t.inner },
		],
	});
	for (const [k, L] of Object.entries(tree)) c.values[Number(k)] = fmtLine(L[0], L[1]);
	for (const v of inner) c.mark(v, 'candidate');
	for (const v of nodes) c.mark(v, 'done');
	const mins = xsAll.map((x) => queryTree(tree, x));
	return c.frame({
		array: { title: t.strip, values: mins.map(show), bracket: { from: SEG.seg.l - LO, to: SEG.seg.r - LO, label: t.seg, mark: 'done' } },
		result: { canonical: nodes, inner, mins },
	});
}

export function mergeFigure(lang: Lang = 'en'): StFrame {
	const t = text[lang];
	const a = build(MERGE.a);
	const b = build(MERGE.b);
	const before = { ...a };
	const phiBefore = potential(a) + potential(b);
	const steps = mergeTrees(a, b);
	const fromB = new Set(MERGE.b.map((L) => L.join(',')));
	const c = new SegCanvas(shapeOf(N, 'recursive', 'closed', LO), {
		title: t.mergeTitle,
		interval: 'closed',
		legend: [
			{ mark: 'done', label: t.fromB },
			{ mark: 'visited', label: t.moved },
		],
	});
	const marks: Record<number, Mark> = {};
	for (const [k, L] of Object.entries(a)) {
		const v = Number(k);
		c.values[v] = fmtLine(L[0], L[1]);
		if (fromB.has(L.join(','))) {
			const was = Object.entries(b).find(([, M]) => M.join(',') === L.join(','));
			marks[v] = was && Number(was[0]) !== v ? 'visited' : 'done';
		} else if (!before[v] || before[v].join(',') !== L.join(',')) marks[v] = 'visited';
	}
	for (const [k, m] of Object.entries(marks)) c.mark(Number(k), m);
	const mins = xsAll.map((x) => queryTree(a, x));
	return c.frame({
		array: { title: t.strip, values: mins.map(show) },
		result: { a: before, b, merged: { ...a }, steps, phiBefore, phiAfter: potential(a), mins },
	});
}
