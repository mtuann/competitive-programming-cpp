/**
 * Minimum Enclosing Circle page: Welzl's randomized incremental algorithm on the geometry engine.
 * The code panel is `min_enclosing_circle` from templates/geometry/min-enclosing-circle.cpp; the demo runs its
 * three loops in the given order (the template shuffles first; the demo skips the shuffle so you can follow it),
 * with the template's exact integer side() test. One step per side() call, plus the new circles.
 */
import template from '../../../../../templates/geometry/min-enclosing-circle.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GCircle, GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const MEC_CODE = extractBlock(template, 'Circle min_enclosing_circle');

/** Library Checker sample (the motivating problem). */
export const SAMPLE: Pt[] = [
	[-1, 1],
	[0, 0],
	[0, -1],
	[1, 3],
	[1, -2],
	[2, 0],
	[3, 2],
	[4, 1],
];

// ---- exact predicates (the template's side(), in plain numbers: |coordinates| <= 9 keeps everything exact) ----

export interface Circle {
	k: 0 | 1 | 2 | 3;
	p: Pt[];
}
const cross = (o: Pt, b: Pt, c: Pt) => (b[0] - o[0]) * (c[1] - o[1]) - (b[1] - o[1]) * (c[0] - o[0]);
const dot = (o: Pt, b: Pt, c: Pt) => (b[0] - o[0]) * (c[0] - o[0]) + (b[1] - o[1]) * (c[1] - o[1]);
const eq = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

/** 1 inside, 0 on the circle, -1 outside (the template's side()). */
export function side(C: Circle, q: Pt): number {
	if (C.k === 0) return -1;
	if (C.k === 1) return eq(q, C.p[0]) ? 0 : -1;
	if (C.k === 2) {
		const d = dot(q, C.p[0], C.p[1]);
		return d < 0 ? 1 : d === 0 ? 0 : -1;
	}
	const [a, b, c] = C.p;
	const [ax, ay, bx, by, cx, cy] = [a[0] - q[0], a[1] - q[1], b[0] - q[0], b[1] - q[1], c[0] - q[0], c[1] - q[1]];
	let det = (ax * ax + ay * ay) * (bx * cy - by * cx) + (bx * bx + by * by) * (cx * ay - cy * ax) + (cx * cx + cy * cy) * (ax * by - ay * bx);
	if (cross(a, b, c) < 0) det = -det;
	return det > 0 ? 1 : det === 0 ? 0 : -1;
}

/** Center and squared radius (floating, for drawing and messages only). */
export function centerR2(C: Circle): { c: Pt; r2: number } {
	const a = C.p[0];
	if (C.k <= 1) return { c: a ?? [0, 0], r2: 0 };
	if (C.k === 2) {
		const b = C.p[1];
		return { c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r2: ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / 4 };
	}
	const [bx, by, cx, cy] = [C.p[1][0] - a[0], C.p[1][1] - a[1], C.p[2][0] - a[0], C.p[2][1] - a[1]];
	const d = 2 * (bx * cy - by * cx);
	const B = bx * bx + by * by;
	const D = cx * cx + cy * cy;
	const ux = (cy * B - by * D) / d;
	const uy = (bx * D - cx * B) / d;
	return { c: [a[0] + ux, a[1] + uy], r2: ux * ux + uy * uy };
}

/** The three loops in the given order; returns the final circle and the number of side() calls. */
export function welzl(pts: Pt[]): { C: Circle; tests: number; rebuilds: [number, number, number] } {
	let C: Circle = { k: 0, p: [] };
	let tests = 0;
	const rebuilds: [number, number, number] = [0, 0, 0];
	for (let i = 0; i < pts.length; i++) {
		tests++;
		if (side(C, pts[i]) >= 0) continue;
		C = { k: 1, p: [pts[i]] };
		rebuilds[0]++;
		for (let j = 0; j < i; j++) {
			tests++;
			if (side(C, pts[j]) >= 0) continue;
			C = { k: 2, p: [pts[i], pts[j]] };
			rebuilds[1]++;
			for (let k = 0; k < j; k++) {
				tests++;
				if (side(C, pts[k]) >= 0) continue;
				C = { k: 3, p: [pts[i], pts[j], pts[k]] };
				rebuilds[2]++;
			}
		}
	}
	return { C, tests, rebuilds };
}

