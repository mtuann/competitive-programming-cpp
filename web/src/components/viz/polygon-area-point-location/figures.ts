/**
 * Figures and players of the Polygon Area And Point Location page (EN and VI import the same functions).
 * The players reuse the geometry engine's demos (code panels = templates/geometry/shoelace-area.cpp and
 * point-in-polygon.cpp) opened on the page's worked example; the one-frame figures below are drawn from
 * the same exact integer helpers and checked in figures.test.ts.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import { geoErrors, geoLabels } from '../engines/geometry/labels';
import { onSegment, orient, type GeoFrame, type GPoint, type GSegment, type Pt } from '../engines/geometry/types';
import { pipDemo, type PipInput } from '../engines/geometry/demos/point-in-polygon';
import { shoelaceDemo } from '../engines/geometry/demos/shoelace';

/** The polygon of both CSES samples (2191 Polygon Area, 2192 Point in Polygon), in input order. */
export const SAMPLE: Pt[] = [
	[1, 1],
	[4, 2],
	[3, 5],
	[1, 4],
];
/** The three query points of the CSES 2192 sample: INSIDE, OUTSIDE, BOUNDARY. */
export const QUERIES: Pt[] = [
	[2, 3],
	[3, 1],
	[1, 3],
];
/** A comb: the ray from (4, 3) crosses five edges (the idea figure). */
export const COMB: Pt[] = [
	[0, 0],
	[8, 0],
	[8, 4],
	[7, 2],
	[6, 4],
	[5, 2],
	[4, 4],
	[3, 2],
	[2, 4],
	[1, 2],
	[0, 4],
];
/** The counterexample of the half-open rule: the ray from the centre passes through the vertex (3, 0). */
export const DIAMOND: Pt[] = [
	[0, -3],
	[3, 0],
	[0, 3],
	[-3, 0],
];
/** A pentagram (self-intersecting): parity and winding number disagree in its central pentagon. */
export const STAR: Pt[] = [
	[0, 9],
	[5, -7],
	[-8, 3],
	[8, 3],
	[-5, -7],
];
/** A strictly convex hexagon, counter-clockwise, for the O(log n) variant. */
export const HEX: Pt[] = [
	[-3, -4],
	[3, -4],
	[6, 0],
	[3, 4],
	[-3, 4],
	[-6, 0],
];
export const HEX_Q: Pt = [2, 2];

// ---- exact helpers (shared with the tests) ------------------------------------------------------

/** The shoelace terms x_i·y_j − y_i·x_j, j = (i + 1) % n. */
export const shoelaceTerms = (p: Pt[]) => p.map((a, i) => a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0]);
export const twiceArea = (p: Pt[]) => shoelaceTerms(p).reduce((s, t) => s + t, 0);

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** Lattice points on the boundary: sum of gcd(|dx|, |dy|). */
export const boundaryPoints = (p: Pt[]) => p.reduce((s, a, i) => s + gcd(Math.abs(p[(i + 1) % p.length][0] - a[0]), Math.abs(p[(i + 1) % p.length][1] - a[1])), 0);

/** Port of point_in_polygon (0 out, 1 boundary, 2 in) with the crossing count. */
export function rayCast(p: Pt[], q: Pt): { result: 0 | 1 | 2; crossings: number } {
	let crossings = 0;
	for (let i = 0; i < p.length; i++) {
		const [a, b] = [p[i], p[(i + 1) % p.length]];
		if (onSegment(a, b, q)) return { result: 1, crossings };
		if (a[1] < q[1] !== b[1] < q[1]) {
			const cr = orient(a, b, q);
			if ((b[1] > a[1] && cr > 0) || (b[1] < a[1] && cr < 0)) crossings++;
		}
	}
	return { result: crossings % 2 ? 2 : 0, crossings };
}

/** The wrong "closed" rule: an edge counts when min y <= q.y <= max y and it meets the ray right of q. */
export function closedRuleCrossings(p: Pt[], q: Pt): number {
	let c = 0;
	for (let i = 0; i < p.length; i++) {
		const [a, b] = [p[i], p[(i + 1) % p.length]];
		if (Math.min(a[1], b[1]) <= q[1] && q[1] <= Math.max(a[1], b[1]) && a[1] !== b[1]) {
			const x = a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
			if (x > q[0]) c++;
		}
	}
	return c;
}

