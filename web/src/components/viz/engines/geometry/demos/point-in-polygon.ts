/** Demo: point in polygon by ray casting (templates/geometry/point-in-polygon.cpp). Returns 0 out, 1 boundary, 2 in. */
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/geometry/point-in-polygon.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { geoErrors } from '../labels';
import { isSimplePolygon, onSegment, orient, type GeoFrame, type GPoint, type GSegment, type Pt } from '../types';
import { fmtPt, fmtPts, parsePoints, randomStarPolygon, randPt } from './points';

export const PIP_CODE = extractBlock(template, 'int point_in_polygon');

/** Independent check: boundary test, then count edges crossing the horizontal ray using the "y > q.y" rule. */
export function brutePip(poly: Pt[], q: Pt): 0 | 1 | 2 {
	const n = poly.length;
	for (let i = 0; i < n; i++) if (onSegment(poly[i], poly[(i + 1) % n], q)) return 1;
	let inside = false;
	for (let i = 0; i < n; i++) {
		const [a, b] = [poly[i], poly[(i + 1) % n]];
		if (a[1] > q[1] !== b[1] > q[1]) {
			const x = a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
			if (x > q[0]) inside = !inside;
		}
	}
	return inside ? 2 : 0;
}

export interface PipInput {
	poly: Pt[];
	q: Pt;
}

const text = {
	en: { ray: 'ray to the right', cross: 'edge crossed by the ray', skip: 'cannot cross (both ends on one side)', miss: 'spans q.y but lies left of q', cur: 'edge being tested', inside: 'inside' },
	vi: { ray: 'tia sang phải', cross: 'cạnh bị tia cắt', skip: 'không thể cắt (hai đầu cùng phía)', miss: 'vắt qua q.y nhưng nằm bên trái q', cur: 'cạnh đang kiểm tra', inside: 'bên trong' },
} satisfies Record<Lang, Record<string, string>>;

export function* pointInPolygon({ poly, q }: PipInput, lang: Lang, code = PIP_CODE): Generator<Step<GeoFrame>> {
	const n = poly.length;
	const t = text[lang];
	const L = { init: lineOf(code, 'bool inside = false'), on: lineOf(code, 'if (on_segment(a, b, p)) return 1'), straddle: lineOf(code, 'if (below != above)'), toggle: lineOf(code, 'inside = !inside'), ret: lineOf(code, 'return inside ? 2 : 0') };
	const verdict: ('' | 'cross' | 'skip' | 'miss')[] = poly.map(() => '');
	let inside = false;
	let crossings = 0;
	const hits: Pt[] = [];

	const frame = (cur: number, result?: 0 | 1 | 2): GeoFrame => {
		const segments: GSegment[] = poly.map((a, i) => {
			const v = verdict[i];
			return { a, b: poly[(i + 1) % n], mark: i === cur ? 'active' : v === 'cross' ? 'done' : v === 'skip' ? 'muted' : v === 'miss' ? 'bad' : undefined };
		});
		const qMark = result === undefined ? 'active' : result === 2 ? 'done' : result === 1 ? 'candidate' : 'bad';
		const points: GPoint[] = [...poly.map((p, i) => ({ at: p, label: `${i}` })), ...hits.map((h) => ({ at: h, mark: 'done' as const })), { at: q, label: 'q', mark: qMark, dir: 'nw' }];
		return {
			scene: {
				polygons: [{ pts: poly, mark: result === 2 ? 'done' : undefined }],
				segments,
				rays: result === 1 ? [] : [{ from: q, through: [q[0] + 1, q[1]], mark: 'candidate', label: t.ray }],
				points,
			},
			stats: [
				{ label: 'crossings', value: crossings },
				{ label: 'inside', value: String(inside), mark: inside ? 'done' : undefined },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'done', label: t.cross },
				{ mark: 'bad', label: t.miss },
				{ mark: 'muted', label: t.skip },
			],
		};
	};

	yield { state: frame(-1), line: L.init, msg: 'init', vars: { n, inside: 'false' }, args: { q: fmtPt(q) } };
	for (let i = 0; i < n; i++) {
		const a = poly[i];
		const b = poly[(i + 1) % n];
		const args = { i, j: (i + 1) % n, ay: a[1], by: b[1], qy: q[1] };
		if (onSegment(a, b, q)) {
			yield { state: frame(i, 1), line: L.on, msg: 'boundary', vars: { i, result: 1 }, args };
			return;
		}
		const below = a[1] < q[1];
		const above = b[1] < q[1];
		if (below === above) {
			verdict[i] = 'skip';
			yield { state: frame(i), line: L.straddle, msg: 'skip', vars: { i, inside: String(inside) }, args };
			continue;
		}
		const cr = orient(a, b, q);
		const crosses = (b[1] > a[1] && cr > 0) || (b[1] < a[1] && cr < 0);
		if (crosses) {
			inside = !inside;
			crossings++;
			verdict[i] = 'cross';
			const x = a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
			hits.push([x, q[1]]);
		} else verdict[i] = 'miss';
		yield { state: frame(i), line: crosses ? L.toggle : L.straddle, msg: crosses ? 'cross' : 'miss', vars: { i, cross: cr, inside: String(inside) }, args: { ...args, cr } };
	}
	const res = inside ? 2 : 0;
	yield { state: frame(-1, res), line: L.ret, msg: inside ? 'in' : 'out', vars: { crossings, result: res } };
}

