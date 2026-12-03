/**
 * Figures and printed numbers of the Triangulation And Voronoi page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { circumcircle, delaunayByFlips, edgesOf, flipDemo, flipErrors, inCircle, SAMPLE, voronoiOf, type Tri } from './delaunay';
import { area2, EAR_SAMPLE, earClipping, earDemo } from './ear';

export { flipDemo, earDemo, SAMPLE, EAR_SAMPLE };

const steps = () => collect(flipDemo.run(SAMPLE, 'en'));
const earSteps = () => collect(earDemo.run(EAR_SAMPLE, 'en'));
const nth = (s: Step<GeoFrame>[], msg: string, k = 0) => s.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[k] ?? -1;

/** Step indices of the Delaunay worked example. */
export function workedSteps() {
	const s = steps();
	return {
		swept: nth(s, 'illegal', 0) - 1,
		illegal1: nth(s, 'illegal', 0),
		flip1: nth(s, 'flip', 0),
		illegal2: nth(s, 'illegal', 1),
		flip2: nth(s, 'flip', 1),
		done: nth(s, 'done'),
		voronoi: nth(s, 'voronoi'),
		total: s.length,
	};
}

const dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Kruskal on a list of edges; returns the total length. */
export function mstWeight(p: Pt[], edges: [number, number][]): number {
	const par = p.map((_, i) => i);
	const find = (x: number): number => (par[x] === x ? x : (par[x] = find(par[x])));
	let w = 0;
	for (const [a, b] of [...edges].sort((e, f) => dist(p[e[0]], p[e[1]]) - dist(p[f[0]], p[f[1]])))
		if (find(a) !== find(b)) (par[find(a)] = find(b)), (w += dist(p[a], p[b]));
	return w;
}

export const allPairs = (n: number) => {
	const out: [number, number][] = [];
	for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) out.push([a, b]);
	return out;
};

/** The numbers the worked example prints. */
export function workedNumbers() {
	const r = delaunayByFlips(SAMPLE);
	const v = voronoiOf(SAMPLE, r.tris);
	const s = steps();
	return {
		n: SAMPLE.length,
		sweepSteps: s.filter((x) => x.msg.startsWith('sweep') || x.msg === 'first').length,
		flips: r.flips,
		triangles: r.tris.length,
		edges: edgesOf(r.tris).length,
		hull: 5,
		voronoiVertices: v.centers.length,
		voronoiSegments: v.segments.length,
		voronoiRays: v.rays.length,
		steps: s.length,
		mstDelaunay: mstWeight(SAMPLE, edgesOf(r.tris)),
		mstAll: mstWeight(SAMPLE, allPairs(SAMPLE.length)),
		mstSweep: mstWeight(SAMPLE, edgesOf(r.start)),
	};
}

// ---- overview: points, Delaunay, Voronoi, one empty circle ----------------------------------------

const ovText = {
	en: { del: 'Delaunay edges', vor: 'Voronoi edges', circle: 'the empty circumcircle of one triangle', site: 'its center is a Voronoi vertex' },
	vi: { del: 'cạnh Delaunay', vor: 'cạnh Voronoi', circle: 'đường tròn ngoại tiếp rỗng của một tam giác', site: 'tâm của nó là một đỉnh Voronoi' },
} satisfies Record<Lang, Record<string, string>>;

const label = (i: number) => String.fromCharCode(65 + i);

function* overviewRun(_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = ovText[lang];
	const { tris } = delaunayByFlips(SAMPLE);
	const v = voronoiOf(SAMPLE, tris);
	// the triangle around the interior point D whose circle fits the view best
	const k = tris.findIndex((x) => x.includes(3) && x.includes(0));
	const cc = circumcircle(SAMPLE[tris[k][0]], SAMPLE[tris[k][1]], SAMPLE[tris[k][2]]);
	const segments: GSegment[] = edgesOf(tris).map(([a, b]) => ({ a: SAMPLE[a], b: SAMPLE[b], mark: 'visited' }));
	for (const [a, b] of v.segments) segments.push({ a, b, mark: 'done', dashed: true });
	const points: GPoint[] = SAMPLE.map((at, i) => ({ at, label: label(i) }));
	points.push({ at: cc.c, mark: 'active' });
	yield {
		state: {
			scene: {
				segments,
				rays: v.rays.map(([from, through]) => ({ from, through, mark: 'done' as const, dashed: true })),
				circles: [{ c: cc.c, r: cc.r, mark: 'active', fill: false }],
				points,
				view: { x: [-10, 10], y: [-8, 8] },
			},
			legend: [
				{ mark: 'visited', label: t.del },
				{ mark: 'done', label: t.vor },
				{ mark: 'active', label: t.circle },
			],
		},
		line: 1,
		msg: 'overview',
		vars: {},
		args: { a: label(tris[k][0]), b: label(tris[k][1]), c: label(tris[k][2]) },
	};
}

const ovMessages: Messages = {
	en: { overview: 'Six sites. Solid: the Delaunay triangulation; dashed: the Voronoi diagram, its dual. The circle through {a}, {b}, {c} contains no site, and its center is the Voronoi vertex where the cells of {a}, {b} and {c} meet.' },
	vi: { overview: 'Sáu điểm gốc. Nét liền: phép tam giác phân Delaunay; nét đứt: sơ đồ Voronoi, đối ngẫu của nó. Đường tròn qua {a}, {b}, {c} không chứa điểm gốc nào, và tâm của nó là đỉnh Voronoi nơi ba ô của {a}, {b}, {c} gặp nhau.' },
};

