/**
 * Circles page: the template's circle primitives (templates/geometry/circles.cpp) in plain numbers, and two
 * geometry-engine demos. With integer inputs in -9..9 every decision below (d^2 against (rA ± rB)^2, the
 * discriminants) is an exact integer comparison, as in the template; only the constructed points are floats.
 *
 * - pairDemo: circle_circle on two circles (count, chord midpoint, K and the half-chord, the points), then the
 *   common tangents that the same count predicts.
 * - polygonDemo: circle_polygon_area, one step per edge (pieces inside = triangles, outside = sectors).
 */
import template from '../../../../../templates/geometry/circles.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import { isSimplePolygon, type GeoFrame, type GPoint, type GPolygon, type GSegment, type Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints, randomStarPolygon } from '../engines/geometry/demos/points';

export const PAIR_CODE = extractBlock(template, 'vector<PointF> circle_circle');
export const AREA_CODE = extractBlock(template, 'ld disc_triangle_area', 'int main()');

/** A circle as [x, y, r]. */
export type C3 = [number, number, number];

/** Decimal text: a comma in Vietnamese. */
export const num = (v: number, lang: Lang, digits = 3) => {
	const s = (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits).replace(/\.?0+$/, '');
	return lang === 'vi' ? s.replace('.', ',') : s;
};
/** A point: "(1, 1.732)" in English, "(1; 1,732)" in Vietnamese (the comma is the decimal mark there). */
export const ptText = (p: Pt, lang: Lang, digits = 3) => `(${num(p[0], lang, digits)}${lang === 'vi' ? ';' : ','} ${num(p[1], lang, digits)})`;

// ---- the template's functions --------------------------------------------------------------------------

/** circle_case (and tangent_count for positive radii): 4 apart, 3 touching outside, 2 crossing, 1 touching inside, 0 inside, -1 the same circle. */
export function tangentCount(A: C3, B: C3): number {
	const d2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2;
	const s = A[2] + B[2];
	const t = A[2] - B[2];
	if (d2 === 0 && t === 0) return -1;
	if (d2 > s * s) return 4;
	if (d2 === s * s) return 3;
	if (d2 > t * t) return 2;
	if (d2 === t * t) return 1;
	return 0;
}

/** circle_circle: the chord midpoint, then +/- perp(v) * sqrt(K) / (2 d^2); the first point is left of A -> B. */
export function circleCircle(A: C3, B: C3): { t: number; d2: number; k: number; mid: Pt | null; K: number; pts: Pt[] } {
	const t = tangentCount(A, B);
	const v: Pt = [B[0] - A[0], B[1] - A[1]];
	const d2 = v[0] * v[0] + v[1] * v[1];
	const [ra, rb] = [A[2], B[2]];
	if (t === -1 || t === 0 || t === 4) return { t, d2, k: NaN, mid: null, K: NaN, pts: [] };
	const k = (d2 + ra * ra - rb * rb) / (2 * d2);
	const mid: Pt = [A[0] + v[0] * k, A[1] + v[1] * k];
	if (t === 1 || t === 3) return { t, d2, k, mid, K: 0, pts: [mid] };
	const K = ((ra + rb) ** 2 - d2) * (d2 - (ra - rb) ** 2);
	const h = Math.sqrt(K) / (2 * d2);
	return {
		t,
		d2,
		k,
		mid,
		K,
		pts: [
			[mid[0] - v[1] * h, mid[1] + v[0] * h],
			[mid[0] + v[1] * h, mid[1] - v[0] * h],
		],
	};
}