/** Winding number with the same half-open rule: +1 for an upward edge with q on its left, −1 downward with q on its right. */
export function windingNumber(p: Pt[], q: Pt): number {
	let w = 0;
	for (let i = 0; i < p.length; i++) {
		const [a, b] = [p[i], p[(i + 1) % p.length]];
		if (a[1] <= q[1] && b[1] > q[1] && orient(a, b, q) > 0) w++;
		else if (b[1] <= q[1] && a[1] > q[1] && orient(a, b, q) < 0) w--;
	}
	return w;
}

/** Port of point_in_convex: the wedge index lo (poly[0], poly[lo], poly[lo + 1]) and the answer. */
export function convexLocate(p: Pt[], q: Pt): { lo: number; result: 0 | 1 | 2; probes: number[] } {
	const n = p.length;
	const a = p[0];
	const probes: number[] = [];
	if (orient(a, p[1], q) < 0 || orient(a, p[n - 1], q) > 0) return { lo: -1, result: 0, probes };
	let lo = 1;
	let hi = n - 1;
	while (hi - lo > 1) {
		const mid = (lo + hi) >> 1;
		probes.push(mid);
		if (orient(a, p[mid], q) >= 0) lo = mid;
		else hi = mid;
	}
	const c = orient(p[lo], p[lo + 1], q);
	if (c < 0) return { lo, result: 0, probes };
	if (c === 0) return { lo, result: 1, probes };
	if (lo === 1 && orient(a, p[1], q) === 0) return { lo, result: 1, probes };
	if (lo + 1 === n - 1 && orient(a, p[n - 1], q) === 0) return { lo, result: 1, probes };
	return { lo, result: 2, probes };
}

/** The 18-vertex spiral strip of How Far It Scales, exactly (BigInt): 2A and the largest |running sum|. */
export const SPIRAL: [bigint, bigint][] = (() => {
	const R = 1_000_000_000n;
	const d = 100_000_000n;
	const w = 50_000_000n;
	const path = (off: bigint) => {
		const pts: [bigint, bigint][] = [];
		let a = -R + off;
		let b = R - off;
		pts.push([a, a]);
		for (let t = 0; t < 2; t++) {
			pts.push([b, a], [b, b], [a, b], [a, a + d]);
			a += d;
			b -= d;
		}
		return pts;
	};
	return [...path(0n), ...path(w).reverse()];
})();
export function spiralNumbers() {
	let run = 0n;
	let peak = 0n;
	const n = SPIRAL.length;
	for (let i = 0; i < n; i++) {
		const [a, b] = [SPIRAL[i], SPIRAL[(i + 1) % n]];
		run += a[0] * b[1] - a[1] * b[0];
		const abs = run < 0n ? -run : run;
		if (abs > peak) peak = abs;
	}
	return { n, area2: run, peak, llMax: 2n ** 63n - 1n };
}

/** Numbers of How Far It Scales (CSES limits: n, m <= 1000, |x|, |y| <= C = 1e9). */
export const SCALE = {
	C: 1e9,
	termMax: 2e18, // |x_i·y_j − y_i·x_j| <= 2C²
	area2Max: 8e18, // simple polygon inside the 2C × 2C box: 2A <= 2·(2C)²
	crossMax: 4e18, // |cross(b − a, p − a)| <= 4C² (twice a triangle inside the 2C × 2C box)
	pointBytes: 16, // struct Point { long long x, y; }
	polygonBytes: 1000 * 16,
	edgeTests: 1000 * 1000,
	bigQueries: 1e5 * 1e5,
	convexSteps: 1e5 * Math.ceil(Math.log2(1e5)),
};

// ---- players and step figures --------------------------------------------------------------------

/** The shoelace player opened on the worked example (code panel: twice_signed_area). */
export const areaDemo: EngineDemo<Pt[], GeoFrame> = { ...shoelaceDemo, id: 'area', example: SAMPLE };
/** The point-in-polygon player opened on the worked example's first query (code panel: point_in_polygon). */
export const pipPageDemo: EngineDemo<PipInput, GeoFrame> = { ...pipDemo, id: 'pip', example: { poly: SAMPLE, q: QUERIES[0] } };

/** Step indices of the worked example (asserted in the test). */
export const W = { afterEdge0: 1, afterEdge1: 2, areaDone: -1 };

// ---- one-frame figures ---------------------------------------------------------------------------

