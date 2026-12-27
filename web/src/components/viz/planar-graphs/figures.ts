/**
 * Figures of the Planar Graphs And Euler's Formula page (EN and VI import the same functions). figures.test.ts asserts
 * every number the page prints. The river-grid figures (Matrix) are in euler.ts, the player and the faces of a
 * drawing in drawing.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { GPoint, GSegment, GeoFrame, Pt } from '../engines/geometry/types';
import { EXAMPLE, drawingSteps, planarFaces, type Drawing } from './drawing';
import { SAMPLE, WHOLE, eulerCount } from './euler';

export const run = () => collect(drawingSteps(EXAMPLE, 'en'));

/** Step indices of the worked example used by the page (step k = after edge k). */
export const STEP = { start: 0, tree: 3, square: 4, diagonal: 5, inner: 7, triangle: 8 };

/* ------------------------------------------------------------------ overview: the land graph of the sample grid */

const OV = {
	en: { title: 'Land graph of the sample grid', land: 'land cell = vertex', river: 'river cell (not in the graph)', block: '2 × 2 land block', hole: 'the hole around the river', holeL: 'hole', blockL: 'block' },
	vi: { title: 'Đồ thị đất của lưới mẫu', land: 'ô đất = đỉnh', river: 'ô sông (không thuộc đồ thị)', block: 'khối 2 × 2 toàn đất', hole: 'lỗ quanh dòng sông', holeL: 'lỗ', blockL: 'khối' },
};

