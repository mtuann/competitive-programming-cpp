/**
 * Figures and printed numbers of the Minkowski Sum page (EN and VI import the same functions).
 * Step indices are searched in the demo's run, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, Pt } from '../engines/geometry/types';
import { minkDemo, minkErrors, minkowskiSum, normalize, SAMPLE, signedArea, type Pair } from './mink';

export { minkDemo, SAMPLE };

const steps = () => collect(minkDemo.run(SAMPLE, 'en'));
const find = (s: Step<GeoFrame>[], msg: string) => s.findIndex((x) => x.msg === msg);

/** Step indices of the worked example. */
export function workedSteps() {
	const s = steps();
	return {
		start: 0,
		normalized: find(s, 'normalized'),
		firstMerge: Math.min(...['takeP', 'takeQ', 'takeBoth'].map((m) => find(s, m)).filter((k) => k >= 0)),
		firstBoth: find(s, 'takeBoth'),
		lastMerge: s.length - 2,
		done: s.length - 1,
		total: s.length,
	};
}

/** The numbers the worked example prints. */
export function workedNumbers() {
	const P = normalize(SAMPLE.P);
	const Q = normalize(SAMPLE.Q);
	const sum = minkowskiSum(SAMPLE.P, SAMPLE.Q);
	const s = steps();
	return {
		np: P.length,
		nq: Q.length,
		startP: P[0],
		startQ: Q[0],
		takeP: s.filter((x) => x.msg === 'takeP').length,
		takeQ: s.filter((x) => x.msg === 'takeQ').length,
		takeBoth: s.filter((x) => x.msg === 'takeBoth').length,
		steps: s.length,
		vertices: sum.length,
		area: Math.abs(signedArea(sum)),
		areaP: Math.abs(signedArea(P)),
		areaQ: Math.abs(signedArea(Q)),
		sum,
	};
}

// ---- counterexample: the merge is silently wrong on a non-convex polygon -------------------------

/** An L-shaped (non-convex) polygon. */
export const L_SHAPE: Pt[] = [
	[0, 0],
	[6, 0],
	[6, 2],
	[2, 2],
	[2, 6],
	[0, 6],
];
/** A square of side 2. */
export const UNIT: Pt[] = [
	[0, 0],
	[2, 0],
	[2, 2],
	[0, 2],
];
/** The true L + square, by hand: the L grown by 2 units in x and in y (a union of two rectangles). */
export const TRUE_SUM: Pt[] = [
	[0, 0],
	[8, 0],
	[8, 4],
	[4, 4],
	[4, 8],
	[0, 8],
];
/** A point of the true sum that the merge's answer misses. */
export const WITNESS: Pt = [3, 6];

export function counterNumbers() {
	const wrong = minkowskiSum(L_SHAPE, UNIT);
	return {
		wrong,
		wrongArea: Math.abs(signedArea(wrong)),
		trueArea: Math.abs(signedArea(TRUE_SUM)),
		lArea: Math.abs(signedArea(L_SHAPE)),
	};
}

const cxText = {
	en: { l: 'the L-shaped P', q: 'the square Q', truth: 'the true P + Q', wrong: 'what the merge returns' },
	vi: { l: 'đa giác P hình chữ L', q: 'hình vuông Q', truth: 'tổng P + Q thật', wrong: 'kết quả phép trộn trả về' },
} satisfies Record<Lang, Record<string, string>>;

function* counterRun(_: Pair, lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	const wrong = minkowskiSum(L_SHAPE, UNIT);
	yield {
		state: {
			scene: {
				polygons: [
					{ pts: L_SHAPE, fill: false, label: 'P' },
					{ pts: UNIT, fill: false, label: 'Q' },
					{ pts: TRUE_SUM, mark: 'done', fill: true, label: t.truth },
					{ pts: wrong, mark: 'bad', fill: false, label: t.wrong },
				],
				points: [{ at: WITNESS, mark: 'bad', dir: 'ne', label: '(3, 3)' }],
				view: { x: [-1, 10], y: [-1, 10] },
			},
			legend: [
				{ mark: 'done', label: t.truth },
				{ mark: 'bad', label: t.wrong },
			],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: { l: t.l, q: t.q },
	};
}

const counterMessages: Messages = {
	en: {
		counter:
			'P is not convex, so its edge directions are not sorted by angle and the merge has nothing to merge. It returns a polygon of area 36 instead of the true sum of area 48 — no error, no warning, and the output even looks plausible. The marked point (3, 6) really is reachable, as (1, 4) in P plus (2, 2) in Q, yet it lies outside what the merge returns. Take the convex hull of the input first (if the hull is what the problem means), or decompose the polygon.',
	},
	vi: {
		counter:
			'P không lồi, nên các hướng cạnh của nó không được sắp theo góc và phép trộn chẳng có gì để trộn. Nó trả về một đa giác diện tích 36 thay vì tổng thật có diện tích 48 — không báo lỗi, không cảnh báo gì, mà kết quả nhìn vẫn hợp lý. Điểm được đánh dấu (3, 6) thật sự đạt tới được, bằng (1, 4) trong P cộng (2, 2) trong Q, nhưng lại nằm ngoài kết quả của phép trộn. Hãy lấy bao lồi của đầu vào trước (nếu bao lồi đúng là thứ đề bài muốn), hoặc chia nhỏ đa giác.',
	},
};

/** One static frame (used only with GeometryFrame). */
export const counterDemo: EngineDemo<Pair, GeoFrame> = {
	id: 'mink-counter',
	code: '// a non-convex input',
	messages: counterMessages,
	errors: minkErrors,
	fields: [{ key: 'P', label: { en: 'Polygon P', vi: 'Đa giác P' } }],
	example: { P: L_SHAPE, Q: UNIT },
	random: () => ({ P: L_SHAPE, Q: UNIT }),
	format: (v) => ({ P: v.P.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: { P: L_SHAPE, Q: UNIT } }),
	run: (v, lang) => counterRun(v, lang),
};

// ---- numbers of How Far It Scales ----------------------------------------------------------------

/** Sizes at the limits of the motivating problem (Codeforces 87E). */
export function scaleNumbers() {
	const n = 50000; // vertices per city
	const m = 100000; // hills
	const C = 5e8; // coordinate bound of the input
	const k = 3; // cities summed
	return {
		n,
		m,
		C,
		cities: k,
		bruteVertices: n * n * n, // every triple of vertices, before hulling
		sumVertices: k * n, // the sum has at most n1 + n2 + n3 vertices
		coordMax: k * C, // 1.5e9: still a long long
		crossMax: 2 * (2 * k * C) * (2 * k * C), // 1.8e19: past 9.22e18, so __int128
		int64Max: 9.223372036854775e18,
		queryCost: Math.ceil(Math.log2(k * n)), // point_in_convex per hill
	};
}