const T = {
	en: {
		fanTitle: 'Signed triangles O, p_i, p_(i+1)',
		terms: 'terms',
		edge: 'edge i → j',
		counted: 'counted twice (closed rule)',
		ray: 'ray to the right',
		hit: 'crossing',
		inner: 'winding 2, crossings 2',
		wedge: 'wedge p0, p[lo], p[lo+1]',
		fan: 'diagonals from p0 (binary search)',
		q: 'query q',
	},
	vi: {
		fanTitle: 'Các tam giác có dấu O, p_i, p_(i+1)',
		terms: 'các số hạng',
		edge: 'cạnh i → j',
		counted: 'bị đếm hai lần (quy tắc đóng)',
		ray: 'tia sang phải',
		hit: 'giao điểm',
		inner: 'số vòng quấn 2, số lần cắt 2',
		wedge: 'hình quạt p0, p[lo], p[lo+1]',
		fan: 'các đường chéo từ p0 (tìm kiếm nhị phân)',
		q: 'điểm hỏi q',
	},
} satisfies Record<Lang, Record<string, string>>;

const labelPts = (p: Pt[]): GPoint[] => p.map((at, k) => ({ at, label: `${k}` }));

/** A demo with one fixed frame, for static figures (GeometryFrame step={0}). */
function oneFrame(id: string, messages: Messages, build: (lang: Lang) => Step<GeoFrame>): EngineDemo<null, GeoFrame> {
	return {
		id,
		code: '',
		messages,
		errors: geoErrors,
		fields: [],
		example: null,
		random: () => null,
		format: () => ({}),
		parse: () => ({ ok: true, value: null }),
		*run(_: null, lang: Lang) {
			yield build(lang);
		},
	};
}

/** Overview: every shoelace triangle at once, coloured by sign, with its term. */
export const fanOverview = oneFrame(
	'fan',
	{
		en: { fan: 'Each edge i → j adds the doubled signed area of triangle O, p_i, p_j: {terms} = {area2}. The green (+) and red (−) parts outside the polygon cancel, so area = {area2} / 2 = {area}.' },
		vi: { fan: 'Mỗi cạnh i → j cộng gấp đôi diện tích có dấu của tam giác O, p_i, p_j: {terms} = {area2}. Phần xanh (+) và đỏ (−) nằm ngoài đa giác triệt tiêu nhau, nên diện tích = {area2} / 2 = {area}.' },
	},
	(lang) => {
		const terms = shoelaceTerms(SAMPLE);
		const area2 = twiceArea(SAMPLE);
		const O: Pt = [0, 0];
		return {
			msg: 'fan',
			args: { terms: terms.map((t, i) => (i === 0 ? String(t) : t < 0 ? `− ${-t}` : `+ ${t}`)).join(' '), area2, area: area2 / 2 },
			state: {
				scene: {
					triangles: SAMPLE.map((a, i) => ({ a: O, b: a, c: SAMPLE[(i + 1) % SAMPLE.length] })),
					polygons: [{ pts: SAMPLE, fill: false }],
					points: [{ at: O, label: 'O', mark: 'muted', dir: 'sw' }, ...labelPts(SAMPLE)],
				},
				panels: [{ title: T[lang].terms, items: terms.map((v, k) => ({ text: v > 0 ? `+${v}` : String(v), sub: `${k}→${(k + 1) % SAMPLE.length}`, mark: v > 0 ? ('done' as const) : ('bad' as const) })) }],
				stats: [{ label: 'area2', value: area2, mark: 'done' }],
				legend: [
					{ mark: 'done', label: geoLabels[lang].ccw },
					{ mark: 'bad', label: geoLabels[lang].cw },
				],
			},
		};
	},
);

/** Counterexample: the closed rule counts the vertex (3, 0) with both of its edges. */
export const closedRuleFigure = oneFrame(
	'closed',
	{
		en: { closed: 'Closed rule (an edge counts when min y ≤ q.y ≤ max y): the ray from q = (0, 0) meets the vertex (3, 0), and both edges 0 → 1 and 1 → 2 count it. {c} crossings, even: "outside", but q is the centre of the diamond.' },
		vi: { closed: 'Quy tắc đóng (một cạnh được đếm khi min y ≤ q.y ≤ max y): tia từ q = (0, 0) gặp đỉnh (3, 0), và cả hai cạnh 0 → 1 và 1 → 2 đều đếm nó. {c} lần cắt, số chẵn: "bên ngoài", nhưng q là tâm của hình thoi.' },
	},
	(lang) => {
		const q: Pt = [0, 0];
		const segments: GSegment[] = DIAMOND.map((a, i) => ({ a, b: DIAMOND[(i + 1) % 4], mark: i === 0 || i === 1 ? 'bad' : undefined }));
		return {
			msg: 'closed',
			args: { c: closedRuleCrossings(DIAMOND, q) },
			state: {
				scene: {
					polygons: [{ pts: DIAMOND }],
					segments,
					rays: [{ from: q, through: [1, 0], mark: 'candidate', label: T[lang].ray }],
					points: [...labelPts(DIAMOND), { at: [3, 0], mark: 'bad' }, { at: q, label: 'q', mark: 'active', dir: 'nw' }],
				},
				stats: [{ label: 'crossings', value: closedRuleCrossings(DIAMOND, q), mark: 'bad' }],
				legend: [
					{ mark: 'bad', label: T[lang].counted },
					{ mark: 'candidate', label: T[lang].ray },
					{ mark: 'active', label: T[lang].q },
				],
			},
		};
	},
);

