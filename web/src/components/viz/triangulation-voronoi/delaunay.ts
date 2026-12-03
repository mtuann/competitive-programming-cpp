/**
 * Triangulation And Voronoi page: Delaunay triangulation by Lawson's edge flips, on the geometry engine.
 *
 * The flip algorithm is the proof route of the page ("locally Delaunay everywhere means Delaunay"): triangulate the points
 * by a sweep in (x, y) order, then flip every illegal edge until none is left. The template builds the same triangulation
 * by divide and conquer; both use the same in-circle predicate, shown in the code panel. One step per swept point, per
 * illegal edge found, per flip, then the finished triangulation and its Voronoi diagram.
 * Coordinates are integers in −9..9, so every predicate is exact in JavaScript numbers (|det| < 2^53).
 */
import type { Lang, Messages, Step } from '../kit/types';
import { lineFinder, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GCircle, GPoint, GRay, GSegment, GTriangle, Pt } from '../engines/geometry/types';
import { orient } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

/** Code panel: the flip loop around the template's own in-circle test (lines 1-based, matched by needles below). */
export const FLIP_CODE = [
	'// Lawson flips: the proof route (the template merges by divide and conquer instead)',
	'sort the points by (x, y) and triangulate them by a sweep',
	'while (some interior edge ab is illegal) {',
	'    // abc and bad are the two triangles beside ab (abc counter-clockwise)',
	'    if (in_circle(a, b, c, d))       // d strictly inside the circle of abc',
	'        flip ab into cd;              // the triangles become adc and dbc',
	'}',
	'// every circumcircle is empty: this is the Delaunay triangulation',
	'// Voronoi: join the circumcenters of triangles that share an edge',
].join('\n');

/** The worked example: six points; the sweep triangulation needs two flips. */
export const SAMPLE: Pt[] = [
	[-6, -1],
	[-2, 4],
	[-1, -4],
	[1, 1],
	[5, 4],
	[6, -2],
];

export type Tri = [number, number, number];

/** Sign-exact in-circle determinant: > 0 when d is strictly inside the circle of the counter-clockwise a, b, c. */
export function inCircle(a: Pt, b: Pt, c: Pt, d: Pt): number {
	const [ax, ay, bx, by, cx, cy] = [a[0] - d[0], a[1] - d[1], b[0] - d[0], b[1] - d[1], c[0] - d[0], c[1] - d[1]];
	const la = ax * ax + ay * ay;
	const lb = bx * bx + by * by;
	const lc = cx * cx + cy * cy;
	return la * (bx * cy - by * cx) + lb * (cx * ay - cy * ax) + lc * (ax * by - ay * bx);
}

/** Circumcenter and radius of a non-degenerate triangle. */
export function circumcircle(a: Pt, b: Pt, c: Pt): { c: Pt; r: number } {
	const [bx, by, cx, cy] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]];
	const d = 2 * (bx * cy - by * cx);
	const b2 = bx * bx + by * by;
	const c2 = cx * cx + cy * cy;
	const ux = (cy * b2 - by * c2) / d;
	const uy = (bx * c2 - cx * b2) / d;
	return { c: [a[0] + ux, a[1] + uy], r: Math.hypot(ux, uy) };
}

const byXY = (p: Pt[]) => (i: number, j: number) => p[i][0] - p[j][0] || p[i][1] - p[j][1];

/** Convex hull (indices, counter-clockwise, no collinear points: the demo input has no three collinear points). */
export function hullOf(p: Pt[], ids: number[]): number[] {
	const s = [...ids].sort(byXY(p));
	if (s.length < 3) return s;
	const h: number[] = [];
	for (let pass = 0; pass < 2; pass++) {
		const start = h.length;
		for (const i of s) {
			while (h.length >= start + 2 && orient(p[h[h.length - 2]], p[h[h.length - 1]], p[i]) <= 0) h.pop();
			h.push(i);
		}
		h.pop();
		s.reverse();
	}
	return h;
}

export const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Undirected edges of a triangle list, each once, in first-seen order. */
export function edgesOf(tris: Tri[]): [number, number][] {
	const seen = new Set<string>();
	const out: [number, number][] = [];
	for (const t of tris)
		for (let k = 0; k < 3; k++) {
			const [a, b] = [t[k], t[(k + 1) % 3]];
			if (!seen.has(edgeKey(a, b))) seen.add(edgeKey(a, b)), out.push(a < b ? [a, b] : [b, a]);
		}
	return out;
}

