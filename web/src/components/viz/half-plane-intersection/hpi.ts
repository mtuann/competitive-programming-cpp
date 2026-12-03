/**
 * Half-Plane Intersection page: the angle sort plus the deque, run on the inward half-planes of a
 * polygon (its kernel), on the geometry engine.
 *
 * The code panel is `halfplane_intersection` from templates/geometry/half-plane-intersection.cpp and the
 * demo follows it line by line: add the four bounding-box half-planes, sort by angle, keep the most
 * restrictive of each direction, then push each half-plane and pop the ends that it invalidates.
 * One step per push, per pop, per dropped duplicate and per closing pop.
 */
import template from '../../../../../templates/geometry/half-plane-intersection.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import type { Chip } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const HPI_CODE = extractBlock(template, 'vector<Point> halfplane_intersection');

/** The worked example: a floor with one notch; its kernel is a pentagon of area 36. */
export const SAMPLE: Pt[] = [
	[-6, -4],
	[6, -4],
	[6, 2],
	[3, 1],
	[0, 0],
	[-6, 2],
];

// ---- half-planes ---------------------------------------------------------------------------------

export interface HP {
	/** A point of the boundary line. */
	p: Pt;
	/** Its direction; the half-plane keeps the left side of p -> p + d. */
	d: Pt;
	angle: number;
	len: number;
	/** `e3` for polygon edge 3, `box` for a bounding-box side. */
	label: string;
}

export const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
export const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];

export function makeHP(a: Pt, b: Pt, label: string): HP {
	const d: Pt = [b[0] - a[0], b[1] - a[1]];
	return { p: a, d, angle: Math.atan2(d[1], d[0]), len: Math.hypot(d[0], d[1]), label };
}

/** Signed distance from the boundary line: positive on the kept side. */
export const dist = (h: HP, r: Pt) => cross(h.d, [r[0] - h.p[0], r[1] - h.p[1]]) / h.len;
export const outside = (h: HP, r: Pt) => dist(h, r) < -1e-9;

export const parallelHP = (a: HP, b: HP) => Math.abs(cross(a.d, b.d)) <= 1e-12 * a.len * b.len;
export const sameDirection = (a: HP, b: HP) => parallelHP(a, b) && dot(a.d, b.d) > 0;

export function meet(a: HP, b: HP): Pt {
	const t = cross([b.p[0] - a.p[0], b.p[1] - a.p[1]], b.d) / cross(a.d, b.d);
	return [a.p[0] + a.d[0] * t, a.p[1] + a.d[1] * t];
}

export function signedArea(poly: Pt[]): number {
	let s = 0;
	for (let i = 0; i < poly.length; i++) {
		const j = (i + 1) % poly.length;
		s += poly[i][0] * poly[j][1] - poly[i][1] * poly[j][0];
	}
	return s / 2;
}

/** The inward half-planes of a polygon (counter-clockwise or clockwise), plus the bounding box. */
export function polygonHalfPlanes(poly: Pt[]): { hps: HP[]; box: number } {
	const ccw = signedArea(poly) > 0;
	const hps: HP[] = [];
	for (let i = 0; i < poly.length; i++) {
		const a = poly[i];
		const b = poly[(i + 1) % poly.length];
		if (a[0] === b[0] && a[1] === b[1]) continue;
		hps.push(ccw ? makeHP(a, b, `e${i}`) : makeHP(b, a, `e${i}`));
	}
	let box = 2;
	for (const [x, y] of poly) box = Math.max(box, Math.abs(x) + 2, Math.abs(y) + 2);
	return { hps, box };
}

export function boxHalfPlanes(box: number): HP[] {
	const c: Pt[] = [
		[-box, -box],
		[box, -box],
		[box, box],
		[-box, box],
	];
	return c.map((p, i) => makeHP(p, c[(i + 1) % 4], 'box'));
}

