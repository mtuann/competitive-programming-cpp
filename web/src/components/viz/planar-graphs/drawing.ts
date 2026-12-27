/**
 * Planar drawings for the Planar Graphs And Euler's Formula page: a port of planar_faces from
 * templates/graphs/planar-faces.cpp (exact integers) and the player that runs count_faces of the same file, one edge
 * at a time. Vertices are 1..n as in the template (index 0 of every point list is vertex 1 here: use P(v)).
 */
import template from '../../../../../templates/graphs/planar-faces.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Step } from '../kit/types';
import { fmtPts } from '../engines/geometry/demos/points';
import { cross2, onSegment, orient, segmentsIntersect, sub, type GeoFrame, type GPolygon, type GSegment, type Pt } from '../engines/geometry/types';

export type Edge = [number, number];
export interface Drawing {
	/** pts[v - 1] is vertex v. */
	pts: Pt[];
	/** 1-based endpoints. */
	edges: Edge[];
}

export const CODE = extractBlock(template, 'pair<int, int> count_faces(');
export const L = lineTable(CODE, {
	init: 'int faces = 1, comps = n;',
	join: 'if (a != b) parent[a] = b, --comps;',
	close: 'else ++faces;',
	ret: 'return {faces, comps};',
});

/** The worked example: a square with a diagonal, and a triangle inside one of the halves. V = 7, E = 8, C = 2, F = 4. */
export const EXAMPLE: Drawing = {
	pts: [
		[0, 0],
		[8, 0],
		[8, 8],
		[0, 8],
		[3, 1],
		[5, 1],
		[4, 3],
	],
	edges: [
		[1, 2],
		[2, 3],
		[3, 4],
		[4, 1],
		[1, 3],
		[5, 6],
		[6, 7],
		[7, 5],
	],
};

/** Faces and components by the DSU of count_faces. */
export function countFaces(n: number, edges: Edge[]) {
	const parent = Array.from({ length: n + 1 }, (_, i) => i);
	const find = (v: number): number => (parent[v] === v ? v : (parent[v] = find(parent[v])));
	let faces = 1;
	let comps = n;
	for (const [u, v] of edges) {
		const a = find(u);
		const b = find(v);
		if (a !== b) {
			parent[a] = b;
			comps -= 1;
		} else faces += 1;
	}
	return { faces, comps };
}

export interface Faces {
	faces: number;
	/** left[h]: face on the left of half-edge h (2i: u -> v, 2i + 1: v -> u). Face 0 is the outer one. */
	left: number[];
	/** Twice the area of each face, holes subtracted (area2[0] = 0). */
	area2: number[];
	walks: number[][];
	walkFace: number[];
	/** Twice the signed area of each walk. */
	walkArea: number[];
}

/** Port of planar_faces: sort the half-edges around every vertex, turn to the next one clockwise, sign of the area. */
export function planarFaces({ pts, edges }: Drawing): Faces {
	const P = (v: number) => pts[v - 1];
	const H = 2 * edges.length;
	const from = Array.from({ length: H }, (_, h) => edges[h >> 1][h % 2]);
	const out: number[][] = Array.from({ length: pts.length + 1 }, () => []);
	for (let h = 0; h < H; h += 1) out[from[h]].push(h);
	const nxt = Array<number>(H).fill(0);
	for (let v = 1; v <= pts.length; v += 1) {
		const dir = (h: number) => sub(P(from[h ^ 1]), P(v));
		const lower = (d: Pt) => (d[1] < 0 || (d[1] === 0 && d[0] < 0) ? 1 : 0);
		out[v].sort((g, h) => lower(dir(g)) - lower(dir(h)) || -cross2(dir(g), dir(h)));
		out[v].forEach((h, k) => (nxt[h ^ 1] = out[v][(k + out[v].length - 1) % out[v].length]));
	}
	const walkOf = Array<number>(H).fill(-1);
	const walks: number[][] = [];
	const walkFace: number[] = [];
	const walkArea: number[] = [];
	const area2 = [0];
	for (let s = 0; s < H; s += 1) {
		if (walkOf[s] >= 0) continue;
		const walk: number[] = [];
		let sum = 0;
		for (let h = s; walkOf[h] < 0; h = nxt[h]) {
			walkOf[h] = walks.length;
			walk.push(from[h]);
			sum += cross2(P(from[h]), P(from[h ^ 1]));
		}
		walks.push(walk);
		walkArea.push(sum);
		walkFace.push(sum > 0 ? area2.push(sum) - 1 : 0);
	}
	walks.forEach((walk, k) => {
		if (walkArea[k] > 0) return;
		const q = walk.map(P).reduce((a, b) => (b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a));
		const odd = walks.map(() => false);
		for (let h = 0; h < H; h += 1) {
			let a = P(from[h]);
			let b = P(from[h ^ 1]);
			if (a[0] > b[0]) [a, b] = [b, a];
			if (a[0] <= q[0] && q[0] < b[0] && orient(a, b, q) > 0) odd[walkOf[h]] = !odd[walkOf[h]];
		}
		let best = -1;
		walks.forEach((_, j) => {
			if (odd[j] && walkArea[j] > 0 && (best < 0 || walkArea[j] < walkArea[best])) best = j;
		});
		if (best < 0) return;
		walkFace[k] = walkFace[best];
		area2[walkFace[k]] += walkArea[k];
	});
	return { faces: area2.length, left: walkOf.map((w) => walkFace[w]), area2, walks, walkFace, walkArea };
}