/** Brute force (pairs, then non-obtuse triangles, that contain every point): the boundary flags. */
export function bruteFlags(pts: Pt[]): string {
	const n = pts.length;
	const all = (C: Circle) => pts.every((q) => side(C, q) >= 0);
	const flags = (C: Circle) => pts.map((q) => (side(C, q) === 0 ? '1' : '0')).join('');
	if (pts.every((q) => eq(q, pts[0]))) return flags({ k: 1, p: [pts[0]] });
	for (let a = 0; a < n; a++)
		for (let b = a + 1; b < n; b++) {
			if (eq(pts[a], pts[b])) continue;
			const C: Circle = { k: 2, p: [pts[a], pts[b]] };
			if (all(C)) return flags(C);
		}
	for (let a = 0; a < n; a++)
		for (let b = a + 1; b < n; b++)
			for (let c = b + 1; c < n; c++) {
				const [A, B, D] = [pts[a], pts[b], pts[c]];
				if (cross(A, B, D) === 0 || dot(A, B, D) < 0 || dot(B, A, D) < 0 || dot(D, A, B) < 0) continue;
				const C: Circle = { k: 3, p: [A, B, D] };
				if (all(C)) return flags(C);
			}
	return '';
}

export const flagsOf = (pts: Pt[], C: Circle) => pts.map((q) => (side(C, q) === 0 ? '1' : '0')).join('');

const num = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');

const text = {
	en: { tested: 'point being tested', outside: 'outside: rebuild the circle', support: 'on the circle by force (support)', circle: 'current circle', final: 'minimum circle and its support', level: 'loop', tests: 'side() calls' },
	vi: { tested: 'điểm đang kiểm tra', outside: 'nằm ngoài: dựng lại đường tròn', support: 'buộc nằm trên đường tròn (điểm tựa)', circle: 'đường tròn hiện tại', final: 'đường tròn nhỏ nhất và các điểm tựa', level: 'vòng lặp', tests: 'số lần gọi side()' },
} satisfies Record<Lang, Record<string, string>>;

