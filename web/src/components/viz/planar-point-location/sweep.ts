/**
 * Planar Point Location page: the event loop of segments_below in templates/geometry/planar-point-location.cpp on a small
 * drawing, and the face of each query point. The faces come from planarFaces (planar-graphs/drawing.ts) with every edge turned
 * from its smaller to its larger end, so the face numbers are those of Subdivision in the template.
 */
import template from '../../../../../templates/geometry/planar-point-location.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Mark } from '../kit/marks';
import type { Lang, Step } from '../kit/types';
import { fmtPt, fmtPts } from '../engines/geometry/demos/points';
import { orient, onSegment, type GeoFrame, type GPoint, type GPolygon, type GSegment, type Pt } from '../engines/geometry/types';
import { drawingDemo, planarError, planarFaces, type Drawing, type Edge } from '../planar-graphs/drawing';

export interface Input extends Drawing {
	qs: Pt[];
}
export interface S {
	a: Pt;
	b: Pt;
}

export const CODE = extractBlock(template, 'for (auto &[p, type, i] : ev) {');
export const L = lineTable(CODE, {
	remove: 'active.erase(where[i]);',
	insert: 'where[i] = active.insert(i).first;',
	search: 'active.lower_bound(p) : active.upper_bound(p);',
	found: 'int e = *prev(it);',
	vertex: 'if (!strict && !res[i].on && ended >= 0',
});

/** The worked example: a pentagon with one chord, a triangle that touches nothing, five query points. */
export const EXAMPLE: Input = {
	pts: [
		[-7, -3],
		[0, -6],
		[7, -2],
		[6, 6],
		[-6, 5],
		[-3, 1],
		[2, 0],
		[2, 4],
	],
	edges: [
		[1, 2],
		[2, 3],
		[3, 4],
		[4, 5],
		[5, 1],
		[1, 3],
		[6, 7],
		[7, 8],
		[8, 6],
	],
	qs: [
		[0, -4],
		[0, 2],
		[4, 2],
		[1, 5],
		[8, 3],
	],
};

export const letter = (i: number) => String.fromCharCode(97 + i);
export const less = (p: Pt, q: Pt) => p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]);
const same = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];

/** Every edge from its smaller to its larger end, as in the template. */
export function oriented(d: Drawing): { edges: Edge[]; segs: S[] } {
	const P = (v: number) => d.pts[v - 1];
	const edges = d.edges.map(([u, v]): Edge => (less(P(v), P(u)) ? [v, u] : [u, v]));
	return { edges, segs: edges.map(([u, v]) => ({ a: P(u), b: P(v) })) };
}
/** LowToHigh: is segment i below segment j? */
export function below(s: S[], i: number, j: number): boolean {
	const [e, f] = [s[i], s[j]];
	if (less(f.a, e.a)) return (orient(f.a, f.b, e.a) || orient(f.a, f.b, e.b)) < 0;
	return (orient(e.a, e.b, f.a) || orient(e.a, e.b, f.b)) > 0;
}

export interface Event {
	p: Pt;
	type: 0 | 1 | 2;
	i: number;
}
export function events(s: S[], qs: Pt[]): Event[] {
	const ev: Event[] = [...s.flatMap((e, i): Event[] => [{ p: e.a, type: 1, i }, { p: e.b, type: 0, i }]), ...qs.map((p, i): Event => ({ p, type: 2, i }))];
	return ev.sort((x, y) => x.p[0] - y.p[0] || x.p[1] - y.p[1] || x.type - y.type || x.i - y.i);
}

