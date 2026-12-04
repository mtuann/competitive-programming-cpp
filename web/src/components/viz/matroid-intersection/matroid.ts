/**
 * Matroid Intersection page: matroid_intersection_maximum + build_exchange of
 * templates/advanced/matroid-intersection-oracle.cpp on the graph-algo engine, for the rainbow forest:
 * the ground set is the edges of the input graph, the "weight" of an edge is its color, M1 = forests (graphic),
 * M2 = at most one edge per color (partition). The model builds the exchange graph in the template's order and
 * runs the same BFS, so the path found is the template's path.
 */
import template from '../../../../../templates/advanced/matroid-intersection-oracle.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const MI_CODE = extractBlock(template, 'vector<int> matroid_intersection_maximum(');
export const LN = lineTable(MI_CODE, {
	build: 'Exchange g = build_exchange(',
	starts: 'if (g.src[x]) par[x] = -1, q.push(x);',
	end: 'if (g.dst[u]) { end = u; break; }',
	stop: 'if (end == -1) return enumerate_subset(in_set);',
	toggle: 'for (int v = end; v != -1; v = par[v]) in_set[v] ^= 1;',
});

/* ------------------------------------------------------------------ the two matroids */

export function isForest(g: GraphInput, s: number[]): boolean {
	const p = Array.from({ length: g.n }, (_, i) => i);
	const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
	for (const i of s) {
		const a = f(g.edges[i].u);
		const b = f(g.edges[i].v);
		if (a === b) return false;
		p[a] = b;
	}
	return true;
}

export function isRainbow(g: GraphInput, s: number[]): boolean {
	const seen = new Set<number>();
	for (const i of s) {
		if (seen.has(g.edges[i].w)) return false;
		seen.add(g.edges[i].w);
	}
	return true;
}

/* ------------------------------------------------------------------ the template, in TypeScript */

export interface Exchange {
	adj: number[][];
	src: boolean[];
	dst: boolean[];
}

type Oracle = (s: number[]) => boolean;

export function buildExchange(inSet: boolean[], ind1: Oracle, ind2: Oracle): Exchange {
	const n = inSet.length;
	const g: Exchange = { adj: Array.from({ length: n }, () => []), src: Array(n).fill(false), dst: Array(n).fill(false) };
	const cur = inSet.flatMap((b, i) => (b ? [i] : []));
	for (let x = 0; x < n; x++) {
		if (inSet[x]) continue;
		const grown = [...cur, x];
		g.src[x] = ind1(grown);
		g.dst[x] = ind2(grown);
		cur.forEach((y, j) => {
			const swapped = grown.filter((_, t) => t !== j);
			if (ind1(swapped)) g.adj[y].push(x);
			if (ind2(swapped)) g.adj[x].push(y);
		});
	}
	return g;
}

/** One BFS round: the shortest src -> dst path (start first), or null. */
export function shortestPath(g: Exchange): number[] | null {
	const n = g.src.length;
	const par = Array<number>(n).fill(-2);
	const q: number[] = [];
	for (let x = 0; x < n; x++) if (g.src[x]) (par[x] = -1), q.push(x);
	for (let h = 0; h < q.length; h++) {
		const u = q[h];
		if (g.dst[u]) {
			const path: number[] = [];
			for (let v = u; v !== -1; v = par[v]) path.push(v);
			return path.reverse();
		}
		for (const v of g.adj[u]) if (par[v] === -2) (par[v] = u), q.push(v);
	}
	return null;
}

export interface Round {
	y: number[];
	src: number[];
	dst: number[];
	arcs: [number, number][];
	path: number[] | null;
}

/** Every round of matroid_intersection_maximum on (forests, one edge per color). */
export function rounds(g: GraphInput): Round[] {
	const m = g.edges.length;
	const inSet = Array(m).fill(false);
	const out: Round[] = [];
	const f1 = (s: number[]) => isForest(g, s);
	const f2 = (s: number[]) => isRainbow(g, s);
	for (;;) {
		const ex = buildExchange(inSet, f1, f2);
		const path = shortestPath(ex);
		out.push({
			y: inSet.flatMap((b, i) => (b ? [i] : [])),
			src: ex.src.flatMap((b, i) => (b ? [i] : [])),
			dst: ex.dst.flatMap((b, i) => (b ? [i] : [])),
			arcs: ex.adj.flatMap((vs, u) => vs.map((v) => [u, v] as [number, number])),
			path,
		});
		if (!path) return out;
		for (const v of path) inSet[v] = !inSet[v];
	}
}

/** Edges that can reach a dst node in the final exchange graph, and the two ranks of Edmonds' certificate. */
export function certificate(g: GraphInput) {
	const last = rounds(g).at(-1)!;
	const m = g.edges.length;
	const inSet = Array(m).fill(false);
	last.y.forEach((i) => (inSet[i] = true));
	const ex = buildExchange(inSet, (s) => isForest(g, s), (s) => isRainbow(g, s));
	const reach = [...ex.dst];
	for (let changed = true; changed; ) {
		changed = false;
		for (let u = 0; u < m; u++) for (const v of ex.adj[u]) if (reach[v] && !reach[u]) (reach[u] = true), (changed = true);
	}
	const U = reach.flatMap((b, i) => (b ? [i] : []));
	const rest = reach.flatMap((b, i) => (b ? [] : [i]));
	const greedy = (s: number[], ok: (t: number[]) => boolean) => s.reduce<number[]>((acc, x) => (ok([...acc, x]) ? [...acc, x] : acc), []).length;
	return { U, rest, r1: greedy(U, (t) => isForest(g, t)), r2: greedy(rest, (t) => isRainbow(g, t)), size: last.y.length };
}

/** Brute force: the largest rainbow forest (tests). */
export function bruteMax(g: GraphInput): number {
	const m = g.edges.length;
	let best = 0;
	for (let mask = 0; mask < 1 << m; mask++) {
		const s = [...Array(m).keys()].filter((i) => (mask >> i) & 1);
		if (s.length > best && isForest(g, s) && isRainbow(g, s)) best = s.length;
	}
	return best;
}

/* ------------------------------------------------------------------ demo */

export const EXAMPLE: GraphInput = {
	n: 5,
	directed: false,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 2 },
		{ u: 1, v: 4, w: 3 },
		{ u: 1, v: 2, w: 4 },
		{ u: 0, v: 4, w: 1 },
		{ u: 2, v: 4, w: 2 },
		{ u: 2, v: 3, w: 4 },
	],
};

