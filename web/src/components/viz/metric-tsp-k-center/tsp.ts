/**
 * Metric TSP And k-Center page: MST doubling with shortcuts and the farthest-first k-center greedy, on the geometry
 * engine. Code panels are `mst_doubling_tour` and `k_center_greedy` from templates/advanced/metric-tsp-k-center.cpp;
 * the demos run the same steps with exact Euclidean distances (rounded only in messages).
 */
import template from '../../../../../templates/advanced/metric-tsp-k-center.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GCircle, GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const TOUR_CODE = extractBlock(template, 'vector<int> mst_doubling_tour');
export const KC_CODE = extractBlock(template, 'pair<vector<int>, double> k_center_greedy');

export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const r2 = (v: number) => String(Math.round(v * 100) / 100);

/** Prim from vertex 0 with the template's tie rule (first minimum), parent of each vertex and children lists. */
export function prim(pts: Pt[]) {
	const n = pts.length;
	const key = Array(n).fill(Infinity);
	const par = Array(n).fill(-1);
	const inT = Array(n).fill(false);
	const child: number[][] = pts.map(() => []);
	key[0] = 0;
	let weight = 0;
	for (let it = 0; it < n; it++) {
		let v = -1;
		for (let i = 0; i < n; i++) if (!inT[i] && (v < 0 || key[i] < key[v])) v = i;
		inT[v] = true;
		weight += key[v];
		if (par[v] >= 0) child[par[v]].push(v);
		for (let i = 0; i < n; i++)
			if (!inT[i]) {
				const w = dist(pts[v], pts[i]);
				if (w < key[i]) (key[i] = w), (par[i] = v);
			}
	}
	return { par, child, weight };
}

export function preorder(child: number[][]): number[] {
	const out: number[] = [];
	const st = [0];
	while (st.length) {
		const v = st.pop()!;
		out.push(v);
		for (let j = child[v].length - 1; j >= 0; j--) st.push(child[v][j]);
	}
	return out;
}

export const pathLength = (pts: Pt[], t: number[]) => t.slice(1).reduce((s, v, i) => s + dist(pts[t[i]], pts[v]), 0);
export const tourLength = (pts: Pt[], t: number[]) => t.reduce((s, v, i) => s + dist(pts[v], pts[t[(i + 1) % t.length]]), 0);

/** Held-Karp: the optimal tour length (n <= 12). */
export function heldKarp(pts: Pt[]): number {
	const n = pts.length;
	if (n <= 1) return 0;
	const f = Array.from({ length: 1 << n }, () => Array(n).fill(Infinity));
	f[1][0] = 0;
	for (let m = 1; m < 1 << n; m += 2)
		for (let v = 0; v < n; v++)
			if (f[m][v] < Infinity)
				for (let w = 0; w < n; w++) if (!((m >> w) & 1)) f[m | (1 << w)][w] = Math.min(f[m | (1 << w)][w], f[m][v] + dist(pts[v], pts[w]));
	let best = Infinity;
	for (let v = 0; v < n; v++) best = Math.min(best, f[(1 << n) - 1][v] + dist(pts[v], pts[0]));
	return best;
}

/** Tree path a -> b (vertex list) through the parents. */
function treePath(par: number[], a: number, b: number): number[] {
	const up = (v: number) => {
		const p = [v];
		while (par[v] >= 0) (v = par[v]), p.push(v);
		return p;
	};
	const pa = up(a);
	const pb = up(b);
	const sb = new Set(pb);
	const lca = pa.find((v) => sb.has(v))!;
	return [...pa.slice(0, pa.indexOf(lca) + 1), ...pb.slice(0, pb.indexOf(lca)).reverse()];
}

/** Example: 7 points (EN and VI use the same). */
export const EXAMPLE: Pt[] = [
	[0, 0],
	[2, 3],
	[5, 1],
	[7, 4],
	[1, 7],
	[-3, 4],
	[4, 7],
];

