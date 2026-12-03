/**
 * Minkowski Sum page: the two-pointer merge of two edge-direction lists, on the geometry engine.
 *
 * The code panel is `minkowski_sum_convex` from templates/geometry/minkowski-sum-convex.cpp and the
 * demo follows it line by line: fix the orientation, drop collinear vertices, rotate both polygons to
 * their lowest vertex, then emit P[i] + Q[j] and advance whichever edge has the smaller angle (or
 * both, when the two point the same way). One step per emitted vertex.
 */
import template from '../../../../../templates/geometry/minkowski-sum-convex.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type Chip, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const MINK_CODE = extractBlock(template, 'vector<Point> minkowski_sum_convex');

export interface Pair {
	P: Pt[];
	Q: Pt[];
}

/**
 * The worked example: a quadrilateral and a triangle that share one edge direction (both have a
 * horizontal bottom edge), so the run shows a merge step that advances BOTH pointers.
 */
export const SAMPLE: Pair = {
	P: [
		[-3, -2],
		[1, -2],
		[2, 1],
		[-2, 2],
	],
	Q: [
		[-2, -1],
		[1, -1],
		[0, 2],
	],
};

// ---- exact integer geometry (the inputs are small integers, so every number here is exact) --------

export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
export const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
export const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

export function twiceSignedArea(poly: Pt[]): number {
	let s = 0;
	for (let i = 0; i < poly.length; i++) s += cross(poly[i], poly[(i + 1) % poly.length]);
	return s;
}

export const signedArea = (poly: Pt[]) => twiceSignedArea(poly) / 2;

export function ensureCcw(poly: Pt[]): Pt[] {
	return twiceSignedArea(poly) < 0 ? [...poly].reverse() : [...poly];
}

/** Rotate to the lowest vertex, ties broken by the smaller x. */
export function rotateLowest(poly: Pt[]): Pt[] {
	if (!poly.length) return [];
	let start = 0;
	for (let i = 1; i < poly.length; i++) {
		if (poly[i][1] < poly[start][1] || (poly[i][1] === poly[start][1] && poly[i][0] < poly[start][0])) start = i;
	}
	return [...poly.slice(start), ...poly.slice(0, start)];
}

/** Drop repeated vertices and vertices inside a straight edge, then normalize the start. */
export function compressConvex(poly: Pt[]): Pt[] {
	const uniq: Pt[] = [];
	for (const p of poly) if (!uniq.length || !same(uniq[uniq.length - 1], p)) uniq.push(p);
	while (uniq.length > 1 && same(uniq[0], uniq[uniq.length - 1])) uniq.pop();
	if (uniq.length <= 2) return rotateLowest(uniq);

	const out: Pt[] = [];
	for (const p of uniq) {
		while (out.length >= 2 && cross(sub(out[out.length - 1], out[out.length - 2]), sub(p, out[out.length - 2])) === 0 && dot(sub(out[out.length - 1], out[out.length - 2]), sub(p, out[out.length - 1])) >= 0) out.pop();
		out.push(p);
	}
	for (let guard = 0; guard < out.length + 2 && out.length >= 3; guard++) {
		const n = out.length;
		if (cross(sub(out[n - 1], out[n - 2]), sub(out[0], out[n - 2])) === 0 && dot(sub(out[n - 1], out[n - 2]), sub(out[0], out[n - 1])) >= 0) {
			out.pop();
			continue;
		}
		if (out.length >= 3 && cross(sub(out[0], out[out.length - 1]), sub(out[1], out[out.length - 1])) === 0 && dot(sub(out[0], out[out.length - 1]), sub(out[1], out[0])) >= 0) {
			out.shift();
			continue;
		}
		break;
	}
	return rotateLowest(out);
}

export const normalize = (poly: Pt[]) => compressConvex(ensureCcw(poly));

/** The whole merge, without the steps. */
export function minkowskiSum(Praw: Pt[], Qraw: Pt[]): Pt[] {
	const P = normalize(Praw);
	const Q = normalize(Qraw);
	if (!P.length || !Q.length) return [];
	const pp = [...P, P[0], P[1 % P.length]];
	const qq = [...Q, Q[0], Q[1 % Q.length]];
	const out: Pt[] = [];
	let i = 0;
	let j = 0;
	while (i < pp.length - 2 || j < qq.length - 2) {
		out.push(add(pp[i], qq[j]));
		const cr = cross(sub(pp[i + 1], pp[i]), sub(qq[j + 1], qq[j]));
		if (cr >= 0 && i < pp.length - 2) i++;
		if (cr <= 0 && j < qq.length - 2) j++;
	}
	return compressConvex(out);
}