/** common_tangents: pairs (touching point on A, touching point on B); outer tangents first. */
export function commonTangents(A: C3, B: C3): { outer: boolean; a: Pt; b: Pt }[] {
	const res: { outer: boolean; a: Pt; b: Pt }[] = [];
	if (tangentCount(A, B) <= 0) return res;
	const v: Pt = [B[0] - A[0], B[1] - A[1]];
	const d2 = v[0] * v[0] + v[1] * v[1];
	for (const sg of [1, -1]) {
		const k = A[2] - sg * B[2];
		const h2 = d2 - k * k;
		if (h2 < 0) continue;
		const s = Math.sqrt(h2);
		for (const side of [1, -1]) {
			const n: Pt = [(v[0] * k - v[1] * side * s) / d2, (v[1] * k + v[0] * side * s) / d2];
			res.push({ outer: sg === 1, a: [A[0] + n[0] * A[2], A[1] + n[1] * A[2]], b: [B[0] + n[0] * sg * B[2], B[1] + n[1] * sg * B[2]] });
			if (h2 === 0) break;
		}
	}
	return res;
}

/** tangents_from_point: the touching points seen from p (2 outside, 1 on the circle, 0 inside). */
export function tangentsFromPoint(C: C3, p: Pt): Pt[] {
	const v: Pt = [p[0] - C[0], p[1] - C[1]];
	const d2 = v[0] * v[0] + v[1] * v[1];
	const r2 = C[2] * C[2];
	if (d2 < r2) return [];
	if (d2 === r2) return [p];
	const base: Pt = [C[0] + (v[0] * r2) / d2, C[1] + (v[1] * r2) / d2];
	const h = (C[2] * Math.sqrt(d2 - r2)) / d2;
	return [
		[base[0] - v[1] * h, base[1] + v[0] * h],
		[base[0] + v[1] * h, base[1] - v[0] * h],
	];
}

/** circumcircle and incircle of a triangle with integer vertices (not collinear). */
export function circumcircle(a: Pt, b: Pt, c: Pt): { c: Pt; r: number } {
	const [ux, uy, wx, wy] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]];
	const D = 2 * (ux * wy - uy * wx);
	const U = ux * ux + uy * uy;
	const W = wx * wx + wy * wy;
	const o: Pt = [(wy * U - uy * W) / D, (ux * W - wx * U) / D];
	return { c: [a[0] + o[0], a[1] + o[1]], r: Math.hypot(o[0], o[1]) };
}
export function incircle(a: Pt, b: Pt, c: Pt): { c: Pt; r: number } {
	const la = Math.hypot(c[0] - b[0], c[1] - b[1]);
	const lb = Math.hypot(a[0] - c[0], a[1] - c[1]);
	const lc = Math.hypot(b[0] - a[0], b[1] - a[1]);
	const per = la + lb + lc;
	const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
	return { c: [(a[0] * la + b[0] * lb + c[0] * lc) / per, (a[1] * la + b[1] * lb + c[1] * lc) / per], r: area2 / per };
}

export interface Piece {
	kind: 'tri' | 'sector';
	p: Pt;
	q: Pt;
	area: number;
}

/** disc_triangle_area with the pieces it adds: disc of radius r at the origin and triangle (origin, a, b). */
export function discTriangle(a: Pt, b: Pt, r: number): { area: number; pieces: Piece[]; missed: boolean } {
	const d: Pt = [b[0] - a[0], b[1] - a[1]];
	const A = d[0] * d[0] + d[1] * d[1];
	const B = a[0] * d[0] + a[1] * d[1];
	const C = a[0] * a[0] + a[1] * a[1] - r * r;
	const cross = (p: Pt, q: Pt) => p[0] * q[1] - p[1] * q[0];
	const dot = (p: Pt, q: Pt) => p[0] * q[0] + p[1] * q[1];
	const sector = (p: Pt, q: Pt): Piece => ({ kind: 'sector', p, q, area: (r * r * Math.atan2(cross(p, q), dot(p, q))) / 2 });
	if (A === 0) return { area: 0, pieces: [], missed: false };
	const disc = B * B - A * C;
	if (disc <= 0) {
		const s = sector(a, b);
		return { area: s.area, pieces: [s], missed: true };
	}
	const ts = [0];
	const s = Math.sqrt(disc);
	for (const t of [(-B - s) / A, (-B + s) / A]) if (t > 0 && t < 1) ts.push(t);
	ts.push(1);
	const pieces: Piece[] = [];
	for (let i = 0; i + 1 < ts.length; i++) {
		const p: Pt = [a[0] + d[0] * ts[i], a[1] + d[1] * ts[i]];
		const q: Pt = [a[0] + d[0] * ts[i + 1], a[1] + d[1] * ts[i + 1]];
		const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
		pieces.push(dot(m, m) < r * r ? { kind: 'tri', p, q, area: cross(p, q) / 2 } : sector(p, q));
	}
	return { area: pieces.reduce((acc, x) => acc + x.area, 0), pieces, missed: false };
}