/** The whole algorithm, without the steps: the kernel polygon (empty when the intersection is empty). */
export function kernelOf(poly: Pt[]): Pt[] {
	const { hps, box } = polygonHalfPlanes(poly);
	const all = [...hps, ...boxHalfPlanes(box)];
	all.sort(compareHP);
	const uniq: HP[] = [];
	for (const h of all) if (!uniq.length || !sameDirection(uniq[uniq.length - 1], h)) uniq.push(h);

	const dq: HP[] = [];
	const pts: Pt[] = [];
	for (const h of uniq) {
		while (pts.length && outside(h, pts[pts.length - 1])) dq.pop(), pts.pop();
		while (pts.length && outside(h, pts[0])) dq.shift(), pts.shift();
		if (dq.length && parallelHP(dq[dq.length - 1], h)) return [];
		if (dq.length) pts.push(meet(dq[dq.length - 1], h));
		dq.push(h);
	}
	while (dq.length > 2 && outside(dq[0], pts[pts.length - 1])) dq.pop(), pts.pop();
	while (dq.length > 2 && outside(dq[dq.length - 1], pts[0])) dq.shift(), pts.shift();
	if (dq.length < 3) return [];
	pts.push(meet(dq[dq.length - 1], dq[0]));
	const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length;
	const cy = pts.reduce((s, q) => s + q[1], 0) / pts.length;
	for (const h of uniq) if (dist(h, [cx, cy]) < -1e-6) return [];
	return pts;
}

export function compareHP(a: HP, b: HP): number {
	if (!sameDirection(a, b)) return a.angle - b.angle;
	return dist(a, b.p) < 0 ? -1 : dist(b, a.p) < 0 ? 1 : 0;
}

// ---- the stepped run -----------------------------------------------------------------------------

const text = {
	en: {
		floor: 'the floor (the polygon)',
		current: 'the half-plane being added',
		kept: 'the boundary kept in the deque',
		corner: 'corner of the current region',
		kernel: 'the kernel: every point sees the whole floor',
		deque: 'Deque (front → back)',
		empty: 'empty',
		front: 'front',
		back: 'back',
		processed: 'deque size',
		pops: 'pops',
		area: 'area',
	},
	vi: {
		floor: 'sàn nhà (đa giác)',
		current: 'nửa mặt phẳng đang thêm',
		kept: 'phần biên đang giữ trong deque',
		corner: 'đỉnh của miền hiện tại',
		kernel: 'nhân: mọi điểm ở đây nhìn thấy cả sàn',
		deque: 'Deque (đầu → cuối)',
		empty: 'rỗng',
		front: 'đầu',
		back: 'cuối',
		processed: 'kích thước deque',
		pops: 'lần loại bỏ',
		area: 'diện tích',
	},
} satisfies Record<Lang, Record<string, string>>;

const num = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');
const deg = (a: number) => `${Math.round((a * 180) / Math.PI)}°`.replace('-', '\u2212');