// ---- the stepped run -----------------------------------------------------------------------------

const text = {
	en: {
		pp: 'P',
		qq: 'Q',
		sum: 'P + Q',
		current: 'the two edges being compared',
		newVertex: 'the vertex just emitted',
		built: 'the boundary of the sum so far',
		edgesP: 'Edges of P (by angle)',
		edgesQ: 'Edges of Q (by angle)',
		none: 'none',
		vertices: 'vertices of the sum',
		area: 'area of P + Q',
	},
	vi: {
		pp: 'P',
		qq: 'Q',
		sum: 'P + Q',
		current: 'hai cạnh đang so sánh',
		newVertex: 'đỉnh vừa sinh ra',
		built: 'phần biên của tổng đã dựng',
		edgesP: 'Các cạnh của P (theo góc)',
		edgesQ: 'Các cạnh của Q (theo góc)',
		none: 'chưa có',
		vertices: 'số đỉnh của tổng',
		area: 'diện tích P + Q',
	},
} satisfies Record<Lang, Record<string, string>>;

const num = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');
/**
 * Edge angle in [0, 360). Both polygons start at their lowest vertex, so inside each list the angles
 * are increasing on this scale - which is exactly what makes the two lists mergeable. The usual
 * atan2 range (−180, 180] would print the same order as 76°, 166°, −104°, −14° and hide that.
 */
const rawDeg = (d: Pt) => {
	const a = (Math.atan2(d[1], d[0]) * 180) / Math.PI;
	return a < 0 ? a + 360 : a;
};
const deg = (d: Pt) => `${Math.round(rawDeg(d))}°`;
/** Once a list is exhausted the walk reads its first edge again: on the merge scale that is +360. */
const degWrap = (d: Pt, wrapped: boolean) => `${Math.round(rawDeg(d) + (wrapped ? 360 : 0))}°`;
const pt = (p: Pt) => `(${String(p[0]).replace('-', '−')}, ${String(p[1]).replace('-', '−')})`;

