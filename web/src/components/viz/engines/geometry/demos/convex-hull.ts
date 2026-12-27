/** Demo: Andrew's monotone chain convex hull (templates/geometry/convex-hull.cpp). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import { plural } from '../../../kit/types';
import template from '../../../../../../../templates/geometry/convex-hull.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { geoErrors, geoLabels } from '../labels';
import { orient, type GeoFrame, type GPoint, type GSegment, type GTriangle, type Pt } from '../types';
import { fmtPt, fmtPts, parsePoints, randPt } from './points';

export const HULL_CODE = extractBlock(template, 'vector<Point> convex_hull');

/** Brute force: ordered pairs (i, j) such that every other point is strictly left of i -> j or strictly between them. */
export function bruteHullEdges(pts: Pt[]): Set<string> {
	const u = uniq(pts);
	const out = new Set<string>();
	for (const a of u)
		for (const b of u) {
			if (a === b) continue;
			const ok = u.every((c) => {
				if (c === a || c === b) return true;
				const o = orient(a, b, c);
				if (o > 0) return true;
				if (o < 0) return false;
				const t = (c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1]);
				const len = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
				return t > 0 && t < len;
			});
			if (ok) out.add(`${a}>${b}`);
		}
	return out;
}

function uniq(pts: Pt[]): Pt[] {
	const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
	return s.filter((p, i) => i === 0 || p[0] !== s[i - 1][0] || p[1] !== s[i - 1][1]);
}

const text = {
	en: { lower: 'lower hull (stack)', upper: 'upper hull (stack)', cur: 'point p being added', stack: 'on the stack', popped: 'popped (not a left turn)', hull: 'hull' },
	vi: { lower: 'bao dưới (ngăn xếp)', upper: 'bao trên (ngăn xếp)', cur: 'điểm p đang thêm', stack: 'trong ngăn xếp', popped: 'bị loại (không rẽ trái)', hull: 'bao lồi' },
} satisfies Record<Lang, Record<string, string>>;

/**
 * `keepCollinear` (default false = the corner-only template): pop only on a clockwise turn (cross < 0), as
 * `convex_hull_boundary` does, so collinear boundary points stay; an all-collinear input returns every point.
 */