/** The first illegal interior edge in a fixed scan order, or null. */
export function findIllegal(p: Pt[], tris: Tri[]): { t: number; s: number; a: number; b: number; c: number; d: number } | null {
	for (let t = 0; t < tris.length; t++)
		for (let k = 0; k < 3; k++) {
			const [a, b, c] = [tris[t][k], tris[t][(k + 1) % 3], tris[t][(k + 2) % 3]];
			for (let s = 0; s < tris.length; s++) {
				if (s === t) continue;
				const j = [0, 1, 2].find((m) => tris[s][m] === b && tris[s][(m + 1) % 3] === a);
				if (j === undefined) continue;
				const d = tris[s][(j + 2) % 3];
				if (inCircle(p[a], p[b], p[c], p[d]) > 0) return { t, s, a, b, c, d };
			}
		}
	return null;
}

/** Sweep triangulation (the starting point of the flips). Yields the triangles after each new point. */
export function* sweep(p: Pt[]): Generator<{ k: number; tris: Tri[]; added: Tri[] }> {
	const order = p.map((_, i) => i).sort(byXY(p));
	const tris: Tri[] = [];
	const [i0, i1, i2] = order;
	const first: Tri = orient(p[i0], p[i1], p[i2]) > 0 ? [i0, i1, i2] : [i0, i2, i1];
	tris.push(first);
	yield { k: i2, tris: [...tris], added: [first] };
	for (let m = 3; m < order.length; m++) {
		const q = order[m];
		const hull = hullOf(p, order.slice(0, m));
		const added: Tri[] = [];
		for (let e = 0; e < hull.length; e++) {
			const [u, v] = [hull[e], hull[(e + 1) % hull.length]];
			if (orient(p[u], p[v], p[q]) < 0) added.push([u, q, v]);
		}
		tris.push(...added);
		yield { k: q, tris: [...tris], added };
	}
}

/** The whole algorithm without steps: the Delaunay triangulation (counter-clockwise triangles) and the flip count. */
export function delaunayByFlips(p: Pt[]): { tris: Tri[]; flips: number; start: Tri[] } {
	let tris: Tri[] = [];
	for (const s of sweep(p)) tris = s.tris;
	const start = tris.map((t) => [...t] as Tri);
	let flips = 0;
	for (let bad = findIllegal(p, tris); bad; bad = findIllegal(p, tris)) {
		const { t, s, a, b, c, d } = bad;
		tris[t] = [a, d, c];
		tris[s] = [d, b, c];
		flips++;
	}
	return { tris, flips, start };
}

/** Voronoi edges of a triangulation: a segment between neighboring circumcenters, a ray for every hull edge. */
export function voronoiOf(p: Pt[], tris: Tri[]): { segments: [Pt, Pt][]; rays: [Pt, Pt][]; centers: Pt[] } {
	const centers = tris.map((t) => circumcircle(p[t[0]], p[t[1]], p[t[2]]).c);
	const left = new Map<string, number>();
	tris.forEach((t, i) => {
		for (let k = 0; k < 3; k++) left.set(`${t[k]}>${t[(k + 1) % 3]}`, i);
	});
	const segments: [Pt, Pt][] = [];
	const rays: [Pt, Pt][] = [];
	for (const [a, b] of edgesOf(tris)) {
		const L = left.get(`${a}>${b}`);
		const R = left.get(`${b}>${a}`);
		if (L !== undefined && R !== undefined) segments.push([centers[L], centers[R]]);
		else {
			const t = (L ?? R)!;
			const [ex, ey] = [p[b][0] - p[a][0], p[b][1] - p[a][1]];
			const dir: Pt = L !== undefined ? [ey, -ex] : [-ey, ex]; // away from the triangle
			rays.push([centers[t], [centers[t][0] + dir[0], centers[t][1] + dir[1]]]);
		}
	}
	return { segments, rays, centers };
}

// ---- the stepped run -----------------------------------------------------------------------------

const text = {
	en: {
		tri: 'triangles so far',
		added: 'triangles added by this point',
		edge: 'the illegal edge ab',
		circle: 'circle of abc, with d strictly inside',
		newEdge: 'the new edge cd',
		empty: 'an empty circumcircle',
		voronoi: 'Voronoi edges (between circumcenters)',
		center: 'Voronoi vertex = circumcenter',
		flips: 'flips',
		triangles: 'triangles',
		edges: 'edges',
	},
	vi: {
		tri: 'các tam giác hiện có',
		added: 'tam giác thêm vào bởi điểm này',
		edge: 'cạnh không hợp lệ ab',
		circle: 'đường tròn của abc, d nằm hẳn bên trong',
		newEdge: 'cạnh mới cd',
		empty: 'một đường tròn ngoại tiếp rỗng',
		voronoi: 'cạnh Voronoi (nối các tâm ngoại tiếp)',
		center: 'đỉnh Voronoi = tâm ngoại tiếp',
		flips: 'số lần lật',
		triangles: 'số tam giác',
		edges: 'số cạnh',
	},
} satisfies Record<Lang, Record<string, string>>;

