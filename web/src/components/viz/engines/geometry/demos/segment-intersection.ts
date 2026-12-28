/** Demo: do two segments intersect? The four orientations (templates/geometry/segment-intersection-basic.cpp). */
import type { Lang, Messages, Step } from '../../../kit/types';
import template from '../../../../../../../templates/geometry/segment-intersection-basic.cpp?raw';
import { extractBlock, lineOf, type EngineDemo } from '../../../kit/stepper/demo';
import { geoErrors, geoLabels } from '../labels';
import { onSegment, orient, same, sign, type GeoFrame, type GHalfPlane, type GPoint, type GTriangle, type Pt } from '../types';
import { fmtPt, fmtPts, parsePoints, randPt } from './points';

export const SEG_CODE = extractBlock(template, 'bool segments_intersect');

/** Independent check: solve a + t(b - a) = c + u(d - c) exactly; handle parallel/collinear by 1-D overlap. */
export function bruteIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
	const r: Pt = [b[0] - a[0], b[1] - a[1]];
	const s: Pt = [d[0] - c[0], d[1] - c[1]];
	const den = r[0] * s[1] - r[1] * s[0];
	const qp: Pt = [c[0] - a[0], c[1] - a[1]];
	const tn = qp[0] * s[1] - qp[1] * s[0];
	const un = qp[0] * r[1] - qp[1] * r[0];
	if (den === 0) {
		if (tn !== 0) return false; // parallel, not collinear
		const k = r[0] !== 0 ? 0 : 1; // project on a non-degenerate axis
		const [lo1, hi1] = [Math.min(a[k], b[k]), Math.max(a[k], b[k])];
		const [lo2, hi2] = [Math.min(c[k], d[k]), Math.max(c[k], d[k])];
		return Math.max(lo1, lo2) <= Math.min(hi1, hi2);
	}
	const inside = (num: number) => (den > 0 ? num >= 0 && num <= den : num <= 0 && num >= den);
	return inside(tn) && inside(un);
}

const text = {
	en: { ab: 'segment ab', cd: 'segment cd', left: 'left of the directed line', hit: 'intersection' },
	vi: { ab: 'đoạn ab', cd: 'đoạn cd', left: 'nửa mặt phẳng bên trái đường có hướng', hit: 'giao điểm' },
} satisfies Record<Lang, Record<string, string>>;

const sideName = (o: number, lang: Lang) => (lang === 'vi' ? (o > 0 ? 'bên trái' : o < 0 ? 'bên phải' : 'nằm trên đường thẳng') : o > 0 ? 'left of' : o < 0 ? 'right of' : 'on the line');