/** circle_polygon_area for a circle centered at the origin. */
export function circlePolygonArea(poly: Pt[], r: number): number {
	let s = 0;
	for (let i = 0; i < poly.length; i++) s += discTriangle(poly[i], poly[(i + 1) % poly.length], r).area;
	return Math.abs(s);
}

/** The arc of radius r from direction p to direction q (the short way, signed), as a polygon with the origin. */
export function sectorPolygon(p: Pt, q: Pt, r: number, steps = 24): Pt[] {
	const a0 = Math.atan2(p[1], p[0]);
	const da = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]);
	const out: Pt[] = [[0, 0]];
	for (let i = 0; i <= steps; i++) {
		const a = a0 + (da * i) / steps;
		out.push([r * Math.cos(a), r * Math.sin(a)]);
	}
	return out;
}

// ---- demo 1: two circles ---------------------------------------------------------------------------------

export interface Pair {
	A: C3;
	B: C3;
}

/** AOJ CGL_7_E sample 1. */
export const PAIR_SAMPLE: Pair = { A: [0, 0, 2], B: [2, 0, 2] };

const CASE = { 4: 'apart', 3: 'outer', 2: 'cross', 1: 'inner', 0: 'inside', [-1]: 'same' } as Record<number, string>;

const pairText = {
	en: { center: 'center line', mid: 'chord midpoint M', pts: 'common points', tan: 'common tangent lines', touch: 'touching point' },
	vi: { center: 'đường nối tâm', mid: 'trung điểm dây cung M', pts: 'giao điểm', tan: 'các tiếp tuyến chung', touch: 'tiếp điểm' },
} satisfies Record<Lang, Record<string, string>>;

/** A long segment through a and b (a line for the picture). */
function lineThrough(a: Pt, b: Pt, len = 40): GSegment {
	let dx = b[0] - a[0];
	let dy = b[1] - a[1];
	const n = Math.hypot(dx, dy) || 1;
	[dx, dy] = [dx / n, dy / n];
	return { a: [a[0] - dx * len, a[1] - dy * len], b: [a[0] + dx * len, a[1] + dy * len] };
}

function pairView(A: C3, B: C3): { x: [number, number]; y: [number, number] } {
	const x0 = Math.min(A[0] - A[2], B[0] - B[2]);
	const x1 = Math.max(A[0] + A[2], B[0] + B[2]);
	const y0 = Math.min(A[1] - A[2], B[1] - B[2]);
	const y1 = Math.max(A[1] + A[2], B[1] + B[2]);
	const m = Math.max(1, 0.15 * Math.max(x1 - x0, y1 - y0));
	return { x: [Math.floor(x0 - m), Math.ceil(x1 + m)], y: [Math.floor(y0 - m), Math.ceil(y1 + m)] };
}