const name = (i: number) => String.fromCharCode(65 + i); // A, B, C, ...
const num = (v: number) => String(Math.round(v * 100) / 100).replace('-', '−');

export function* flipRun(p: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(FLIP_CODE);
	const L = { sweep: line('triangulate them by a sweep'), loop: line('while (some interior'), test: line('if (in_circle'), flip: line('flip ab into cd'), done: line('every circumcircle is empty'), vor: line('Voronoi: join') };
	const view = { x: [-10, 10] as [number, number], y: [-8, 8] as [number, number] };
	let flips = 0;

	const frame = (tris: Tri[], o: { added?: Tri[]; bad?: { a: number; b: number; c: number; d: number }; fresh?: [number, number]; circles?: GCircle[]; vor?: boolean; legend?: { mark: 'active' | 'visited' | 'bad' | 'done' | 'candidate'; label: string }[] }): GeoFrame => {
		const segments: GSegment[] = [];
		const addedKeys = new Set((o.added ?? []).flatMap((x) => [edgeKey(x[0], x[1]), edgeKey(x[1], x[2]), edgeKey(x[2], x[0])]));
		for (const [a, b] of edgesOf(tris)) {
			const isBad = o.bad && edgeKey(a, b) === edgeKey(o.bad.a, o.bad.b);
			const isFresh = o.fresh && edgeKey(a, b) === edgeKey(o.fresh[0], o.fresh[1]);
			segments.push({ a: p[a], b: p[b], mark: isBad ? 'bad' : isFresh ? 'active' : addedKeys.has(edgeKey(a, b)) ? 'active' : o.vor ? 'muted' : 'visited' });
		}
		const triangles: GTriangle[] = [];
		const rays: GRay[] = [];
		const points: GPoint[] = p.map((at, i) => ({ at, label: name(i), mark: o.bad && i === o.bad.d ? 'bad' : undefined }));
		if (o.vor) {
			const v = voronoiOf(p, tris);
			for (const [a, b] of v.segments) segments.push({ a, b, mark: 'done' });
			for (const [from, through] of v.rays) rays.push({ from, through, mark: 'done' });
			for (const c of v.centers) points.push({ at: c, mark: 'done' });
		}
		return {
			scene: { segments, rays, triangles, points, circles: o.circles ?? [], view },
			stats: [
				{ label: t.triangles, value: tris.length },
				{ label: t.edges, value: edgesOf(tris).length },
				{ label: t.flips, value: flips },
			],
			legend: o.legend ?? [{ mark: 'visited', label: t.tri }],
		};
	};

	let tris: Tri[] = [];
	for (const s of sweep(p)) {
		tris = s.tris;
		yield {
			state: frame(tris, { added: s.added, legend: [{ mark: 'visited', label: t.tri }, { mark: 'active', label: t.added }] }),
			line: L.sweep,
			msg: s.added.length === tris.length ? 'first' : s.added.length === 1 ? 'sweep1' : 'sweep',
			vars: {},
			args: { p: name(s.k), k: s.added.length },
		};
	}

	for (let bad = findIllegal(p, tris); bad; bad = findIllegal(p, tris)) {
		const { t: ti, s: si, a, b, c, d } = bad;
		const cc = circumcircle(p[a], p[b], p[c]);
		yield {
			state: frame(tris, { bad, circles: [{ c: cc.c, r: cc.r, mark: 'bad', fill: false }], legend: [{ mark: 'bad', label: t.edge }, { mark: 'bad', label: t.circle }] }),
			line: L.test,
			msg: 'illegal',
			vars: {},
			args: { a: name(a), b: name(b), c: name(c), d: name(d) },
		};
		tris = tris.map((x) => [...x] as Tri);
		tris[ti] = [a, d, c];
		tris[si] = [d, b, c];
		flips++;
		const c1 = circumcircle(p[a], p[d], p[c]);
		const c2 = circumcircle(p[d], p[b], p[c]);
		yield {
			state: frame(tris, { fresh: [c, d], circles: [{ c: c1.c, r: c1.r, mark: 'candidate', fill: false }, { c: c2.c, r: c2.r, mark: 'candidate', fill: false }], legend: [{ mark: 'active', label: t.newEdge }, { mark: 'candidate', label: t.empty }] }),
			line: L.flip,
			msg: 'flip',
			vars: {},
			args: { a: name(a), b: name(b), c: name(c), d: name(d) },
		};
	}

	yield {
		state: frame(tris, { circles: tris.map((x) => ({ ...circumcircle(p[x[0]], p[x[1]], p[x[2]]), mark: 'candidate' as const, fill: false })), legend: [{ mark: 'visited', label: t.tri }, { mark: 'candidate', label: t.empty }] }),
		line: L.done,
		msg: 'done',
		vars: {},
		args: { k: tris.length, f: flips },
	};
	const v = voronoiOf(p, tris);
	yield {
		state: frame(tris, { vor: true, legend: [{ mark: 'done', label: t.voronoi }, { mark: 'done', label: t.center }] }),
		line: L.vor,
		msg: 'voronoi',
		vars: {},
		args: { v: v.centers.length, e: v.segments.length, r: v.rays.length },
	};
}