export function* segmentIntersection(input: Pt[], lang: Lang, code = SEG_CODE): Generator<Step<GeoFrame>> {
	const [a, b, c, d] = input;
	const t = text[lang];
	const L = { ab_c: lineOf(code, 'int ab_c'), ab_d: lineOf(code, 'int ab_d'), cd_a: lineOf(code, 'int cd_a'), cd_b: lineOf(code, 'int cd_b'), on: [lineOf(code, 'if (ab_c == 0'), lineOf(code, 'if (ab_d == 0'), lineOf(code, 'if (cd_a == 0'), lineOf(code, 'if (cd_b == 0')], ret: lineOf(code, 'return ab_c * ab_d < 0') };
	const P = { a, b, c, d };
	const signs: Record<string, number | undefined> = {};

	const frame = (o: { hp?: 'ab' | 'cd'; tri?: [Pt, Pt, Pt]; focus?: Pt; verdict?: boolean; hit?: Pt | null }): GeoFrame => {
		const points: GPoint[] = (['a', 'b', 'c', 'd'] as const).map((k) => ({ at: P[k], label: k, mark: (o.focus && same(o.focus, P[k]) ? 'active' : k < 'c' ? 'visited' : 'candidate') as GPoint['mark'], dir: 'ne' }));
		if (o.hit) points.push({ at: o.hit, mark: 'done', label: t.hit, dir: 's' });
		const halfPlanes: GHalfPlane[] = o.hp === 'ab' ? [{ a, b, mark: 'range' }] : o.hp === 'cd' ? [{ a: c, b: d, mark: 'range' }] : [];
		const triangles: GTriangle[] = o.tri ? [{ a: o.tri[0], b: o.tri[1], c: o.tri[2] }] : [];
		const segMark = o.verdict === undefined ? undefined : o.verdict ? 'done' : 'bad';
		return {
			scene: {
				points,
				halfPlanes,
				triangles,
				segments: [
					{ a, b, mark: segMark ?? 'visited', arrow: true, label: 'ab' },
					{ a: c, b: d, mark: segMark ?? 'candidate', arrow: true, label: 'cd' },
				],
			},
			stats: (['ab_c', 'ab_d', 'cd_a', 'cd_b'] as const).map((k) => ({ label: k, value: signs[k] === undefined ? '?' : signs[k]! > 0 ? '+1' : signs[k]! < 0 ? '−1' : '0', mark: signs[k] === undefined ? undefined : signs[k]! > 0 ? 'done' : signs[k]! < 0 ? 'bad' : 'muted' })),
			legend: o.tri
				? [
						{ mark: 'range', label: t.left },
						{ mark: 'done', label: geoLabels[lang].ccw },
						{ mark: 'bad', label: geoLabels[lang].cw },
					]
				: [
						{ mark: 'visited', label: t.ab },
						{ mark: 'candidate', label: t.cd },
						...(o.verdict ? [{ mark: 'done' as const, label: t.hit }] : []),
					],
		};
	};

	yield { state: frame({}), line: 1, msg: 'init', vars: {}, args: { a: fmtPt(a), b: fmtPt(b), c: fmtPt(c), d: fmtPt(d) } };
	const tests: [string, Pt, Pt, Pt, 'ab' | 'cd', number, string, string, string][] = [
		['ab_c', a, b, c, 'ab', L.ab_c, 'a', 'b', 'c'],
		['ab_d', a, b, d, 'ab', L.ab_d, 'a', 'b', 'd'],
		['cd_a', c, d, a, 'cd', L.cd_a, 'c', 'd', 'a'],
		['cd_b', c, d, b, 'cd', L.cd_b, 'c', 'd', 'b'],
	];
	for (const [key, p, q, r, hp, line, pn, qn, rn] of tests) {
		const cr = orient(p, q, r);
		signs[key] = sign(cr);
		yield { state: frame({ hp, tri: [p, q, r], focus: r }), line, msg: 'orient', vars: { [key]: signs[key]! }, args: { key, p: pn, q: qn, r: rn, cr, side: sideName(cr, lang) } };
	}
	for (let k = 0; k < 4; k++) {
		const [key, p, q, r, hp, , pn, qn, rn] = tests[k];
		if (signs[key] !== 0) continue;
		const on = onSegment(p, q, r);
		yield { state: frame({ hp, focus: r, verdict: on ? true : undefined, hit: on ? r : null }), line: L.on[k], msg: on ? 'on.yes' : 'on.no', vars: { [key]: 0 }, args: { key, p: pn, q: qn, r: rn } };
		if (on) {
			yield { state: frame({ verdict: true, hit: r }), line: L.on[k], msg: 'yes.touch', vars: { result: 'true' }, args: { r: rn } };
			return;
		}
	}
	const s1 = signs.ab_c! * signs.ab_d!;
	const s2 = signs.cd_a! * signs.cd_b!;
	const yes = s1 < 0 && s2 < 0;
	let hit: Pt | null = null;
	if (yes) {
		const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
		const tt = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
		hit = [a[0] + tt * (b[0] - a[0]), a[1] + tt * (b[1] - a[1])];
	}
	yield {
		state: frame({ verdict: yes, hit }),
		line: L.ret,
		// all four orientations 0: both segments lie on one line and no endpoint is on the other segment
		msg: yes ? 'yes' : signs.ab_c === 0 && signs.ab_d === 0 && signs.cd_a === 0 && signs.cd_b === 0 ? 'no.col' : s1 >= 0 ? 'no.ab' : 'no.cd',
		vars: { 'ab_c * ab_d': s1, 'cd_a * cd_b': s2, result: String(yes) },
		args: { x: hit ? +hit[0].toFixed(2) : 0, y: hit ? +hit[1].toFixed(2) : 0 },
	};
}