export function* pairRun(input: Pair, lang: Lang, code = PAIR_CODE): Generator<Step<GeoFrame>> {
	const { A, B } = input;
	const t = pairText[lang];
	const L = lineFinder(code);
	const r = circleCircle(A, B);
	const view = pairView(A, B);
	const d2 = r.d2;
	const s2 = (A[2] + B[2]) ** 2;
	const t2 = (A[2] - B[2]) ** 2;
	const centers: GPoint[] = [
		{ at: [A[0], A[1]], label: 'A', dir: 'sw' },
		{ at: [B[0], B[1]], label: 'B', dir: 'se' },
	];
	const base = () => ({
		view,
		circles: [{ c: [A[0], A[1]] as Pt, r: A[2] }, { c: [B[0], B[1]] as Pt, r: B[2] }],
		segments: d2 > 0 ? [{ a: [A[0], A[1]] as Pt, b: [B[0], B[1]] as Pt, dashed: true }] : [],
	});
	const stats = [
		{ label: 'd²', value: d2 },
		{ label: '(rA + rB)²', value: s2 },
		{ label: '(rA − rB)²', value: t2 },
		{ label: 't', value: r.t, mark: 'active' as Mark },
	];
	const c = CASE[r.t];
	yield { state: { scene: { ...base(), points: centers }, stats }, line: L('int t = circle_case'), msg: `count.${c}`, vars: { d2, s2, t2, t: r.t } };
	if (!r.mid) {
		yield { state: { scene: { ...base(), points: centers }, stats }, line: L('return {};'), msg: 'none', vars: { t: r.t } };
	} else {
		const M: GPoint = { at: r.mid, label: 'M', mark: 'active', dir: 'ne' };
		const along = Math.sqrt(d2) * r.k;
		yield {
			state: { scene: { ...base(), points: [...centers, M] }, stats, legend: [{ mark: 'active', label: t.mid }] },
			line: L('PointF mid'),
			msg: 'mid',
			vars: { t: r.t },
			args: { num: d2 + A[2] ** 2 - B[2] ** 2, den: 2 * d2, k: num(r.k, lang), along: num(along, lang), m: ptText(r.mid, lang) },
		};
		if (r.pts.length === 1) {
			yield {
				state: { scene: { ...base(), points: [...centers, { ...M, mark: 'done', label: 'P' }] }, stats, legend: [{ mark: 'done', label: t.touch }] },
				line: L('if (t == 1 || t == 3)'),
				msg: 'touch',
				vars: { t: r.t },
				args: { p: ptText(r.mid, lang) },
			};
		} else {
			const half = Math.sqrt(r.K) / (2 * Math.sqrt(d2));
			yield {
				state: {
					scene: { ...base(), points: [...centers, M], segments: [...base().segments, { a: r.pts[0], b: r.pts[1], mark: 'active', label: `${num(2 * half, lang, 2)}` }] },
					stats: [...stats, { label: 'K', value: r.K }],
					legend: [{ mark: 'active', label: t.mid }],
				},
				line: L('i128 K'),
				msg: 'K',
				vars: { t: r.t, K: r.K },
				args: { f1: s2 - d2, f2: d2 - t2, half: num(half, lang) },
			};
			yield {
				state: {
					scene: {
						...base(),
						points: [...centers, { ...M, mark: 'muted' }, { at: r.pts[0], label: 'P1', mark: 'done', dir: 'nw' }, { at: r.pts[1], label: 'P2', mark: 'done', dir: 'se' }],
					},
					stats,
					legend: [{ mark: 'done', label: t.pts }],
				},
				line: L('return {mid + perp'),
				msg: 'points',
				vars: { t: r.t },
				args: { p1: ptText(r.pts[0], lang), p2: ptText(r.pts[1], lang) },
			};
		}
	}
	if (r.t >= 0) {
		const tg = commonTangents(A, B);
		const segs: GSegment[] = tg.map((x) => {
			const same = Math.hypot(x.a[0] - x.b[0], x.a[1] - x.b[1]) < 1e-9;
			const b: Pt = same ? [x.a[0] - (x.a[1] - A[1]), x.a[1] + (x.a[0] - A[0])] : x.b;
			return { ...lineThrough(x.a, b), mark: 'candidate' as Mark, dashed: !x.outer };
		});
		const touch: GPoint[] = tg.flatMap((x) => [
			{ at: x.a, mark: 'candidate' as Mark },
			{ at: x.b, mark: 'candidate' as Mark },
		]);
		yield {
			state: { scene: { ...base(), segments: [...base().segments, ...segs], points: [...centers, ...touch] }, stats, legend: [{ mark: 'candidate', label: t.tan }] },
			msg: r.t === 0 ? 'tan.none' : 'tan',
			vars: { t: r.t },
			args: { outer: tg.filter((x) => x.outer).length, inner: tg.filter((x) => !x.outer).length },
		};
	}
}