export const pipMessages: Messages = {
	en: {
		init: 'Shoot a ray from q = {q} to the right and count how many edges it crosses: odd means inside. Edges are half-open in y, so a vertex on the ray is counted once.',
		boundary: 'q lies on edge {i} → {j}: answer 1 (on the boundary), stop.',
		skip: 'Edge {i} → {j}: y from {ay} to {by}, both on the same side of y = {qy} (half-open test). It cannot cross the ray.',
		cross: 'Edge {i} → {j} spans y = {qy}, and q is on the side that puts the edge to its right (cross = {cr}): the ray crosses it. inside = {inside}.',
		miss: 'Edge {i} → {j} spans y = {qy}, but it passes left of q (cross = {cr}): no crossing.',
		in: '{crossings} crossing(s), odd: q is inside (answer 2).',
		out: '{crossings} crossing(s), even: q is outside (answer 0).',
	},
	vi: {
		init: 'Bắn một tia từ q = {q} sang phải và đếm số cạnh nó cắt: lẻ nghĩa là bên trong. Mỗi cạnh được xét nửa mở theo y, nên một đỉnh nằm trên tia chỉ được đếm một lần.',
		boundary: 'q nằm trên cạnh {i} → {j}: đáp án 1 (trên biên), dừng.',
		skip: 'Cạnh {i} → {j}: y từ {ay} đến {by}, cả hai cùng phía với y = {qy} (phép thử nửa mở). Nó không thể cắt tia.',
		cross: 'Cạnh {i} → {j} vắt qua y = {qy}, và q nằm ở phía khiến cạnh ở bên phải q (cross = {cr}): tia cắt cạnh này. inside = {inside}.',
		miss: 'Cạnh {i} → {j} vắt qua y = {qy}, nhưng đi qua bên trái q (cross = {cr}): không cắt.',
		in: '{crossings} lần cắt, số lẻ: q nằm bên trong (đáp án 2).',
		out: '{crossings} lần cắt, số chẵn: q nằm bên ngoài (đáp án 0).',
	},
};

export const pipDemo: EngineDemo<PipInput, GeoFrame> = {
	id: 'pip',
	code: PIP_CODE,
	messages: pipMessages,
	errors: geoErrors,
	fields: [
		{ key: 'poly', label: { en: 'Polygon vertices', vi: 'Các đỉnh đa giác' }, hint: { en: '3–10 pairs "x y", -9..9', vi: '3–10 cặp "x y", -9..9' } },
		{ key: 'q', label: { en: 'Point q', vi: 'Điểm q' }, size: 'narrow' },
	],
	example: {
		poly: [
			[0, 0],
			[7, 0],
			[7, 6],
			[4, 3],
			[1, 6],
		],
		q: [2, 3],
	},
	random: (rnd) => ({ poly: randomStarPolygon(rnd, randInt(rnd, 5, 8), isSimplePolygon), q: randPt(rnd, 6) }),
	format: ({ poly, q }) => ({ poly: fmtPts(poly), q: `${q[0]} ${q[1]}` }),
	parse: (raw) => {
		const r = parsePoints(raw.poly ?? '', 3, 10);
		if (!r.ok) return r;
		if (!isSimplePolygon(r.value)) return { ok: false, error: 'simple' };
		const q = parsePoints(raw.q ?? '', 1, 1);
		if (!q.ok) return { ok: false, error: q.error === 'range' ? 'range' : 'point' };
		return { ok: true, value: { poly: r.value, q: q.value[0] } };
	},
	run: (input, lang) => pointInPolygon(input, lang),
};
