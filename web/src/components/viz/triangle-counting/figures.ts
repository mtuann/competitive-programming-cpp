/**
 * Figures of the Triangle And Small-Cycle Counting page (EN and VI import the same functions). Step figures are
 * frames of triangleSteps (triangles.ts) on the worked example; figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, EXAMPLE_EDGES, POSITIONS, enumerate, orient, triangleSteps } from './triangles';

export { EXAMPLE_EDGES };

export const run = () => collect(triangleSteps(EXAMPLE));

/** Step indices used by the page. */
export function frames() {
	const st = run();
	const idx = (pred: (i: number) => boolean) => st.findIndex((_, i) => pred(i));
	const hits = st.map((s, i) => (s.msg === 'hit' ? i : -1)).filter((i) => i >= 0);
	const misses = st.map((s, i) => (s.msg === 'miss' ? i : -1)).filter((i) => i >= 0);
	return {
		count: st.length,
		orient: 0,
		markA1: idx((i) => st[i].msg === 'mark' && st[i].vars?.a === 1),
		firstHit: hits[0],
		firstMiss: misses[0],
		hub: idx((i) => st[i].msg === 'markNone' && st[i].vars?.a === 3),
		last: st.length - 1,
		hits: hits.length,
		misses: misses.length,
	};
}

/* ------------------------------------------------------------------ overview: the oriented example */

const OV_T = {
	en: 'The worked example oriented by (degree, id): every arrow goes to the endpoint that comes later',
	vi: 'Ví dụ minh họa được định hướng theo (bậc, chỉ số): mỗi mũi tên đi tới đầu mút đứng sau',
};

/** Overview figure: the example with every edge drawn from the lower to the higher (degree, id). */
export function overview(lang: Lang) {
	const o = orient(EXAMPLE);
	const tri = enumerate(EXAMPLE).tri;
	const triEdges = new Set(tri.flatMap(([a, b, c]) => [`${a}>${b}`, `${b}>${c}`, `${a}>${c}`]));
	const edges: { from: number; to: number; mark?: Mark; dashed?: boolean }[] = [];
	for (let a = 1; a <= o.n; a += 1)
		for (const b of o.out[a]) {
			const inTri = triEdges.has(`${a}>${b}`);
			// edges in no triangle: gray and dashed, so the signal is not color only
			edges.push({ from: a, to: b, mark: inTri ? undefined : 'muted', dashed: inTri ? undefined : true });
		}
	return {
		title: OV_T[lang],
		nodes: POSITIONS.map((p, i) => ({ id: i + 1, label: i + 1, ...p, sub: `d=${o.deg[i + 1]} out=${o.out[i + 1].length}`, mark: i + 1 === 3 ? ('visited' as Mark) : undefined })),
		edges,
		directed: true,
		width: 420,
		height: 240,
		radius: 18,
	};
}

/* ------------------------------------------------------------------ counterexample: orientation by id */

/** A hub with a middle id: 7 vertices, hub 4 joined to all, plus the path 1-2-3 and 5-6-7. */
export const HUB_EDGES: [number, number][] = [
	[4, 1],
	[4, 2],
	[4, 3],
	[4, 5],
	[4, 6],
	[4, 7],
	[1, 2],
	[2, 3],
	[5, 6],
	[6, 7],
];

/** Number of "is c marked?" checks of for_each_triangle for a given orientation rule, on 1-based edges. */
export function checksFor(n: number, edges: [number, number][], rule: 'id' | 'degree') {
	const deg = Array(n + 1).fill(0);
	for (const [u, v] of edges) (deg[u]++, deg[v]++);
	const before = (u: number, v: number) => (rule === 'id' ? u < v : deg[u] < deg[v] || (deg[u] === deg[v] && u < v));
	const out: number[][] = Array.from({ length: n + 1 }, () => []);
	for (const [u, v] of edges) (before(u, v) ? out[u].push(v) : out[v].push(u));
	let checks = 0;
	let viaHub = 0;
	let triangles = 0;
	const mark = Array(n + 1).fill(false);
	for (let a = 1; a <= n; a += 1) {
		for (const c of out[a]) mark[c] = true;
		for (const b of out[a])
			for (const c of out[b]) {
				checks += 1;
				if (b === 4) viaHub += 1;
				if (mark[c]) triangles += 1;
			}
		for (const c of out[a]) mark[c] = false;
	}
	return { checks, viaHub, triangles, maxOut: Math.max(...out.map((x) => x.length)), out };
}