export const pairMessages: Messages = {
	en: {
		'count.apart': 'd² = {d2} > (rA + rB)² = {s2}: the circles are apart. No common point; t = 4 common tangents.',
		'count.outer': 'd² = {d2} = (rA + rB)² = {s2}: the circles touch from outside. One common point; t = 3.',
		'count.cross': '(rA − rB)² = {t2} < d² = {d2} < (rA + rB)² = {s2}: the circles cross. Two common points; t = 2.',
		'count.inner': 'd² = {d2} = (rA − rB)² = {t2}: one circle touches the other from inside. One common point; t = 1.',
		'count.inside': 'd² = {d2} < (rA − rB)² = {t2}: one circle lies strictly inside the other. No common point; t = 0.',
		'count.same': 'd² = 0 and rA = rB: the same circle. Infinitely many common points; t = -1, the template returns nothing.',
		none: 'No common point: circle_circle returns an empty list.',
		mid: 'The chord midpoint M is on the center line at the fraction (d² + rA² − rB²) / (2d²) = {num} / {den} = {k} of A → B, at distance {along} from A: M = {m}.',
		touch: 'The circles touch, so M itself is the only common point: P = {p}.',
		K: 'K = ((rA + rB)² − d²) · (d² − (rA − rB)²) = {f1} · {f2} = {K}, an exact integer. The half-chord is √K / (2d) = {half}.',
		points: 'Step from M by ± perp(B − A) · √K / (2d²): P1 = {p1} (left of A → B), P2 = {p2}.',
		tan: 'The same count t gives the common tangents: {outer} outer (solid) and {inner} inner (dashed).',
		'tan.none': 'With t = 0 one circle is inside the other: there is no common tangent.',
	},
	vi: {
		'count.apart': 'd² = {d2} > (rA + rB)² = {s2}: hai đường tròn rời nhau. Không có điểm chung; t = 4 tiếp tuyến chung.',
		'count.outer': 'd² = {d2} = (rA + rB)² = {s2}: hai đường tròn tiếp xúc ngoài. Một điểm chung; t = 3.',
		'count.cross': '(rA − rB)² = {t2} < d² = {d2} < (rA + rB)² = {s2}: hai đường tròn cắt nhau. Hai điểm chung; t = 2.',
		'count.inner': 'd² = {d2} = (rA − rB)² = {t2}: một đường tròn tiếp xúc trong với đường kia. Một điểm chung; t = 1.',
		'count.inside': 'd² = {d2} < (rA − rB)² = {t2}: một đường tròn nằm hẳn bên trong đường kia. Không có điểm chung; t = 0.',
		'count.same': 'd² = 0 và rA = rB: cùng một đường tròn. Vô số điểm chung; t = -1, template không trả về gì.',
		none: 'Không có điểm chung: circle_circle trả về danh sách rỗng.',
		mid: 'Trung điểm dây cung M nằm trên đường nối tâm, tại tỉ lệ (d² + rA² − rB²) / (2d²) = {num} / {den} = {k} của A → B, cách A một khoảng {along}: M = {m}.',
		touch: 'Hai đường tròn tiếp xúc, nên chính M là điểm chung duy nhất: P = {p}.',
		K: 'K = ((rA + rB)² − d²) · (d² − (rA − rB)²) = {f1} · {f2} = {K}, một số nguyên chính xác. Nửa dây cung là √K / (2d) = {half}.',
		points: 'Đi từ M một đoạn ± perp(B − A) · √K / (2d²): P1 = {p1} (bên trái A → B), P2 = {p2}.',
		tan: 'Cùng giá trị t cho biết các tiếp tuyến chung: {outer} tiếp tuyến ngoài (nét liền) và {inner} tiếp tuyến trong (nét đứt).',
		'tan.none': 'Với t = 0 một đường tròn nằm trong đường kia: không có tiếp tuyến chung.',
	},
};