const tText = {
	en: { mst: 'minimum spanning tree', tour: 'tour so far', cur: 'current vertex', walk: 'walk around the tree (skipped)', short: 'shortcut', back: 'closing edge' },
	vi: { mst: 'cây khung nhỏ nhất', tour: 'chu trình đến lúc này', cur: 'đỉnh hiện tại', walk: 'đường đi quanh cây (bị bỏ qua)', short: 'đường tắt', back: 'cạnh khép vòng' },
} satisfies Record<Lang, Record<string, string>>;

export function* tourRun(pts: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = tText[lang];
	const line = lineFinder(TOUR_CODE);
	const L = { prim: line('for (int it = 0; it < n; ++it)'), child: line('child[par[v]].push_back(v)'), visit: line('tour.push_back(v)'), ret: line('return tour;') };
	const n = pts.length;
	const { par, child, weight } = prim(pts);
	const tour = preorder(child);
	const mstSegs = (mark: Mark = 'muted'): GSegment[] => pts.flatMap((p, v) => (par[v] >= 0 ? [{ a: pts[par[v]], b: p, mark }] : []));
	const frame = (o: { upto: number; cur?: number; walk?: number[]; shortcut?: [number, number]; mst?: Mark; done?: boolean }): GeoFrame => {
		const segs = mstSegs(o.mst);
		for (let i = 0; i + 1 <= o.upto && i + 1 < tour.length; i++) segs.push({ a: pts[tour[i]], b: pts[tour[i + 1]], mark: 'done', arrow: true });
		if (o.done) segs.push({ a: pts[tour[n - 1]], b: pts[tour[0]], mark: 'done', arrow: true });
		if (o.walk) for (let i = 0; i + 1 < o.walk.length; i++) segs.push({ a: pts[o.walk[i]], b: pts[o.walk[i + 1]], mark: 'bad', dashed: true });
		if (o.shortcut) segs.push({ a: pts[o.shortcut[0]], b: pts[o.shortcut[1]], mark: 'active', arrow: true });
		const visited = new Set(tour.slice(0, o.upto + 1));
		const points: GPoint[] = pts.map((at, i) => ({ at, label: `${i}`, mark: i === o.cur ? 'active' : visited.has(i) && o.upto >= 0 ? 'done' : undefined }));
		return {
			scene: { points, segments: segs },
			stats: [
				{ label: 'MST', value: r2(weight) },
				{ label: '2·MST', value: r2(2 * weight) },
				{ label: lang === 'en' ? 'tour' : 'chu trình', value: o.upto < 0 ? '—' : r2(o.done ? tourLength(pts, tour) : pathLength(pts, tour.slice(0, o.upto + 1))), mark: 'done' },
			],
			legend: [
				{ mark: o.mst ?? 'muted', label: t.mst },
				{ mark: 'done', label: t.tour },
				...(o.walk ? [{ mark: 'bad' as Mark, label: t.walk }, { mark: 'active' as Mark, label: o.shortcut && o.shortcut[1] === 0 ? t.back : t.short }] : []),
			],
		};
	};
	yield { state: frame({ upto: -1, mst: 'candidate' }), line: L.child, msg: 'mst', vars: { n }, args: { n, w: r2(weight), edges: n - 1 } };
	yield { state: frame({ upto: 0, cur: 0 }), line: L.visit, msg: 'root', vars: { v: 0 }, args: {} };
	for (let i = 1; i < n; i++) {
		const a = tour[i - 1];
		const b = tour[i];
		if (par[b] === a) {
			yield { state: frame({ upto: i, cur: b }), line: L.visit, msg: 'child', vars: { v: b }, args: { a, b, d: r2(dist(pts[a], pts[b])) } };
		} else {
			const walk = treePath(par, a, b);
			const wl = walk.slice(1).reduce((s, v, k) => s + dist(pts[walk[k]], pts[v]), 0);
			yield {
				state: frame({ upto: i, cur: b, walk, shortcut: [a, b] }),
				line: L.visit,
				msg: 'short',
				vars: { v: b },
				args: { a, b, d: r2(dist(pts[a], pts[b])), walk: walk.join('–'), wl: r2(wl) },
			};
		}
	}
	const opt = n <= 10 ? heldKarp(pts) : NaN;
	const closeWalk = n > 1 ? treePath(par, tour[n - 1], 0) : [];
	const len = tourLength(pts, tour);
	yield {
		state: frame(closeWalk.length > 2 ? { upto: n - 1, done: true, walk: closeWalk, shortcut: [tour[n - 1], 0] } : { upto: n - 1, done: true }),
		line: L.ret,
		msg: opt === 0 ? 'done.zero' : 'done',
		vars: {},
		args: { order: tour.join(' '), len: r2(len), w: r2(weight), w2: r2(2 * weight), opt: r2(opt), ratio: r2(len / opt) },
	};
}