export function* hpiRun(poly: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(HPI_CODE);
	const L = {
		box: line('hps.emplace_back(Point{-box, -box}'),
		sort: line('sort(hps.begin()'),
		uniq: line('if (!uniq.empty() && same_direction'),
		popBack: line('dq.pop_back();'),
		popFront: line('dq.pop_front();'),
		par: line('if (!dq.empty() && parallel'),
		push: line('dq.push_back(h);'),
		close: line('while (dq.size() > 2 && dq.front().outside'),
		ret: line('return poly;'),
	};

	const { hps, box } = polygonHalfPlanes(poly);
	const all = [...hps, ...boxHalfPlanes(box)];
	const dq: HP[] = [];
	const pts: Pt[] = [];
	let pops = 0;

	const frame = (o: { cur?: HP; done?: Pt[]; drop?: HP }): GeoFrame => {
		const points: GPoint[] = pts.map((at) => ({ at, mark: 'candidate' }));
		const segments: GSegment[] = [];
		for (let i = 0; i + 1 < pts.length; i++) segments.push({ a: pts[i], b: pts[i + 1], mark: 'visited' });
		const legend = o.done
			? [{ mark: 'done' as const, label: t.kernel }]
			: [
					{ mark: 'active' as const, label: t.current },
					{ mark: 'visited' as const, label: t.kept },
					{ mark: 'candidate' as const, label: t.corner },
				];
		const chips: Chip[] = dq.map((h) => ({ text: h.label, sub: deg(h.angle), mark: 'visited' }));
		if (o.cur) chips.push({ text: o.cur.label, sub: deg(o.cur.angle), mark: o.drop ? 'bad' : 'active' });
		return {
			scene: {
				polygons: [
					{ pts: poly, fill: false },
					...(o.done && o.done.length >= 3 ? [{ pts: o.done, mark: 'done' as const, fill: true }] : []),
				],
				halfPlanes: o.cur ? [{ a: o.cur.p, b: [o.cur.p[0] + o.cur.d[0], o.cur.p[1] + o.cur.d[1]] as Pt, mark: 'active' as const }] : [],
				segments,
				points,
				view: { x: [-box, box], y: [-box, box] },
			},
			panels: [{ title: t.deque, items: chips, ends: [t.front, t.back], empty: t.empty }],
			stats: [
				{ label: t.processed, value: dq.length },
				{ label: t.pops, value: pops },
				{ label: t.area, value: o.done ? num(Math.abs(signedArea(o.done))) : '—' },
			],
			legend,
		};
	};

	yield { state: frame({}), line: L.box, msg: 'start', vars: { n: hps.length }, args: { box } };

	all.sort(compareHP);
	yield { state: frame({}), line: L.sort, msg: 'sorted', vars: { m: all.length } };

	const uniq: HP[] = [];
	for (const h of all) {
		if (uniq.length && sameDirection(uniq[uniq.length - 1], h)) {
			yield { state: frame({ cur: h, drop: h }), line: L.uniq, msg: 'dedup', vars: {}, args: { a: h.label, b: uniq[uniq.length - 1].label, ang: deg(h.angle) } };
			continue;
		}
		uniq.push(h);
	}

	for (const h of uniq) {
		while (pts.length && outside(h, pts[pts.length - 1])) {
			const gone = dq[dq.length - 1];
			const at = pts[pts.length - 1];
			dq.pop();
			pts.pop();
			pops++;
			yield { state: frame({ cur: h }), line: L.popBack, msg: 'popback', vars: {}, args: { h: h.label, gone: gone.label, x: num(at[0]), y: num(at[1]) } };
		}
		while (pts.length && outside(h, pts[0])) {
			const gone = dq[0];
			const at = pts[0];
			dq.shift();
			pts.shift();
			pops++;
			yield { state: frame({ cur: h }), line: L.popFront, msg: 'popfront', vars: {}, args: { h: h.label, gone: gone.label, x: num(at[0]), y: num(at[1]) } };
		}
		if (dq.length && parallelHP(dq[dq.length - 1], h)) {
			yield { state: frame({ cur: h, drop: h }), line: L.par, msg: 'opposite', vars: {}, args: { h: h.label, gone: dq[dq.length - 1].label } };
			return;
		}
		if (dq.length) pts.push(meet(dq[dq.length - 1], h));
		dq.push(h);
		yield { state: frame({}), line: L.push, msg: 'push', vars: {}, args: { h: h.label, ang: deg(h.angle), k: dq.length } };
	}

	while (dq.length > 2 && outside(dq[0], pts[pts.length - 1])) {
		const gone = dq[dq.length - 1];
		dq.pop();
		pts.pop();
		pops++;
		yield { state: frame({}), line: L.close, msg: 'closeback', vars: {}, args: { gone: gone.label, first: dq[0].label } };
	}
	while (dq.length > 2 && outside(dq[dq.length - 1], pts[0])) {
		const gone = dq[0];
		dq.shift();
		pts.shift();
		pops++;
		yield { state: frame({}), line: L.close, msg: 'closefront', vars: {}, args: { gone: gone.label, last: dq[dq.length - 1].label } };
	}
	if (dq.length < 3) {
		yield { state: frame({}), line: L.ret, msg: 'nothing', vars: {}, args: {} };
		return;
	}
	pts.push(meet(dq[dq.length - 1], dq[0]));
	const done = [...pts];
	yield { state: frame({ done }), line: L.ret, msg: 'done', vars: {}, args: { k: done.length, area: num(Math.abs(signedArea(done))) } };
}

