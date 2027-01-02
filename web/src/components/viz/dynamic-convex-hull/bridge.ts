/**
 * Dynamic Convex Hull page: the bridge search of templates/geometry/fully-dynamic-hull.cpp on the geometry engine.
 * The points are split into a left and a right half by x; each half gets its tree of bridges (UpperHullTree), and the
 * demo runs bridge(u, v, m) on the two roots, one step per case of the analysis.
 */
import template from '../../../../../templates/geometry/fully-dynamic-hull.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import { orient, type GeoFrame, type GPoint, type GRay, type GSegment, type Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints, randPt } from '../engines/geometry/demos/points';

export const BRIDGE_CODE = extractBlock(template, 'pair<Point, Point> bridge(');

export interface BNode {
	a: Pt;
	b: Pt;
	l?: BNode;
	r?: BNode;
	pts: Pt[];
}

/** One point per x (the highest), sorted by x. */
export function tops(pts: Pt[]): Pt[] {
	const best = new Map<number, number>();
	for (const [x, y] of pts) best.set(x, Math.max(best.get(x) ?? -Infinity, y));
	return [...best].sort((p, q) => p[0] - q[0]).map(([x, y]) => [x, y]);
}

/** second_line_higher: is c d at least as high as a b at abscissa m? */
const secondHigher = (a: Pt, b: Pt, c: Pt, d: Pt, m: number) => {
	const p = b[0] - a[0];
	const q = d[0] - c[0];
	return (c[1] * q + (d[1] - c[1]) * (m - c[0])) * p >= (a[1] * p + (b[1] - a[1]) * (m - a[0])) * q;
};

export type Case = 1 | 2 | 3 | 4 | 5 | 6;
export function nextCase(u: BNode, v: BNode, m: number): Case {
	if (u.l && orient(u.a, u.b, v.a) >= 0) return 1;
	if (v.l && orient(u.b, v.a, v.b) >= 0) return 2;
	if (!u.l) return 3;
	if (!v.l) return 4;
	return secondHigher(u.a, u.b, v.a, v.b, m) ? 5 : 6;
}
export const move = (u: BNode, v: BNode, c: Case): [BNode, BNode] =>
	c === 1 ? [u.l!, v] : c === 2 ? [u, v.r!] : c === 3 || c === 5 ? [u, v.l!] : [u.r!, v];

export function bridge(u: BNode, v: BNode, m: number): [Pt, Pt] {
	while (u.l || v.l) [u, v] = move(u, v, nextCase(u, v, m));
	return [u.a, v.a];
}
/** The tree over points sorted by x, one per x. */
export function build(s: Pt[]): BNode {
	if (s.length === 1) return { a: s[0], b: s[0], pts: s };
	const mid = (s.length + 1) >> 1;
	const l = build(s.slice(0, mid));
	const r = build(s.slice(mid));
	const [a, b] = bridge(l, r, s[mid - 1][0]);
	return { a, b, l, r, pts: s };
}
export function bruteBridge(L: Pt[], R: Pt[]): [Pt, Pt] {
	for (const a of L)
		for (const b of R) {
			const ok = [...L, ...R].every((p) => orient(a, b, p) < 0 || (orient(a, b, p) === 0 && p[0] >= a[0] && p[0] <= b[0]));
			if (ok) return [a, b];
		}
	throw new Error('no bridge');
}
/** Corners of a node, from its bridges (UpperHullTree::list). */
export function corners(n: BNode, lo = -Infinity, hi = Infinity): Pt[] {
	if (!n.l || !n.r) return n.a[0] >= lo && n.a[0] <= hi ? [n.a] : [];
	return [...(lo <= n.a[0] ? corners(n.l, lo, Math.min(hi, n.a[0])) : []), ...(n.b[0] <= hi ? corners(n.r, Math.max(lo, n.b[0]), hi) : [])];
}