/** Parity versus winding number on a pentagram (q in its central pentagon). */
export const starFigure = oneFrame(
	'star',
	{
		en: { star: 'A self-intersecting pentagram. From q = (0, 0), in the central pentagon, the ray crosses {c} edges (even: outside by the parity rule), but the boundary winds around q {w} times (non-zero: inside by the winding rule).' },
		vi: { star: 'Một ngôi sao năm cánh tự cắt. Từ q = (0, 0), nằm trong ngũ giác ở giữa, tia cắt {c} cạnh (chẵn: bên ngoài theo quy tắc chẵn lẻ), nhưng biên quấn quanh q {w} vòng (khác 0: bên trong theo quy tắc số vòng quấn).' },
	},
	(lang) => {
		const q: Pt = [0, 0];
		const hits: Pt[] = [];
		STAR.forEach((a, i) => {
			const b = STAR[(i + 1) % STAR.length];
			if (a[1] < q[1] !== b[1] < q[1]) {
				const x = a[0] + ((q[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]);
				if (x > q[0]) hits.push([x, q[1]]);
			}
		});
		const { crossings } = rayCast(STAR, q);
		const w = Math.abs(windingNumber(STAR, q));
		return {
			msg: 'star',
			args: { c: crossings, w },
			state: {
				scene: {
					polygons: [{ pts: STAR }],
					rays: [{ from: q, through: [1, 0], mark: 'candidate', label: T[lang].ray }],
					points: [...labelPts(STAR), ...hits.map((at) => ({ at, mark: 'done' as const })), { at: q, label: 'q', mark: 'active', dir: 'nw' }],
				},
				stats: [
					{ label: 'crossings', value: crossings },
					{ label: 'winding', value: w, mark: 'done' },
				],
				legend: [
					{ mark: 'done', label: T[lang].hit },
					{ mark: 'candidate', label: T[lang].ray },
					{ mark: 'active', label: T[lang].q },
				],
			},
		};
	},
);

/** Point in a convex polygon: the fan from p0 and the wedge found by binary search. */
export const convexFigure = oneFrame(
	'convex',
	{
		en: { convex: 'Binary search over the diagonals from p0 probes {probes}: q = (2, 2) is left of p0 → p{lo} and right of p0 → p{hi}, so it lies in the wedge p0, p{lo}, p{hi}. It is left of the edge p{lo} → p{hi}, so it is inside.' },
		vi: { convex: 'Tìm kiếm nhị phân trên các đường chéo từ p0 thử {probes}: q = (2, 2) nằm bên trái p0 → p{lo} và bên phải p0 → p{hi}, nên nằm trong hình quạt p0, p{lo}, p{hi}. Nó nằm bên trái cạnh p{lo} → p{hi}, nên ở bên trong.' },
	},
	(lang) => {
		const r = convexLocate(HEX, HEX_Q);
		const a = HEX[0];
		return {
			msg: 'convex',
			args: { probes: r.probes.map((k) => `p${k}`).join(', '), lo: r.lo, hi: r.lo + 1 },
			state: {
				scene: {
					polygons: [{ pts: HEX }, { pts: [a, HEX[r.lo], HEX[r.lo + 1]], mark: 'range' }],
					segments: HEX.slice(2, -1).map((b) => ({ a, b, mark: 'visited' as const, dashed: true })),
					points: [...labelPts(HEX), { at: HEX_Q, label: 'q', mark: 'active', dir: 'ne' }],
				},
				legend: [
					{ mark: 'visited', label: T[lang].fan },
					{ mark: 'range', label: T[lang].wedge },
					{ mark: 'active', label: T[lang].q },
				],
			},
		};
	},
);