/** Result of one query: edge (or -1), whether the point is on it, and its face (-1 on the drawing). */
export interface Answer {
	seg: number;
	on: boolean;
	face: number;
}
export function trace(d: Input) {
	const { edges, segs } = oriented(d);
	const faces = planarFaces({ pts: d.pts, edges });
	const active: number[] = [];
	const ans: Answer[] = d.qs.map(() => ({ seg: -1, on: false, face: 0 }));
	let ended = -1;
	const log = events(segs, d.qs).map((e) => {
		let vertex = false;
		if (e.type === 0) {
			active.splice(active.indexOf(e.i), 1);
			ended = e.i;
		} else if (e.type === 1) {
			const k = active.findIndex((j) => below(segs, e.i, j));
			active.splice(k < 0 ? active.length : k, 0, e.i);
		} else {
			const k = active.filter((j) => orient(segs[j].a, segs[j].b, e.p) >= 0).length;
			const a = ans[e.i];
			if (k) {
				a.seg = active[k - 1];
				a.on = orient(segs[a.seg].a, segs[a.seg].b, e.p) === 0;
			}
			if (!a.on && ended >= 0 && same(segs[ended].b, e.p)) {
				a.seg = ended;
				a.on = vertex = true;
			}
			a.face = a.on ? -1 : a.seg < 0 ? 0 : faces.left[2 * a.seg];
		}
		return { ...e, active: [...active], vertex };
	});
	return { edges, segs, faces, log, ans };
}

/** Height of a segment that is not vertical at x. */
export const yAt = (s: S, x: number) => s.a[1] + ((s.b[1] - s.a[1]) * (x - s.a[0])) / (s.b[0] - s.a[0]);
/** The ray straight down from q to the segment below it (or to the bottom of the view). */
export const ray = (s: S[], q: Pt, seg: number, bottom: number): GSegment => ({ a: q, b: [q[0], seg < 0 ? bottom : s[seg].a[0] === s[seg].b[0] ? s[seg].b[1] : yAt(s[seg], q[0])], dashed: true, mark: 'active' });

const text = {
	en: { act: 'active edges, low → high', ans: 'answers', cur: 'this event', active: 'active', found: 'edge directly below', none: '(empty)', outer: 'outer', edge: 'on the drawing', face: 'face', line: 'the sweep line stands at the event point' },
	vi: { act: 'các cạnh đang hoạt động, thấp → cao', ans: 'đáp án', cur: 'đang xét', active: 'đang hoạt động', found: 'cạnh ngay dưới', none: '(rỗng)', outer: 'ngoài', edge: 'trên hình vẽ', face: 'mặt', line: 'đường quét đứng tại điểm sự kiện' },
} satisfies Record<Lang, Record<string, string>>;

export const faceName = (f: number, lang: Lang) => (f < 0 ? text[lang].edge : f === 0 ? text[lang].outer : `${text[lang].face} ${f}`);

export const messages = {
	en: {
		insert: 'Point {p}: edge {e} starts here. Insert it; from low to high the active edges are now {order}.',
		remove: 'Point {p}: edge {e} ends here. Remove it; from low to high the active edges are now {order}.',
		below: 'Query {q} at {p}: the highest active edge that is not above it is {e}. The point is in the face above {e}: {face}.',
		none: 'Query {q} at {p}: no active edge is on or below it, so the point is in the outer face.',
		on: 'Query {q} at {p}: the cross product with edge {e} is 0, so the point is on the drawing.',
		vertex: 'Query {q} at {p}: edge {e}, just removed, ended exactly here, so the point is a vertex of the drawing.',
		done: 'All events are done. Answers: {all}.',
	},
	vi: {
		insert: 'Điểm {p}: cạnh {e} bắt đầu ở đây. Thêm nó vào; từ thấp đến cao, các cạnh đang hoạt động giờ là {order}.',
		remove: 'Điểm {p}: cạnh {e} kết thúc ở đây. Xóa nó; từ thấp đến cao, các cạnh đang hoạt động giờ là {order}.',
		below: 'Truy vấn {q} tại {p}: cạnh đang hoạt động cao nhất không nằm phía trên nó là {e}. Điểm nằm trong mặt ở phía trên {e}: {face}.',
		none: 'Truy vấn {q} tại {p}: không có cạnh đang hoạt động nào đi qua nó hay nằm dưới nó, nên điểm thuộc mặt ngoài.',
		on: 'Truy vấn {q} tại {p}: tích có hướng với cạnh {e} bằng 0, nên điểm nằm trên hình vẽ.',
		vertex: 'Truy vấn {q} tại {p}: cạnh {e}, vừa bị xóa, kết thúc đúng tại đây, nên điểm là một đỉnh của hình vẽ.',
		done: 'Đã xử lý mọi sự kiện. Đáp án: {all}.',
	},
};