export const BRIDGE_SAMPLE: Pt[] = [
	[-8, -4],
	[-6, 1],
	[-4, 3],
	[-2, 4],
	[1, -2],
	[3, 2],
	[5, 3],
	[7, 1],
];

const text = {
	en: { u: 'points of u (left)', v: 'points of v (right)', out: 'discarded', found: 'the bridge', hull: 'a b and c d: bridges of u and v', case: 'case', m: 'border m' },
	vi: { u: 'các điểm của u (trái)', v: 'các điểm của v (phải)', out: 'đã loại', found: 'cầu nối', hull: 'a b và c d: cầu nối của u và v', case: 'trường hợp', m: 'ranh giới m' },
} satisfies Record<Lang, Record<string, string>>;

export function* bridgeRun(pts: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(BRIDGE_CODE);
	const s = tops(pts);
	const mid = (s.length + 1) >> 1;
	const m = s[mid - 1][0];
	let u = build(s.slice(0, mid));
	let v = build(s.slice(mid));
	const upper = [corners(u), corners(v)];
	const has = (n: BNode, p: Pt) => n.pts.some((q) => q === p);
	const frame = (c: string, done?: [Pt, Pt]): GeoFrame => {
		const points: GPoint[] = s.map((at) => {
			const end = done ? (at === done[0] || at === done[1] ? 'done' : undefined) : undefined;
			const names = done ? (at === done[0] ? 'p' : at === done[1] ? 'q' : '') : [u.l && at === u.a ? 'a' : '', u.l && at === u.b ? 'b' : '', v.l && at === v.a ? 'c' : '', v.l && at === v.b ? 'd' : '', !u.l && at === u.a ? 'a = b' : '', !v.l && at === v.a ? 'c = d' : ''].filter(Boolean).join(' ');
			return { at, label: names, mark: end ?? (done ? 'muted' : has(u, at) ? 'visited' : has(v, at) ? 'candidate' : 'muted'), dir: 'n' };
		});
		const chain = (h: Pt[]): GSegment[] => h.slice(1).map((b, i) => ({ a: h[i], b, mark: 'muted' }));
		const segments: GSegment[] = [...chain(upper[0]), ...chain(upper[1])];
		const rays: GRay[] = [];
		if (done) segments.push({ a: done[0], b: done[1], mark: 'done' });
		else {
			if (u.l) segments.push({ a: u.a, b: u.b, mark: 'visited' }), rays.push({ from: u.b, through: [2 * u.b[0] - u.a[0], 2 * u.b[1] - u.a[1]], mark: 'visited', dashed: true });
			if (v.l) segments.push({ a: v.a, b: v.b, mark: 'candidate' }), rays.push({ from: v.a, through: [2 * v.a[0] - v.b[0], 2 * v.a[1] - v.b[1]], mark: 'candidate', dashed: true });
		}
		segments.push({ a: [m, -9], b: [m, 9], mark: 'active', dashed: true });
		return {
			scene: { points, segments, rays, view: { x: [-10, 10], y: [-10, 10] } },
			stats: [
				{ label: t.case, value: c },
				{ label: '|u|', value: u.pts.length },
				{ label: '|v|', value: v.pts.length },
			],
			legend: done
				? [
						{ mark: 'done', label: t.found },
						{ mark: 'active', label: t.m },
					]
				: [
						{ mark: 'visited', label: t.u },
						{ mark: 'candidate', label: t.v },
						{ mark: 'muted', label: t.out },
						{ mark: 'active', label: t.m },
					],
		};
	};
	yield { state: frame('—'), line: line('while ('), msg: 'start', vars: { m }, args: { nu: u.pts.length, nv: v.pts.length } };
	let k = 0;
	while (u.l || v.l) {
		const c = nextCase(u, v, m);
		yield { state: frame(`${c}`), line: line(`// ${c}:`), msg: `c${c}`, vars: { m } };
		[u, v] = move(u, v, c);
		k++;
	}
	yield { state: frame('—', [u.a, v.a]), line: line('return {t[u].a, t[v].a};'), msg: 'done', vars: { m }, args: { p: `(${u.a.join(', ')})`, q: `(${v.a.join(', ')})`, k } };
}