export const circleErrors = {
	en: { ...geoErrors.en, circle: 'Enter each circle as three integers "x y r" with -9 ≤ x, y ≤ 9 and 1 ≤ r ≤ 9.', radius: 'Enter the radius as one integer from 1 to 9.' },
	vi: { ...geoErrors.vi, circle: 'Bạn nhập mỗi đường tròn là ba số nguyên "x y r" với -9 ≤ x, y ≤ 9 và 1 ≤ r ≤ 9.', radius: 'Bạn nhập bán kính là một số nguyên từ 1 đến 9.' },
} satisfies Messages;

function parseCircle(raw: string): C3 | null {
	const v = parseNumbers(raw);
	if (!v || v.length !== 3 || v.some((x) => !Number.isInteger(x))) return null;
	if (Math.abs(v[0]) > 9 || Math.abs(v[1]) > 9 || v[2] < 1 || v[2] > 9) return null;
	return [v[0], v[1], v[2]];
}

export const pairDemo: EngineDemo<Pair, GeoFrame> = {
	id: 'circle-pair',
	code: PAIR_CODE,
	messages: pairMessages,
	errors: circleErrors,
	fields: [
		{ key: 'a', label: { en: 'Circle A', vi: 'Đường tròn A' }, hint: { en: '"x y r"', vi: '"x y r"' }, size: 'narrow' },
		{ key: 'b', label: { en: 'Circle B', vi: 'Đường tròn B' }, hint: { en: '"x y r"', vi: '"x y r"' }, size: 'narrow' },
	],
	example: PAIR_SAMPLE,
	random: (rnd) => ({ A: [randInt(rnd, -4, 4), randInt(rnd, -4, 4), randInt(rnd, 1, 5)], B: [randInt(rnd, -4, 4), randInt(rnd, -4, 4), randInt(rnd, 1, 5)] }),
	format: (p) => ({ a: p.A.join(' '), b: p.B.join(' ') }),
	parse: (raw) => {
		const A = parseCircle(raw.a ?? '');
		const B = parseCircle(raw.b ?? '');
		return A && B ? { ok: true, value: { A, B } } : { ok: false, error: 'circle' };
	},
	run: (p, lang) => pairRun(p, lang),
};

// ---- demo 2: circle and polygon area ---------------------------------------------------------------------

export interface DiscPoly {
	r: number;
	poly: Pt[];
}

/** The worked example: the origin is outside the polygon, so some pieces are negative. */
export const POLY_EXAMPLE: DiscPoly = {
	r: 4,
	poly: [
		[1, 1],
		[7, 2],
		[6, 6],
		[0, 5],
	],
};

/** AOJ CGL_7_H sample 1. */
export const POLY_SAMPLE: DiscPoly = {
	r: 5,
	poly: [
		[1, 1],
		[4, 1],
		[5, 5],
	],
};

const polyText = {
	en: { tri: 'piece inside: triangle', sec: 'piece outside: sector', poly: 'polygon', cur: 'edge i → j' },
	vi: { tri: 'mảnh bên trong: tam giác', sec: 'mảnh bên ngoài: hình quạt', poly: 'đa giác', cur: 'cạnh i → j' },
} satisfies Record<Lang, Record<string, string>>;