/** null when the drawing is planar, else the key of the error message. */
export function planarError({ pts, edges }: Drawing): string | null {
	const P = (v: number) => pts[v - 1];
	for (let i = 0; i < pts.length; i += 1) for (let j = 0; j < i; j += 1) if (pts[i][0] === pts[j][0] && pts[i][1] === pts[j][1]) return 'samePoint';
	for (let i = 0; i < edges.length; i += 1) {
		const [u, v] = edges[i];
		for (let w = 1; w <= pts.length; w += 1) if (w !== u && w !== v && onSegment(P(u), P(v), P(w))) return 'onEdge';
		for (let j = 0; j < i; j += 1) {
			const [a, b] = edges[j];
			if (Math.min(a, b) === Math.min(u, v) && Math.max(a, b) === Math.max(u, v)) return 'repeat';
			if (a === u || a === v || b === u || b === v) continue;
			if (segmentsIntersect(P(u), P(v), P(a), P(b))) return 'cross';
		}
	}
	return null;
}

const messages = {
	en: {
		start: 'No edge yet: {n} isolated points, so C = {n} pieces and one region, the whole plane. V − E + F = {n} − 0 + 1 = C + 1.',
		join: 'Edge {u}-{v} joins two different pieces: C drops to {c}. It closes no curve, so there is still the same number of regions, F = {f}.',
		close: 'Edge {u}-{v} joins two points of the same piece: it closes a cycle and cuts one region into two. F grows to {f}, C stays {c}.',
		done: 'All edges drawn: V = {n}, E = {m}, C = {c}, so F = E − V + C + 1 = {f}: {b} bounded and the outer one.',
	},
	vi: {
		start: 'Chưa có cạnh nào: {n} điểm rời nhau, nên có C = {n} mảnh và một vùng, cả mặt phẳng. V − E + F = {n} − 0 + 1 = C + 1.',
		join: 'Cạnh {u}-{v} nối hai mảnh khác nhau: C giảm còn {c}. Nó không khép kín đường cong nào, nên số vùng giữ nguyên, F = {f}.',
		close: 'Cạnh {u}-{v} nối hai điểm của cùng một mảnh: nó khép kín một chu trình và cắt một vùng thành hai. F tăng lên {f}, C vẫn là {c}.',
		done: 'Đã vẽ mọi cạnh: V = {n}, E = {m}, C = {c}, nên F = E − V + C + 1 = {f}: {b} mặt bị chặn và mặt ngoài.',
	},
};

const errors = {
	en: {
		integer: 'Points are pairs "x y" of whole numbers separated by commas, for example 0 0, 8 0.',
		count: 'Use 1 to 10 points.',
		range: 'Every coordinate must be an integer from -9 to 9.',
		edge: 'Edges are written u-v with two different point numbers, for example 1-2 2-3 (at most 16).',
		samePoint: 'Two points are at the same place.',
		onEdge: 'An edge passes through another point: split it there into two edges.',
		repeat: 'The same edge is given twice.',
		cross: 'Two edges cross, so this is not a planar drawing: add a point at the crossing and split both edges there.',
	},
	vi: {
		integer: 'Các điểm là những cặp "x y" gồm số nguyên, cách nhau bởi dấu phẩy, ví dụ 0 0, 8 0.',
		count: 'Bạn dùng từ 1 đến 10 điểm.',
		range: 'Mọi tọa độ phải là số nguyên từ -9 đến 9.',
		edge: 'Cạnh viết dạng u-v với hai số thứ tự điểm khác nhau, ví dụ 1-2 2-3 (nhiều nhất 16 cạnh).',
		samePoint: 'Có hai điểm trùng vị trí.',
		onEdge: 'Có một cạnh đi qua một điểm khác: hãy tách nó thành hai cạnh tại điểm đó.',
		repeat: 'Có một cạnh được cho hai lần.',
		cross: 'Có hai cạnh cắt nhau, nên đây không phải là hình vẽ phẳng: hãy thêm một điểm tại giao điểm và tách cả hai cạnh ở đó.',
	},
};

