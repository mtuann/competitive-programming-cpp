/**
 * 3D Convex Hull page: the O(n^2) incremental algorithm on the geometry engine, drawn as a parallel projection.
 * The code panel is `convex_hull_3d` from templates/geometry/convex-hull-3d.cpp; the demo makes the same decisions
 * (exact integers, |coordinates| <= 9). Three steps per outside point: the faces it sees, the horizon, the new faces.
 */
import template from '../../../../../templates/geometry/convex-hull-3d.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { GeoFrame, GPolygon, GSegment, Pt } from '../engines/geometry/types';

export const HULL_CODE = extractBlock(template, 'Hull3 convex_hull_3d(const');

export type P3 = [number, number, number];
export type Face = [number, number, number];
export interface HullInput {
	pts: P3[];
	yaw: number;
}

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const crossV = (u: P3, v: P3): P3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export const dotV = (u: P3, v: P3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
export const normal = (a: P3, b: P3, c: P3): P3 => crossV(sub(b, a), sub(c, a));
/** The template's vol6: > 0 when d sees the face a b c. */
export const vol6 = (a: P3, b: P3, c: P3, d: P3) => dotV(normal(a, b, c), sub(d, a));
const isZero = (v: P3) => v[0] === 0 && v[1] === 0 && v[2] === 0;

/** The first loop of the template: a tetrahedron moved to the front of the insertion order. */
export function startOrder(p: P3[]): { id: number[]; dim: number } {
	const id = p.map((_, i) => i);
	let dim = 0;
	for (let i = 1; i < p.length && dim < 3; i++) {
		const q = p[id[i]];
		const grows =
			dim === 0 ? !isZero(sub(q, p[id[0]])) : dim === 1 ? !isZero(normal(p[id[0]], p[id[1]], q)) : vol6(p[id[0]], p[id[1]], p[id[2]], q) !== 0;
		if (grows) dim++, ([id[dim], id[i]] = [id[i], id[dim]]);
	}
	if (dim === 3 && vol6(p[id[0]], p[id[1]], p[id[2]], p[id[3]]) > 0) [id[1], id[2]] = [id[2], id[1]];
	return { id, dim };
}

export const firstFaces = ([a, b, c, d]: number[]): Face[] => [
	[a, b, c],
	[b, a, d],
	[c, b, d],
	[a, c, d],
];

/** One insertion: the faces q sees, the faces that stay, the horizon edges, in the template's order. `sees` may be inexact. */
export function insert(faces: Face[], q: number, sees: (f: Face, q: number) => boolean) {
	const seen = faces.filter((f) => sees(f, q));
	const keep = faces.filter((f) => !sees(f, q));
	const edges = new Set(seen.flatMap((f) => [0, 1, 2].map((k) => `${f[k]},${f[(k + 1) % 3]}`)));
	const horizon: [number, number][] = [];
	for (const f of seen)
		for (let k = 0; k < 3; k++) {
			const [u, v] = [f[k], f[(k + 1) % 3]];
			if (!edges.has(`${v},${u}`)) horizon.push([u, v]);
		}
	return { seen, keep, horizon, fresh: horizon.map(([u, v]): Face => [u, v, q]) };
}

export function hull3(p: P3[], sees = (f: Face, q: number) => vol6(p[f[0]], p[f[1]], p[f[2]], p[q]) > 0): { dim: number; faces: Face[] } {
	const { id, dim } = startOrder(p);
	if (dim < 3) return { dim, faces: [] };
	let faces = firstFaces(id);
	for (const q of id.slice(4)) {
		const s = insert(faces, q, sees);
		if (s.seen.length) faces = [...s.keep, ...s.fresh];
	}
	return { dim, faces };
}

export const areaOf = (p: P3[], faces: Face[]) => faces.reduce((s, f) => s + Math.sqrt(dotV(normal(p[f[0]], p[f[1]], p[f[2]]), normal(p[f[0]], p[f[1]], p[f[2]]))) / 2, 0);
export const volume6 = (p: P3[], faces: Face[]) => faces.reduce((s, f) => s - vol6(p[f[0]], p[f[1]], p[f[2]], p[0]), 0);

/** Every directed edge once and its reverse once. */
export function isClosed(faces: Face[]): boolean {
	const e = faces.flatMap((f) => [0, 1, 2].map((k) => `${f[k]},${f[(k + 1) % 3]}`));
	const s = new Set(e);
	return s.size === e.length && e.every((x) => s.has(x.split(',').reverse().join(',')));
}

/** Real corners, edges and facets after merging coplanar triangles (the template's true_faces). */
export function trueFaces(p: P3[], faces: Face[]) {
	const key = (f: Face) => {
		const n = normal(p[f[0]], p[f[1]], p[f[2]]);
		const g = n.reduce((a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }, 0);
		const m = n.map((v) => v / g) as P3;
		return `${m}|${dotV(m, p[f[0]])}`;
	};
	const at = new Map<number, Set<string>>();
	for (const f of faces) for (const v of f) at.set(v, (at.get(v) ?? new Set()).add(key(f)));
	const facets = new Set(faces.map(key)).size;
	const vertices = [...at.values()].filter((s) => s.size >= 3).length;
	return { vertices, facets, edges: vertices + facets - 2 };
}

// ---- drawing --------------------------------------------------------------------------------------------------

const PITCH = (22 * Math.PI) / 180;
const r2 = (v: number) => Math.round(v * 100) / 100 + 0;
/** Parallel projection: x to the right and y away from the viewer when yaw = 0, z up, seen from above. */
export function project(q: P3, yaw: number): Pt {
	const t = (yaw * Math.PI) / 180;
	const right = q[0] * Math.cos(t) + q[1] * Math.sin(t);
	const away = -q[0] * Math.sin(t) + q[1] * Math.cos(t);
	return [r2(right), r2(q[2] * Math.cos(PITCH) + away * Math.sin(PITCH))];
}
/** Does the outside of a face with this normal look at the viewer? */
export function facesViewer(n: P3, yaw: number): boolean {
	const t = (yaw * Math.PI) / 180;
	return dotV(n, [Math.sin(t) * Math.cos(PITCH), -Math.cos(t) * Math.cos(PITCH), Math.sin(PITCH)]) > 1e-9;
}

export function drawHull(p: P3[], yaw: number, faces: Face[], faceMark: (f: Face) => Mark | undefined, pointMark: (i: number) => Mark | undefined, extra: GSegment[] = []) {
	const at = p.map((q) => project(q, yaw));
	const front = (f: Face) => facesViewer(normal(p[f[0]], p[f[1]], p[f[2]]), yaw);
	const polygons: GPolygon[] = [];
	const edges = new Map<string, boolean>();
	for (const f of faces) {
		const m = faceMark(f);
		if (m || front(f)) polygons.push({ pts: f.map((v) => at[v]), mark: m });
		for (let k = 0; k < 3; k++) {
			const [u, v] = [f[k], f[(k + 1) % 3]].sort((a, b) => a - b);
			edges.set(`${u},${v}`, (edges.get(`${u},${v}`) ?? false) || front(f));
		}
	}
	polygons.sort((a, b) => Number(!!a.mark) - Number(!!b.mark));
	const segments: GSegment[] = [...edges].filter(([, f]) => !f).map(([e]) => {
		const [u, v] = e.split(',').map(Number);
		return { a: at[u], b: at[v], dashed: true };
	});
	const [xs, ys] = [at.map((q) => q[0]), at.map((q) => q[1])];
	const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
	const pad = 0.14 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
	return {
		polygons,
		segments: [...segments, ...extra],
		points: at.map((q, i) => ({ at: q, label: `${i}`, mark: pointMark(i), dir: (q[1] >= mid[1] ? (q[0] >= mid[0] ? 'ne' : 'nw') : q[0] >= mid[0] ? 'se' : 'sw') as 'ne' })),
		grid: false,
		axes: false,
		view: { x: [Math.min(...xs) - pad, Math.max(...xs) + pad] as Pt, y: [Math.min(...ys) - pad, Math.max(...ys) + pad] as Pt },
	};
}

// ---- the demo ---------------------------------------------------------------------------------------------------

/** The worked example: the corners of a cube of side 6 and one inner point, in this insertion order. */
export const SAMPLE: HullInput = {
	pts: [
		[0, 0, 0],
		[6, 0, 0],
		[0, 6, 0],
		[0, 0, 6],
		[1, 1, 2],
		[6, 6, 0],
		[6, 6, 6],
		[6, 0, 6],
		[0, 6, 6],
	],
	yaw: 25,
};

const text = {
	en: { tri: 'triangles', seen: 'seen by the new point', horizon: 'horizon edges', point: 'new point', gone: 'triangle the new point sees', fresh: 'new triangle', edge: 'horizon edge', hull: 'hull', list: 'triangles (counter-clockwise from outside)', back: 'dashed: edges on the far side' },
	vi: { tri: 'số tam giác', seen: 'số mặt điểm mới nhìn thấy', horizon: 'số cạnh chân trời', point: 'điểm mới', gone: 'tam giác mà điểm mới nhìn thấy', fresh: 'tam giác mới', edge: 'cạnh chân trời', hull: 'bao lồi', list: 'các tam giác (ngược chiều kim đồng hồ nhìn từ ngoài)', back: 'nét đứt: cạnh ở phía sau' },
} satisfies Record<Lang, Record<string, string>>;

const same = (a: Face, b: Face) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

export function* hullRun({ pts, yaw }: HullInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(HULL_CODE);
	const L = { first: line('H.faces = {{a, b, c}'), sees: line('for (auto& f : H.faces) (vol6('), none: line('if (seen.empty()) continue;'), edge: line('if (stamp['), swap: line('H.faces.swap(keep);'), ret: HULL_CODE.split('\n').findLastIndex((x) => x.includes('return H;')) + 1 };
	const { id } = startOrder(pts);
	let faces = firstFaces(id);
	const done = new Set(id.slice(0, 4));
	const frame = (o: { q?: number; list?: Face[]; bad?: Face[]; fresh?: Face[]; horizon?: [number, number][]; seen?: number; final?: boolean }): GeoFrame => {
		const list = o.list ?? faces;
		const mark = (f: Face): Mark | undefined => (o.final ? 'done' : o.bad?.some((g) => same(f, g)) ? 'bad' : o.fresh?.some((g) => same(f, g)) ? 'done' : undefined);
		const at = pts.map((q) => project(q, yaw));
		const extra: GSegment[] = (o.horizon ?? []).map(([u, v]) => ({ a: at[u], b: at[v], mark: 'candidate' }));
		const scene = drawHull(pts, yaw, list, (f) => (o.final ? undefined : mark(f)), (i) => (i === o.q ? 'active' : done.has(i) || o.final ? undefined : 'muted'), extra);
		return {
			scene,
			panels: [{ title: t.list, items: list.map((f) => ({ text: f.join(' '), mark: o.final ? undefined : mark(f) })) }],
			stats: [
				{ label: t.tri, value: list.length },
				...(o.seen !== undefined ? [{ label: t.seen, value: o.seen }] : []),
				...(o.horizon ? [{ label: t.horizon, value: o.horizon.length }] : []),
			],
			legend: o.final
				? undefined
				: [
						...(o.q !== undefined ? [{ mark: 'active' as Mark, label: t.point }] : []),
						...(o.bad?.length ? [{ mark: 'bad' as Mark, label: t.gone }] : []),
						...(o.horizon?.length ? [{ mark: 'candidate' as Mark, label: t.edge }] : []),
						...(o.fresh?.length ? [{ mark: 'done' as Mark, label: t.fresh }] : []),
					],
		};
	};
	yield { state: frame({}), line: L.first, msg: 'start', vars: { n: pts.length }, args: { ids: id.slice(0, 4).join(', ') } };
	for (const q of id.slice(4)) {
		const sees = (f: Face) => vol6(pts[f[0]], pts[f[1]], pts[f[2]], pts[q]) > 0;
		const flat = faces.filter((f) => vol6(pts[f[0]], pts[f[1]], pts[f[2]], pts[q]) === 0).length;
		const s = insert(faces, q, sees);
		if (!s.seen.length) {
			done.add(q);
			yield { state: frame({ q, seen: 0 }), line: L.none, msg: flat ? 'on' : 'inside', vars: { q }, args: { p: q } };
			continue;
		}
		yield { state: frame({ q, bad: s.seen, seen: s.seen.length }), line: L.sees, msg: flat ? 'seen.flat' : 'seen', vars: { q }, args: { p: q, k: s.seen.length, m: faces.length, flat } };
		yield { state: frame({ q, list: s.keep, horizon: s.horizon, seen: s.seen.length }), line: L.edge, msg: 'horizon', vars: { q }, args: { p: q, h: s.horizon.length, edges: s.horizon.map(([u, v]) => `${u}→${v}`).join(', ') } };
		const before = faces.length;
		faces = [...s.keep, ...s.fresh];
		done.add(q);
		yield { state: frame({ q, fresh: s.fresh }), line: L.swap, msg: 'new', vars: { q }, args: { p: q, h: s.fresh.length, before, k: s.seen.length, after: faces.length } };
	}
	const T = trueFaces(pts, faces);
	const num = (v: number) => (lang === 'vi' ? String(r2(v)).replace('.', ',') : String(r2(v)));
	yield { state: frame({ final: true }), line: L.ret, msg: 'done', vars: {}, args: { f: faces.length, v: T.vertices, e: T.edges, m: T.facets, area: num(areaOf(pts, faces)), vol: num(volume6(pts, faces) / 6) } };
}

export const messages: Messages = {
	en: {
		start: '{n} points. The first four that are not in one plane ({ids}) form a tetrahedron: four triangles, each counter-clockwise seen from outside.',
		inside: 'Point {p} sees no triangle: it is inside the hull. Nothing changes.',
		on: 'Point {p} sees no triangle (it lies in the plane of one): it is on the surface. Nothing changes.',
		seen: 'Point {p} sees {k} of the {m} triangles (volume > 0). They will be deleted.',
		'seen.flat': 'Point {p} sees {k} of the {m} triangles (volume > 0). It is in the plane of {flat} more (volume = 0): those stay.',
		horizon: 'After the deletion the border of the hole is a closed chain of {h} horizon edges: {edges}.',
		new: 'Each horizon edge and point {p} give one new triangle: {before} − {k} + {h} = {after} triangles.',
		done: 'The hull has {f} triangles. Coplanar triangles merged, it has {v} corners, {e} edges and {m} facets. Area {area}, volume {vol}.',
	},
	vi: {
		start: '{n} điểm. Bốn điểm đầu tiên không cùng nằm trên một mặt phẳng ({ids}) tạo thành một tứ diện: bốn tam giác, mỗi tam giác ngược chiều kim đồng hồ khi nhìn từ ngoài.',
		inside: 'Điểm {p} không nhìn thấy tam giác nào: nó nằm trong bao lồi. Không đổi gì.',
		on: 'Điểm {p} không nhìn thấy tam giác nào (nó nằm trên mặt phẳng của một tam giác): nó ở trên bề mặt. Không đổi gì.',
		seen: 'Điểm {p} nhìn thấy {k} trong {m} tam giác (thể tích > 0). Các tam giác đó sẽ bị xóa.',
		'seen.flat': 'Điểm {p} nhìn thấy {k} trong {m} tam giác (thể tích > 0). Nó nằm trên mặt phẳng của {flat} tam giác khác (thể tích = 0): các tam giác này được giữ lại.',
		horizon: 'Sau khi xóa, viền của lỗ hổng là một vòng kín gồm {h} cạnh chân trời: {edges}.',
		new: 'Mỗi cạnh chân trời cùng với điểm {p} tạo ra một tam giác mới: {before} − {k} + {h} = {after} tam giác.',
		done: 'Bao lồi có {f} tam giác. Gộp các tam giác đồng phẳng lại thì có {v} đỉnh, {e} cạnh và {m} mặt. Diện tích {area}, thể tích {vol}.',
	},
};

export const hullErrors: Messages = {
	en: {
		integer: 'Use whole numbers only, as triples "x y z" separated by commas.',
		triple: 'The number of values must be a multiple of 3: each point is a triple "x y z".',
		count: 'Enter 4 to 10 points.',
		range: 'Every coordinate must be an integer from -9 to 9.',
		flat: 'All points lie in one plane: there is no solid. Move at least one point off the plane.',
		yaw: 'The rotation is one whole number from 0 to 359 (degrees).',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên, theo từng bộ ba "x y z" cách nhau bởi dấu phẩy.',
		triple: 'Số lượng số phải chia hết cho 3: mỗi điểm là một bộ ba "x y z".',
		count: 'Bạn nhập từ 4 đến 10 điểm.',
		range: 'Mọi tọa độ phải là số nguyên từ -9 đến 9.',
		flat: 'Mọi điểm cùng nằm trên một mặt phẳng: không có khối nào. Bạn hãy đưa ít nhất một điểm ra khỏi mặt phẳng đó.',
		yaw: 'Góc xoay là một số nguyên từ 0 đến 359 (độ).',
	},
};

function parse(raw: Record<string, string>): ParseResult<HullInput> {
	const nums = parseNumbers(raw.p ?? '');
	if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length % 3) return { ok: false, error: 'triple' };
	if (nums.length < 12 || nums.length > 30) return { ok: false, error: 'count' };
	if (nums.some((v) => Math.abs(v) > 9)) return { ok: false, error: 'range' };
	const pts: P3[] = [];
	for (let i = 0; i < nums.length; i += 3) pts.push([nums[i], nums[i + 1], nums[i + 2]]);
	if (startOrder(pts).dim < 3) return { ok: false, error: 'flat' };
	const y = parseNumbers(raw.yaw ?? '');
	if (!y || y.length !== 1 || !Number.isInteger(y[0]) || y[0] < 0 || y[0] > 359) return { ok: false, error: 'yaw' };
	return { ok: true, value: { pts, yaw: y[0] } };
}

export const hullDemo: EngineDemo<HullInput, GeoFrame> = {
	id: 'hull3',
	code: HULL_CODE,
	messages,
	errors: hullErrors,
	fields: [
		{ key: 'p', label: { en: 'Points (in insertion order)', vi: 'Các điểm (theo thứ tự thêm)' }, hint: { en: 'triples "x y z", 4–10 points, -9..9', vi: 'các bộ ba "x y z", 4–10 điểm, -9..9' } },
		{ key: 'yaw', label: { en: 'Rotate (degrees)', vi: 'Xoay (độ)' }, size: 'narrow' },
	],
	example: SAMPLE,
	random: (rnd) => {
		for (;;) {
			const n = randInt(rnd, 6, 8);
			const pts = Array.from({ length: n }, (): P3 => [randInt(rnd, 0, 9), randInt(rnd, 0, 9), randInt(rnd, 0, 9)]);
			if (new Set(pts.map(String)).size === n && startOrder(pts).dim === 3) return { pts, yaw: 25 };
		}
	},
	format: ({ pts, yaw }) => ({ p: pts.map((q) => q.join(' ')).join(', '), yaw: String(yaw) }),
	parse,
	run: hullRun,
};