export function* polygonRun(input: DiscPoly, lang: Lang, code = AREA_CODE): Generator<Step<GeoFrame>> {
	const { r, poly } = input;
	const n = poly.length;
	const t = polyText[lang];
	const L = lineFinder(code);
	const O: Pt = [0, 0];
	const R = Math.ceil(r + 1);
	const xs = poly.map((p) => p[0]);
	const ys = poly.map((p) => p[1]);
	const view = { x: [Math.min(-R, ...xs) - 1, Math.max(R, ...xs) + 1] as [number, number], y: [Math.min(-R, ...ys) - 1, Math.max(R, ...ys) + 1] as [number, number] };
	let sum = 0;
	const terms: { text: string; sub: string; mark: Mark }[] = [];
	const pieceShapes = (pieces: Piece[]): GPolygon[] =>
		pieces.map((pc) => ({
			pts: pc.kind === 'tri' ? [O, pc.p, pc.q] : sectorPolygon(pc.p, pc.q, r),
			mark: (pc.area >= 0 ? 'done' : 'bad') as Mark,
			label: pc.area >= 0 ? '+' : '−',
		}));
	const frame = (shapes: GPolygon[], i: number, extra: GPoint[] = []): GeoFrame => ({
		scene: {
			view,
			circles: [{ c: O, r }],
			polygons: [{ pts: poly, fill: false }, ...shapes],
			segments: i >= 0 ? [{ a: poly[i], b: poly[(i + 1) % n], mark: 'active', arrow: true }] : [],
			points: [{ at: O, label: 'O', mark: 'muted', dir: 'sw' }, ...poly.map((q, k) => ({ at: q, label: `${k}`, mark: (k === i || k === (i + 1) % n) && i >= 0 ? ('active' as Mark) : undefined })), ...extra],
		},
		panels: [{ title: lang === 'vi' ? 'đóng góp của từng cạnh' : 'contribution of each edge', items: terms.map((x) => ({ ...x })) }],
		stats: [{ label: lang === 'vi' ? 'tổng có dấu' : 'signed sum', value: num(sum, lang) }],
		legend: [
			{ mark: 'done', label: lang === 'vi' ? 'mảnh dương (+)' : 'positive piece (+)' },
			{ mark: 'bad', label: lang === 'vi' ? 'mảnh âm (−)' : 'negative piece (−)' },
			{ mark: 'active', label: t.cur },
		],
	});
	yield { state: frame([], -1), line: L('ld disc_triangle_area'), msg: 'init', vars: { n }, args: { r } };
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		const { area, pieces, missed } = discTriangle(poly[i], poly[j], r);
		sum += area;
		terms.push({ text: area >= 0 ? `+${num(area, lang, 2)}` : num(area, lang, 2), sub: `${i}→${j}`, mark: Math.abs(area) < 1e-12 ? 'muted' : area > 0 ? 'done' : 'bad' });
		const cuts: GPoint[] = pieces.slice(1).map((pc) => ({ at: pc.p, mark: 'candidate' as Mark }));
		const nt = pieces.filter((x) => x.kind === 'tri').length;
		const ns = pieces.length - nt;
		const msg = pieces.length === 0 ? 'edge.flat' : missed ? 'edge.miss' : pieces.length === 1 ? (nt ? 'edge.in' : 'edge.out') : 'edge.cut';
		const line = missed ? L('if (disc <= 0)') : L('if (dotf(mid, mid) < r * r)');
		yield {
			state: frame(pieceShapes(pieces), i, cuts),
			line,
			msg,
			vars: { i, j },
			args: { area: num(area, lang), sum: num(sum, lang), k: pieces.length, tri: nt, sec: ns },
		};
	}
	yield { state: frame([], -1), msg: 'done', vars: { n }, args: { sum: num(sum, lang), area: num(Math.abs(sum), lang) } };
}

