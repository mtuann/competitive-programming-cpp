/** Demo: polygon area by the shoelace formula (templates/geometry/shoelace-area.cpp). */
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/geometry/shoelace-area.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { geoErrors, geoLabels } from '../labels';
import { isSimplePolygon, type GeoFrame, type Pt } from '../types';
import { fmtPt, fmtPts, parsePoints, randomStarPolygon } from './points';

export const SHOELACE_CODE = extractBlock(template, 'i128 twice_signed_area');

/** Independent formula (trapezoids under each edge): sum (x_j - x_i)(y_i + y_j) = -2 * signed area. */
export function bruteTwiceArea(p: Pt[]): number {
	let s = 0;
	for (let i = 0; i < p.length; i++) {
		const j = (i + 1) % p.length;
		s += (p[j][0] - p[i][0]) * (p[i][1] + p[j][1]);
	}
	return -s;
}

const text = {
	en: { origin: 'O', poly: 'polygon', cur: 'edge i → j', area: 'area' },
	vi: { origin: 'O', poly: 'đa giác', cur: 'cạnh i → j', area: 'diện tích' },
} satisfies Record<Lang, Record<string, string>>;

export function* shoelace(p: Pt[], lang: Lang, code = SHOELACE_CODE): Generator<Step<GeoFrame>> {
	const n = p.length;
	const t = text[lang];
	const L = { init: lineOf(code, 'i128 area2 = 0'), add: lineOf(code, 'area2 += '), ret: lineOf(code, 'return area2') };
	const O: Pt = [0, 0];
	let sum = 0;
	const terms: number[] = [];

	const frame = (i: number, final = false): GeoFrame => {
		const j = (i + 1) % n;
		return {
			scene: {
				polygons: [{ pts: p, mark: final ? (sum >= 0 ? 'done' : 'bad') : undefined, fill: final }],
				triangles: i >= 0 && !final ? [{ a: O, b: p[i], c: p[j] }] : [],
				segments: i >= 0 && !final ? [{ a: p[i], b: p[j], mark: 'active', arrow: true }] : [],
				points: [{ at: O, label: 'O', mark: 'muted', dir: 'sw' }, ...p.map((q, k) => ({ at: q, label: `${k}`, mark: (!final && (k === i || k === j) ? 'active' : undefined) as 'active' | undefined }))],
			},
			panels: [{ title: lang === 'vi' ? 'các số hạng x_i·y_j − y_i·x_j' : 'terms x_i·y_j − y_i·x_j', items: terms.map((v, k) => ({ text: v > 0 ? `+${v}` : String(v), sub: `${k}→${(k + 1) % n}`, mark: (v > 0 ? 'done' : v < 0 ? 'bad' : 'muted') as 'done' | 'bad' | 'muted' })) }],
			stats: [
				{ label: 'area2', value: sum, mark: final ? 'done' : undefined },
				...(final ? [{ label: t.area, value: (Math.abs(sum) / 2).toFixed(1), mark: 'done' as const }] : []),
			],
			legend: [
				{ mark: 'done', label: geoLabels[lang].ccw },
				{ mark: 'bad', label: geoLabels[lang].cw },
				{ mark: 'active', label: t.cur },
			],
		};
	};

	yield { state: frame(-1), line: L.init, msg: 'init', vars: { n, area2: 0 } };
	for (let i = 0; i < n; i++) {
		const j = (i + 1) % n;
		const term = p[i][0] * p[j][1] - p[i][1] * p[j][0];
		sum += term;
		terms.push(term);
		yield {
			state: frame(i),
			line: L.add,
			msg: term > 0 ? 'term.pos' : term < 0 ? 'term.neg' : 'term.zero',
			vars: { i, j, term, area2: sum },
			args: { pi: fmtPt(p[i]), pj: fmtPt(p[j]), xi: p[i][0], yi: p[i][1], xj: p[j][0], yj: p[j][1] },
		};
	}
	yield { state: frame(-1, true), line: L.ret, msg: sum >= 0 ? 'done.ccw' : 'done.cw', vars: { area2: sum, area: (Math.abs(sum) / 2).toFixed(1) }, args: { abs: Math.abs(sum), area: (Math.abs(sum) / 2).toFixed(1) } };
}

export const shoelaceMessages: Messages = {
	en: {
		init: 'Twice the signed area is a sum over the edges: each edge i → j adds cross(p_i, p_j), the doubled signed area of triangle O, p_i, p_j.',
		'term.pos': 'Edge {i} → {j}: {xi}·{yj} − {yi}·{xj} = {term}. O, p{i}, p{j} turn counter-clockwise, so the triangle counts as +. area2 = {area2}.',
		'term.neg': 'Edge {i} → {j}: {xi}·{yj} − {yi}·{xj} = {term}. O, p{i}, p{j} turn clockwise, so the triangle counts as −. area2 = {area2}.',
		'term.zero': 'Edge {i} → {j}: {xi}·{yj} − {yi}·{xj} = 0. O is on the edge\'s line, the triangle is flat. area2 = {area2}.',
		'done.ccw': 'area2 = {area2} > 0: the vertices are counter-clockwise. The parts outside the polygon cancelled; area = {abs} / 2 = {area}.',
		'done.cw': 'area2 = {area2} < 0: the vertices are clockwise. The parts outside the polygon cancelled; area = |area2| / 2 = {area}.',
	},
	vi: {
		init: 'Hai lần diện tích có dấu là tổng theo các cạnh: mỗi cạnh i → j cộng thêm cross(p_i, p_j), gấp đôi diện tích có dấu của tam giác O, p_i, p_j.',
		'term.pos': 'Cạnh {i} → {j}: {xi}·{yj} − {yi}·{xj} = {term}. O, p{i}, p{j} quay ngược chiều kim đồng hồ, nên tam giác được tính dấu +. area2 = {area2}.',
		'term.neg': 'Cạnh {i} → {j}: {xi}·{yj} − {yi}·{xj} = {term}. O, p{i}, p{j} quay cùng chiều kim đồng hồ, nên tam giác được tính dấu −. area2 = {area2}.',
		'term.zero': 'Cạnh {i} → {j}: {xi}·{yj} − {yi}·{xj} = 0. O nằm trên đường thẳng chứa cạnh, tam giác bị dẹt. area2 = {area2}.',
		'done.ccw': 'area2 = {area2} > 0: các đỉnh theo chiều ngược kim đồng hồ. Phần nằm ngoài đa giác đã triệt tiêu; diện tích = {abs} / 2 = {area}.',
		'done.cw': 'area2 = {area2} < 0: các đỉnh theo chiều kim đồng hồ. Phần nằm ngoài đa giác đã triệt tiêu; diện tích = |area2| / 2 = {area}.',
	},
};

export const shoelaceDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'shoelace',
	code: SHOELACE_CODE,
	messages: shoelaceMessages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Polygon vertices in order', vi: 'Các đỉnh đa giác theo thứ tự' }, hint: { en: '3–10 pairs "x y", -9..9', vi: '3–10 cặp "x y", -9..9' } }],
	example: [
		[1, 1],
		[6, 2],
		[7, 6],
		[4, 4],
		[2, 7],
	],
	random: (rnd) => randomStarPolygon(rnd, randInt(rnd, 4, 7), isSimplePolygon),
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 3, 10);
		if (!r.ok) return r;
		return isSimplePolygon(r.value) ? r : { ok: false, error: 'simple' };
	},
	run: (p, lang) => shoelace(p, lang),
};
