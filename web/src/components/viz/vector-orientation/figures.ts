/**
 * Figures and printed numbers of the Vector And Orientation page (EN and VI import the same functions).
 * Every number the page prints about the worked example, the overflow bounds, the double trap and the angle
 * order comes from here and is asserted in figures.test.ts.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { Mark } from '../kit/marks';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { PLT_EXAMPLE, pointLocationDemo, solveQuery, type PltInput } from './point-location';

export { pointLocationDemo };

/** The CSES sample: line (1, 1) -> (5, 3), queries (2, 3), (4, 1), (3, 2). */
export const SAMPLE: PltInput = { line: PLT_EXAMPLE.line, qs: PLT_EXAMPLE.qs.slice(0, 3) };

/** Step indices of the worked example (PLT_EXAMPLE: the sample plus (7, 4)) used as step figures. */
export const W = { vec1: 1, left: 2, right: 4, touchIn: 6, touchOut: 8, steps: 10 } as const;

/** The worked example's numbers, query by query. */
export const worked = () => PLT_EXAMPLE.qs.map((p) => solveQuery(PLT_EXAMPLE.line[0], PLT_EXAMPLE.line[1], p));

// ---- overflow bounds (How Far It Scales) -----------------------------------------------------------------

export const LLONG_MAX = 2n ** 63n - 1n;
const isqrt = (n: bigint) => {
	let x = BigInt(Math.floor(Math.sqrt(Number(n))));
	while (x * x > n) x -= 1n;
	while ((x + 1n) * (x + 1n) <= n) x += 1n;
	return x;
};
export const bounds = () => {
	const C = 10n ** 9n;
	return {
		llmax: LLONG_MAX, // 9223372036854775807
		shared: 4n * C * C, // 4e18: cross(b - a, c - a) with |x|, |y| <= 1e9
		free: 8n * C * C, // 8e18: cross of two arbitrary difference vectors
		sharedMaxC: isqrt(LLONG_MAX / 4n), // 1518500249
		freeMaxC: isqrt(LLONG_MAX / 8n), // 1073741823 = 2^30 - 1
		margin: LLONG_MAX - 8n * C * C, // 1223372036854775807
		int128max: 2n ** 127n - 1n,
		intSharedMaxC: isqrt((2n ** 31n - 1n) / 4n), // 23170: int is enough for a shared-vertex cross
		intFreeMaxC: isqrt((2n ** 31n - 1n) / 8n), // 16383
		queryBytes: 3 * 16, // three Points of 16 bytes kept by the solution
		allQueriesBytes: 100000 * 3 * 16, // 4 800 000 bytes if all t = 1e5 queries were stored
		lineIntersection: 16n * C ** 4n, // product of two orientation values, 1.6e37 < 1.7e38
		freeProduct: 64n * C ** 4n, // product of two free crosses, 6.4e37
	};
};

// ---- the double trap (Counterexample) --------------------------------------------------------------------

export const TRAP = { a: [-1e9, -1e9] as Pt, b: [999999999, 999999998] as Pt, p: [1e9, 999999999] as Pt };
export function doubleTrap() {
	const { a, b, p } = TRAP;
	const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], p[0] - a[0], p[1] - a[1]];
	const exact1 = BigInt(ux) * BigInt(vy);
	const exact2 = BigInt(uy) * BigInt(vx);
	// JavaScript numbers are IEEE doubles: each product is rounded to 53 bits, as in C++ double
	const d1 = ux * vy;
	const d2 = uy * vx;
	return { u: [ux, uy] as Pt, v: [vx, vy] as Pt, exact1, exact2, exact: exact1 - exact2, d1, d2, dbl: d1 - d2 };
}

// ---- angle order (Variants) ------------------------------------------------------------------------------

const cross = (u: Pt, v: Pt) => u[0] * v[1] - u[1] * v[0];
export const upper = (u: Pt) => u[1] > 0 || (u[1] === 0 && u[0] > 0);
/** The template's angle_less: [0, pi) before [pi, 2 pi), then by cross. */
export const angleLess = (u: Pt, v: Pt) => (upper(u) !== upper(v) ? upper(u) : cross(u, v) > 0);
export const ANGLE_VECS: Pt[] = [
	[-2, -2],
	[3, 0],
	[0, -3],
	[-3, 1],
	[1, 3],
	[2, -1],
	[-1, 0],
	[2, 2],
];
export const angleSorted = () => [...ANGLE_VECS].sort((u, v) => (angleLess(u, v) ? -1 : angleLess(v, u) ? 1 : 0));

const angleText = {
	en: { upper: 'upper half: angle in [0°, 180°)', vec: 'vector in the upper half', lower: 'vector in the lower half', first: 'first: smallest angle' },
	vi: { upper: 'nửa trên: góc trong [0°, 180°)', vec: 'vectơ thuộc nửa trên', lower: 'vectơ thuộc nửa dưới', first: 'đầu tiên: góc nhỏ nhất' },
} satisfies Record<Lang, Record<string, string>>;

function* angleRun(vs: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const sorted = [...vs].sort((u, v) => (angleLess(u, v) ? -1 : angleLess(v, u) ? 1 : 0));
	const t = angleText[lang];
	const O: Pt = [0, 0];
	const segments: GSegment[] = sorted.map((v) => ({ a: O, b: v, arrow: true, mark: (upper(v) ? 'done' : 'candidate') as Mark }));
	const points: GPoint[] = sorted.map((v, k) => ({ at: v, label: `${k + 1}`, mark: k === 0 ? 'active' : undefined, dir: v[1] >= 0 ? 'n' : 's' }));
	yield {
		state: {
			scene: { view: { x: [-4, 4], y: [-4, 4] }, halfPlanes: [{ a: O, b: [1, 0], mark: 'range' }], segments, points },
			legend: [
				{ mark: 'range', label: t.upper },
				{ mark: 'done', label: t.vec },
				{ mark: 'candidate', label: t.lower },
				{ mark: 'active', label: t.first },
			],
		},
		line: 1,
		msg: 'sorted',
		vars: {},
		args: { order: sorted.map((v) => `(${v[0]}, ${v[1]})`).join(', ') },
	};
}

const angleMessages: Messages = {
	en: { sorted: 'Sorted by angle_less: {order}. Upper half first, then the lower half; inside a half, u comes first when cross(u, v) > 0.' },
	vi: { sorted: 'Sắp theo angle_less: {order}. Nửa trên trước rồi nửa dưới; trong cùng một nửa, u đứng trước khi cross(u, v) > 0.' },
};

/** One static frame (no input editor is shown: used only with GeometryFrame). */
export const angleSortDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'angle-sort',
	code: 'bool angle_less(const Point &u, const Point &v);',
	messages: angleMessages,
	errors: geoErrors,
	fields: [{ key: 'p', label: { en: 'Vectors', vi: 'Các vectơ' } }],
	example: ANGLE_VECS,
	random: () => ANGLE_VECS,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: ANGLE_VECS }),
	run: (p, lang) => angleRun(p, lang),
};