export function* convexHull(input: Pt[], lang: Lang, code = HULL_CODE, keepCollinear = false): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const L = { sort: lineOf(code, 'sort(pts.begin()'), lowerWhile: lineOf(code, 'while (lower.size() >= 2'), lowerPop: lineOf(code, 'lower.pop_back();'), lowerPush: lineOf(code, 'lower.push_back(p)'), upperWhile: lineOf(code, 'while (upper.size() >= 2'), upperPop: lineOf(code, 'upper.pop_back();'), upperPush: lineOf(code, 'upper.push_back(p)'), join: lineOf(code, 'lower.insert('), ret: lineOf(code, 'return lower;'), line: keepCollinear ? lineOf(code, 'if (line) return pts;') : 0 };
	const pts = uniq(input);
	const n = pts.length;
	const name = (i: number) => `${i}`;
	const lower: number[] = [];
	const upper: number[] = [];
	const touched = new Set<number>();

	const frame = (o: { cur?: number; tri?: [number, number, number]; popped?: number; phase: 'input' | 'lower' | 'upper' | 'done'; hull?: number[]; cross?: number }): GeoFrame => {
		const inStack = new Set(o.phase === 'upper' ? upper : lower);
		const points: GPoint[] = (o.phase === 'input' ? input.map((p, i) => ({ at: p, label: `P${i}` })) : pts.map((p, i) => ({ at: p, label: name(i) }))).map((p, i) => {
			let mark: Mark | undefined;
			if (o.phase !== 'input') {
				if (touched.has(i)) mark = 'visited';
				if (inStack.has(i)) mark = 'candidate';
				if (o.phase === 'done') mark = o.hull!.includes(i) ? 'done' : 'muted';
				if (i === o.popped) mark = 'bad';
				if (i === o.cur) mark = 'active';
			}
			return { ...p, mark };
		});
		const chain = (ids: number[], mark: Mark): GSegment[] => ids.slice(1).map((id, k) => ({ a: pts[ids[k]], b: pts[id], mark, arrow: true }));
		const segments: GSegment[] = [];
		if (o.phase === 'lower') segments.push(...chain(lower, 'candidate'));
		if (o.phase === 'upper') segments.push(...chain(lower, 'done'), ...chain(upper, 'candidate'));
		const triangles: GTriangle[] = o.tri ? [{ a: pts[o.tri[0]], b: pts[o.tri[1]], c: pts[o.tri[2]] }] : [];
		if (o.tri) segments.push({ a: pts[o.tri[1]], b: pts[o.tri[2]], mark: 'active', dashed: true, arrow: true });
		const chip = (ids: number[], m: Mark) => ids.map((i) => ({ text: name(i), sub: `${pts[i][0]},${pts[i][1]}`, mark: (i === o.popped ? 'bad' : m) as Mark }));
		const sgn = o.cross === undefined ? undefined : o.cross > 0 ? 'done' : o.cross < 0 ? 'bad' : 'muted';
		return {
			scene: {
				points,
				segments,
				triangles,
				polygons: o.phase === 'done' && o.hull!.length >= 2 ? [{ pts: o.hull!.map((i) => pts[i]), mark: 'done', open: o.hull!.length === 2 }] : [],
			},
			panels:
				o.phase === 'input'
					? []
					: [
							{ title: t.lower, items: chip(lower, o.phase === 'lower' ? 'candidate' : 'done'), ends: [geoLabels[lang].bottom, geoLabels[lang].top] },
							...(o.phase !== 'lower' ? [{ title: t.upper, items: chip(upper, o.phase === 'upper' ? 'candidate' : 'done') }] : []),
						],
			stats: [
				{ label: 'n', value: o.phase === 'input' ? input.length : n },
				{ label: 'cross', value: o.cross ?? '—', mark: sgn as Mark | undefined },
			],
			legend: o.tri
				? [
						{ mark: 'done', label: geoLabels[lang].ccw },
						{ mark: 'bad', label: geoLabels[lang].cw },
						{ mark: 'candidate', label: t.stack },
						{ mark: 'active', label: t.cur },
					]
				: [
						{ mark: 'active', label: t.cur },
						{ mark: 'candidate', label: t.stack },
						{ mark: 'bad', label: t.popped },
						{ mark: 'done', label: t.hull },
					],
		};
	};

	yield { state: frame({ phase: 'input' }), line: 1, msg: 'input', vars: { n: input.length } };
	yield { state: frame({ phase: 'lower' }), line: L.sort, msg: n < input.length ? 'sorted.dup' : 'sorted', vars: { n }, args: { removed: input.length - n, last: n - 1 } };
	if (n <= (keepCollinear ? 2 : 1)) {
		yield { state: frame({ phase: 'done', hull: pts.map((_, i) => i) }), line: L.ret, msg: 'done.small', vars: { n }, args: { points: plural(n, 'distinct point') } };
		return;
	}
	if (keepCollinear && pts.every((p) => orient(pts[0], pts[1], p) === 0)) {
		yield { state: frame({ phase: 'done', hull: pts.map((_, i) => i) }), line: L.line, msg: 'done.line', vars: { n } };
		return;
	}
	for (const [pass, st] of [
		['lower', lower],
		['upper', upper],
	] as const) {
		const order = pass === 'lower' ? pts.map((_, i) => i) : pts.map((_, i) => n - 1 - i);
		for (const i of order) {
			while (st.length >= 2) {
				const [a, b] = [st[st.length - 2], st[st.length - 1]];
				const cr = orient(pts[a], pts[b], pts[i]);
				if (cr > 0 || (keepCollinear && cr === 0)) break;
				st.pop();
				yield {
					state: frame({ phase: pass, cur: i, tri: [a, b, i], popped: b, cross: cr }),
					line: pass === 'lower' ? L.lowerPop : L.upperPop,
					msg: cr < 0 ? 'pop.right' : 'pop.straight',
					vars: { p: name(i), cross: cr, [`${pass}.size()`]: st.length },
					args: { a: name(a), b: name(b), pc: fmtPt(pts[i]) },
				};
			}
			const prev = st.length >= 2 ? [st[st.length - 2], st[st.length - 1]] : null;
			const cr = prev ? orient(pts[prev[0]], pts[prev[1]], pts[i]) : undefined;
			st.push(i);
			touched.add(i);
			yield {
				state: frame({ phase: pass, cur: i, tri: prev ? [prev[0], prev[1], i] : undefined, cross: cr }),
				line: pass === 'lower' ? L.lowerPush : L.upperPush,
				msg: !prev ? 'push' : cr === 0 ? 'push.straight' : 'push.left',
				vars: { p: name(i), ...(cr !== undefined ? { cross: cr } : {}), [`${pass}.size()`]: st.length },
				args: { a: prev ? name(prev[0]) : '', b: prev ? name(prev[1]) : '', pc: fmtPt(pts[i]), pass: pass },
			};
		}
	}
	const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
	yield { state: frame({ phase: 'done', hull }), line: L.ret, msg: 'done', vars: { 'hull.size()': hull.length }, args: { order: hull.map(name).join(' → ') } };
}