/** General hub cost by id: hub with id h among n vertices, joined to all: (h - 1) * (n - h) checks through it. */
export const hubChecks = (n: number, h: number) => (h - 1) * (n - h);

const HUB_POS = [
	{ x: 0.0, y: 0.15 },
	{ x: 0.0, y: 0.55 },
	{ x: 0.0, y: 0.95 },
	{ x: 0.5, y: 0.55 },
	{ x: 1.0, y: 0.15 },
	{ x: 1.0, y: 0.55 },
	{ x: 1.0, y: 0.95 },
];
const HUB_T = {
	en: (k: number) => `Oriented by id only: hub 4 keeps 3 out-edges, and each of 1, 2, 3 scans them (${k} checks through the hub)`,
	vi: (k: number) => `Chỉ định hướng theo chỉ số: đỉnh trung tâm 4 giữ 3 cạnh ra, và mỗi đỉnh 1, 2, 3 đều duyệt chúng (${k} lần kiểm tra qua đỉnh trung tâm)`,
};
export function hubById(lang: Lang) {
	const r = checksFor(7, HUB_EDGES, 'id');
	const edges: { from: number; to: number; mark?: Mark }[] = [];
	for (let a = 1; a <= 7; a += 1) for (const b of r.out[a]) edges.push({ from: a, to: b, mark: a === 4 ? 'bad' : b === 4 ? 'active' : undefined });
	return {
		title: HUB_T[lang](r.viaHub),
		nodes: HUB_POS.map((p, i) => ({ id: i + 1, label: i + 1, ...p, mark: i + 1 === 4 ? ('bad' as Mark) : undefined })),
		edges,
		directed: true,
		width: 380,
		height: 200,
		radius: 17,
	};
}

/* ------------------------------------------------------------------ 4-cycles: wedges through the top vertex */

/** K_{2,3}: vertices 4 and 5 joined to 1, 2, 3. Ranks by (degree, id): 1 < 2 < 3 < 4 < 5. */
export const K23_EDGES: [number, number][] = [
	[1, 4],
	[2, 4],
	[3, 4],
	[1, 5],
	[2, 5],
	[3, 5],
];

/** count_4cycles of the template, 1-based, returning the cnt table of every top vertex too. */
export function count4(n: number, edges: [number, number][]) {
	const deg = Array(n + 1).fill(0);
	for (const [u, v] of edges) (deg[u]++, deg[v]++);
	const order = Array.from({ length: n }, (_, i) => i + 1).sort((a, b) => deg[a] - deg[b] || a - b);
	const rk = Array(n + 1).fill(0);
	order.forEach((v, i) => (rk[v] = i));
	const adj: number[][] = Array.from({ length: n + 1 }, () => []);
	for (const [u, v] of edges) (adj[u].push(v), adj[v].push(u));
	for (const l of adj) l.sort((a, b) => rk[a] - rk[b]);
	let total = 0;
	const perTop: Record<number, Record<number, number>> = {};
	for (let v = 1; v <= n; v += 1) {
		const cnt: Record<number, number> = {};
		for (const u of adj[v]) {
			if (rk[u] >= rk[v]) break;
			for (const w of adj[u]) {
				if (rk[w] >= rk[v]) break;
				total += cnt[w] ?? 0;
				cnt[w] = (cnt[w] ?? 0) + 1;
			}
		}
		if (Object.keys(cnt).length) perTop[v] = cnt;
	}
	return { total, perTop };
}

/** Brute force: 4-cycles of a simple graph, 1-based. */
export function count4Brute(n: number, edges: [number, number][]) {
	const A = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
	for (const [u, v] of edges) A[u][v] = A[v][u] = true;
	let t = 0;
	for (let a = 1; a <= n; a += 1)
		for (let b = a + 1; b <= n; b += 1)
			for (let c = b + 1; c <= n; c += 1)
				for (let d = c + 1; d <= n; d += 1) {
					if (A[a][b] && A[b][c] && A[c][d] && A[d][a]) t += 1;
					if (A[a][b] && A[b][d] && A[d][c] && A[c][a]) t += 1;
					if (A[a][c] && A[c][b] && A[b][d] && A[d][a]) t += 1;
				}
	return t;
}