export const tourMessages: Messages = {
	en: {
		mst: 'Prim builds a minimum spanning tree of the {n} points: {edges} edges, weight {w}. Every tour is at least this long (delete one tour edge and you have a spanning path).',
		root: 'The tour starts at vertex 0, the root of the tree.',
		child: 'Visit {b}, a child of {a}: the tour uses the tree edge {a}–{b} (length {d}).',
		short: 'Visit {b} next in preorder. The walk around the doubled tree goes {walk} (length {wl}); the tour jumps straight from {a} to {b} (length {d}), never longer by the triangle inequality.',
		done: 'Back to 0. Tour {order}: length {len} ≤ 2·MST = {w2}. The optimum (Held-Karp) is {opt}, so this tour is {ratio} times the optimum.',
		'done.zero': 'Back to 0. Tour {order}. All points are the same, so the tour and the optimum (Held-Karp) both have length 0.',
	},
	vi: {
		mst: 'Prim dựng cây khung nhỏ nhất của {n} điểm: {edges} cạnh, trọng số {w}. Mọi chu trình đều dài ít nhất chừng này (xóa một cạnh của chu trình là được một đường đi khung).',
		root: 'Chu trình bắt đầu ở đỉnh 0, gốc của cây.',
		child: 'Thăm {b}, con của {a}: chu trình dùng cạnh cây {a}–{b} (dài {d}).',
		short: 'Thăm {b}, đỉnh kế tiếp theo thứ tự tiền thứ tự. Đường đi quanh cây nhân đôi là {walk} (dài {wl}); chu trình nhảy thẳng từ {a} tới {b} (dài {d}), theo bất đẳng thức tam giác không bao giờ dài hơn.',
		done: 'Quay về 0. Chu trình {order}: dài {len} ≤ 2·MST = {w2}. Tối ưu (Held-Karp) là {opt}, nên chu trình này gấp {ratio} lần tối ưu.',
		'done.zero': 'Quay về 0. Chu trình {order}. Mọi điểm trùng nhau, nên chu trình này và chu trình tối ưu (Held-Karp) đều dài 0.',
	},
};

export const tspErrors: Messages = {
	en: { ...geoErrors.en, k: 'k must be a whole number from 1 to the number of points.' },
	vi: { ...geoErrors.vi, k: 'k phải là số nguyên từ 1 đến số điểm.' },
};

const randomPts = (rnd: () => number, lo: number, hi: number): Pt[] => {
	const n = randInt(rnd, lo, hi);
	const seen = new Set<string>();
	const out: Pt[] = [];
	while (out.length < n) {
		const p: Pt = [randInt(rnd, -8, 8), randInt(rnd, -8, 8)];
		if (!seen.has(`${p}`)) seen.add(`${p}`), out.push(p);
	}
	return out;
};