/** One static frame (used only with GeometryFrame). */
export const overviewDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'delaunay-overview',
	code: '// Delaunay and Voronoi',
	messages: ovMessages,
	errors: flipErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
	example: SAMPLE,
	random: () => SAMPLE,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: SAMPLE }),
	run: (p, lang) => overviewRun(p, lang),
};

// ---- counterexample: an arbitrary triangulation can miss the MST ---------------------------------------

/** A flat kite: the long diagonal AB is illegal, and the MST needs the short one, CD. */
export const KITE: Pt[] = [
	[-4, 0],
	[4, 0],
	[0, 1],
	[0, -1],
];
export const KITE_BAD: Tri[] = [
	[0, 1, 2],
	[1, 0, 3],
];

export function counterNumbers() {
	const all = allPairs(4);
	const cc = circumcircle(KITE[0], KITE[1], KITE[2]);
	const good = delaunayByFlips(KITE).tris;
	return {
		inside: inCircle(KITE[0], KITE[1], KITE[2], KITE[3]) > 0,
		center: cc.c,
		radius: cc.r,
		mstAll: mstWeight(KITE, all),
		mstBad: mstWeight(KITE, edgesOf(KITE_BAD)),
		delaunayHasCD: edgesOf(good).some(([a, b]) => (a === 2 && b === 3) || (a === 3 && b === 2)),
	};
}

const cxText = {
	en: { bad: 'the long diagonal AB and the circle of ABC, which contains D', mst: 'the MST: CD, AC and BC' },
	vi: { bad: 'đường chéo dài AB và đường tròn của ABC, chứa D', mst: 'cây khung nhỏ nhất: CD, AC và BC' },
} satisfies Record<Lang, Record<string, string>>;

function* counterRun(_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	const cc = circumcircle(KITE[0], KITE[1], KITE[2]);
	yield {
		state: {
			scene: {
				segments: [
					{ a: KITE[0], b: KITE[1], mark: 'bad' },
					{ a: KITE[0], b: KITE[3], mark: 'visited' },
					{ a: KITE[1], b: KITE[3], mark: 'visited' },
					{ a: KITE[0], b: KITE[2], mark: 'done' },
					{ a: KITE[1], b: KITE[2], mark: 'done' },
					{ a: KITE[2], b: KITE[3], mark: 'done', dashed: true },
				],
				circles: [{ c: cc.c, r: cc.r, mark: 'bad', fill: false }],
				points: KITE.map((at, i) => ({ at, label: label(i), dir: i === 3 ? ('s' as const) : ('n' as const), mark: i === 3 ? ('bad' as const) : undefined })),
				view: { x: [-9, 9], y: [-16, 2] },
			},
			legend: [
				{ mark: 'bad', label: t.bad },
				{ mark: 'done', label: t.mst },
			],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: {},
	};
}

const counterMessages: Messages = {
	en: { counter: 'Triangulating the kite with the long diagonal AB is legal as a triangulation, but D lies inside the circle of ABC. The minimum spanning tree uses the short diagonal CD (dashed), which this triangulation does not contain: Kruskal on its edges finds a heavier tree.' },
	vi: { counter: 'Chia cái diều bằng đường chéo dài AB vẫn là một phép tam giác phân, nhưng D nằm trong đường tròn của ABC. Cây khung nhỏ nhất dùng đường chéo ngắn CD (nét đứt), cạnh mà phép chia này không có: Kruskal trên các cạnh của nó tìm ra một cây nặng hơn.' },
};

export const counterDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'delaunay-counter',
	code: '// a triangulation that is not Delaunay',
	messages: counterMessages,
	errors: flipErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
	example: KITE,
	random: () => KITE,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: KITE }),
	run: (p, lang) => counterRun(p, lang),
};

// ---- ear clipping -----------------------------------------------------------------------------------

export function earWorked() {
	const s = earSteps();
	const tris = earClipping(EAR_SAMPLE);
	const sum = tris.reduce((acc, t) => acc + area2([EAR_SAMPLE[t[0]], EAR_SAMPLE[t[1]], EAR_SAMPLE[t[2]]]), 0);
	return {
		straight: s.findIndex((x) => x.msg === 'straight'),
		blocked: s.findIndex((x) => x.msg === 'blocked'),
		reflex: s.findIndex((x) => x.msg === 'reflex'),
		firstClip: s.findIndex((x) => x.msg === 'clip'),
		last: s.length - 1,
		steps: s.length,
		skips: s.filter((x) => x.msg === 'reflex' || x.msg === 'straight' || x.msg === 'blocked').length,
		clips: s.filter((x) => x.msg === 'clip').length,
		triangles: tris.length,
		area: area2(EAR_SAMPLE) / 2,
		sumArea: sum / 2,
		msgs: s.map((x) => x.msg),
	};
}

// ---- numbers of How Far It Scales ---------------------------------------------------------------------

export function scaleNumbers() {
	const n = 200000;
	return {
		n,
		pairs: (n * (n - 1)) / 2,           // edges of the complete graph
		delaunayEdges: 3 * n - 6,          // the most a planar triangulation can have
		sortSteps: Math.round(n * Math.log2(n)),
		bytesPerEdge: 4 * (4 + 4),         // 4 records, each an int onext and an int origin
		edgeMB: (3 * n * 4 * 8) / 1e6,
		incircleBound: 192,                // |det| <= 192 C^4 after translating by d
		safeC: Math.floor(Math.pow(2 ** 127 / 192, 0.25)),
		llC: Math.floor(Math.pow(2 ** 63 / 192, 0.25)),
	};
}