export const hullMessages: Messages = {
	en: {
		input: '{n} points. Andrew\'s algorithm builds the lower hull left to right, then the upper hull right to left.',
		sorted: 'Sort by x, then y, and relabel 0..{last}. The leftmost and rightmost points are surely on the hull.',
		'sorted.dup': 'Sort by x, then y; {removed} duplicate point(s) removed, {n} left, relabelled 0..{last}.',
		push: 'Push {p} {pc}: fewer than two points on the stack, nothing to test.',
		'push.left': 'cross({a}→{b}, {b}→{p}) = {cross} > 0: a left turn, the chain stays convex. Push {p}.',
		'pop.right': 'cross({a}→{b}, {b}→{p}) = {cross} < 0: a right turn at {b}, so {b} lies inside. Pop {b}.',
		'pop.straight': 'cross({a}→{b}, {b}→{p}) = 0: {a}, {b}, {p} are collinear; {b} is not a corner. Pop {b}.',
		done: 'Drop the last point of each chain (it starts the other) and join: hull {order}, counter-clockwise. O(n log n) for the sort, O(n) for the passes.',
		'done.small': 'Only {points}: the hull is the input itself.',
		'push.straight': 'cross({a}→{b}, {b}→{p}) = 0: {a}, {b}, {p} are collinear. This variant keeps boundary points, so {b} stays. Push {p}.',
		'done.line': 'All {n} points are collinear: both passes would keep every point twice, so the variant returns the sorted points once.',
	},
	vi: {
		input: '{n} điểm. Thuật toán Andrew dựng bao dưới từ trái sang phải, rồi bao trên từ phải sang trái.',
		sorted: 'Sắp theo x rồi y, đánh số lại 0..{last}. Điểm trái nhất và phải nhất chắc chắn nằm trên bao lồi.',
		'sorted.dup': 'Sắp theo x rồi y; bỏ {removed} điểm trùng, còn {n} điểm, đánh số lại 0..{last}.',
		push: 'Đẩy {p} {pc} vào: ngăn xếp chưa đủ hai điểm, chưa cần kiểm tra.',
		'push.left': 'cross({a}→{b}, {b}→{p}) = {cross} > 0: rẽ trái, dây cung vẫn lồi. Đẩy {p} vào.',
		'pop.right': 'cross({a}→{b}, {b}→{p}) = {cross} < 0: rẽ phải tại {b}, nên {b} nằm bên trong. Lấy {b} ra.',
		'pop.straight': 'cross({a}→{b}, {b}→{p}) = 0: {a}, {b}, {p} thẳng hàng; {b} không phải đỉnh góc. Lấy {b} ra.',
		done: 'Bỏ điểm cuối của mỗi dây (nó là điểm đầu của dây kia) rồi nối lại: bao lồi {order}, ngược chiều kim đồng hồ. Sắp xếp O(n log n), hai lượt duyệt O(n).',
		'done.small': 'Chỉ có {n} điểm phân biệt: bao lồi chính là dữ liệu vào.',
		'push.straight': 'cross({a}→{b}, {b}→{p}) = 0: {a}, {b}, {p} thẳng hàng. Biến thể này giữ các điểm trên biên, nên {b} ở lại. Đẩy {p} vào.',
		'done.line': 'Cả {n} điểm thẳng hàng: hai lượt duyệt sẽ giữ mỗi điểm hai lần, nên biến thể trả về các điểm đã sắp, mỗi điểm một lần.',
	},
};

export const convexHullDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'hull',
	code: HULL_CODE,
	messages: hullMessages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 1–12 points, -9..9', vi: 'các cặp "x y", 1–12 điểm, -9..9' } }],
	example: [
		[0, 0],
		[4, -1],
		[7, 1],
		[3, 2],
		[6, 4],
		[2, 5],
		[-1, 3],
		[4, 6],
		[5, 2],
	],
	random: (rnd) => Array.from({ length: randInt(rnd, 6, 10) }, () => randPt(rnd)),
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parsePoints(raw.p ?? '', 1, 12),
	run: (p, lang) => convexHull(p, lang),
};