export function viewOf(pts: Pt[]) {
	const xs = pts.map((p) => p[0]);
	const ys = pts.map((p) => p[1]);
	return { x: [Math.min(...xs) - 1, Math.max(...xs) + 1] as [number, number], y: [Math.min(...ys) - 1, Math.max(...ys) + 1] as [number, number] };
}
/** Small letter at the middle of every edge. */
export const edgeLabel = (s: S[], i: number): GSegment => ({ a: s[i].a, b: s[i].b, label: letter(i) });

export function* sweepSteps(d: Input, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const { segs, log, ans } = trace(d);
	const view = viewOf([...d.pts, ...d.qs]);
	const answered = new Set<number>();
	const frame = (k: number): GeoFrame => {
		const e = log[k];
		const act = k < log.length ? e.active : [];
		const hit = e?.type === 2 ? ans[e.i].seg : -1;
		const segments: GSegment[] = segs.map((_, i) => {
			let mark: Mark | undefined = act.includes(i) ? 'visited' : undefined;
			if (i === hit) mark = 'done';
			if (e && e.type !== 2 && e.i === i) mark = 'active';
			return { ...edgeLabel(segs, i), mark };
		});
		if (e) segments.push({ a: [e.p[0], view.y[0]], b: [e.p[0], view.y[1]], dashed: true, mark: 'muted' });
		if (e?.type === 2 && !ans[e.i].on) segments.push(ray(segs, e.p, hit, view.y[0]));
		const points: GPoint[] = [
			...d.pts.map((at, i): GPoint => ({ at, label: `${i + 1}`, mark: e && e.type !== 2 && same(at, e.p) ? 'active' : undefined })),
			...d.qs.map((at, i): GPoint => ({ at, label: `q${i + 1}`, mark: e?.type === 2 && e.i === i ? 'active' : answered.has(i) ? 'done' : 'candidate' })),
		];
		return {
			scene: { points, segments, view, axes: false },
			panels: [
				{ title: t.act, items: act.length ? act.map((i) => ({ text: letter(i), mark: (i === hit ? 'done' : e.type === 1 && e.i === i ? 'active' : 'visited') as Mark })) : [], empty: t.none },
				{ title: t.ans, items: d.qs.map((_, i) => ({ text: `q${i + 1}`, sub: answered.has(i) ? faceName(ans[i].face, lang) : '?', mark: answered.has(i) ? ('done' as Mark) : undefined })) },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'visited', label: t.active },
				{ mark: 'done', label: t.found },
			],
		};
	};
	for (let k = 0; k < log.length; k += 1) {
		const e = log[k];
		const order = e.active.length ? e.active.map(letter).join(', ') : t.none;
		if (e.type !== 2) {
			yield { state: frame(k), line: e.type ? L.insert : L.remove, msg: e.type ? 'insert' : 'remove', vars: { i: letter(e.i) }, args: { p: fmtPt(e.p), e: letter(e.i), order } };
			continue;
		}
		const a = ans[e.i];
		answered.add(e.i);
		yield {
			state: frame(k),
			line: e.vertex ? L.vertex : a.seg < 0 ? L.search : L.found,
			msg: e.vertex ? 'vertex' : a.on ? 'on' : a.seg < 0 ? 'none' : 'below',
			vars: a.seg < 0 || e.vertex ? {} : { e: letter(a.seg), cross: orient(segs[a.seg].a, segs[a.seg].b, e.p) },
			args: { q: `q${e.i + 1}`, p: fmtPt(e.p), e: a.seg < 0 ? '' : letter(a.seg), face: faceName(a.face, lang) },
		};
	}
	yield { state: frame(log.length), line: 1, msg: 'done', vars: {}, args: { all: ans.map((a, i) => `q${i + 1}: ${faceName(a.face, lang)}`).join('; ') } };
}

