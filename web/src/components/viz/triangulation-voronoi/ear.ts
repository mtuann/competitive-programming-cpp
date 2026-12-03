/**
 * Triangulation And Voronoi page: ear clipping of a simple polygon, on the geometry engine.
 *
 * The code panel is `ear_clipping` from templates/geometry/ear-clipping.cpp and the run follows it line by line: the ear
 * flags are computed once, then the walk around the ring skips every vertex that is not an ear (a reflex or 180-degree
 * vertex, or one whose triangle holds another vertex) and clips every ear it meets, rechecking only its two neighbors.
 * One step per skipped vertex and per clipped ear.
 */
import template from '../../../../../templates/geometry/ear-clipping.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, lineOf, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GPolygon, Pt } from '../engines/geometry/types';
import { isSimplePolygon, orient } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const EAR_CODE = extractBlock(template, 'vector<array<int, 3>> ear_clipping');

/** The worked polygon (counter-clockwise): a 180-degree vertex v0 on the bottom edge and a notch at v5. */
export const EAR_SAMPLE: Pt[] = [
	[0, -4],
	[6, -4],
	[2, 2],
	[-4, 0],
	[-4, -2],
	[-2, -2],
	[-6, -4],
];

export const sgn = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
export function area2(p: Pt[]): number {
	let s = 0;
	for (let i = 0; i < p.length; i++) {
		const j = (i + 1) % p.length;
		s += p[i][0] * p[j][1] - p[i][1] * p[j][0];
	}
	return s;
}

/** Why v is (not) an ear, with the same tests as the template. */
export function earStatus(p: Pt[], prv: number[], nxt: number[], s: number, v: number): { ok: true } | { ok: false; why: 'reflex' | 'straight' | 'blocked'; q?: number } {
	const [u, w] = [prv[v], nxt[v]];
	const o = orient(p[u], p[v], p[w]);
	if (o === 0) return { ok: false, why: 'straight' };
	if (sgn(o) !== s) return { ok: false, why: 'reflex' };
	for (let x = nxt[w]; x !== u; x = nxt[x]) {
		const q = p[x];
		if (orient(p[u], p[v], q) * s >= 0 && orient(p[v], p[w], q) * s >= 0 && orient(p[w], p[u], q) * s >= 0) return { ok: false, why: 'blocked', q: x };
	}
	return { ok: true };
}

/** The whole algorithm without steps (mirrors the template; for tests and figures). */
export function earClipping(p: Pt[]): [number, number, number][] {
	const n = p.length;
	const tris: [number, number, number][] = [];
	const A = area2(p);
	if (n < 3 || A === 0) return tris;
	const s = A > 0 ? 1 : -1;
	const prv = p.map((_, i) => (i + n - 1) % n);
	const nxt = p.map((_, i) => (i + 1) % n);
	const ear = p.map((_, i) => earStatus(p, prv, nxt, s, i).ok);
	let [left, v, misses] = [n, 0, 0];
	while (left > 3) {
		if (!ear[v]) {
			v = nxt[v];
			if (++misses > left) return tris;
			continue;
		}
		misses = 0;
		const [u, w] = [prv[v], nxt[v]];
		tris.push(s > 0 ? [u, v, w] : [w, v, u]);
		nxt[u] = w;
		prv[w] = u;
		left--;
		ear[u] = earStatus(p, prv, nxt, s, u).ok;
		ear[w] = earStatus(p, prv, nxt, s, w).ok;
		v = w;
	}
	const [u, w] = [prv[v], nxt[v]];
	tris.push(s > 0 ? [u, v, w] : [w, v, u]);
	return tris;
}

const text = {
	en: { poly: 'the remaining polygon', ear: 'the ear being cut', done: 'triangles cut so far', current: 'the vertex being tested', blocker: 'a vertex inside its triangle', left: 'vertices left', cut: 'triangles' },
	vi: { poly: 'đa giác còn lại', ear: 'tai đang bị cắt', done: 'các tam giác đã cắt', current: 'đỉnh đang xét', blocker: 'một đỉnh nằm trong tam giác của nó', left: 'số đỉnh còn lại', cut: 'số tam giác' },
} satisfies Record<Lang, Record<string, string>>;

const name = (i: number) => `v${i}`;