export function* welzlRun(pts: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(MEC_CODE);
	const L = {
		shuffle: line('shuffle('),
		ti: line('if (side(C, pts[i])'),
		ni: line('C.k = 1'),
		tj: line('if (side(C, pts[j])'),
		nj: line('C.k = 2'),
		tk: line('if (side(C, pts[k])'),
		nk: line('C.k = 3'),
		ret: line('return C;'),
	};
	let C: Circle = { k: 0, p: [] };
	let tests = 0;
	const frame = (o: { cur?: number; out?: boolean; level: string; support: number[]; done?: boolean }): GeoFrame => {
		const circles: GCircle[] = [];
		if (C.k >= 2) {
			const { c, r2 } = centerR2(C);
			circles.push({ c, r: Math.sqrt(r2), mark: o.done ? 'done' : 'candidate', fill: true });
		}
		const sup = new Set(o.support);
		const points: GPoint[] = pts.map((at, i) => {
			let mark: Mark | undefined;
			if (sup.has(i)) mark = o.done ? 'done' : 'candidate';
			if (i === o.cur) mark = o.out ? 'bad' : 'active';
			return { at, label: `${i}`, mark };
		});
		const segments: GSegment[] = C.k === 2 && !o.done ? [{ a: C.p[0], b: C.p[1], mark: 'candidate', dashed: true }] : [];
		return {
			scene: { points, circles, segments },
			stats: [
				{ label: t.level, value: o.level },
				{ label: t.tests, value: tests },
				{ label: 'r²', value: C.k >= 2 ? num(centerR2(C).r2) : '0' },
			],
			legend: o.done
				? [{ mark: 'done', label: t.final }]
				: [
						{ mark: 'active', label: t.tested },
						{ mark: 'bad', label: t.outside },
						{ mark: 'candidate', label: t.support },
					],
		};
	};
	const verdict = (s: number) => (s > 0 ? 'in' : s === 0 ? 'on' : 'out');
	yield { state: frame({ level: '—', support: [] }), line: L.shuffle, msg: 'start', vars: { n: pts.length } };
	for (let i = 0; i < pts.length; i++) {
		tests++;
		const si = side(C, pts[i]);
		if (si >= 0) {
			yield { state: frame({ cur: i, level: 'i', support: supportIdx() }), line: L.ti, msg: `i.${verdict(si)}`, vars: { i }, args: { p: i } };
			continue;
		}
		yield { state: frame({ cur: i, out: true, level: 'i', support: supportIdx() }), line: L.ni, msg: i === 0 ? 'i.first' : 'i.out', vars: { i }, args: { p: i, last: i - 1 } };
		C = { k: 1, p: [pts[i]] };
		const sI = [i];
		for (let j = 0; j < i; j++) {
			tests++;
			const sj = side(C, pts[j]);
			if (sj >= 0) {
				yield { state: frame({ cur: j, level: 'j', support: supportIdx(sI) }), line: L.tj, msg: `j.${verdict(sj)}`, vars: { i, j }, args: { p: j } };
				continue;
			}
			C = { k: 2, p: [pts[i], pts[j]] };
			yield { state: frame({ cur: j, out: true, level: 'j', support: [i, j] }), line: L.nj, msg: j === 0 ? 'j.first' : 'j.out', vars: { i, j }, args: { p: j, a: i, last: j - 1, r2: num(centerR2(C).r2) } };
			for (let k = 0; k < j; k++) {
				tests++;
				const sk = side(C, pts[k]);
				if (sk >= 0) {
					yield { state: frame({ cur: k, level: 'k', support: supportIdx([i, j]) }), line: L.tk, msg: `k.${verdict(sk)}`, vars: { i, j, k }, args: { p: k } };
					continue;
				}
				C = { k: 3, p: [pts[i], pts[j], pts[k]] };
				yield { state: frame({ cur: k, out: true, level: 'k', support: [i, j, k] }), line: L.nk, msg: 'k.out', vars: { i, j, k }, args: { p: k, a: i, b: j, r2: num(centerR2(C).r2) } };
			}
		}
	}
	const final = supportIdx();
	const { c, r2 } = centerR2(C);
	yield {
		state: frame({ level: '—', support: pts.map((_, i) => i).filter((i) => side(C, pts[i]) === 0), done: true }),
		line: L.ret,
		msg: 'done',
		vars: { tests },
		args: { support: final.join(', '), cx: num(c[0]), cy: num(c[1]), r2: num(r2), flags: flagsOf(pts, C) },
	};

	// indices of the current support points (first occurrence of each support point)
	function supportIdx(fallback?: number[]): number[] {
		if (fallback) return fallback;
		return C.p.map((q) => pts.findIndex((x) => eq(x, q)));
	}
}