export const tourDemo: EngineDemo<Pt[], GeoFrame> = {
	id: 'tsp',
	code: TOUR_CODE,
	messages: tourMessages,
	errors: tspErrors,
	fields: [{ key: 'p', label: { en: 'Points (vertex 0 first)', vi: 'Các điểm (đỉnh 0 trước)' }, hint: { en: 'pairs "x y", 2–10 points, -9..9', vi: 'các cặp "x y", 2–10 điểm, -9..9' } }],
	example: EXAMPLE,
	random: (rnd) => randomPts(rnd, 5, 9),
	format: (p) => ({ p: fmtPts(p) }),
	parse: (raw) => parsePoints(raw.p ?? '', 2, 10),
	run: (p, lang) => tourRun(p, lang),
};

// ---- k-center ----------------------------------------------------------------------------------------------------

export interface KcInput {
	pts: Pt[];
	k: number;
}

export function kCenterGreedy(pts: Pt[], k: number) {
	const n = pts.length;
	const centers = [0];
	const open = Array(n).fill(false);
	open[0] = true;
	const near = pts.map((p) => dist(pts[0], p));
	const picks: { far: number; r: number }[] = [];
	while (centers.length < k) {
		let far = -1;
		for (let i = 0; i < n; i++) if (!open[i] && (far < 0 || near[i] > near[far])) far = i;
		picks.push({ far, r: near[far] });
		centers.push(far);
		open[far] = true;
		for (let i = 0; i < n; i++) near[i] = Math.min(near[i], dist(pts[far], pts[i]));
	}
	return { centers, radius: Math.max(...near), near, picks };
}

/** Optimal k-center radius with centers among the points (brute force over k-subsets). */
export function kCenterOpt(pts: Pt[], k: number): number {
	const n = pts.length;
	let best = Infinity;
	for (let m = 0; m < 1 << n; m++) {
		let c = 0;
		for (let i = 0; i < n; i++) c += (m >> i) & 1;
		if (c !== k) continue;
		let r = 0;
		for (let i = 0; i < n; i++) {
			let nd = Infinity;
			for (let j = 0; j < n; j++) if ((m >> j) & 1) nd = Math.min(nd, dist(pts[i], pts[j]));
			r = Math.max(r, nd);
		}
		best = Math.min(best, r);
	}
	return best;
}

export const KC_EXAMPLE: KcInput = {
	pts: [
		[0, 0],
		[1, 2],
		[2, -1],
		[8, 1],
		[9, 3],
		[7, -2],
		[3, 8],
		[4, 6],
		[-4, 5],
	],
	k: 3,
};

const kText = {
	en: { center: 'open center', far: 'farthest from the centers', cover: 'disc of the current radius', pt: 'point' },
	vi: { center: 'tâm đã mở', far: 'xa các tâm nhất', cover: 'hình tròn bán kính hiện tại', pt: 'điểm' },
} satisfies Record<Lang, Record<string, string>>;