export const messages: Messages = {
	en: {
		start: '{n} inward half-planes, one per polygon edge, plus the four sides of the box [−{box}, {box}]². The box makes the answer bounded, so an empty result really means "no point works".',
		sorted: 'Sorted by the angle of the boundary direction: {m} half-planes, the most restrictive first inside each group of equal directions.',
		dedup: '{a} points the same way as {b} ({ang}) and is not tighter: drop it. Only the most restrictive half-plane of each direction can matter.',
		popback: 'The corner ({x}, {y}) at the back lies outside {h}: the half-plane {gone} that made it can no longer touch the region. Pop it.',
		popfront: 'The corner ({x}, {y}) at the front lies outside {h}: pop {gone} from the front.',
		opposite: '{h} points exactly opposite to {gone} and nothing lies between them: the two leave no feasible strip, so the intersection is empty.',
		push: 'Push {h} ({ang}). The deque now has size {k}, together with the corners between consecutive half-planes.',
		closeback: 'Closing the cycle: the last corner is outside the first half-plane {first}, so {gone} drops out at the back.',
		closefront: 'Closing the cycle: the first corner is outside the last half-plane {last}, so {gone} drops out at the front.',
		nothing: 'Fewer than three half-planes survive: the intersection is empty.',
		done: 'Done: {k} corners, area {area}. Every point of this polygon satisfies every half-plane.',
	},
	vi: {
		start: '{n} nửa mặt phẳng hướng vào trong, mỗi cạnh đa giác một cái, cộng bốn cạnh của hộp [−{box}, {box}]². Hộp làm kết quả luôn bị chặn, nên kết quả rỗng thật sự nghĩa là "không có điểm nào thỏa mãn".',
		sorted: 'Sắp xếp theo góc của vector chỉ phương: {m} nửa mặt phẳng, trong mỗi nhóm cùng hướng thì cái chặt nhất đứng trước.',
		dedup: '{a} cùng hướng với {b} ({ang}) và không chặt hơn: bỏ nó đi. Trong mỗi hướng chỉ nửa mặt phẳng chặt nhất mới có tác dụng.',
		popback: 'Đỉnh ({x}, {y}) ở cuối nằm ngoài {h}: nửa mặt phẳng {gone} tạo ra nó không còn chạm vào miền nữa. Loại nó.',
		popfront: 'Đỉnh ({x}, {y}) ở đầu nằm ngoài {h}: loại {gone} khỏi đầu deque.',
		opposite: '{h} ngược hướng hẳn với {gone} và không có gì nằm giữa: hai cái này không chừa lại dải nào, nên giao là rỗng.',
		push: 'Thêm {h} ({ang}). Deque giờ có {k} phần tử, cùng với các đỉnh giữa hai nửa mặt phẳng liên tiếp.',
		closeback: 'Khép vòng: đỉnh cuối nằm ngoài nửa mặt phẳng đầu tiên {first}, nên {gone} bị loại ở cuối.',
		closefront: 'Khép vòng: đỉnh đầu nằm ngoài nửa mặt phẳng cuối {last}, nên {gone} bị loại ở đầu.',
		nothing: 'Còn lại ít hơn ba nửa mặt phẳng: giao là rỗng.',
		done: 'Xong: {k} đỉnh, diện tích {area}. Mọi điểm của đa giác này đều thỏa mãn mọi nửa mặt phẳng.',
	},
};

export const hpiErrors: Messages = {
	en: { ...geoErrors.en, degenerate: 'The polygon must have a non-zero area.' },
	vi: { ...geoErrors.vi, degenerate: 'Đa giác phải có diện tích khác 0.' },
};

export const hpiDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'hpi',
	code: HPI_CODE,
	messages,
	errors: hpiErrors,
	fields: [
		{
			key: 'p',
			label: { en: 'Floor polygon', vi: 'Đa giác sàn' },
			hint: { en: 'pairs "x y", 3–10 vertices, −9..9', vi: 'các cặp "x y", 3–10 đỉnh, −9..9' },
		},
	],
	example: SAMPLE,
	random: (rnd) => {
		for (let tries = 0; tries < 200; tries++) {
			const n = 4 + Math.floor(rnd() * 5);
			const pts: Pt[] = [];
			for (let i = 0; i < n; i++) {
				const ang = (2 * Math.PI * (i + 0.5)) / n;
				const rad = 3 + Math.floor(rnd() * 5);
				const rz = (v: number) => (v === 0 ? 0 : v);   // Math.round can return -0, which breaks the round trip
				pts.push([rz(Math.round(rad * Math.cos(ang))), rz(Math.round(rad * Math.sin(ang)))]);
			}
			const ok = pts.every((p, i) => p[0] !== pts[(i + 1) % n][0] || p[1] !== pts[(i + 1) % n][1]);
			if (ok && Math.abs(signedArea(pts)) > 1) return pts;
		}
		return SAMPLE;
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 3, 10);
		if (!r.ok) return r;
		const v = r.value;
		if (Math.abs(signedArea(v)) < 1e-9) return { ok: false, error: 'degenerate' };
		for (let i = 0; i < v.length; i++) {
			const j = (i + 1) % v.length;
			if (v[i][0] === v[j][0] && v[i][1] === v[j][1]) return { ok: false, error: 'degenerate' };
		}
		return r;
	},
	run: (p, lang) => hpiRun(p, lang),
};