export const messages = {
	en: {
		round: 'Round {r}: Y = {y} ({k} edges). Z1 = edges that keep Y a forest when added: {src}. Z2 = edges whose color is not used yet: {dst}. The exchange graph has {arcs} arcs (list on the right).',
		direct: 'BFS from Z1: {e} is in Z2 already (a path of one node). Add it: |Y| = {k}.',
		path: 'BFS from Z1 finds the shortest path {path}: add {add}, remove {rem}. Each removal frees exactly what the next addition needs, in the forest or in the colors: |Y| = {k}.',
		done: 'No path from Z1 to Z2: Y = {y} is a largest rainbow forest, {k} edges. Certificate: the edges that can reach Z2, U = {U}, have forest rank {r1}; the other edges have {r2} colors; {r1} + {r2} = {k}, so no common independent set is larger.',
	},
	vi: {
		round: 'Vòng {r}: Y = {y} ({k} cạnh). Z1 = các cạnh thêm vào mà Y vẫn là rừng: {src}. Z2 = các cạnh có màu chưa dùng: {dst}. Đồ thị trao đổi có {arcs} cung (danh sách bên phải).',
		direct: 'BFS từ Z1: {e} đã nằm trong Z2 (đường đi một đỉnh). Thêm nó: |Y| = {k}.',
		path: 'BFS từ Z1 tìm được đường đi ngắn nhất {path}: thêm {add}, bỏ {rem}. Mỗi lần bỏ giải phóng đúng thứ mà lần thêm kế tiếp cần, trong rừng hoặc trong màu: |Y| = {k}.',
		done: 'Không có đường từ Z1 tới Z2: Y = {y} là rừng cầu vồng lớn nhất, {k} cạnh. Chứng chỉ: các cạnh tới được Z2, U = {U}, có hạng rừng {r1}; các cạnh còn lại có {r2} màu; {r1} + {r2} = {k}, nên không tập độc lập chung nào lớn hơn.',
	},
};

const name = (i: number) => `e${i}`;
const list = (xs: number[]) => (xs.length ? `{${xs.map(name).join(', ')}}` : '∅');