export const polygonMessages: Messages = {
	en: {
		init: 'Disc of radius {r} centered at O. For each edge i → j, add the signed area of (disc) ∩ (triangle O, p_i, p_j).',
		'edge.in': 'Edge {i} → {j} stays inside the circle: its piece is the whole triangle O, p{i}, p{j}, signed area {area}. Sum = {sum}.',
		'edge.miss': 'Edge {i} → {j}: its line misses the circle (or only touches it), so the piece is one sector with the same angle, signed area {area}. Sum = {sum}.',
		'edge.out': 'Edge {i} → {j}: its line crosses the circle, but the edge itself stays outside: one sector, signed area {area}. Sum = {sum}.',
		'edge.cut': 'Edge {i} → {j} crosses the circle: {k} pieces, {tri} inside (triangles) and {sec} outside (sectors), together {area}. Sum = {sum}.',
		'edge.flat': 'Edge {i} → {j} has length 0 and adds nothing. Sum = {sum}.',
		done: 'Signed sum {sum}: the parts outside the polygon canceled. Area = |{sum}| = {area}.',
	},
	vi: {
		init: 'Hình tròn bán kính {r} tâm O. Với mỗi cạnh i → j, cộng diện tích có dấu của (hình tròn) ∩ (tam giác O, p_i, p_j).',
		'edge.in': 'Cạnh {i} → {j} nằm trọn trong đường tròn: mảnh của nó là cả tam giác O, p{i}, p{j}, diện tích có dấu {area}. Tổng = {sum}.',
		'edge.miss': 'Cạnh {i} → {j}: đường thẳng chứa nó không cắt đường tròn (hoặc chỉ tiếp xúc), nên mảnh là một hình quạt cùng góc, diện tích có dấu {area}. Tổng = {sum}.',
		'edge.out': 'Cạnh {i} → {j}: đường thẳng chứa nó cắt đường tròn, nhưng bản thân cạnh nằm ngoài: một hình quạt, diện tích có dấu {area}. Tổng = {sum}.',
		'edge.cut': 'Cạnh {i} → {j} cắt đường tròn: {k} mảnh, {tri} bên trong (tam giác) và {sec} bên ngoài (hình quạt), cộng lại {area}. Tổng = {sum}.',
		'edge.flat': 'Cạnh {i} → {j} có độ dài 0 nên không đóng góp gì. Tổng = {sum}.',
		done: 'Tổng có dấu {sum}: phần nằm ngoài đa giác đã triệt tiêu. Diện tích = |{sum}| = {area}.',
	},
};

export const polygonDemo: EngineDemo<DiscPoly, GeoFrame> = {
	id: 'circle-polygon',
	code: AREA_CODE,
	messages: polygonMessages,
	errors: circleErrors,
	fields: [
		{ key: 'r', label: { en: 'Radius', vi: 'Bán kính' }, hint: { en: '1–9', vi: '1–9' }, size: 'narrow' },
		{ key: 'p', label: { en: 'Polygon vertices in order', vi: 'Các đỉnh đa giác theo thứ tự' }, hint: { en: '3–10 pairs "x y", -9..9', vi: '3–10 cặp "x y", -9..9' } },
	],
	example: POLY_EXAMPLE,
	random: (rnd) => ({ r: randInt(rnd, 2, 6), poly: randomStarPolygon(rnd, randInt(rnd, 3, 6), isSimplePolygon) }),
	format: (x) => ({ r: String(x.r), p: fmtPts(x.poly) }),
	parse: (raw) => {
		const rv = parseNumbers(raw.r ?? '');
		if (!rv || rv.length !== 1 || !Number.isInteger(rv[0]) || rv[0] < 1 || rv[0] > 9) return { ok: false, error: 'radius' };
		const p = parsePoints(raw.p ?? '', 3, 10);
		if (!p.ok) return p;
		return isSimplePolygon(p.value) ? { ok: true, value: { r: rv[0], poly: p.value } } : { ok: false, error: 'simple' };
	},
	run: (x, lang) => polygonRun(x, lang),
};
