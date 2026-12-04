/**
 * Static figures of the Cartesian Tree And RMQ page (EN and VI), computed from cartesian-tree.ts (the
 * template's build): the overview (RMQ = LCA on the worked example), the step indices of the build figures,
 * the tie counterexample, the Euler tour, the Fischer-Heun blocks, and the divide and conquer on the
 * Minimum Sum sample. Numbers printed in the prose are asserted by cartesian-tree.test.ts. Indices are
 * 1-based; ArrayStrip marks and brackets are positions (index - 1).
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { buildCT, CT_EXAMPLE, ctBuild, eulerTour, leftmostArgmin, minSum, pathOf, treeGraph } from './cartesian-tree';

const T = {
	en: {
		a: 'a[1..7]',
		tree: 'Cartesian tree (x = index, y = depth)',
		range: 'the query range [l, r]',
		ends: 'l and r in the tree',
		path: 'the path from l to r',
		ans: 'min = LCA',
		E: 'Euler tour E of the Cartesian tree',
		D: 'depth D: neighbors differ by exactly 1',
		eRange: 'between the first occurrences of 3 and 6',
		eMin: 'minimum depth = LCA',
		blocks: 'a[1..12] in blocks of b = 4',
		bmin: 'block minima (a sparse table is built on these)',
		inside: 'in-block query (precomputed per block type)',
		full: 'whole blocks (sparse table)',
		ansAt: 'the answer',
		strict: 'two strict scans: the range of each node below it',
		twice: 'subarray [1, 2] claimed by both nodes',
		dnc: 'Minimum Sum sample: node value, subtree range [lo, hi] below',
	},
	vi: {
		a: 'a[1..7]',
		tree: 'cây Descartes (x = chỉ số, y = độ sâu)',
		range: 'đoạn truy vấn [l, r]',
		ends: 'l và r trên cây',
		path: 'đường đi từ l đến r',
		ans: 'min = LCA',
		E: 'Euler tour E của cây Descartes',
		D: 'độ sâu D: hai phần tử kề nhau lệch đúng 1',
		eRange: 'giữa hai lần xuất hiện đầu tiên của 3 và 6',
		eMin: 'độ sâu nhỏ nhất = LCA',
		blocks: 'a[1..12] chia thành các khối b = 4',
		bmin: 'giá trị nhỏ nhất của từng khối (dựng sparse table trên dãy này)',
		inside: 'truy vấn trong một khối (tính sẵn theo kiểu khối)',
		full: 'các khối trọn vẹn (sparse table)',
		ansAt: 'đáp án',
		strict: 'hai lần quét so sánh ngặt: đoạn của mỗi nút ghi bên dưới',
		twice: 'đoạn con [1, 2] bị cả hai nút nhận',
		dnc: 'Ví dụ của Minimum Sum: giá trị nút, đoạn cây con [lo, hi] ở dưới',
	},
} as const;

/** Indices of the build steps shown in the worked example (msg and i identify each step). */
export function buildFigureSteps(values = CT_EXAMPLE) {
	const s = collect(ctBuild(values));
	const find = (msg: string, i: number, top?: number) => s.findIndex((x) => x.msg === msg && x.state.i === i && (top === undefined || x.vars?.top === top));
	return {
		total: s.length,
		start: 0,
		ins3: find('right', 3),
		pop4a: find('pop', 4, 3),
		pop4b: find('pop', 4, 2),
		ins4: find('newroot', 4),
		ins6: find('right', 6),
		pop7: find('pop', 7, 6),
		ins7: find('both', 7),
		finish: s.length - 1,
	};
}

/** F1: the finished tree of the worked example with the query [3, 6]: the path 3 -> 6 turns at node 4 = argmin. */
export const OVERVIEW_QUERY = { l: 3, r: 6 };
export function overview(lang: Lang) {
	return queryFigure(lang, OVERVIEW_QUERY.l, OVERVIEW_QUERY.r);
}

/** The finished tree with the query [l, r]: endpoints, the path between them, and the LCA = range minimum. */
export function queryFigure(lang: Lang, l: number, r: number) {
	const t = T[lang];
	const a = CT_EXAMPLE;
	const ct = buildCT(a);
	const p = pathOf(ct, l, r);
	const marks: Record<number, Mark | undefined> = {};
	const edgeMarks: Record<number, Mark | undefined> = {};
	for (const v of p.nodes) marks[v] = 'visited';
	for (const v of p.edges) edgeMarks[v] = 'visited';
	marks[l] = 'active';
	marks[r] = 'active';
	marks[p.lca] = 'done';
	const stripMarks: Record<number, Mark | undefined> = {};
	for (let i = l; i <= r; i++) stripMarks[i - 1] = 'range';
	stripMarks[p.lca - 1] = 'done';
	// text tags next to the colors: l, r and LCA under their nodes, "min" under the minimum of the strip
	const sub = (v: number) => {
		const tags = [v === l ? 'l' : '', v === r ? 'r' : '', v === p.lca ? 'LCA' : ''].filter(Boolean);
		return tags.length ? `#${v} ${tags.join(' ')}` : `#${v}`;
	};
	return {
		strip: {
			values: [...a],
			indexBase: 1,
			marks: stripMarks,
			title: t.a,
			bracket: [l - 1, r - 1] as [number, number],
			bracketLabel: `[${l}, ${r}]`,
			pointers: [{ at: p.lca - 1, label: 'min' }],
		},
		graph: { ...treeGraph(a, ct.par, { marks, edgeMarks, sub }), title: t.tree, radius: 17 },
		legend: [
			{ mark: 'range' as Mark, label: t.range },
			{ mark: 'active' as Mark, label: t.ends },
			{ mark: 'visited' as Mark, label: t.path },
			{ mark: 'done' as Mark, label: t.ans },
		],
		lca: p.lca,
		argmin: leftmostArgmin(a, l, r),
		path: p.nodes,
	};
}