const C4_T = {
	en: 'Top vertex 5: three paths 5-u-4 with u lower than 5, so cnt[4] = 3 and C(3, 2) = 3 four-cycles',
	vi: 'Đỉnh cao nhất 5: ba đường 5-u-4 với u thấp hơn 5, nên cnt[4] = 3 và C(3, 2) = 3 chu trình độ dài 4',
};
export function c4Figure(lang: Lang) {
	const pos = [
		{ x: 0.5, y: 0.0 },
		{ x: 0.5, y: 0.5 },
		{ x: 0.5, y: 1.0 },
		{ x: 1.0, y: 0.5 },
		{ x: 0.0, y: 0.5 },
	];
	return {
		title: C4_T[lang],
		nodes: pos.map((p, i) => ({ id: i + 1, label: i + 1, ...p, mark: i + 1 === 5 ? ('active' as Mark) : i + 1 === 4 ? ('done' as Mark) : ('visited' as Mark) })),
		edges: K23_EDGES.map(([u, v]) => ({ from: u, to: v, mark: v === 5 ? ('active' as Mark) : ('done' as Mark) })),
		width: 340,
		height: 190,
		radius: 17,
	};
}

/* ------------------------------------------------------------------ degeneracy peeling of the example */

/** degeneracy_order of the template (min-heap of (degree, vertex), stale entries skipped), 1-based. */
export function peel(n: number, edges: [number, number][]) {
	const adj: number[][] = Array.from({ length: n + 1 }, () => []);
	for (const [u, v] of edges) (adj[u].push(v), adj[v].push(u));
	const deg = adj.map((l) => l.length);
	const removed = Array(n + 1).fill(false);
	const order: number[] = [];
	const atRemoval: number[] = [];
	let k = 0;
	for (let step = 0; step < n; step += 1) {
		let best = -1;
		for (let v = 1; v <= n; v += 1) if (!removed[v] && (best < 0 || deg[v] < deg[best])) best = v; // (degree, vertex) smallest
		removed[best] = true;
		order.push(best);
		atRemoval.push(deg[best]);
		k = Math.max(k, deg[best]);
		for (const u of adj[best]) if (!removed[u]) deg[u] -= 1;
	}
	return { order, atRemoval, k };
}

const PEEL_T = {
	en: { step: 'removal', v: 'vertex', d: 'degree when removed', cap: 'Peeling the worked example: always remove a vertex of smallest remaining degree (ties: smaller id)' },
	vi: { step: 'lần gỡ', v: 'đỉnh', d: 'bậc khi bị gỡ', cap: 'Bóc lớp ví dụ minh họa: luôn gỡ một đỉnh có bậc còn lại nhỏ nhất (bằng nhau: chỉ số nhỏ hơn)' },
};
export function peelMatrix(lang: Lang) {
	const p = peel(6, EXAMPLE_EDGES);
	const marks: Record<string, Mark> = {};
	p.atRemoval.forEach((d, i) => {
		if (d === p.k) marks[`1,${i}`] = 'active';
	});
	return {
		rows: [p.order, p.atRemoval],
		rowHeaders: [PEEL_T[lang].v, PEEL_T[lang].d],
		colHeaders: p.order.map((_, i) => `${i + 1}`),
		marks,
		caption: PEEL_T[lang].cap,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/** sqrt(2m) bound on every out-degree, and the m sqrt(2m) bound on the checks. */
export function bounds(m: number) {
	const out = Math.floor(Math.sqrt(2 * m));
	return { out, checks: m * Math.sqrt(2 * m) };
}

/** Memory in bytes at n vertices and m edges: edges 8m, deg 4(n+1), out lists 4m + 24(n+1) (vector headers), mark n+1. */
export function memoryBytes(n = 100000, m = 100000) {
	const edges = 8 * m;
	const deg = 4 * (n + 1);
	const out = 4 * m + 24 * (n + 1);
	const mark = n + 1;
	const x = 8 * (n + 1);
	return { edges, deg, out, mark, x, total: edges + deg + out + mark + x };
}