export const segMessages: Messages = {
	en: {
		init: 'Segments ab = {a}–{b} and cd = {c}–{d}. They cross exactly when each one has the other\'s endpoints on opposite sides.',
		orient: '{key} = sign of cross({p}{q}, {p}{r}) = {cr}: {r} is {side} the line {p}→{q}. The shaded triangle\'s signed area has the same sign.',
		'on.yes': '{key} is 0 so {r} is on the line {p}{q}, and it lies between {p} and {q}: the segments touch at {r}.',
		'on.no': '{r} is on the line {p}{q} but outside the segment, so this alone does not make them meet.',
		'yes.touch': 'Answer: true. The segments meet at {r} (an endpoint touching counts as intersecting).',
		yes: 'ab_c · ab_d < 0 and cd_a · cd_b < 0: each segment separates the other\'s endpoints. They cross at about ({x}, {y}).',
		'no.ab': 'ab_c · ab_d ≥ 0: c and d are on the same side of line ab (and no endpoint touches), so the segments do not meet.',
		'no.cd': 'cd_a · cd_b ≥ 0: a and b are on the same side of line cd (and no endpoint touches), so the segments do not meet.',
		'no.col': 'All four orientations are 0: both segments lie on one line, but no endpoint lies on the other segment, so there is a gap between them: they do not meet.',
	},
	vi: {
		init: 'Hai đoạn ab = {a}–{b} và cd = {c}–{d}. Chúng cắt nhau khi và chỉ khi mỗi đoạn có hai đầu mút của đoạn kia ở hai phía khác nhau.',
		orient: '{key} = dấu của cross({p}{q}, {p}{r}) = {cr}: {r} nằm {side} đường {p}→{q}. Diện tích có dấu của tam giác tô màu cùng dấu đó.',
		'on.yes': '{key} bằng 0 nên {r} nằm trên đường thẳng {p}{q}, và nằm giữa {p} và {q}: hai đoạn chạm nhau tại {r}.',
		'on.no': '{r} nằm trên đường thẳng {p}{q} nhưng ngoài đoạn, nên riêng điều này không làm chúng gặp nhau.',
		'yes.touch': 'Đáp án: true. Hai đoạn gặp nhau tại {r} (chạm ở đầu mút cũng tính là giao nhau).',
		yes: 'ab_c · ab_d < 0 và cd_a · cd_b < 0: mỗi đoạn tách hai đầu mút của đoạn kia. Chúng cắt nhau tại khoảng ({x}, {y}).',
		'no.ab': 'ab_c · ab_d ≥ 0: c và d cùng phía với đường ab (và không đầu mút nào chạm), nên hai đoạn không gặp nhau.',
		'no.cd': 'cd_a · cd_b ≥ 0: a và b cùng phía với đường cd (và không đầu mút nào chạm), nên hai đoạn không gặp nhau.',
		'no.col': 'Cả bốn hướng đều bằng 0: hai đoạn nằm trên cùng một đường thẳng, nhưng không đầu mút nào nằm trên đoạn kia, nên giữa chúng có khoảng hở: hai đoạn không gặp nhau.',
	},
};

export const segmentDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'seg-x',
	code: SEG_CODE,
	messages: segMessages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Points a, b, c, d', vi: 'Các điểm a, b, c, d' }, hint: { en: '4 pairs "x y", -9..9', vi: '4 cặp "x y", -9..9' } }],
	example: [
		[-3, -2],
		[5, 3],
		[-1, 4],
		[3, -3],
	],
	random: (rnd) => {
		for (;;) {
			const p = [randPt(rnd, 6), randPt(rnd, 6), randPt(rnd, 6), randPt(rnd, 6)];
			if (!same(p[0], p[1]) && !same(p[2], p[3])) return p;
		}
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 4, 4);
		if (!r.ok) return r.error === 'count' ? { ok: false, error: 'four' } : r;
		if (same(r.value[0], r.value[1]) || same(r.value[2], r.value[3])) return { ok: false, error: 'segment' };
		return r;
	},
	run: (p, lang) => segmentIntersection(p, lang),
};