const qError = {
	en: 'Query points are 1 to 6 pairs "x y" of whole numbers from -9 to 9, separated by commas.',
	vi: 'Các điểm hỏi là 1 đến 6 cặp "x y" gồm số nguyên từ -9 đến 9, cách nhau bởi dấu phẩy.',
};

function parse(raw: Record<string, string>): ParseResult<Input> {
	const d = drawingDemo.parse(raw);
	if (!d.ok) return d;
	const nums = parseNumbers(raw.q ?? '');
	if (nums === null || nums.length < 2 || nums.length > 12 || nums.length % 2 || nums.some((v) => !Number.isInteger(v) || Math.abs(v) > 9)) return { ok: false, error: 'query' };
	const qs: Pt[] = [];
	for (let i = 0; i < nums.length; i += 2) qs.push([nums[i], nums[i + 1]]);
	return { ok: true, value: { ...d.value, qs } };
}

export function randomInput(rnd: () => number): Input {
	const pts: Pt[] = [];
	while (pts.length < 7) {
		const p: Pt = [randInt(rnd, -7, 7), randInt(rnd, -6, 6)];
		if (pts.every((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) >= 3)) pts.push(p);
	}
	const edges: Edge[] = [];
	for (let k = 0; k < 60 && edges.length < 9; k += 1) {
		const e: Edge = [randInt(rnd, 1, 7), randInt(rnd, 1, 7)];
		if (e[0] !== e[1] && planarError({ pts, edges: [...edges, e] }) === null) edges.push(e);
	}
	const qs: Pt[] = [];
	while (qs.length < 4) {
		const q: Pt = [randInt(rnd, -7, 7), randInt(rnd, -6, 6)];
		const free = pts.every((p) => !same(p, q)) && edges.every(([u, v]) => !onSegment(pts[u - 1], pts[v - 1], q)) && qs.every((p) => !same(p, q));
		if (free) qs.push(q);
	}
	return { pts, edges, qs };
}

export const sweepDemo: EngineDemo<Input, GeoFrame> = {
	id: 'point-location',
	code: CODE,
	messages,
	errors: { en: { ...drawingDemo.errors.en, query: qError.en }, vi: { ...drawingDemo.errors.vi, query: qError.vi } },
	fields: [
		...drawingDemo.fields.map((f) => (f.key === 'e' ? { ...f, hint: { en: 'u-v u-v …, edge a first', vi: 'u-v u-v …, cạnh a trước' } } : f)),
		{ key: 'q', label: { en: 'Query points', vi: 'Các điểm hỏi' }, hint: { en: 'x y, x y, … (at most 6)', vi: 'x y, x y, … (nhiều nhất 6)' } },
	],
	example: EXAMPLE,
	random: randomInput,
	format: (d) => ({ ...drawingDemo.format(d), q: fmtPts(d.qs) }),
	parse,
	run: sweepSteps,
};

/** Filled polygons of the bounded faces (outer boundary walks). */
export function facePolygons(d: Drawing, mark: (face: number) => Mark | undefined): GPolygon[] {
	const { edges } = oriented(d);
	const f = planarFaces({ pts: d.pts, edges });
	return f.walks.flatMap((w, k) => (f.walkArea[k] > 0 ? [{ pts: w.map((v) => d.pts[v - 1]), mark: mark(f.walkFace[k]) }] : []));
}