export const messages: Messages = {
	en: {
		start: '{n} points, taken in this order (the template shuffles them first). There is no circle yet.',
		'i.first': 'Point 0 is outside the empty circle: the circle of point 0 alone (radius 0).',
		'i.out': 'Point {p} is outside the circle of points 0..{last}. Then point {p} lies on the minimum circle of points 0..{p}: restart from the circle of point {p} alone and add points 0..{last} again.',
		'i.in': 'Point {p} is inside the circle: nothing changes.',
		'i.on': 'Point {p} lies on the circle: it is covered, nothing changes.',
		'j.first': 'Point 0 is outside the circle of point {a} alone: the new circle has diameter {a}–0 (r² = {r2}).',
		'j.out': 'Point {p} is outside. Points {a} and {p} must both lie on the circle: take the circle with diameter {a}–{p} (r² = {r2}) and add points 0..{last} again.',
		'j.in': 'Point {p} is inside the circle: nothing changes.',
		'j.on': 'Point {p} lies on the circle: nothing changes.',
		'k.out': 'Point {p} is outside. Points {a}, {b} and {p} must all lie on the circle: the unique circle through the three (r² = {r2}).',
		'k.in': 'Point {p} is inside the circle: nothing changes.',
		'k.on': 'Point {p} lies on the circle: nothing changes.',
		done: 'Done after {tests} side() calls. Support {support}; center ({cx}, {cy}), r² = {r2}. Points on the circle: {flags}.',
	},
	vi: {
		start: '{n} điểm, xét theo đúng thứ tự này (template trộn ngẫu nhiên trước). Chưa có đường tròn nào.',
		'i.first': 'Điểm 0 nằm ngoài đường tròn rỗng: lấy đường tròn chỉ gồm điểm 0 (bán kính 0).',
		'i.out': 'Điểm {p} nằm ngoài đường tròn của các điểm 0..{last}. Khi đó điểm {p} nằm trên đường tròn nhỏ nhất của các điểm 0..{p}: bắt đầu lại từ đường tròn chỉ gồm điểm {p} rồi thêm lại các điểm 0..{last}.',
		'i.in': 'Điểm {p} nằm trong đường tròn: không đổi gì.',
		'i.on': 'Điểm {p} nằm trên đường tròn: đã được phủ, không đổi gì.',
		'j.first': 'Điểm 0 nằm ngoài đường tròn chỉ gồm điểm {a}: đường tròn mới có đường kính {a}–0 (r² = {r2}).',
		'j.out': 'Điểm {p} nằm ngoài. Hai điểm {a} và {p} đều phải nằm trên đường tròn: lấy đường tròn đường kính {a}–{p} (r² = {r2}) rồi thêm lại các điểm 0..{last}.',
		'j.in': 'Điểm {p} nằm trong đường tròn: không đổi gì.',
		'j.on': 'Điểm {p} nằm trên đường tròn: không đổi gì.',
		'k.out': 'Điểm {p} nằm ngoài. Ba điểm {a}, {b} và {p} đều phải nằm trên đường tròn: lấy đường tròn duy nhất đi qua ba điểm (r² = {r2}).',
		'k.in': 'Điểm {p} nằm trong đường tròn: không đổi gì.',
		'k.on': 'Điểm {p} nằm trên đường tròn: không đổi gì.',
		done: 'Xong sau {tests} lần gọi side(). Điểm tựa {support}; tâm ({cx}, {cy}), r² = {r2}. Các điểm trên đường tròn: {flags}.',
	},
};

export const welzlErrors: Messages = {
	en: { ...geoErrors.en, distinct: 'The points must be distinct.' },
	vi: { ...geoErrors.vi, distinct: 'Các điểm phải khác nhau.' },
};

export const welzlDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'mec',
	code: MEC_CODE,
	messages,
	errors: welzlErrors,
	fields: [{ key: 'p', label: { en: 'Points (in processing order)', vi: 'Các điểm (theo thứ tự xét)' }, hint: { en: 'pairs "x y", 2–10 distinct points, -9..9', vi: 'các cặp "x y", 2–10 điểm phân biệt, -9..9' } }],
	example: SAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 9);
		const seen = new Set<string>();
		const out: Pt[] = [];
		while (out.length < n) {
			const p: Pt = [randInt(rnd, -6, 6), randInt(rnd, -6, 6)];
			if (!seen.has(`${p}`)) seen.add(`${p}`), out.push(p);
		}
		return out;
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 2, 10);
		if (!r.ok) return r;
		if (new Set(r.value.map((q) => `${q}`)).size !== r.value.length) return { ok: false, error: 'distinct' };
		return r;
	},
	run: (p, lang) => welzlRun(p, lang),
};