export function* minkRun(input: Pair, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(MINK_CODE);
	const L = {
		ccw: line('ensure_ccw(P);'),
		compress: line('P = compress_convex_polygon(P);'),
		emit: line('result.push_back(P[i] + Q[j]);'),
		advP: line('if (cr >= 0 && i < P.size() - 2) ++i;'),
		advQ: line('if (cr <= 0 && j < Q.size() - 2) ++j;'),
		ret: line('return compress_convex_polygon(result);'),
	};

	const rawP = input.P;
	const rawQ = input.Q;
	const P = normalize(rawP);
	const Q = normalize(rawQ);

	const edgesOf = (poly: Pt[]) => poly.map((p, k) => sub(poly[(k + 1) % poly.length], p));
	const eP = edgesOf(P);
	const eQ = edgesOf(Q);

	const out: Pt[] = [];
	let i = 0;
	let j = 0;

	const frame = (o: { showCur?: boolean; done?: Pt[] }): GeoFrame => {
		const points: GPoint[] = [];
		const segments: GSegment[] = [];
		if (o.showCur) {
			const a = P[i % P.length];
			const b = Q[j % Q.length];
			points.push({ at: a, mark: 'active', label: 'P[i]', dir: 'nw' });
			points.push({ at: b, mark: 'active', label: 'Q[j]', dir: 'se' });
			segments.push({ a, b: add(a, eP[i % P.length]), mark: 'active', arrow: true });
			segments.push({ a: b, b: add(b, eQ[j % Q.length]), mark: 'active', arrow: true });
		}
		if (out.length) points.push({ at: out[out.length - 1], mark: 'candidate' });
		const polygons = [
			{ pts: rawP, fill: false, label: t.pp },
			{ pts: rawQ, fill: false, label: t.qq },
		] as GeoFrame['scene']['polygons'];
		if (o.done && o.done.length >= 3) polygons!.push({ pts: o.done, mark: 'done', fill: true, label: t.sum });
		else if (out.length >= 2) polygons!.push({ pts: out, mark: 'visited', fill: false, open: true });

		const chipsP: Chip[] = eP.map((d, k) => ({ text: deg(d), mark: k < i ? 'visited' : k === i ? 'active' : undefined }));
		const chipsQ: Chip[] = eQ.map((d, k) => ({ text: deg(d), mark: k < j ? 'visited' : k === j ? 'active' : undefined }));
		return {
			scene: { polygons, segments, points },
			panels: [
				{ title: t.edgesP, items: chipsP, empty: t.none },
				{ title: t.edgesQ, items: chipsQ, empty: t.none },
			],
			stats: [
				{ label: 'i', value: Math.min(i, P.length) },
				{ label: 'j', value: Math.min(j, Q.length) },
				{ label: t.vertices, value: o.done ? o.done.length : out.length },
				{ label: t.area, value: o.done ? num(Math.abs(signedArea(o.done))) : '—' },
			],
			legend: o.done
				? [{ mark: 'done' as const, label: t.sum }]
				: [
						{ mark: 'active' as const, label: t.current },
						{ mark: 'visited' as const, label: t.built },
						{ mark: 'candidate' as const, label: t.newVertex },
					],
		};
	};

	yield { state: frame({}), line: L.ccw, msg: 'start', vars: { np: P.length, nq: Q.length }, args: {} };
	yield { state: frame({ showCur: true }), line: L.compress, msg: 'normalized', vars: {}, args: { p: pt(P[0]), q: pt(Q[0]) } };

	const pp = [...P, P[0], P[1 % P.length]];
	const qq = [...Q, Q[0], Q[1 % Q.length]];
	while (i < pp.length - 2 || j < qq.length - 2) {
		const v = add(pp[i], qq[j]);
		out.push(v);
		const dp = sub(pp[i + 1], pp[i]);
		const dq = sub(qq[j + 1], qq[j]);
		const cr = cross(dp, dq);
		const msg = cr > 0 ? 'takeP' : cr < 0 ? 'takeQ' : 'takeBoth';
		const args = { v: pt(v), ap: degWrap(dp, i >= P.length), aq: degWrap(dq, j >= Q.length), k: out.length };
		if (cr >= 0 && i < pp.length - 2) i++;
		if (cr <= 0 && j < qq.length - 2) j++;
		yield { state: frame({ showCur: true }), line: cr >= 0 ? L.advP : L.advQ, msg, vars: {}, args };
	}

	const done = compressConvex(out);
	yield { state: frame({ done }), line: L.ret, msg: 'done', vars: {}, args: { k: done.length, area: num(Math.abs(signedArea(done))), np: P.length, nq: Q.length } };
}

export const messages: Messages = {
	en: {
		start: 'P has {np} edges and Q has {nq}. Every edge of P + Q is a translate of an edge of P or of an edge of Q, so the sum has at most {np} + {nq} of them.',
		normalized: 'Both polygons are counter-clockwise and start at their lowest vertex: P at {p}, Q at {q}. From there the edge angles only increase, so the two lists are sorted and can be merged.',
		takeP: "Emit P[i] + Q[j] = {v} (vertex {k}). P's edge points at {ap}, Q's at {aq}: P's angle is smaller, so the next edge of the sum is P's. Advance i.",
		takeQ: "Emit P[i] + Q[j] = {v} (vertex {k}). P's edge points at {ap}, Q's at {aq}: Q's angle is smaller, so the next edge of the sum is Q's. Advance j.",
		takeBoth: 'Emit P[i] + Q[j] = {v} (vertex {k}). Both edges point at {ap}: the sum gets one edge, as long as the two together. Advance both.',
		done: 'Done: {k} vertices and area {area}, from {np} + {nq} edges. Each input edge was used exactly once.',
	},
	vi: {
		start: 'P có {np} cạnh và Q có {nq}. Mỗi cạnh của P + Q là một bản tịnh tiến của một cạnh của P hoặc của Q, nên tổng có nhiều nhất {np} + {nq} cạnh.',
		normalized: 'Cả hai đa giác đều ngược kim đồng hồ và bắt đầu từ đỉnh thấp nhất: P tại {p}, Q tại {q}. Từ đó góc của các cạnh chỉ tăng, nên hai danh sách đã được sắp xếp và có thể trộn.',
		takeP: 'Sinh ra P[i] + Q[j] = {v} (đỉnh thứ {k}). Cạnh của P có góc {ap}, của Q là {aq}: góc của P nhỏ hơn, nên cạnh tiếp theo của tổng là cạnh của P. Tăng i.',
		takeQ: 'Sinh ra P[i] + Q[j] = {v} (đỉnh thứ {k}). Cạnh của P có góc {ap}, của Q là {aq}: góc của Q nhỏ hơn, nên cạnh tiếp theo của tổng là cạnh của Q. Tăng j.',
		takeBoth: 'Sinh ra P[i] + Q[j] = {v} (đỉnh thứ {k}). Hai cạnh cùng hướng {ap}: tổng chỉ nhận một cạnh, dài bằng tổng hai cạnh đó. Tăng cả i lẫn j.',
		done: 'Xong: {k} đỉnh, diện tích {area}, từ {np} + {nq} cạnh. Mỗi cạnh đầu vào được dùng đúng một lần.',
	},
};

