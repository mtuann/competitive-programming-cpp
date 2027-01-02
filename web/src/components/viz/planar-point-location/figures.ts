/**
 * Figures and printed numbers of the Planar Point Location page (EN and VI import the same functions).
 * Step indices are searched in the run of the demo, never typed by hand; figures.test.ts asserts every number of the prose.
 */
import type { Lang, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { GeoFrame, GSegment, Pt } from '../engines/geometry/types';
import { orient } from '../engines/geometry/types';
import { below, edgeLabel, EXAMPLE, faceName, facePolygons, less, letter, oriented, ray, sweepDemo, trace, viewOf, yAt, type Input, type S } from './sweep';

export { sweepDemo };

/** Step indices of the worked example. */
export function workedSteps() {
	const s = collect(sweepDemo.run(EXAMPLE, 'en'));
	const at = (msg: string, args: Record<string, unknown>) => s.findIndex((x: Step<GeoFrame>) => x.msg === msg && Object.entries(args).every(([k, v]) => x.args?.[k] === v));
	return {
		start: at('insert', { e: 'f' }),
		swap: at('insert', { e: 'd' }),
		triangle: at('insert', { e: 'i' }),
		q1: at('below', { q: 'q1' }),
		q4: at('below', { q: 'q4' }),
		vertical: at('insert', { e: 'h' }),
		q3: at('below', { q: 'q3' }),
		q5: at('none', { q: 'q5' }),
		total: s.length,
	};
}

// ---- overview: the faces and the rays -----------------------------------------------------------------------------

const ov = {
	en: { title: 'Every query point and the edge directly below it', f1: 'face 1', f2: 'face 2', f3: 'face 3', ray: 'ray straight down' },
	vi: { title: 'Mỗi điểm hỏi và cạnh ngay bên dưới nó', f1: 'mặt 1', f2: 'mặt 2', f3: 'mặt 3', ray: 'tia đi thẳng xuống' },
} satisfies Record<Lang, Record<string, string>>;

export function overview(lang: Lang): GeoFrame {
	const t = ov[lang];
	const { segs, ans } = trace(EXAMPLE);
	const view = viewOf([...EXAMPLE.pts, ...EXAMPLE.qs]);
	return {
		scene: {
			title: t.title,
			polygons: facePolygons(EXAMPLE, (f) => (['visited', 'visited', 'done', 'candidate'] as const)[f]),
			segments: [...segs.map((_, i) => edgeLabel(segs, i)), ...EXAMPLE.qs.map((q, i) => ray(segs, q, ans[i].seg, view.y[0]))],
			points: [...EXAMPLE.pts.map((at, i) => ({ at, label: `${i + 1}` })), ...EXAMPLE.qs.map((at, i) => ({ at, label: `q${i + 1}`, mark: 'active' as const }))],
			view,
			axes: false,
		},
		legend: [
			{ mark: 'active', label: t.ray },
			{ mark: 'visited', label: t.f1 },
			{ mark: 'done', label: t.f2 },
			{ mark: 'candidate', label: t.f3 },
		],
	};
}

// ---- the walks of the faces ------------------------------------------------------------------------------------------

/** The edge u -> v moved a little to its left, so that the two half-edges of an edge are both visible. */
const shifted = (u: Pt, v: Pt, d: number): GSegment => {
	const len = Math.hypot(v[0] - u[0], v[1] - u[1]);
	const [dx, dy] = [(v[0] - u[0]) / len, (v[1] - u[1]) / len];
	return { a: [u[0] + 0.7 * dx - d * dy, u[1] + 0.7 * dy + d * dx], b: [v[0] - 0.7 * dx - d * dy, v[1] - 0.7 * dy + d * dx], arrow: true };
};
const wt = {
	en: { title: 'Three of the five walks: two of them border face 2', f: 'outer boundary of face 2', h: 'walk around the triangle: also face 2', r: 'from its smallest vertex straight down' },
	vi: { title: 'Ba trong năm vòng đi: hai vòng là biên của mặt 2', f: 'biên ngoài của mặt 2', h: 'vòng quanh tam giác: cũng thuộc mặt 2', r: 'từ đỉnh nhỏ nhất của nó đi thẳng xuống' },
} satisfies Record<Lang, Record<string, string>>;

export function walksFigure(lang: Lang): GeoFrame {
	const t = wt[lang];
	const { segs, faces } = trace(EXAMPLE);
	const P = (v: number) => EXAMPLE.pts[v - 1];
	const arrows: GSegment[] = [];
	faces.walks.forEach((w, k) => {
		if (faces.walkFace[k] !== 2) return;
		w.forEach((v, i) => arrows.push({ ...shifted(P(v), P(w[(i + 1) % w.length]), 0.35), mark: faces.walkArea[k] > 0 ? 'done' : 'candidate' }));
	});
	return {
		scene: {
			title: t.title,
			segments: [...segs.map((s) => ({ a: s.a, b: s.b })), ...arrows, ray(segs, P(6), 5, -7)],
			points: EXAMPLE.pts.map((at, i) => ({ at, label: `${i + 1}`, mark: i === 5 ? ('active' as const) : undefined })),
			view: viewOf(EXAMPLE.pts),
			axes: false,
		},
		legend: [
			{ mark: 'done', label: t.f },
			{ mark: 'candidate', label: t.h },
			{ mark: 'active', label: t.r },
		],
	};
}

// ---- counterexample: two segments that cross -------------------------------------------------------------------------------------

export const CROSS: { s: S[]; q: Pt } = {
	s: [
		{ a: [0, 0], b: [8, 6] },
		{ a: [0, 4], b: [8, 2] },
	],
	q: [7, 4],
};
/** What the search returns with the order fixed at the start, and the truth. */
export function crossing() {
	const { s, q } = CROSS;
	const order = below(s, 0, 1) ? [0, 1] : [1, 0];
	// upper_bound on the stored order: both elements are tested from the root or not; here the first test decides
	const first = order.findIndex((i) => orient(s[i].a, s[i].b, q) < 0);
	return { order, search: first <= 0 ? -1 : order[first - 1], truth: 1, y: s.map((e) => yAt(e, q[0])) };
}
const ct = {
	en: { title: 'The order changes at the crossing, the set does not know', s: 'above q', t: 'directly below q' },
	vi: { title: 'Thứ tự đổi tại giao điểm, nhưng set không biết', s: 'phía trên q', t: 'ngay bên dưới q' },
} satisfies Record<Lang, Record<string, string>>;
export function crossFigure(lang: Lang): GeoFrame {
	const t = ct[lang];
	const { s, q } = CROSS;
	return {
		scene: {
			title: t.title,
			segments: [{ ...s[0], mark: 'bad', label: 's' }, { ...s[1], mark: 'done', label: 't' }, ray(s, q, 1, -1)],
			points: [{ at: q, label: 'q', mark: 'active' }],
			view: { x: [-1, 9], y: [-1, 7] },
			axes: false,
		},
		legend: [
			{ mark: 'bad', label: t.s },
			{ mark: 'done', label: t.t },
		],
	};
}

// ---- slabs and trapezoids -----------------------------------------------------------------------------------------------------------

/** The distinct end points in (x, y) order and the edges between two consecutive ones (the versions of the persistent tree). */
export function slabs(d: Input) {
	const { segs } = oriented(d);
	const at = [...d.pts].sort((p, q) => (less(p, q) ? -1 : 1));
	return at.slice(0, -1).map((p) => ({ p, active: segs.map((_, i) => i).filter((i) => !less(p, segs[i].a) && less(p, segs[i].b)).sort((i, j) => (below(segs, i, j) ? -1 : 1)) }));
}
const st = {
	en: { title: 'Slabs: one vertical line per x of a vertex', line: 'slab border', q: 'query point' },
	vi: { title: 'Dải đứng: một đường thẳng đứng cho mỗi x của một đỉnh', line: 'biên của dải', q: 'điểm hỏi' },
} satisfies Record<Lang, Record<string, string>>;
export function slabFigure(lang: Lang): GeoFrame {
	const t = st[lang];
	const { segs } = trace(EXAMPLE);
	const view = viewOf(EXAMPLE.pts);
	const xs = [...new Set(EXAMPLE.pts.map((p) => p[0]))];
	return {
		scene: {
			title: t.title,
			segments: [...segs.map((_, i) => edgeLabel(segs, i)), ...xs.map((x): GSegment => ({ a: [x, view.y[0]], b: [x, view.y[1]], dashed: true, mark: 'range' }))],
			points: [...EXAMPLE.pts.map((at, i) => ({ at, label: `${i + 1}` })), { at: EXAMPLE.qs[3], label: 'q4', mark: 'active' as const }],
			view,
			axes: false,
		},
		legend: [
			{ mark: 'range', label: t.line },
			{ mark: 'active', label: t.q },
		],
	};
}

/** Six different ends, no two with the same x: the picture of a trapezoidal map. */
export const TRAP: S[] = [
	{ a: [-7, 1], b: [3, 4] },
	{ a: [-4, -3], b: [6, -1] },
	{ a: [-1, 0], b: [5, 1] },
];
export const BOX = { x: [-9, 9] as [number, number], y: [-6, 7] as [number, number] };
/** The vertical walls: from every end up and down to the next segment or the box. */
export function walls(s: S[]): [Pt, Pt][] {
	return s.flatMap((e, i) =>
		[e.a, e.b].flatMap((p): [Pt, Pt][] => {
			const ys = s.flatMap((f, j) => (j !== i && f.a[0] < p[0] && p[0] < f.b[0] ? [yAt(f, p[0])] : []));
			return [
				[p, [p[0], Math.min(BOX.y[1], ...ys.filter((y) => y > p[1]))]],
				[p, [p[0], Math.max(BOX.y[0], ...ys.filter((y) => y < p[1]))]],
			];
		}),
	);
}
/** Trapezoids, counted as the merged gaps of the strips between consecutive x of ends. */
export function trapezoids(s: S[]): number {
	const xs = [BOX.x[0], ...s.flatMap((e) => [e.a[0], e.b[0]]).sort((a, b) => a - b), BOX.x[1]];
	const ws = walls(s);
	let count = 0;
	let prev = new Set<string>();
	for (let k = 0; k + 1 < xs.length; k += 1) {
		const mid = (xs[k] + xs[k + 1]) / 2;
		const order = s.map((_, i) => i).filter((i) => s[i].a[0] < mid && mid < s[i].b[0]).sort((i, j) => yAt(s[i], mid) - yAt(s[j], mid));
		const gaps = [-1, ...order].map((lo, t) => [lo, order[t] ?? -2]);
		const now = new Set<string>();
		for (const [lo, hi] of gaps) {
			const key = `${lo}:${hi}`;
			now.add(key);
			const ya = lo < 0 ? BOX.y[0] : yAt(s[lo], xs[k]);
			const yb = hi < 0 ? BOX.y[1] : yAt(s[hi], xs[k]);
			const wall = ws.some(([a, b]) => a[0] === xs[k] && a[1] !== b[1] && Math.min(a[1], b[1]) < yb - 1e-9 && Math.max(a[1], b[1]) > ya + 1e-9);
			if (!prev.has(key) || wall) count += 1;
		}
		prev = now;
	}
	return count;
}
const tt = {
	en: { title: 'The trapezoidal map of three segments', wall: 'wall', seg: 'segment' },
	vi: { title: 'Bản đồ hình thang của ba đoạn thẳng', wall: 'vách đứng', seg: 'đoạn thẳng' },
} satisfies Record<Lang, Record<string, string>>;
export function trapFigure(lang: Lang): GeoFrame {
	const t = tt[lang];
	const [x0, x1] = BOX.x;
	const [y0, y1] = BOX.y;
	return {
		scene: {
			title: t.title,
			polygons: [{ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill: false }],
			segments: [...TRAP.map((s): GSegment => ({ ...s, mark: 'visited' })), ...walls(TRAP).map(([a, b]): GSegment => ({ a, b, dashed: true, mark: 'range' }))],
			points: TRAP.flatMap((s) => [{ at: s.a }, { at: s.b }]),
			view: { x: [x0 - 1, x1 + 1], y: [y0 - 1, y1 + 1] },
			axes: false,
		},
		legend: [
			{ mark: 'visited', label: t.seg },
			{ mark: 'range', label: t.wall },
		],
	};
}

// ---- Roads (Codeforces 1402B), the official sample ---------------------------------------------------------------------------------------

export const ROADS: S[] = (
	[
		[1, 3, 3, 6],
		[5, 1, 5, 3],
		[3, 3, 6, 5],
		[2, 1, 4, 1],
		[2, 3, 4, 2],
	] as const
).map(([a, b, c, d]) => ({ a: [a, b], b: [c, d] }));
/** The new roads in the order in which roads.cpp prints them. */
export function newRoads(s: S[]): [Pt, Pt][] {
	const ev = s.flatMap((e, i) => [{ p: e.a, start: true, i }, { p: e.b, start: false, i }]).sort((x, y) => (less(x.p, y.p) ? -1 : 1));
	const active: number[] = [];
	const last = new Map<number, Pt>(); // key -1: the region below everything
	const out: [Pt, Pt][] = [];
	for (const { p, start, i } of ev) {
		if (start) {
			const k = active.findIndex((j) => below(s, i, j));
			active.splice(k < 0 ? active.length : k, 0, i);
		}
		const pos = active.indexOf(i);
		const e = pos ? active[pos - 1] : -1;
		if (start) {
			if (last.size) out.push([p, last.get(e)!]);
			last.set(i, p);
		} else active.splice(pos, 1);
		last.set(e, p);
	}
	return out;
}
const rt = {
	en: { title: 'The sample of Roads: old segments and the N − 1 = 4 new ones', old: 'old road', new: 'new road' },
	vi: { title: 'Ví dụ của bài Roads: các đoạn cũ và N − 1 = 4 đoạn mới', old: 'đường cũ', new: 'đường mới' },
} satisfies Record<Lang, Record<string, string>>;
export function roadsFigure(lang: Lang): GeoFrame {
	const t = rt[lang];
	return {
		scene: {
			title: t.title,
			segments: [...ROADS.map((s, i): GSegment => ({ ...s, mark: 'visited', label: letter(i) })), ...newRoads(ROADS).map(([a, b], i): GSegment => ({ a, b, mark: 'done', dashed: true, label: `${i + 1}` }))],
			points: ROADS.flatMap((s) => [{ at: s.a }, { at: s.b }]),
			view: { x: [0, 7], y: [0, 7] },
			axes: false,
		},
		legend: [
			{ mark: 'visited', label: t.old },
			{ mark: 'done', label: t.new },
		],
	};
}

export { faceName };