/** F4: [2, 2] with two strict nearest-smaller scans: both nodes claim [1, 2], so the subarray is counted twice. */
export function tieCounterexample(lang: Lang) {
	const t = T[lang];
	const a = [2, 2];
	// strict on both sides: lo = (previous strictly smaller) + 1, hi = (next strictly smaller) - 1
	const lo = [1, 1];
	const hi = [2, 2];
	const wrong = a.reduce((s, x, k) => s + x * (k + 1 - lo[k] + 1) * (hi[k] - (k + 1) + 1), 0);
	const right = minSum(a);
	return {
		strip: {
			values: a,
			indexBase: 1,
			marks: { 0: 'bad', 1: 'bad' } as Record<number, Mark | undefined>,
			title: t.strict,
			subs: [0, 1].map((k) => `[${lo[k]}, ${hi[k]}]`),
		},
		legend: [{ mark: 'bad' as Mark, label: t.twice }],
		wrong,
		right: right.total,
		rightRanges: right.rows.map((x) => [x.lo, x.hi]),
	};
}

/** Euler tour of the worked example's tree, depths (the ±1 array), first occurrences. */
export function eulerFigure(lang: Lang) {
	const t = T[lang];
	const ct = buildCT(CT_EXAMPLE);
	const e = eulerTour(ct);
	const { l, r } = OVERVIEW_QUERY;
	const [x, y] = [Math.min(e.first[l], e.first[r]), Math.max(e.first[l], e.first[r])];
	let best = x;
	for (let k = x; k <= y; k++) if (e.D[k - 1] < e.D[best - 1]) best = k;
	const marks: Record<number, Mark | undefined> = {};
	for (let k = x; k <= y; k++) marks[k - 1] = 'range';
	marks[best - 1] = 'done';
	const pointers = [{ at: best - 1, label: 'LCA' }];
	return {
		E: { values: e.E, indexBase: 1, marks, title: t.E, pointers },
		D: { values: e.D, indexBase: 1, marks, title: t.D, pointers },
		legend: [
			{ mark: 'range' as Mark, label: t.eRange },
			{ mark: 'done' as Mark, label: t.eMin },
		],
		first: e.first,
		x,
		y,
		best,
		lca: e.E[best - 1],
		length: e.E.length,
	};
}

/** Fischer-Heun style blocks: a[1..12], b = 4, query [3, 10] = two partial blocks + one whole block. */
export const BLOCKS = { a: [6, 3, 8, 5, 9, 2, 7, 4, 1, 8, 6, 3], b: 4, l: 3, r: 10 };
export function blocksFigure(lang: Lang) {
	const t = T[lang];
	const { a, b, l, r } = BLOCKS;
	const nb = a.length / b;
	const bmin = Array.from({ length: nb }, (_, k) => Math.min(...a.slice(k * b, k * b + b)));
	const bl = Math.ceil(l / b); // block of l (1-based)
	const br = Math.ceil(r / b);
	const marks: Record<number, Mark | undefined> = {};
	for (let i = l; i <= bl * b; i++) marks[i - 1] = 'range';
	for (let i = (br - 1) * b + 1; i <= r; i++) marks[i - 1] = 'range';
	for (let i = bl * b + 1; i <= (br - 1) * b; i++) marks[i - 1] = 'visited';
	const ans = leftmostArgmin(a, l, r);
	marks[ans - 1] = 'done';
	const parts = {
		left: Math.min(...a.slice(l - 1, bl * b)),
		middle: Math.min(...bmin.slice(bl, br - 1)),
		right: Math.min(...a.slice((br - 1) * b, r)),
	};
	return {
		strip: {
			values: a,
			indexBase: 1,
			marks,
			title: t.blocks,
			brackets: Array.from({ length: nb }, (_, k) => ({ from: k * b, to: k * b + b - 1, label: `B${k + 1}` })),
			pointers: [{ at: ans - 1, label: 'ans' }],
		},
		mins: { values: bmin, indexBase: 1, marks: { [bl]: 'visited' } as Record<number, Mark | undefined>, title: t.bmin },
		legend: [
			{ mark: 'range' as Mark, label: t.inside },
			{ mark: 'visited' as Mark, label: t.full },
			{ mark: 'done' as Mark, label: t.ansAt },
		],
		bmin,
		parts,
		answer: a[ans - 1],
	};
}

/** Divide and conquer on the Minimum Sum sample: every node with its range; contributions in the prose. */
export const DNC_SAMPLE = [5, 4, 8, 1, 2, 6, 7, 3];
export function dncFigure(lang: Lang) {
	const t = T[lang];
	const m = minSum(DNC_SAMPLE);
	// no marks and no legend: every node is treated alike, its range is the text under it
	return {
		graph: { ...treeGraph(DNC_SAMPLE, m.ct.par, { sub: (v) => `[${m.ct.lo[v]},${m.ct.hi[v]}]` }), title: t.dnc, radius: 19 },
		rows: m.rows,
		total: m.total,
	};
}