export const minkErrors: Messages = {
	en: { ...geoErrors.en, convex: 'Each polygon must be convex, with at least 3 vertices and a non-zero area.' },
	vi: { ...geoErrors.vi, convex: 'Mỗi đa giác phải lồi, có ít nhất 3 đỉnh và diện tích khác 0.' },
};

/** Accept only a genuinely convex polygon: the merge is silently wrong on anything else. */
export function isConvexPolygon(poly: Pt[]): boolean {
	const p = compressConvex(ensureCcw(poly));
	if (p.length < 3) return false;
	for (let k = 0; k < p.length; k++) {
		if (cross(sub(p[(k + 1) % p.length], p[k]), sub(p[(k + 2) % p.length], p[k])) <= 0) return false;
	}
	return true;
}

const randomConvex = (rnd: () => number, r: number): Pt[] => {
	for (let tries = 0; tries < 300; tries++) {
		const n = 3 + Math.floor(rnd() * 3);
		const pts: Pt[] = [];
		for (let k = 0; k < n; k++) {
			const ang = (2 * Math.PI * (k + 0.5)) / n;
			const rad = 2 + Math.floor(rnd() * r);
			const rz = (v: number) => (v === 0 ? 0 : v); // Math.round can return -0, which breaks the round trip
			pts.push([rz(Math.round(rad * Math.cos(ang))), rz(Math.round(rad * Math.sin(ang)))]);
		}
		if (isConvexPolygon(pts)) return pts;
	}
	return [
		[-2, -1],
		[1, -2],
		[0, 2],
	];
};

export const minkDemo: EngineDemo<Pair, GeoFrame> = {
	id: 'mink',
	code: MINK_CODE,
	messages,
	errors: minkErrors,
	fields: [
		{ key: 'P', label: { en: 'Polygon P', vi: 'Đa giác P' }, hint: { en: 'pairs "x y", 3–6 convex vertices, −9..9', vi: 'các cặp "x y", 3–6 đỉnh lồi, −9..9' } },
		{ key: 'Q', label: { en: 'Polygon Q', vi: 'Đa giác Q' }, hint: { en: 'pairs "x y", 3–6 convex vertices, −9..9', vi: 'các cặp "x y", 3–6 đỉnh lồi, −9..9' } },
	],
	example: SAMPLE,
	random: (rnd) => ({ P: randomConvex(rnd, 4), Q: randomConvex(rnd, 3) }),
	format: (v) => ({ P: fmtPts(v.P), Q: fmtPts(v.Q) }),
	parse: (raw) => {
		const a = parsePoints(raw.P ?? '', 3, 6);
		if (!a.ok) return a;
		const b = parsePoints(raw.Q ?? '', 3, 6);
		if (!b.ok) return b;
		if (!isConvexPolygon(a.value) || !isConvexPolygon(b.value)) return { ok: false, error: 'convex' };
		return { ok: true, value: { P: a.value, Q: b.value } };
	},
	run: (v, lang) => minkRun(v, lang),
};