/** The land graph of the whole 6 x 4 sample grid, drawn at the cell centers (row r at height -r). */
export function overview(lang: Lang): GeoFrame {
	const t = OV[lang];
	const g = SAMPLE;
	const at = (r: number, c: number): Pt => [2 * c, -2 * r];
	const land = (r: number, c: number) => r >= 1 && r <= g.rows && c >= 1 && c <= g.cols && !g.river[r][c];
	const points: GPoint[] = [];
	const segments: GSegment[] = [];
	const river: GSegment[] = [];
	const wet = (r: number, c: number) => g.river[r][c];
	for (let r = 1; r <= g.rows; r += 1)
		for (let c = 1; c <= g.cols; c += 1) {
			points.push({ at: at(r, c), mark: land(r, c) ? undefined : 'bad' });
			if (land(r, c) && land(r, c + 1)) segments.push({ a: at(r, c), b: at(r, c + 1) });
			if (land(r, c) && land(r + 1, c)) segments.push({ a: at(r, c), b: at(r + 1, c) });
			if (wet(r, c) && wet(r, c + 1)) river.push({ a: at(r, c), b: at(r, c + 1), mark: 'bad', dashed: true });
			if (wet(r, c) && wet(r + 1, c)) river.push({ a: at(r, c), b: at(r + 1, c), mark: 'bad', dashed: true });
		}
	// the boundary of the hole, clockwise from (1, 1); (5, 3) is the inner corner of the block below it
	const ring: [number, number][] = [
		[1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [5, 3], [6, 3], [6, 2], [6, 1], [5, 1], [4, 1], [3, 1], [3, 2], [3, 1], [2, 1],
	];
	const e = eulerCount(g, WHOLE);
	return {
		scene: {
			title: t.title,
			points,
			segments: [...segments, ...river],
			polygons: [
				{ pts: ring.map(([r, c]) => at(r, c)), mark: 'candidate' },
				{ pts: [at(5, 3), at(5, 4), at(6, 4), at(6, 3)], mark: 'done' },
			],
			view: { x: [1, 9], y: [-13, -1] },
			grid: false,
		},
		stats: [
			{ label: 'V', value: e.V },
			{ label: 'E', value: e.E },
			{ label: t.blockL, value: e.blocks, mark: 'done' },
			{ label: t.holeL, value: e.hole, mark: 'candidate' },
			{ label: 'C = V − E + ' + t.blockL + ' + ' + t.holeL, value: e.regions },
		],
		legend: [
			{ mark: 'done', label: t.block },
			{ mark: 'candidate', label: t.hole },
			{ mark: 'bad', label: t.river },
		],
	};
}
export const HOLE_WALK_LENGTH = 18;

/* ------------------------------------------------------------------ counterexample: two crossing diagonals */

const CR = {
	en: { title: 'A square with both diagonals', cross: 'crossing point that is not a vertex' },
	vi: { title: 'Hình vuông với cả hai đường chéo', cross: 'giao điểm chưa phải là đỉnh' },
};
/** K4 drawn with crossing diagonals: 4 vertices, 6 edges, 5 visible regions; and the same picture with a vertex at the crossing. */
export const CROSSED = { V: 4, E: 6, C: 1, seen: 5 };
export const SPLIT: Drawing = {
	pts: [
		[0, 0],
		[4, 0],
		[4, 4],
		[0, 4],
		[2, 2],
	],
	edges: [
		[1, 2],
		[2, 3],
		[3, 4],
		[4, 1],
		[1, 5],
		[5, 3],
		[2, 5],
		[5, 4],
	],
};
export function crossing(lang: Lang): GeoFrame {
	const t = CR[lang];
	const p = SPLIT.pts;
	const pair = (a: number, b: number, mark?: Mark): GSegment => ({ a: p[a], b: p[b], mark });
	return {
		scene: {
			title: t.title,
			points: [...p.slice(0, 4).map((at, i) => ({ at, label: `${i + 1}` })), { at: p[4], mark: 'bad' as Mark, label: '?' , dir: 'e' as const }],
			segments: [pair(0, 1), pair(1, 2), pair(2, 3), pair(3, 0), pair(0, 2, 'active'), pair(1, 3, 'active')],
			view: { x: [-1, 5], y: [-1, 5] },
			grid: false,
		},
		legend: [{ mark: 'bad', label: t.cross }],
	};
}

/* ------------------------------------------------------------------ the borders between letters */

export const LETTERS = ['AAB', 'BBA', 'BBB'];
const BO = {
	en: { title: 'Borders of a 3 × 3 canvas', free: 'corner with no border segment', edge: 'border segment' },
	vi: { title: 'Các đường biên của tấm vải 3 × 3', free: 'góc không có đoạn biên nào', edge: 'đoạn biên' },
};
/** V, E, C of the border drawing of a whole canvas, by brute force. */
export function borderCount(a: string[]) {
	const n = a.length;
	const m = a[0].length;
	const id = (i: number, j: number) => i * (m + 1) + j;
	const cell = (i: number, j: number) => (i < 0 || j < 0 || i >= n || j >= m ? '#' : a[i][j]);
	const segs: [number, number, number, number][] = [];
	for (let i = 0; i <= n; i += 1) for (let j = 0; j < m; j += 1) if (cell(i - 1, j) !== cell(i, j)) segs.push([i, j, i, j + 1]);
	for (let i = 0; i < n; i += 1) for (let j = 0; j <= m; j += 1) if (cell(i, j - 1) !== cell(i, j)) segs.push([i, j, i + 1, j]);
	const parent = Array.from({ length: (n + 1) * (m + 1) }, (_, i) => i);
	const find = (v: number): number => (parent[v] === v ? v : (parent[v] = find(parent[v])));
	for (const [i, j, k, l] of segs) parent[find(id(i, j))] = find(id(k, l));
	const C = parent.filter((_, i) => find(i) === i).length;
	const V = parent.length;
	return { V, E: segs.length, C, regions: segs.length - V + C, segs };
}
export function borders(lang: Lang): GeoFrame {
	const t = BO[lang];
	const { segs, V, E, C, regions } = borderCount(LETTERS);
	const at = (i: number, j: number): Pt => [2 * j, -2 * i];
	const used = new Set(segs.flatMap(([i, j, k, l]) => [`${i},${j}`, `${k},${l}`]));
	const points: GPoint[] = [];
	for (let i = 0; i <= 3; i += 1) for (let j = 0; j <= 3; j += 1) points.push({ at: at(i, j), mark: used.has(`${i},${j}`) ? undefined : 'candidate' });
	return {
		scene: {
			title: t.title,
			points,
			segments: segs.map(([i, j, k, l]) => ({ a: at(i, j), b: at(k, l), mark: 'active' })),
			// a one-point polygon draws only its label, so equal neighbors show no line between them
			polygons: LETTERS.flatMap((row, i) => [...row].map((ch, j) => ({ pts: [at(i + 0.5, j + 0.5)], label: ch, fill: false }))),
			view: { x: [-1, 7], y: [-7, 1] },
			grid: false,
		},
		stats: [
			{ label: 'V', value: V },
			{ label: 'E', value: E },
			{ label: 'C', value: C },
			{ label: 'E − V + C', value: regions, mark: 'done' },
		],
		legend: [
			{ mark: 'active', label: t.edge },
			{ mark: 'candidate', label: t.free },
		],
	};
}

/* ------------------------------------------------------------------ faces of the worked example, walked by half-edges */

const FA = {
	en: { title: 'The walks of the face below the diagonal', face: 'the walk with the face on its left', hole: 'the walk around the outside of the triangle' },
	vi: { title: 'Các vòng đi của mặt nằm dưới đường chéo', face: 'vòng đi có mặt đó ở bên trái', hole: 'vòng đi quanh phía ngoài tam giác' },
};
export const exampleFaces = () => planarFaces(EXAMPLE);
/** Pull the segment a -> b by d to its left and shorten both ends, so the arrows of the two directions do not overlap. */
function shifted(a: Pt, b: Pt, d: number): { a: Pt; b: Pt } {
	const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
	const u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
	const n: Pt = [-u[1], u[0]];
	return { a: [a[0] + n[0] * d + u[0] * 2 * d, a[1] + n[1] * d + u[1] * 2 * d], b: [b[0] + n[0] * d - u[0] * 2 * d, b[1] + n[1] * d - u[1] * 2 * d] };
}
/** The face below the diagonal: its outer walk 1-2-3 and the walk around the triangle 5-6-7, both with the face on the left. */
export function faceWalks(lang: Lang): GeoFrame {
	const t = FA[lang];
	const f = exampleFaces();
	const P = (v: number) => EXAMPLE.pts[v - 1];
	const target = f.left[0]; // left of 1 -> 2
	const arrows: GSegment[] = [];
	f.walks.forEach((w, k) => {
		if (f.walkFace[k] !== target) return;
		w.forEach((v, i) => arrows.push({ ...shifted(P(v), P(w[(i + 1) % w.length]), 0.22), mark: f.walkArea[k] > 0 ? 'active' : 'candidate', arrow: true }));
	});
	return {
		scene: {
			title: t.title,
			points: EXAMPLE.pts.map((at, i) => ({ at, label: `${i + 1}`, dir: i === 6 ? ('n' as const) : i >= 4 ? ('s' as const) : ([ 'sw', 'se', 'ne', 'nw' ] as const)[i] })),
			segments: [...EXAMPLE.edges.map(([u, v]) => ({ a: P(u), b: P(v) })), ...arrows],
			view: { x: [-1, 9], y: [-1, 9] },
			axes: false,
		},
		legend: [
			{ mark: 'active', label: t.face },
			{ mark: 'candidate', label: t.hole },
		],
	};
}

/* ------------------------------------------------------------------ minimum cut = shortest path in the dual */

/** Vertices 1..6 of a 3 x 2 grid drawing, undirected capacities, s = 1, t = 6. */
export const NET = {
	pts: [
		[0, 0],
		[3, 0],
		[6, 0],
		[0, 3],
		[3, 3],
		[6, 3],
	] as Pt[],
	edges: [
		[1, 2, 3],
		[2, 3, 2],
		[1, 4, 4],
		[4, 5, 1],
		[5, 6, 5],
		[2, 5, 2],
		[3, 6, 2],
	] as [number, number, number][],
	s: 1,
	t: 6,
};
/** Dual distances from side A of the outer face (above) to every face; B is the side below. Faces: A, L, R, B. */
export function dualNet() {
	// edge -> the two faces it separates, read off the drawing
	const sep: [string, string][] = [['L', 'B'], ['R', 'B'], ['A', 'L'], ['A', 'L'], ['A', 'R'], ['L', 'R'], ['R', 'B']];
	const dist: Record<string, number> = { A: 0, L: Infinity, R: Infinity, B: Infinity };
	for (let k = 0; k < 4; k += 1)
		NET.edges.forEach(([, , c], i) => {
			const [x, y] = sep[i];
			dist[y] = Math.min(dist[y], dist[x] + c);
			dist[x] = Math.min(dist[x], dist[y] + c);
		});
	return { sep, dist };
}
/** Minimum s-t cut by trying every vertex subset. */
export function bruteCut() {
	let best = Infinity;
	let side: number[] = [];
	for (let mask = 0; mask < 64; mask += 1) {
		const has = (v: number) => (mask >> (v - 1)) & 1;
		if (!has(NET.s) || has(NET.t)) continue;
		const c = NET.edges.reduce((s, [u, v, w]) => s + (has(u) !== has(v) ? w : 0), 0);
		if (c < best) {
			best = c;
			side = [1, 2, 3, 4, 5, 6].filter(has);
		}
	}
	return { best, side };
}
const DU = {
	en: { title: 'A cut is a path in the dual', path: 'dual path A–L–B', s: 'source side of the cut', cap: 'cut edges' },
	vi: { title: 'Một lát cắt là một đường đi trong đồ thị đối ngẫu', path: 'đường đi đối ngẫu A–L–B', s: 'phía nguồn của lát cắt', cap: 'các cạnh bị cắt' },
};
export function dualFigure(lang: Lang): GeoFrame {
	const t = DU[lang];
	const { side } = bruteCut();
	const P = (v: number) => NET.pts[v - 1];
	return {
		scene: {
			title: t.title,
			points: [
				...NET.pts.map((at, i) => ({ at, label: i + 1 === NET.s ? '1 = s' : i + 1 === NET.t ? '6 = t' : `${i + 1}`, mark: side.includes(i + 1) ? ('visited' as Mark) : undefined, dir: (i < 3 ? 's' : 'n') as 's' | 'n' })),
				{ at: [1.5, 5] as Pt, label: 'A', mark: 'candidate' as Mark },
				{ at: [1.5, 1.5] as Pt, label: 'L', mark: 'candidate' as Mark },
				{ at: [4.5, 1.5] as Pt, label: 'R', mark: 'candidate' as Mark },
				{ at: [1.5, -2] as Pt, label: 'B', mark: 'candidate' as Mark },
			],
			segments: [
				...NET.edges.map(([u, v, c]) => ({ a: P(u), b: P(v), label: `${c}`, mark: side.includes(u) !== side.includes(v) ? ('bad' as Mark) : undefined })),
				{ a: [1.5, 5] as Pt, b: [1.5, 1.5] as Pt, mark: 'candidate' as Mark, dashed: true },
				{ a: [1.5, 1.5] as Pt, b: [1.5, -2] as Pt, mark: 'candidate' as Mark, dashed: true },
			],
			view: { x: [-1, 8], y: [-3, 6] },
			grid: false,
		},
		legend: [
			{ mark: 'candidate', label: t.path },
			{ mark: 'bad', label: t.cap },
			{ mark: 'visited', label: t.s },
		],
	};
}

/* ------------------------------------------------------------------ numbers of How Far It Scales */

/** Points left after removing repeats when k river cells are 4-connected: at most k + (3k + 1) + (2k + 2). */
export const spoiledBound = (k: number) => 6 * k + 3;
export function scale() {
	const k = 100001;
	const depth = Math.ceil(Math.log2(200000)) + 1; // nodes on one root-to-leaf path
	const nodes = spoiledBound(k) * depth;
	return { points: spoiledBound(k), depth, nodes, bytes: nodes * 12, flood: 4e10 * 1e5, visits: 8 * 4 * depth * 1e5 };
}
