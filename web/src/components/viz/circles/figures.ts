/**
 * Figures and printed numbers of the Circles page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, Pt, Scene } from '../engines/geometry/types';
import {
	circleCircle,
	circleErrors,
	circumcircle,
	commonTangents,
	incircle,
	num,
	PAIR_SAMPLE,
	pairDemo,
	POLY_EXAMPLE,
	polygonDemo,
	ptText,
	tangentCount,
	tangentsFromPoint,
	type C3,
	type Pair,
} from './circles';

export { pairDemo, polygonDemo, PAIR_SAMPLE, POLY_EXAMPLE };

// ---- overview: the five cases of two circles ---------------------------------------------------------------

export const CASES: { A: C3; B: C3 }[] = [
	{ A: [0, 0, 2], B: [6, 1, 2] },
	{ A: [0, 0, 2], B: [5, 0, 3] },
	{ A: [0, 0, 2], B: [3, 0, 2] },
	{ A: [0, 0, 4], B: [2, 0, 2] },
	{ A: [0, 0, 4], B: [1, 1, 1] },
];

const caseText = {
	en: {
		4: ['d > rA + rB', 'apart: 0 points, 4 tangents'],
		3: ['d = rA + rB', 'touch outside: 1 point, 3 tangents'],
		2: ['|rA − rB| < d < rA + rB', 'cross: 2 points, 2 tangents'],
		1: ['d = |rA − rB|', 'touch inside: 1 point, 1 tangent'],
		0: ['d < |rA − rB|', 'inside: 0 points, 0 tangents'],
	},
	vi: {
		4: ['d > rA + rB', 'rời nhau: 0 điểm, 4 tiếp tuyến'],
		3: ['d = rA + rB', 'tiếp xúc ngoài: 1 điểm, 3 tiếp tuyến'],
		2: ['|rA − rB| < d < rA + rB', 'cắt nhau: 2 điểm, 2 tiếp tuyến'],
		1: ['d = |rA − rB|', 'tiếp xúc trong: 1 điểm, 1 tiếp tuyến'],
		0: ['d < |rA − rB|', 'chứa nhau: 0 điểm, 0 tiếp tuyến'],
	},
} satisfies Record<Lang, Record<number, [string, string]>>;

/** Long segment through a, b (an infinite line for the picture). */
function line(a: Pt, b: Pt, len = 30): [Pt, Pt] {
	let [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const n = Math.hypot(dx, dy) || 1;
	[dx, dy] = [dx / n, dy / n];
	return [
		[a[0] - dx * len, a[1] - dy * len],
		[a[0] + dx * len, a[1] + dy * len],
	];
}

export function casesFigure(lang: Lang): { t: number; title: string; caption: string; scene: Scene }[] {
	return CASES.map(({ A, B }) => {
		const t = tangentCount(A, B);
		const pts = circleCircle(A, B).pts;
		const tg = commonTangents(A, B);
		const x0 = Math.min(A[0] - A[2], B[0] - B[2]) - 1;
		const x1 = Math.max(A[0] + A[2], B[0] + B[2]) + 1;
		const y0 = Math.min(A[1] - A[2], B[1] - B[2]) - 1;
		const y1 = Math.max(A[1] + A[2], B[1] + B[2]) + 1;
		const segments = tg.map((x) => {
			const touch = Math.hypot(x.a[0] - x.b[0], x.a[1] - x.b[1]) < 1e-9;
			const [a, b] = line(x.a, touch ? [x.a[0] - (x.a[1] - A[1]), x.a[1] + (x.a[0] - A[0])] : x.b);
			return { a, b, mark: 'candidate' as Mark, dashed: true };
		});
		const [title, caption] = caseText[lang][t as 0 | 1 | 2 | 3 | 4];
		return {
			t,
			title,
			caption,
			scene: {
				view: { x: [x0, x1], y: [y0, y1] },
				grid: false,
				axes: false,
				circles: [{ c: [A[0], A[1]], r: A[2] }, { c: [B[0], B[1]], r: B[2], mark: 'visited' }],
				segments,
				points: [
					{ at: [A[0], A[1]], label: 'A', dir: 'sw', mark: 'muted' },
					{ at: [B[0], B[1]], label: 'B', dir: 'se', mark: 'muted' },
					...pts.map((p) => ({ at: p, mark: 'done' as Mark })),
				],
			},
		};
	});
}

export const casesLegend = {
	en: [
		{ mark: 'done' as Mark, label: 'common points (dots)' },
		{ mark: 'candidate' as Mark, label: 'common tangent lines (dashed)' },
	],
	vi: [
		{ mark: 'done' as Mark, label: 'giao điểm (chấm tròn)' },
		{ mark: 'candidate' as Mark, label: 'tiếp tuyến chung (nét đứt)' },
	],
};

// ---- worked example: the motivating sample on circle_circle ------------------------------------------------

const steps = (demo: EngineDemo<Pair, GeoFrame>, input: Pair) => collect(demo.run(input, 'en'));
const find = (s: Step<GeoFrame>[], msg: string) => s.findIndex((x) => x.msg === msg);

/** Step indices of the worked example (AOJ CGL_7_E sample 1). */
export function workedSteps() {
	const s = steps(pairDemo, PAIR_SAMPLE);
	return { count: find(s, 'count.cross'), mid: find(s, 'mid'), K: find(s, 'K'), points: find(s, 'points'), tangents: find(s, 'tan'), total: s.length };
}

/** The numbers of the worked example. */
export function workedNumbers() {
	const { A, B } = PAIR_SAMPLE;
	const r = circleCircle(A, B);
	return { d2: r.d2, s2: (A[2] + B[2]) ** 2, t2: (A[2] - B[2]) ** 2, k: r.k, mid: r.mid, K: r.K, half: Math.sqrt(r.K) / (2 * Math.sqrt(r.d2)), pts: r.pts };
}

/** AOJ CGL_7_G sample 1: four common tangents. */
export const TANGENT_PAIR: Pair = { A: [1, 1, 1], B: [6, 2, 2] };
/** AOJ CGL_7_E sample 2: touching outside. */
export const TOUCH_PAIR: Pair = { A: [0, 0, 2], B: [0, 3, 1] };

// ---- counterexample: a tangent line decided in floating point ---------------------------------------------

/** Unit circle at the origin; both lines are tangent (exactly: cross^2 = r^2 |w|^2). */
export const TRAP_LINES: [Pt, Pt][] = [
	[
		[-3, -1],
		[1, 2],
	],
	[
		[-5, -5],
		[3, 1],
	],
];

/** What the integer test and the naive double code (h^2 = r^2 - |foot - c|^2) say for each line. */
export function trapNumbers() {
	return TRAP_LINES.map(([a, b]) => {
		const w: Pt = [b[0] - a[0], b[1] - a[1]];
		const w2 = w[0] * w[0] + w[1] * w[1];
		const cr = w[0] * (0 - a[1]) - w[1] * (0 - a[0]);
		const t = ((0 - a[0]) * w[0] + (0 - a[1]) * w[1]) / w2; // the naive double code
		const foot: Pt = [a[0] + w[0] * t, a[1] + w[1] * t];
		const h2 = 1 - (foot[0] * foot[0] + foot[1] * foot[1]);
		return { cross2: cr * cr, rw2: w2, foot, h2, naive: h2 > 0 ? 2 : h2 === 0 ? 1 : 0, sqrtIsNaN: Number.isNaN(Math.sqrt(h2)) };
	});
}

const trapText = {
	en: { circle: 'unit circle', l1: 'line 1: double says 2 points', l2: 'line 2: double says 0 points', foot: 'true touching points' },
	vi: { circle: 'đường tròn đơn vị', l1: 'đường 1: double báo 2 điểm', l2: 'đường 2: double báo 0 điểm', foot: 'tiếp điểm thật' },
} satisfies Record<Lang, Record<string, string>>;

/** 2.22e-16 in English, 2,22·10⁻¹⁶ with a decimal comma in Vietnamese. */
const sci = (x: number, lang: Lang): string => {
	const [m, e] = x.toExponential(2).split('e');
	const sup = String(Number(e)).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
	return lang === 'vi' ? `${m.replace('.', ',')}·10${sup}` : `${m}e${e}`;
};

function* trapRun(_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = trapText[lang];
	const n = trapNumbers();
	const segs = TRAP_LINES.map(([a, b], k) => {
		const [p, q] = line(a, b);
		return { a: p, b: q, mark: (k === 0 ? 'bad' : 'candidate') as Mark, dashed: k === 1 };
	});
	const pts: GPoint[] = [
		...TRAP_LINES.flatMap(([a, b]) => [
			{ at: a, mark: 'muted' as Mark, label: `(${a[0]}, ${a[1]})`, dir: 'nw' as const },
			{ at: b, mark: 'muted' as Mark, label: `(${b[0]}, ${b[1]})`, dir: 'se' as const },
		]),
		...n.map((x, k) => ({ at: x.foot, mark: 'done' as Mark, label: `T${k + 1}`, dir: (k === 0 ? 'nw' : 'se') as 'nw' | 'se' })),
	];
	yield {
		state: {
			scene: { view: { x: [-6, 4], y: [-6, 4] }, circles: [{ c: [0, 0], r: 1 }], segments: segs, points: pts },
			legend: [
				{ mark: 'bad', label: t.l1 },
				{ mark: 'candidate', label: t.l2 },
				{ mark: 'done', label: t.foot },
			],
		},
		msg: 'trap',
		vars: {},
		args: { h1: sci(n[0].h2, lang), h2: sci(n[1].h2, lang) },
	};
}

const trapMessages: Messages = {
	en: { trap: 'Both lines touch the unit circle: in integers cross² = r²·|w|² (25 = 25 and 100 = 100). In double, h² = r² − |foot|² is {h1} for line 1 (two points) and {h2} for line 2 (no point; sqrt gives NaN).' },
	vi: { trap: 'Cả hai đường thẳng đều tiếp xúc với đường tròn đơn vị: với số nguyên cross² = r²·|w|² (25 = 25 và 100 = 100). Với double, h² = r² − |foot|² bằng {h1} cho đường 1 (hai điểm) và {h2} cho đường 2 (không có điểm; sqrt cho NaN).' },
};

function staticDemo(id: string, messages: Messages, run: (lang: Lang) => Generator<Step<GeoFrame>>): EngineDemo<Pt[], GeoFrame> {
	return {
		id,
		code: '// figure',
		messages,
		errors: circleErrors,
		fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
		example: [[0, 0]],
		random: () => [[0, 0]],
		format: () => ({ p: '0 0' }),
		parse: () => ({ ok: true, value: [[0, 0]] }),
		run: (_p, lang) => run(lang),
	};
}

export const trapDemo = staticDemo('circle-trap', trapMessages, (lang) => trapRun([], lang));

// ---- tangents from a point (AOJ CGL_7_F sample 2) -----------------------------------------------------------

export const TP_CIRCLE: C3 = [2, 2, 2];
export const TP_POINT: Pt = [-3, 0];

export function tangentPointNumbers() {
	const pts = tangentsFromPoint(TP_CIRCLE, TP_POINT);
	const d2 = (TP_POINT[0] - TP_CIRCLE[0]) ** 2 + (TP_POINT[1] - TP_CIRCLE[1]) ** 2;
	return { d2, r2: TP_CIRCLE[2] ** 2, len: Math.sqrt(d2 - TP_CIRCLE[2] ** 2), pts: [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
}

const tpText = {
	en: { tan: 'tangent lines from P', r: 'radius to the touching point (right angle)' },
	vi: { tan: 'tiếp tuyến kẻ từ P', r: 'bán kính tới tiếp điểm (góc vuông)' },
} satisfies Record<Lang, Record<string, string>>;

function* tpRun(lang: Lang): Generator<Step<GeoFrame>> {
	const n = tangentPointNumbers();
	const c: Pt = [TP_CIRCLE[0], TP_CIRCLE[1]];
	yield {
		state: {
			scene: {
				view: { x: [-4, 5], y: [-2, 5] },
				circles: [{ c, r: TP_CIRCLE[2] }],
				segments: [
					...n.pts.map((q) => ({ a: TP_POINT, b: q, mark: 'done' as Mark })),
					...n.pts.map((q) => ({ a: c, b: q, mark: 'visited' as Mark, dashed: true })),
					{ a: TP_POINT, b: c, dashed: true },
				],
				points: [
					{ at: TP_POINT, label: 'P', dir: 'sw' },
					{ at: c, label: 'C', dir: 'e', mark: 'muted' },
					...n.pts.map((q, k) => ({ at: q, label: `T${k + 1}`, mark: 'done' as Mark, dir: (k === 0 ? 'n' : 's') as 'n' | 's' })),
				],
			},
			legend: [
				{ mark: 'done', label: tpText[lang].tan },
				{ mark: 'visited', label: tpText[lang].r },
			],
		},
		msg: 'tp',
		vars: {},
		args: { d2: n.d2, r2: n.r2, len: num(n.len, lang), t1: ptText(n.pts[0], lang, 4), t2: ptText(n.pts[1], lang, 4) },
	};
}

const tpMessages: Messages = {
	en: { tp: '|PC|² = {d2}, r² = {r2}: the tangent segments have length √({d2} − {r2}) = {len}. Touching points T1 = {t1}, T2 = {t2}.' },
	vi: { tp: '|PC|² = {d2}, r² = {r2}: các đoạn tiếp tuyến dài √({d2} − {r2}) = {len}. Tiếp điểm T1 = {t1}, T2 = {t2}.' },
};

export const tangentPointDemo = staticDemo('circle-tangent-point', tpMessages, tpRun);

// ---- circumcircle and incircle (AOJ CGL_7_B / CGL_7_C sample 1) ---------------------------------------------

export const TRI: [Pt, Pt, Pt] = [
	[1, -2],
	[3, 2],
	[-2, 0],
];

export function triangleNumbers() {
	return { O: circumcircle(...TRI), I: incircle(...TRI) };
}

const triText = {
	en: { O: 'circumcircle (through the vertices), center O', I: 'incircle (touches the sides), center I' },
	vi: { O: 'đường tròn ngoại tiếp (qua các đỉnh), tâm O', I: 'đường tròn nội tiếp (tiếp xúc các cạnh), tâm I' },
} satisfies Record<Lang, Record<string, string>>;

function* triRun(lang: Lang): Generator<Step<GeoFrame>> {
	const { O, I } = triangleNumbers();
	yield {
		state: {
			scene: {
				view: { x: [-3, 4], y: [-3, 4] },
				polygons: [{ pts: TRI, fill: false }],
				circles: [
					{ c: O.c, r: O.r, mark: 'visited' },
					{ c: I.c, r: I.r, mark: 'done' },
				],
				points: [
					...TRI.map((p, k) => ({ at: p, label: 'abc'[k], dir: (['s', 'ne', 'w'] as const)[k] })),
					{ at: O.c, label: 'O', mark: 'visited' as Mark, dir: 'n' as const },
					{ at: I.c, label: 'I', mark: 'done' as Mark, dir: 'sw' as const },
				],
			},
			legend: [
				{ mark: 'visited', label: triText[lang].O },
				{ mark: 'done', label: triText[lang].I },
			],
		},
		msg: 'tri',
		vars: {},
		args: { o: ptText(O.c, lang, 4), R: num(O.r, lang, 4), i: ptText(I.c, lang, 4), r: num(I.r, lang, 4) },
	};
}

const triMessages: Messages = {
	en: { tri: 'Triangle a = (1, −2), b = (3, 2), c = (−2, 0): circumcenter O = {o}, R = {R}; incenter I = {i}, r = {r}.' },
	vi: { tri: 'Tam giác a = (1; −2), b = (3; 2), c = (−2; 0): tâm ngoại tiếp O = {o}, R = {R}; tâm nội tiếp I = {i}, r = {r}.' },
};

export const triangleDemo = staticDemo('circle-triangle', triMessages, triRun);

// ---- circle and polygon: step indices --------------------------------------------------------------------

export function polygonSteps() {
	const s = collect(polygonDemo.run(POLY_EXAMPLE, 'en'));
	return { cut: s.findIndex((x) => x.msg === 'edge.cut'), miss: s.findIndex((x) => x.msg === 'edge.miss'), negative: s.findIndex((x) => x.msg === 'edge.cut' && x.vars?.i === 3), total: s.length };
}

// ---- numbers of How Far It Scales --------------------------------------------------------------------------

/** Magnitudes of the integer expressions with |x|, |y|, r <= C (the template's 1e9). */
export function bounds() {
	const C = 10n ** 9n;
	const diff = 2n * C; // a coordinate difference
	const d2 = 2n * diff * diff; // |v|^2
	const cross = 2n * diff * diff; // |cross(w, c - a)|
	return {
		d2, // 8e18 < 9.22e18: fits long long, barely
		crossSq: cross * cross, // 6.4e37 < 1.7e38
		rSqW2: C * C * d2, // 8e36
		K: (2n * C) ** 2n * d2, // ((rA + rB)^2 - d^2) (d^2 - (rA - rB)^2) <= 4e18 * 8e18 = 3.2e37
		i128max: 2n ** 127n - 1n,
		llmax: 2n ** 63n - 1n,
	};
}

/** The double trap of tangent_count: d^2 = 1e18 + 1 against (rA + rB)^2 = 1e18. */
export function doubleTrap() {
	const exact = 10n ** 18n + 1n - 10n ** 18n;
	return { exact, doubleSees: 1e18 + 1 === 1e18 };
}

/**
 * Lens area of (0, 0, 1e9) and (2e9 - 1, 0, 1e9) in double: the textbook acos formula against the template's
 * atan2 form (K computed exactly with BigInt). TRUE_LENS is from a 50-digit computation (mpmath).
 */
export const TRUE_LENS = 42163.7021324161;
export function lensTrap() {
	const ra = 1e9;
	const rb = 1e9;
	const D = 2n * 10n ** 9n - 1n;
	const d2n = D * D;
	const d = Number(D);
	const d2 = Number(d2n);
	const x = Math.min(1, Math.max(-1, (d2 + ra * ra - rb * rb) / (2 * d * ra)));
	const y = Math.min(1, Math.max(-1, (d2 + rb * rb - ra * ra) / (2 * d * rb)));
	const v = (-d + ra + rb) * (d + ra - rb) * (d - ra + rb) * (d + ra + rb);
	const acosArea = ra * ra * Math.acos(x) + rb * rb * Math.acos(y) - Math.sqrt(Math.max(0, v)) / 2;
	const R = 10n ** 9n;
	const K = ((2n * R) ** 2n - d2n) * d2n; // (rA - rB)^2 = 0
	const sk = Math.sqrt(Number(K));
	const ta = Math.atan2(sk, Number(d2n));
	const atanArea = 2 * ra * ra * (ta - Math.sin(2 * ta) / 2);
	return { acosArea, atanArea, acosRel: Math.abs(acosArea - TRUE_LENS) / TRUE_LENS, atanRel: Math.abs(atanArea - TRUE_LENS) / TRUE_LENS };
}