export const messages: Messages = {
	en: {
		first: 'Sweep in (x, y) order. The first three points make the first triangle.',
		sweep1: 'Point {p} is to the right of everything so far: join it to the one hull edge it sees (one new triangle). This is a triangulation, but nothing makes it Delaunay yet.',
		sweep: 'Point {p} is to the right of everything so far: join it to every hull edge it sees ({k} new triangles). This is a triangulation, but nothing makes it Delaunay yet.',
		illegal: 'Edge {a}{b} is illegal: {d} lies strictly inside the circle through {a}, {b}, {c}. The quadrilateral {a}{d}{b}{c} is convex, so the other diagonal can replace it.',
		flip: 'Flip {a}{b} into {c}{d}. The two new triangles {a}{d}{c} and {d}{b}{c} have empty circles with respect to each other.',
		done: 'No illegal edge is left after {f} flips: {k} triangles, every circumcircle empty. Locally Delaunay everywhere means Delaunay.',
		voronoi: 'The Voronoi diagram is the dual: {v} vertices (one circumcenter per triangle), {e} finite edges (one per interior edge) and {r} rays (one per hull edge).',
	},
	vi: {
		first: 'Quét theo thứ tự (x, y). Ba điểm đầu tiên tạo tam giác đầu tiên.',
		sweep1: 'Điểm {p} nằm bên phải mọi điểm trước nó: nối nó với cạnh bao lồi duy nhất mà nó nhìn thấy (một tam giác mới). Đây là một phép tam giác phân, nhưng chưa có gì bảo đảm nó là Delaunay.',
		sweep: 'Điểm {p} nằm bên phải mọi điểm trước nó: nối nó với mọi cạnh bao lồi mà nó nhìn thấy ({k} tam giác mới). Đây là một phép tam giác phân, nhưng chưa có gì bảo đảm nó là Delaunay.',
		illegal: 'Cạnh {a}{b} không hợp lệ: {d} nằm hẳn bên trong đường tròn qua {a}, {b}, {c}. Tứ giác {a}{d}{b}{c} lồi, nên đường chéo còn lại có thể thay thế nó.',
		flip: 'Lật {a}{b} thành {c}{d}. Hai tam giác mới {a}{d}{c} và {d}{b}{c} có đường tròn ngoại tiếp rỗng đối với nhau.',
		done: 'Sau {f} lần lật không còn cạnh nào không hợp lệ: {k} tam giác, mọi đường tròn ngoại tiếp đều rỗng. Delaunay cục bộ ở mọi nơi nghĩa là Delaunay.',
		voronoi: 'Sơ đồ Voronoi là đối ngẫu: {v} đỉnh (mỗi tam giác một tâm ngoại tiếp), {e} cạnh hữu hạn (mỗi cạnh trong một cạnh) và {r} tia (mỗi cạnh bao lồi một tia).',
	},
};

export const flipErrors: Messages = {
	en: { ...geoErrors.en, duplicate: 'The points must be distinct.', collinear: 'No three points may lie on one line (this demo keeps the sweep simple; the template handles them).' },
	vi: { ...geoErrors.vi, duplicate: 'Các điểm phải phân biệt.', collinear: 'Không được có ba điểm thẳng hàng (để phần quét của minh họa đơn giản; template vẫn xử lý được).' },
};

export function validPointSet(v: Pt[]): string | null {
	for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (v[i][0] === v[j][0] && v[i][1] === v[j][1]) return 'duplicate';
	for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) if (orient(v[i], v[j], v[k]) === 0) return 'collinear';
	return null;
}

export const flipDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'delaunay-flips',
	code: FLIP_CODE,
	messages,
	errors: flipErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'pairs "x y", 3–8 points, −9..9', vi: 'các cặp "x y", 3–8 điểm, −9..9' } }],
	example: SAMPLE,
	random: (rnd) => {
		for (let tries = 0; tries < 500; tries++) {
			const n = 5 + Math.floor(rnd() * 3);
			const pts: Pt[] = [];
			for (let i = 0; i < n; i++) pts.push([Math.floor(rnd() * 15) - 7 + 0, Math.floor(rnd() * 13) - 6 + 0]);
			if (validPointSet(pts) === null) return pts;
		}
		return SAMPLE;
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 3, 8);
		if (!r.ok) return r;
		const err = validPointSet(r.value);
		return err ? { ok: false, error: err } : r;
	},
	run: (p, lang) => flipRun(p, lang),
};