export function* earRun(p: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const line = lineFinder(EAR_CODE);
	const L = { skip: line('if (!ear[v]) {'), clip: line('if (s > 0) tris.push_back({u, v, w});'), last: lineOf(EAR_CODE, 'int u = prv[v], w = nxt[v];', line('--left;')) };
	const n = p.length;
	const s = area2(p) > 0 ? 1 : -1;
	const prv = p.map((_, i) => (i + n - 1) % n);
	const nxt = p.map((_, i) => (i + 1) % n);
	const status = p.map((_, i) => earStatus(p, prv, nxt, s, i));
	const ear = status.map((x) => x.ok);
	const tris: [number, number, number][] = [];
	let [left, v, misses] = [n, 0, 0];

	const ring = () => {
		const out: Pt[] = [];
		let x = v;
		do {
			out.push(p[x]);
			x = nxt[x];
		} while (x !== v);
		return out;
	};
	const frame = (o: { cur?: number; cut?: [number, number, number]; blocker?: number }): GeoFrame => {
		const polygons: GPolygon[] = tris.map((x) => ({ pts: [p[x[0]], p[x[1]], p[x[2]]], mark: 'done' as const }));
		polygons.push({ pts: ring(), fill: false });
		if (o.cut) polygons.push({ pts: o.cut.map((i) => p[i]), mark: 'active' });
		const alive = new Set<number>();
		let x = v;
		do {
			alive.add(x);
			x = nxt[x];
		} while (x !== v);
		const points: GPoint[] = p.map((at, i) => ({ at, label: name(i), mark: i === o.cur ? 'active' : i === o.blocker ? 'bad' : alive.has(i) ? undefined : 'muted' }));
		const legend = [
			{ mark: 'done' as const, label: t.done },
			{ mark: 'active' as const, label: o.cut ? t.ear : t.current },
			...(o.blocker !== undefined ? [{ mark: 'bad' as const, label: t.blocker }] : []),
		];
		return { scene: { polygons, points, view: { x: [-10, 10], y: [-8, 8] } }, stats: [{ label: t.left, value: left }, { label: t.cut, value: tris.length }], legend };
	};

	while (left > 3) {
		if (!ear[v]) {
			const st = earStatus(p, prv, nxt, s, v);
			const why = st.ok ? 'blocked' : st.why;
			yield { state: frame({ cur: v, blocker: !st.ok && st.why === 'blocked' ? st.q : undefined }), line: L.skip, msg: why, vars: {}, args: { v: name(v), q: !st.ok && st.q !== undefined ? name(st.q) : '' } };
			v = nxt[v];
			if (++misses > left) return;
			continue;
		}
		misses = 0;
		const [u, w] = [prv[v], nxt[v]];
		const cut: [number, number, number] = s > 0 ? [u, v, w] : [w, v, u];
		yield { state: frame({ cur: v, cut }), line: L.clip, msg: 'clip', vars: {}, args: { u: name(u), v: name(v), w: name(w) } };
		tris.push(cut);
		nxt[u] = w;
		prv[w] = u;
		left--;
		ear[u] = earStatus(p, prv, nxt, s, u).ok;
		ear[w] = earStatus(p, prv, nxt, s, w).ok;
		v = w;
	}
	const [u, w] = [prv[v], nxt[v]];
	tris.push(s > 0 ? [u, v, w] : [w, v, u]);
	left = 0;
	yield { state: frame({}), line: L.last, msg: 'last', vars: {}, args: { k: tris.length, u: name(u), v: name(v), w: name(w) } };
}

export const earMessages: Messages = {
	en: {
		clip: '{v} is an ear: it turns the right way and no other vertex lies in the triangle {u}{v}{w}, borders included. Cut it off; the diagonal {u}{w} becomes an edge.',
		reflex: '{v} is reflex (the polygon turns the other way there): its triangle would lie outside. Skip it.',
		straight: '{v} is a 180-degree vertex: its triangle would have area 0. Skip it.',
		blocked: '{v} is convex, but {q} lies in its triangle (borders included): cutting it would cross the polygon or touch it. Skip it.',
		last: 'Three vertices are left: {u}{v}{w} is the last triangle. {k} triangles in total, always n − 2.',
	},
	vi: {
		clip: '{v} là một tai: nó rẽ đúng chiều và không đỉnh nào khác nằm trong tam giác {u}{v}{w}, kể cả trên biên. Cắt nó đi; đường chéo {u}{w} trở thành cạnh.',
		reflex: '{v} là đỉnh lõm (đa giác rẽ ngược chiều tại đó): tam giác của nó nằm ra ngoài. Bỏ qua.',
		straight: '{v} là đỉnh 180 độ: tam giác của nó có diện tích 0. Bỏ qua.',
		blocked: '{v} lồi, nhưng {q} nằm trong tam giác của nó (kể cả trên biên): cắt nó sẽ cắt qua hoặc chạm vào đa giác. Bỏ qua.',
		last: 'Còn ba đỉnh: {u}{v}{w} là tam giác cuối cùng. Tổng cộng {k} tam giác, luôn bằng n − 2.',
	},
};

export const earErrors: Messages = {
	en: { ...geoErrors.en, degenerate: 'The polygon must have a non-zero area.' },
	vi: { ...geoErrors.vi, degenerate: 'Đa giác phải có diện tích khác 0.' },
};

export const earDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'ear-clipping',
	code: EAR_CODE,
	messages: earMessages,
	errors: earErrors,
	fields: [{ key: 'p', label: { en: 'Simple polygon', vi: 'Đa giác đơn' }, hint: { en: 'pairs "x y", 3–10 vertices, −9..9', vi: 'các cặp "x y", 3–10 đỉnh, −9..9' } }],
	example: EAR_SAMPLE,
	random: (rnd) => {
		for (let tries = 0; tries < 300; tries++) {
			const n = 5 + Math.floor(rnd() * 5);
			const pts: Pt[] = [];
			for (let i = 0; i < n; i++) {
				const ang = (2 * Math.PI * (i + 0.15 + 0.7 * rnd())) / n;
				const rad = 2 + 6 * rnd();
				pts.push([Math.round(rad * Math.cos(ang)) + 0, Math.round(rad * Math.sin(ang)) + 0]);
			}
			if (isSimplePolygon(pts) && area2(pts) !== 0) return pts;
		}
		return EAR_SAMPLE;
	},
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 3, 10);
		if (!r.ok) return r;
		if (!isSimplePolygon(r.value)) return { ok: false, error: 'simple' };
		if (area2(r.value) === 0) return { ok: false, error: 'degenerate' };
		return r;
	},
	run: (p, lang) => earRun(p, lang),
};
