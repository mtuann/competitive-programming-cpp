/**
 * k-d Tree page: build, box sum and nearest point on the geometry engine. The code panels are build(), sum() and
 * nearest() of templates/data-structures/kd-tree.cpp (alternating splits, Manhattan distance). The demo sorts a range
 * where the template calls nth_element: the tree is the same when all x are different and all y are different; with
 * ties, equal coordinates are ordered by point number. Every point has weight 1, so a sum is a count.
 */
import template from '../../../../../templates/data-structures/kd-tree.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPolygon, GSegment, Pt } from '../engines/geometry/types';
import { fmtPt, fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const BUILD_CODE = extractBlock(template, 'void build(int l, int r, int axis)');
export const SUM_CODE = extractBlock(template, 'll sum(int l, int r,');
export const NEAR_CODE = extractBlock(template, 'void nearest(int l, int r,');

export const POINTS: Pt[] = [
	[5, 8],
	[2, 6],
	[8, 3],
	[1, 2],
	[7, 7],
	[4, 1],
	[9, 5],
	[3, 9],
	[6, 4],
];
export const QUERY: Pt = [4, 4];
export const RECT: [Pt, Pt] = [
	[1, 1],
	[5, 7],
];

// ---- the tree --------------------------------------------------------------------------------------------------

export interface Box {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
}
export interface KdNode extends Box {
	l: number;
	r: number;
	m: number;
	axis: 0 | 1;
	depth: number;
	sum: number;
}
export interface Tree {
	pts: Pt[];
	/** order[m] = number of the point stored at node m. */
	order: number[];
	/** nodes by index m. */
	node: KdNode[];
	/** node indices in the order build() creates them. */
	pre: number[];
	/** order[] right after the nth_element of each node of `pre`. */
	snapshots: number[][];
}

export function buildTree(pts: Pt[], wider = false): Tree {
	const order = pts.map((_, i) => i);
	const node: KdNode[] = [];
	const pre: number[] = [];
	const snapshots: number[][] = [];
	const rec = (l: number, r: number, axis: 0 | 1, depth: number) => {
		if (l >= r) return;
		const m = (l + r) >> 1;
		const P = order.slice(l, r).map((i) => pts[i]);
		const box = { x0: Math.min(...P.map((p) => p[0])), x1: Math.max(...P.map((p) => p[0])), y0: Math.min(...P.map((p) => p[1])), y1: Math.max(...P.map((p) => p[1])) };
		const a: 0 | 1 = wider ? (box.y1 - box.y0 > box.x1 - box.x0 ? 1 : 0) : axis;
		const part = order.slice(l, r).sort((i, j) => pts[i][a] - pts[j][a] || i - j);
		order.splice(l, r - l, ...part);
		node[m] = { ...box, l, r, m, axis: a, depth, sum: r - l };
		pre.push(m);
		snapshots.push([...order]);
		rec(l, m, a ? 0 : 1, depth + 1);
		rec(m + 1, r, a ? 0 : 1, depth + 1);
	};
	rec(0, pts.length, 0, 0);
	return { pts, order, node, pre, snapshots };
}

export const manhattan = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
export const boxNear = (b: Box, q: Pt) => Math.max(b.x0 - q[0], q[0] - b.x1, 0) + Math.max(b.y0 - q[1], q[1] - b.y1, 0);

// ---- events of the two searches (figures, demos and tests all read these) ---------------------------------------

export type NearEvent =
	| { kind: 'visit'; m: number; d: number; best: number; bestId: number; better: boolean; bounds: [number, number] }
	| { kind: 'prune'; m: number; child: number; bound: number; best: number; bestId: number };

export function nearestEvents(T: Tree, q: Pt): { events: NearEvent[]; best: number; bestId: number; visited: number } {
	const events: NearEvent[] = [];
	let best = -1;
	let bestId = -1;
	let visited = 0;
	const rec = (l: number, r: number) => {
		const m = (l + r) >> 1;
		const d = manhattan(T.pts[T.order[m]], q);
		const better = bestId < 0 || d < best;
		if (better) [best, bestId] = [d, T.order[m]];
		visited++;
		const kids: [number, number][] = [
			[l, m],
			[m + 1, r],
		];
		const bounds = kids.map(([a, b]) => (a < b ? boxNear(T.node[(a + b) >> 1], q) : -1)) as [number, number];
		events.push({ kind: 'visit', m, d, best, bestId, better, bounds });
		const first = bounds[1] < bounds[0] ? 1 : 0;
		for (const c of [first, 1 - first]) {
			if (bounds[c] < 0) continue;
			const [a, b] = kids[c];
			if (bounds[c] < best) rec(a, b);
			else events.push({ kind: 'prune', m, child: (a + b) >> 1, bound: bounds[c], best, bestId });
		}
	};
	rec(0, T.pts.length);
	return { events, best, bestId, visited };
}

export interface SumEvent {
	kind: 'outside' | 'inside' | 'open';
	m: number;
	/** open only: is the node's own point in the rectangle? */
	own: boolean;
	total: number;
}
export function sumEvents(T: Tree, [a, b]: [Pt, Pt]): { events: SumEvent[]; total: number } {
	const events: SumEvent[] = [];
	let total = 0;
	const rec = (l: number, r: number) => {
		if (l >= r) return;
		const m = (l + r) >> 1;
		const n = T.node[m];
		if (n.x1 < a[0] || b[0] < n.x0 || n.y1 < a[1] || b[1] < n.y0) {
			events.push({ kind: 'outside', m, own: false, total });
			return;
		}
		if (a[0] <= n.x0 && n.x1 <= b[0] && a[1] <= n.y0 && n.y1 <= b[1]) {
			total += n.sum;
			events.push({ kind: 'inside', m, own: false, total });
			return;
		}
		const p = T.pts[T.order[m]];
		const own = a[0] <= p[0] && p[0] <= b[0] && a[1] <= p[1] && p[1] <= b[1];
		if (own) total++;
		events.push({ kind: 'open', m, own, total });
		rec(l, m);
		rec(m + 1, r);
	};
	rec(0, T.pts.length);
	return { events, total };
}

// ---- drawing ---------------------------------------------------------------------------------------------------

const VIEW = { lo: -0.5, hi: 10.5 };
const viewOf = (pts: Pt[]) => {
	const v = pts.flat();
	const lo = Math.min(...v) >= 0 ? VIEW.lo : -10;
	return { x: [lo, VIEW.hi] as [number, number], y: [lo, VIEW.hi] as [number, number] };
};
/** A box as a polygon; flat boxes get a little thickness so that they stay visible. */
export const boxPoly = (b: Box, mark?: Mark, fill = true): GPolygon => {
	const e = 0.22;
	return {
		pts: [
			[b.x0 - e, b.y0 - e],
			[b.x1 + e, b.y0 - e],
			[b.x1 + e, b.y1 + e],
			[b.x0 - e, b.y1 + e],
		],
		mark,
		fill,
	};
};
/** The split line of a node, drawn across its bounding box. */
const splitSeg = (T: Tree, m: number, mark?: Mark): GSegment => {
	const n = T.node[m];
	const p = T.pts[T.order[m]];
	return n.axis === 0 ? { a: [p[0], n.y0 - 0.22], b: [p[0], n.y1 + 0.22], mark } : { a: [n.x0 - 0.22, p[1]], b: [n.x1 + 0.22, p[1]], mark };
};

const text = {
	en: {
		array: 'Array p (node m stores p[m])',
		box: 'bounding box of the current node',
		own: 'the point stored at this node (median)',
		done: 'nodes already built',
		q: 'query point',
		best: 'best point so far',
		ball: 'all places closer than the best distance',
		pruned: 'box skipped: not closer than the best',
		seen: 'visited points',
		visited: 'visited nodes',
		bestd: 'best distance',
		rect: 'query rectangle',
		out: 'outside: skipped',
		in: 'inside: taken whole',
		open: 'undecided: opened',
		total: 'sum so far',
		undecided: 'undecided nodes',
		depth: 'depth',
		axis: 'split by',
	},
	vi: {
		array: 'Mảng p (đỉnh m lưu p[m])',
		box: 'hộp bao của đỉnh hiện tại',
		own: 'điểm lưu tại đỉnh này (trung vị)',
		done: 'các đỉnh đã dựng',
		q: 'điểm truy vấn',
		best: 'điểm tốt nhất tới lúc này',
		ball: 'mọi vị trí gần hơn khoảng cách tốt nhất',
		pruned: 'hộp bị bỏ qua: không gần hơn kết quả tốt nhất',
		seen: 'các điểm đã thăm',
		visited: 'số đỉnh đã thăm',
		bestd: 'khoảng cách tốt nhất',
		rect: 'hình chữ nhật truy vấn',
		out: 'nằm ngoài: bỏ qua',
		in: 'nằm trong: lấy cả hộp',
		open: 'chưa quyết định được: mở ra',
		total: 'tổng tới lúc này',
		undecided: 'số đỉnh chưa quyết định',
		depth: 'độ sâu',
		axis: 'chia theo',
	},
} satisfies Record<Lang, Record<string, string>>;

const chips = (T: Tree, order: number[], title: string, mark: (pos: number) => Mark | undefined) => ({
	title,
	items: order.map((id, pos) => ({ text: `${id}`, sub: `${T.pts[id][0]},${T.pts[id][1]}`, mark: mark(pos) })),
});

export function* buildRun(pts: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(BUILD_CODE);
	const L = { leaf: line('t[m] = b;'), split: line('nth_element('), done: line('build(m + 1, r, !axis);') };
	const T = buildTree(pts);
	for (let k = 0; k < T.pre.length; k++) {
		const n = T.node[T.pre[k]];
		const order = T.snapshots[k];
		const id = order[n.m];
		const built = new Set(T.pre.slice(0, k));
		yield {
			state: {
				scene: {
					view: viewOf(pts),
					polygons: [boxPoly(n, 'range')],
					segments: [...T.pre.slice(0, k).map((m) => splitSeg(T, m, 'done')), ...(n.r - n.l > 1 ? [splitSeg(T, n.m, 'active')] : [])],
					points: pts.map((at, i) => ({ at, label: `${i}`, mark: i === id ? 'active' : built.has(order.indexOf(i)) ? 'done' : undefined })),
				},
				panels: [chips(T, order, t.array, (p) => (p === n.m ? 'active' : built.has(p) ? 'done' : n.l <= p && p < n.r ? 'range' : undefined))],
				stats: [
					{ label: '[l, r)', value: `[${n.l}, ${n.r})` },
					{ label: t.axis, value: n.axis ? 'y' : 'x' },
					{ label: t.depth, value: n.depth },
				],
				legend: [
					{ mark: 'range', label: t.box },
					{ mark: 'active', label: t.own },
					{ mark: 'done', label: t.done },
				],
			},
			line: n.r - n.l > 1 ? L.split : L.leaf,
			msg: n.r - n.l > 1 ? (n.axis ? 'split.y' : 'split.x') : 'leaf',
			vars: { l: n.l, r: n.r, m: n.m },
			args: { id, left: n.m - n.l, right: n.r - n.m - 1, c: pts[id][n.axis], lm: n.m - 1, rl: n.m + 1, rr: n.r - 1, count: n.r - n.l, last: n.r - 1 },
		};
	}
	yield {
		state: {
			scene: {
				view: viewOf(pts),
				segments: T.pre.map((m) => splitSeg(T, m, 'done')),
				points: pts.map((at, i) => ({ at, label: `${i}`, mark: 'done' })),
			},
			panels: [chips(T, T.order, t.array, () => 'done')],
			legend: [{ mark: 'done', label: t.done }],
		},
		line: L.done,
		msg: 'built',
		vars: { n: pts.length },
		args: { root: T.order[pts.length >> 1], depth: Math.max(...T.pre.map((m) => T.node[m].depth)) },
	};
}

const diamond = (q: Pt, r: number): GPolygon => ({
	pts: [
		[q[0] + r, q[1]],
		[q[0], q[1] + r],
		[q[0] - r, q[1]],
		[q[0], q[1] - r],
	],
	mark: 'range',
});

export function* nearestRun({ pts, q }: NearInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(NEAR_CODE);
	const L = { visit: line('if (p[m].id != skip'), go: line('if (bound[c] >= 0') };
	const T = buildTree(pts);
	const { events, best, bestId, visited } = nearestEvents(T, q);
	const seen = new Set<number>();
	const cut: number[] = [];
	const frame = (cur: number | null, bd: number, bid: number, done = false): GeoFrame => ({
		scene: {
			view: viewOf([...pts, q]),
			polygons: [...(bd > 0 ? [diamond(q, bd)] : []), ...cut.map((m) => boxPoly(T.node[m], 'bad')), ...(cur === null ? [] : [boxPoly(T.node[cur], 'active', false)])],
			points: [...pts.map((at, i) => ({ at, label: `${i}`, mark: (i === bid ? 'done' : seen.has(i) ? 'visited' : undefined) as Mark | undefined })), { at: q, label: 'q', mark: 'candidate' as Mark, dir: 'sw' as const }],
		},
		panels: [chips(T, T.order, t.array, (p) => (T.order[p] === bid ? 'done' : p === cur ? 'active' : seen.has(T.order[p]) ? 'visited' : cut.some((m) => T.node[m].l <= p && p < T.node[m].r) ? 'bad' : undefined))],
		stats: [
			{ label: t.visited, value: seen.size },
			{ label: t.bestd, value: bd },
		],
		legend: [
			{ mark: 'candidate', label: t.q },
			...(done ? [] : [{ mark: 'active' as Mark, label: t.box }]),
			{ mark: 'done', label: t.best },
			{ mark: 'range', label: t.ball },
			{ mark: 'bad', label: t.pruned },
			{ mark: 'visited', label: t.seen },
		],
	});
	for (const e of events) {
		const n = T.node[e.m];
		const id = T.order[e.m];
		if (e.kind === 'visit') {
			seen.add(id);
			const which = e.bounds[0] < 0 && e.bounds[1] < 0 ? 'leaf' : e.bounds[0] < 0 || e.bounds[1] < 0 ? 'one' : 'two';
			yield {
				state: frame(e.m, e.best, e.bestId),
				line: L.visit,
				msg: `${e.better ? 'better' : 'same'}.${which}`,
				vars: { l: n.l, r: n.r, m: e.m },
				args: { id, d: e.d, best: e.best, bestId: e.bestId, a: e.bounds[0], b: e.bounds[1], only: Math.max(...e.bounds) },
			};
		} else {
			cut.push(e.child);
			const c = T.node[e.child];
			yield { state: frame(e.m, e.best, e.bestId), line: L.go, msg: 'prune', vars: { l: n.l, r: n.r, m: e.m }, args: { cl: c.l, cr: c.r, count: c.r - c.l, bound: e.bound, best: e.best } };
		}
	}
	yield { state: frame(null, best, bestId, true), line: L.go, msg: 'done', vars: { best }, args: { bestId, visited, n: pts.length } };
}

export function* sumRun({ pts, rect }: SumInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(SUM_CODE);
	const L = { outside: line('// outside'), inside: line('// inside'), open: line('return (in ?') };
	const T = buildTree(pts);
	const { events, total } = sumEvents(T, rect);
	const marks: Record<SumEvent['kind'], Mark> = { outside: 'bad', inside: 'done', open: 'active' };
	const seen: SumEvent[] = [];
	const frame = (cur: SumEvent | null, sum: number): GeoFrame => ({
		scene: {
			view: viewOf([...pts, ...rect]),
			polygons: [
				boxPoly({ x0: rect[0][0], y0: rect[0][1], x1: rect[1][0], y1: rect[1][1] }, 'range'),
				...seen.filter((e) => e !== cur && e.kind !== 'open').map((e) => boxPoly(T.node[e.m], marks[e.kind], false)),
				...(cur ? [boxPoly(T.node[cur.m], marks[cur.kind], false)] : []),
			],
			points: pts.map((at, i) => ({ at, label: `${i}`, mark: markOf(T.order.indexOf(i)) })),
		},
		panels: [chips(T, T.order, t.array, markOf)],
		stats: [
			{ label: t.visited, value: seen.length },
			{ label: t.undecided, value: seen.filter((e) => e.kind === 'open').length },
			{ label: t.total, value: sum },
		],
		legend: [
			{ mark: 'range', label: t.rect },
			{ mark: 'active', label: t.open },
			{ mark: 'done', label: t.in },
			{ mark: 'bad', label: t.out },
		],
	});
	function markOf(pos: number): Mark | undefined {
		for (const e of seen) {
			const n = T.node[e.m];
			if (e.kind === 'open') {
				if (e.m === pos) return e.own ? 'done' : 'bad';
			} else if (n.l <= pos && pos < n.r) return marks[e.kind];
		}
		return undefined;
	}
	for (const e of events) {
		seen.push(e);
		const n = T.node[e.m];
		yield {
			state: frame(e, e.total),
			line: L[e.kind],
			msg: e.kind === 'open' ? (e.own ? 'open.in' : 'open.out') : e.kind,
			vars: { l: n.l, r: n.r, m: e.m },
			args: { id: T.order[e.m], count: n.r - n.l, total: e.total, last: n.r - 1 },
		};
	}
	yield { state: frame(null, total), line: L.open, msg: 'done', vars: { total }, args: { visited: events.length, open: events.filter((e) => e.kind === 'open').length } };
}

// ---- messages ----------------------------------------------------------------------------------------------------

export const buildMessages: Messages = {
	en: {
		'split.x': 'Positions {l}..{last} ({count} points): split by x. The median is point {id} (x = {c}); it goes to position m = {m}. {left} points go to its left half and {right} to its right half.',
		'split.y': 'Positions {l}..{last} ({count} points): split by y. The median is point {id} (y = {c}); it goes to position m = {m}. {left} points go to the lower half and {right} to the upper half.',
		leaf: 'Position {m}: one point, number {id}. Its box is the point itself.',
		built: 'The tree is complete: the root is point {root}, the deepest node has depth {depth}. No pointers: the array order is the tree.',
	},
	vi: {
		'split.x': 'Các vị trí {l}..{last} ({count} điểm): chia theo x. Trung vị là điểm {id} (x = {c}); nó vào vị trí m = {m}. Có {left} điểm sang nửa trái và {right} điểm sang nửa phải.',
		'split.y': 'Các vị trí {l}..{last} ({count} điểm): chia theo y. Trung vị là điểm {id} (y = {c}); nó vào vị trí m = {m}. Có {left} điểm vào nửa dưới và {right} điểm vào nửa trên.',
		leaf: 'Vị trí {m}: chỉ một điểm, điểm số {id}. Hộp bao của nó là chính điểm đó.',
		built: 'Cây đã xong: gốc là điểm {root}, đỉnh sâu nhất có độ sâu {depth}. Không cần con trỏ: thứ tự trong mảng chính là cây.',
	},
};
export const nearMessages: Messages = {
	en: {
		'better.two': 'Visit node m = {m}: point {id} is at distance {d}, the best so far. The boxes of the two children are at distance {a} (left) and {b} (right): the closer one goes first.',
		'better.one': 'Visit node m = {m}: point {id} is at distance {d}, the best so far. The only child has its box at distance {only}.',
		'better.leaf': 'Visit node m = {m}, a leaf: point {id} is at distance {d}, the best so far.',
		'same.two': 'Visit node m = {m}: point {id} is at distance {d}; the best stays {best} (point {bestId}). The boxes of the children are at distance {a} (left) and {b} (right).',
		'same.one': 'Visit node m = {m}: point {id} is at distance {d}; the best stays {best} (point {bestId}). The only child has its box at distance {only}.',
		'same.leaf': 'Visit node m = {m}, a leaf: point {id} is at distance {d}; the best stays {best} (point {bestId}).',
		prune: 'The box of positions [{cl}, {cr}) is at distance {bound}, not less than the best {best}: none of its {count} points can be closer. Skip it.',
		done: 'Done: the nearest point is {bestId} at distance {best}, after {visited} of {n} nodes.',
	},
	vi: {
		'better.two': 'Thăm đỉnh m = {m}: điểm {id} ở khoảng cách {d}, tốt nhất tới lúc này. Hộp của hai con ở khoảng cách {a} (trái) và {b} (phải): hộp gần hơn đi trước.',
		'better.one': 'Thăm đỉnh m = {m}: điểm {id} ở khoảng cách {d}, tốt nhất tới lúc này. Con duy nhất có hộp ở khoảng cách {only}.',
		'better.leaf': 'Thăm đỉnh m = {m}, một lá: điểm {id} ở khoảng cách {d}, tốt nhất tới lúc này.',
		'same.two': 'Thăm đỉnh m = {m}: điểm {id} ở khoảng cách {d}; kết quả tốt nhất vẫn là {best} (điểm {bestId}). Hộp của hai con ở khoảng cách {a} (trái) và {b} (phải).',
		'same.one': 'Thăm đỉnh m = {m}: điểm {id} ở khoảng cách {d}; kết quả tốt nhất vẫn là {best} (điểm {bestId}). Con duy nhất có hộp ở khoảng cách {only}.',
		'same.leaf': 'Thăm đỉnh m = {m}, một lá: điểm {id} ở khoảng cách {d}; kết quả tốt nhất vẫn là {best} (điểm {bestId}).',
		prune: 'Hộp của các vị trí [{cl}, {cr}) ở khoảng cách {bound}, không nhỏ hơn kết quả tốt nhất {best}: không điểm nào trong {count} điểm của nó gần hơn được. Bỏ qua.',
		done: 'Xong: điểm gần nhất là {bestId} ở khoảng cách {best}, sau khi thăm {visited} trong {n} đỉnh.',
	},
};
export const sumMessages: Messages = {
	en: {
		outside: 'Node m = {m}, positions [{l}, {r}): the box does not touch the rectangle. Skip its {count} point(s).',
		inside: 'Node m = {m}, positions [{l}, {r}): the box lies inside the rectangle. Add its stored sum {count} without opening it: total {total}.',
		'open.in': 'Node m = {m}: the box is partly inside. Its own point {id} is in the rectangle: total {total}. Ask both children.',
		'open.out': 'Node m = {m}: the box is partly inside. Its own point {id} is not in the rectangle: total {total}. Ask both children.',
		done: 'Done: {total} points in the rectangle, {visited} nodes visited, {open} of them undecided.',
	},
	vi: {
		outside: 'Đỉnh m = {m}, các vị trí [{l}, {r}): hộp không chạm hình chữ nhật. Bỏ qua {count} điểm của nó.',
		inside: 'Đỉnh m = {m}, các vị trí [{l}, {r}): hộp nằm trọn trong hình chữ nhật. Cộng tổng đã lưu {count} mà không cần mở: tổng {total}.',
		'open.in': 'Đỉnh m = {m}: hộp chỉ nằm trong một phần. Điểm riêng {id} của nó thuộc hình chữ nhật: tổng {total}. Hỏi cả hai con.',
		'open.out': 'Đỉnh m = {m}: hộp chỉ nằm trong một phần. Điểm riêng {id} của nó không thuộc hình chữ nhật: tổng {total}. Hỏi cả hai con.',
		done: 'Xong: {total} điểm trong hình chữ nhật, đã thăm {visited} đỉnh, {open} đỉnh trong số đó chưa quyết định được.',
	},
};
export const kdErrors: Messages = {
	en: { ...geoErrors.en, rect: 'Enter the rectangle as two corners "x0 y0, x1 y1" with x0 ≤ x1 and y0 ≤ y1.' },
	vi: { ...geoErrors.vi, rect: 'Bạn nhập hình chữ nhật bằng hai góc "x0 y0, x1 y1" với x0 ≤ x1 và y0 ≤ y1.' },
};

// ---- demos -------------------------------------------------------------------------------------------------------

export interface NearInput {
	pts: Pt[];
	q: Pt;
}
export interface SumInput {
	pts: Pt[];
	rect: [Pt, Pt];
}
const pointField = { key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 1–10 points, -9..9', vi: 'các cặp "x y", 1–10 điểm, -9..9' } };
/** 7–9 points with different x and different y, so that the demo's tree is the template's tree. */
function randomPoints(rnd: () => number): Pt[] {
	const n = randInt(rnd, 7, 9);
	const ys = [1, 2, 3, 4, 5, 6, 7, 8, 9];
	const xs = [...ys];
	const pick = (a: number[]) => a.splice(randInt(rnd, 0, a.length - 1), 1)[0];
	return Array.from({ length: n }, () => [pick(xs), pick(ys)] as Pt);
}

export const buildDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'kdbuild',
	code: BUILD_CODE,
	messages: buildMessages,
	errors: kdErrors,
	fields: [pointField],
	example: POINTS,
	random: randomPoints,
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parsePoints(raw.p ?? '', 1, 10),
	run: buildRun,
};
export const nearestDemo: EngineDemo<NearInput, GeoFrame> = {
	id: 'kdnear',
	code: NEAR_CODE,
	messages: nearMessages,
	errors: kdErrors,
	fields: [pointField, { key: 'q', label: { en: 'Query point', vi: 'Điểm truy vấn' }, hint: { en: 'one pair "x y"', vi: 'một cặp "x y"' }, size: 'narrow' }],
	example: { pts: POINTS, q: QUERY },
	random: (rnd) => ({ pts: randomPoints(rnd), q: [randInt(rnd, 1, 9), randInt(rnd, 1, 9)] }),
	format: ({ pts, q }) => ({ p: fmtPts(pts), q: fmtPts([q]) }),
	parse: (raw) => {
		const p = parsePoints(raw.p ?? '', 1, 10);
		if (!p.ok) return p;
		const q = parsePoints(raw.q ?? '', 1, 1);
		if (!q.ok) return { ok: false, error: q.error === 'range' ? 'range' : 'point' };
		return { ok: true, value: { pts: p.value, q: q.value[0] } };
	},
	run: nearestRun,
};
export const sumDemo: EngineDemo<SumInput, GeoFrame> = {
	id: 'kdsum',
	code: SUM_CODE,
	messages: sumMessages,
	errors: kdErrors,
	fields: [pointField, { key: 'r', label: { en: 'Rectangle', vi: 'Hình chữ nhật' }, hint: { en: 'corners "x0 y0, x1 y1"', vi: 'hai góc "x0 y0, x1 y1"' } }],
	example: { pts: POINTS, rect: RECT },
	random: (rnd) => {
		const [a, b, c, d] = Array.from({ length: 4 }, () => randInt(rnd, 1, 9));
		return { pts: randomPoints(rnd), rect: [[Math.min(a, b), Math.min(c, d)], [Math.max(a, b), Math.max(c, d)]] };
	},
	format: ({ pts, rect }) => ({ p: fmtPts(pts), r: fmtPts(rect) }),
	parse: (raw) => {
		const p = parsePoints(raw.p ?? '', 1, 10);
		if (!p.ok) return p;
		const r = parsePoints(raw.r ?? '', 2, 2);
		if (!r.ok) return { ok: false, error: r.error === 'range' ? 'range' : 'rect' };
		const [a, b] = r.value;
		if (a[0] > b[0] || a[1] > b[1]) return { ok: false, error: 'rect' };
		return { ok: true, value: { pts: p.value, rect: [a, b] } };
	},
	run: sumRun,
};
export { fmtPt };