function* run(g: GraphInput): Generator<GAStep> {
	const c = new Canvas(g);
	g.edges.forEach((e, i) => (c.edgeLabel[i] = `e${i} c${e.w}`));
	const R = rounds(g);
	const panels = (r: Round, pathMarks?: Map<number, Mark>): Panel[] => [
		{
			kind: 'chips',
			title: { en: 'Z1 (forest stays a forest) / Z2 (color free)', vi: 'Z1 (vẫn là rừng) / Z2 (màu còn trống)' },
			items: [...new Set([...r.src, ...r.dst])].sort((a, b) => a - b).map((i) => ({ text: name(i), sub: r.src.includes(i) && r.dst.includes(i) ? 'Z1 Z2' : r.src.includes(i) ? 'Z1' : 'Z2', mark: pathMarks?.get(i) ?? (r.src.includes(i) && r.dst.includes(i) ? 'candidate' : undefined) })),
		},
		{
			kind: 'chips',
			title: { en: 'Exchange arcs (y → x: M1 swap, x → y: M2 swap)', vi: 'Cung trao đổi (y → x: đổi trong M1, x → y: đổi trong M2)' },
			items: r.arcs.map(([u, v]) => ({ text: `${name(u)}→${name(v)}`, mark: pathMarks && r.path && r.path.some((p, t) => p === u && r.path![t + 1] === v) ? 'active' : undefined })),
		},
	];
	for (let idx = 0; idx < R.length; idx++) {
		const r = R[idx];
		g.edges.forEach((_, i) => (c.edgeMark[i] = r.y.includes(i) ? 'done' : undefined));
		const zMarks: Record<number, Mark> = {};
		r.src.forEach((i) => (zMarks[i] = r.y.includes(i) ? 'done' : 'candidate'));
		yield c.step('round', {
			line: LN.build,
			args: { r: idx + 1, y: list(r.y), k: r.y.length, src: list(r.src), dst: list(r.dst), arcs: r.arcs.length },
			vars: { '|Y|': r.y.length },
			edgeMarks: zMarks,
			panels: panels(r),
		});
		if (!r.path) {
			const cert = certificate(g);
			const um: Record<number, Mark> = {};
			cert.U.forEach((i) => (um[i] = 'visited'));
			r.y.forEach((i) => (um[i] = 'done'));
			yield c.step('done', {
				line: LN.stop,
				args: { y: list(r.y), k: r.y.length, U: list(cert.U), r1: cert.r1, r2: cert.r2 },
				vars: { '|Y|': r.y.length },
				edgeMarks: um,
				panels: panels(r),
				result: { size: r.y.length, set: r.y, r1: cert.r1, r2: cert.r2 },
				legend: [
					{ mark: 'done', label: { en: 'Y: the answer', vi: 'Y: đáp án' } },
					{ mark: 'visited', label: { en: 'in U (can reach Z2)', vi: 'thuộc U (tới được Z2)' } },
				],
			});
			return;
		}
		const p = r.path;
		const add = p.filter((v) => !r.y.includes(v));
		const rem = p.filter((v) => r.y.includes(v));
		const pm = new Map<number, Mark>();
		add.forEach((v) => pm.set(v, 'active'));
		rem.forEach((v) => pm.set(v, 'bad'));
		const em: Record<number, Mark> = {};
		pm.forEach((mk, v) => (em[v] = mk));
		const k = r.y.length + 1;
		if (p.length === 1) {
			yield c.step('direct', { line: LN.end, args: { e: name(p[0]), k }, vars: { '|Y|': k }, edgeMarks: em, panels: panels(r, pm) });
		} else {
			const path = p.map((v) => (r.y.includes(v) ? `−${name(v)}` : `+${name(v)}`)).join(' → ');
			yield c.step('path', { line: LN.toggle, args: { path, add: list(add), rem: list(rem), k }, vars: { '|Y|': k }, edgeMarks: em, panels: panels(r, pm) });
		}
	}
}

export const matroidDef: GraphAlgoDef = {
	key: 'mi',
	code: MI_CODE,
	messages,
	directed: false,
	weighted: true,
	weightRange: [1, 6],
	example: EXAMPLE,
	positions: [
		{ x: 0.1, y: 0.2 },
		{ x: 0.5, y: 0.05 },
		{ x: 0.9, y: 0.45 },
		{ x: 0.9, y: 0.95 },
		{ x: 0.35, y: 0.8 },
	],
	legend: [
		{ mark: 'done', label: { en: 'in Y (current common independent set)', vi: 'thuộc Y (tập độc lập chung hiện tại)' } },
		{ mark: 'candidate', label: { en: 'in Z1: can be added to the forest', vi: 'thuộc Z1: thêm vào rừng được' } },
		{ mark: 'active', label: { en: 'added by the path', vi: 'được thêm theo đường đi' } },
		{ mark: 'bad', label: { en: 'removed by the path', vi: 'bị bỏ theo đường đi' } },
	],
	random: (rand) => {
		const n = 4 + Math.floor(rand() * 3);
		const seen = new Set<string>();
		const edges: GraphInput['edges'] = [];
		const m = Math.min((n * (n - 1)) / 2, n + 1 + Math.floor(rand() * 3));
		while (edges.length < m) {
			const u = Math.floor(rand() * n);
			const v = Math.floor(rand() * n);
			const key = `${Math.min(u, v)}-${Math.max(u, v)}`;
			if (u === v || seen.has(key)) continue;
			seen.add(key);
			edges.push({ u: Math.min(u, v), v: Math.max(u, v), w: 1 + Math.floor(rand() * (n - 1)) });
		}
		return { n, directed: false, weighted: true, edges };
	},
	run,
};