function parse(raw: Record<string, string>): ParseResult<Drawing> {
	const nums = parseNumbers(raw.p ?? '');
	if (nums === null || nums.some((v) => !Number.isInteger(v)) || nums.length % 2) return { ok: false, error: 'integer' };
	if (nums.length < 2 || nums.length > 20) return { ok: false, error: 'count' };
	if (nums.some((v) => Math.abs(v) > 9)) return { ok: false, error: 'range' };
	const pts: Pt[] = [];
	for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
	const edges: Edge[] = [];
	for (const tok of (raw.e ?? '').split(/[\s,;]+/).filter(Boolean)) {
		const m = /^(\d{1,2})-(\d{1,2})$/.exec(tok);
		const [u, v] = m ? [Number(m[1]), Number(m[2])] : [0, 0];
		if (u < 1 || v < 1 || u > pts.length || v > pts.length || u === v) return { ok: false, error: 'edge' };
		edges.push([u, v]);
	}
	if (edges.length > 16) return { ok: false, error: 'edge' };
	const bad = planarError({ pts, edges });
	return bad ? { ok: false, error: bad } : { ok: true, value: { pts, edges } };
}

function random(rnd: () => number): Drawing {
	const pts: Pt[] = [];
	while (pts.length < 7) {
		const p: Pt = [randInt(rnd, 0, 9), randInt(rnd, 0, 9)];
		if (pts.every((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) >= 2)) pts.push(p);
	}
	const edges: Edge[] = [];
	for (let k = 0; k < 40 && edges.length < 9; k += 1) {
		const e: Edge = [randInt(rnd, 1, 7), randInt(rnd, 1, 7)];
		if (e[0] !== e[1] && planarError({ pts, edges: [...edges, e] }) === null) edges.push(e);
	}
	return { pts, edges };
}

const LEG = {
	en: { edge: 'the new edge', face: 'bounded region' },
	vi: { edge: 'cạnh mới', face: 'vùng bị chặn' },
};

export function* drawingSteps(d: Drawing, lang: Lang): Generator<Step<GeoFrame>> {
	const n = d.pts.length;
	const xs = d.pts.map((p) => p[0]);
	const ys = d.pts.map((p) => p[1]);
	const view = { x: [Math.min(...xs) - 1, Math.max(...xs) + 1] as [number, number], y: [Math.min(...ys) - 1, Math.max(...ys) + 1] as [number, number] };
	const frame = (k: number, fresh: boolean): GeoFrame => {
		const sofar = d.edges.slice(0, k);
		const { faces, comps } = countFaces(n, sofar);
		const pf = planarFaces({ pts: d.pts, edges: sofar });
		const polygons: GPolygon[] = pf.walks.filter((_, i) => pf.walkArea[i] > 0).map((w) => ({ pts: w.map((v) => d.pts[v - 1]), mark: 'done' }));
		const segments: GSegment[] = sofar.map(([u, v], i) => ({ a: d.pts[u - 1], b: d.pts[v - 1], mark: fresh && i === k - 1 ? 'active' : undefined }));
		const last = fresh && k ? sofar[k - 1] : null;
		return {
			scene: { points: d.pts.map((at, i) => ({ at, label: `${i + 1}`, mark: last?.includes(i + 1) ? 'active' : undefined })), segments, polygons, view, axes: false },
			stats: [
				{ label: 'V', value: n },
				{ label: 'E', value: k },
				{ label: 'F', value: faces, mark: 'done' },
				{ label: 'C', value: comps },
				{ label: 'V − E + F', value: n - k + faces },
				{ label: 'C + 1', value: comps + 1 },
			],
			legend: [
				{ mark: 'active', label: LEG[lang].edge },
				{ mark: 'done', label: LEG[lang].face },
			],
		};
	};
	yield { state: frame(0, false), line: L.init, msg: 'start', vars: { faces: 1, comps: n }, args: { n } };
	for (let k = 1; k <= d.edges.length; k += 1) {
		const before = countFaces(n, d.edges.slice(0, k - 1));
		const { faces, comps } = countFaces(n, d.edges.slice(0, k));
		const [u, v] = d.edges[k - 1];
		const join = comps < before.comps;
		yield { state: frame(k, true), line: join ? L.join : L.close, msg: join ? 'join' : 'close', vars: { faces, comps }, args: { u, v, f: faces, c: comps } };
	}
	const { faces, comps } = countFaces(n, d.edges);
	yield { state: frame(d.edges.length, false), line: L.ret, msg: 'done', vars: { faces, comps }, args: { n, m: d.edges.length, c: comps, f: faces, b: faces - 1 } };
}

export const drawingDemo: EngineDemo<Drawing, GeoFrame> = {
	id: 'planar',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'p', label: { en: 'Points', vi: 'Các điểm' }, hint: { en: 'x y, x y, … (point 1 first)', vi: 'x y, x y, … (điểm 1 trước)' } },
		{ key: 'e', label: { en: 'Edges', vi: 'Các cạnh' }, hint: { en: 'u-v u-v …, in drawing order', vi: 'u-v u-v …, theo thứ tự vẽ' } },
	],
	example: EXAMPLE,
	random,
	format: (d) => ({ p: fmtPts(d.pts), e: d.edges.map(([u, v]) => `${u}-${v}`).join(' ') }),
	parse,
	run: drawingSteps,
};