export function* kcRun(inp: KcInput, lang: Lang): Generator<Step<GeoFrame>> {
	const { pts, k } = inp;
	const t = kText[lang];
	const line = lineFinder(KC_CODE);
	const L = { init: line('vector<int> centers = {0};'), far: line('if (!open[i] && (far < 0'), open: line('centers.push_back(far)'), ret: line('return {centers') };
	const n = pts.length;
	const centers = [0];
	const near = pts.map((p) => dist(pts[0], p));
	const radius = () => Math.max(...near);
	const frame = (far?: number, done = false): GeoFrame => {
		const r = radius();
		const cs = new Set(centers);
		const circles: GCircle[] = centers.map((c) => ({ c: pts[c], r, mark: done ? 'done' : 'candidate', fill: true }));
		const points: GPoint[] = pts.map((at, i) => ({ at, label: `${i}`, mark: cs.has(i) ? (done ? 'done' : 'active') : i === far ? 'bad' : undefined }));
		return {
			scene: { points, circles },
			stats: [
				{ label: 'k', value: k },
				{ label: lang === 'en' ? 'centers' : 'số tâm', value: centers.length },
				{ label: lang === 'en' ? 'radius' : 'bán kính', value: r2(r), mark: 'done' },
			],
			legend: [{ mark: done ? 'done' : 'active', label: t.center }, ...(far !== undefined ? [{ mark: 'bad' as Mark, label: t.far }] : []), { mark: done ? 'done' : 'candidate', label: t.cover }],
		};
	};
	const farOf = () => {
		let far = -1;
		for (let i = 0; i < n; i++) if (!centers.includes(i) && (far < 0 || near[i] > near[far])) far = i;
		return far;
	};
	yield { state: frame(farOf() >= 0 ? farOf() : undefined), line: L.init, msg: 'start', vars: { k }, args: { r: r2(radius()), far: farOf() } };
	while (centers.length < k) {
		const far = farOf();
		const before = near[far];
		centers.push(far);
		for (let i = 0; i < n; i++) near[i] = Math.min(near[i], dist(pts[far], pts[i]));
		const next = centers.length < k ? farOf() : undefined;
		yield { state: frame(next), line: L.open, msg: 'open', vars: { far }, args: { far, d: r2(before), c: centers.length, r: r2(radius()) } };
	}
	const opt = kCenterOpt(pts, k);
	yield { state: frame(undefined, true), line: L.ret, msg: 'done', vars: {}, args: { centers: centers.join(', '), r: r2(radius()), opt: r2(opt), ratio: r2(opt > 0 ? radius() / opt : 1) } };
}

export const kcMessages: Messages = {
	en: {
		start: 'The first center is point 0. Every point is covered within radius {r}; the farthest one is point {far}.',
		open: 'Open point {far}, at distance {d} from the nearest center: {c} centers, radius now {r}.',
		done: 'Centers {centers}, radius {r}. The best radius with centers among the points is {opt} (brute force): ratio {ratio} ≤ 2.',
	},
	vi: {
		start: 'Tâm đầu tiên là điểm 0. Mọi điểm được phủ trong bán kính {r}; điểm xa nhất là điểm {far}.',
		open: 'Mở điểm {far}, cách tâm gần nhất {d}: có {c} tâm, bán kính giờ là {r}.',
		done: 'Các tâm {centers}, bán kính {r}. Bán kính tốt nhất với tâm chọn trong các điểm là {opt} (vét cạn): tỉ số {ratio} ≤ 2.',
	},
};

export const kcDemo: EngineDemo<KcInput, GeoFrame> = {
	id: 'k-center',
	code: KC_CODE,
	messages: kcMessages,
	errors: tspErrors,
	fields: [
		{ key: 'p', label: { en: 'Points (point 0 is the first center)', vi: 'Các điểm (điểm 0 là tâm đầu tiên)' }, hint: { en: 'pairs "x y", 2–12 points, -9..9', vi: 'các cặp "x y", 2–12 điểm, -9..9' } },
		{ key: 'k', label: { en: 'k', vi: 'k' }, size: 'narrow' },
	],
	example: KC_EXAMPLE,
	random: (rnd) => {
		const pts = randomPts(rnd, 6, 10);
		return { pts, k: randInt(rnd, 2, 3) };
	},
	format: (v) => ({ p: fmtPts(v.pts), k: String(v.k) }),
	parse: (raw) => {
		const r = parsePoints(raw.p ?? '', 2, 12);
		if (!r.ok) return r;
		const kv = parseNumbers(raw.k ?? '');
		if (!kv || kv.length !== 1 || !Number.isInteger(kv[0]) || kv[0] < 1 || kv[0] > r.value.length) return { ok: false, error: 'k' };
		return { ok: true, value: { pts: r.value, k: kv[0] } };
	},
	run: (v, lang) => kcRun(v, lang),
};