export const bridgeMessages: Messages = {
	en: {
		start: 'The left half has {nu} points (node u), the right half {nv} (node v). Each half already knows its own bridge: a b and c d. We look for the bridge p q between the halves.',
		c1: 'Case 1: c is on or above the line a b. Then p is in the left part of u: u becomes its left child.',
		c2: 'Case 2: b is on or above the line c d. Then q is in the right part of v: v becomes its right child.',
		c3: 'Case 3: u is one point, and it is below the line c d. Then q is in the left part of v: v becomes its left child.',
		c4: 'Case 4: v is one point, and it is below the line a b. Then p is in the right part of u: u becomes its right child.',
		c5: 'Case 5: at the border m the line c d is at least as high as a b. Then q is in the left part of v: v becomes its left child.',
		c6: 'Case 6: at the border m the line a b is higher than c d. Then p is in the right part of u: u becomes its right child.',
		done: 'Both nodes are single points after {k} moves: the bridge goes from p = {p} to q = {q}. Every other point is on or below it.',
	},
	vi: {
		start: 'Nửa trái có {nu} điểm (đỉnh cây u), nửa phải có {nv} điểm (đỉnh cây v). Mỗi nửa đã biết cầu nối của riêng nó: a b và c d. Ta tìm cầu nối p q giữa hai nửa.',
		c1: 'Trường hợp 1: c nằm trên hoặc phía trên đường thẳng a b. Khi đó p nằm ở phần trái của u: u chuyển sang con trái.',
		c2: 'Trường hợp 2: b nằm trên hoặc phía trên đường thẳng c d. Khi đó q nằm ở phần phải của v: v chuyển sang con phải.',
		c3: 'Trường hợp 3: u chỉ còn một điểm, và điểm đó nằm dưới đường thẳng c d. Khi đó q nằm ở phần trái của v: v chuyển sang con trái.',
		c4: 'Trường hợp 4: v chỉ còn một điểm, và điểm đó nằm dưới đường thẳng a b. Khi đó p nằm ở phần phải của u: u chuyển sang con phải.',
		c5: 'Trường hợp 5: tại ranh giới m, đường thẳng c d cao ít nhất bằng a b. Khi đó q nằm ở phần trái của v: v chuyển sang con trái.',
		c6: 'Trường hợp 6: tại ranh giới m, đường thẳng a b cao hơn c d. Khi đó p nằm ở phần phải của u: u chuyển sang con phải.',
		done: 'Sau {k} bước, cả hai đỉnh cây chỉ còn một điểm: cầu nối đi từ p = {p} tới q = {q}. Không điểm nào nằm cao hơn nó.',
	},
};

export const bridgeErrors: Messages = {
	en: { ...geoErrors.en, distinctx: 'The points need at least two different x-coordinates.' },
	vi: { ...geoErrors.vi, distinctx: 'Các điểm cần có ít nhất hai hoành độ x khác nhau.' },
};

export const bridgeDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'bridge',
	code: BRIDGE_CODE,
	messages: bridgeMessages,
	errors: bridgeErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 2–14 points, -9..9', vi: 'các cặp "x y", 2–14 điểm, -9..9' } }],
	example: BRIDGE_SAMPLE,
	random: (rnd) => {
		for (;;) {
			const p = Array.from({ length: randInt(rnd, 7, 12) }, () => randPt(rnd, 8));
			if (tops(p).length >= 5) return p;
		}
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 2, 14);
		if (r.ok && tops(r.value).length < 2) return { ok: false, error: 'distinctx' };
		return r;
	},
	run: bridgeRun,
};
