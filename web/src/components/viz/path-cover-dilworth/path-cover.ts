/**
 * Minimum vertex-disjoint path cover of a DAG on the graph-algo engine, running the lines of
 * templates/graphs/path-cover-dag.cpp (Kuhn's augmenting paths, vertices 1..n). The engine works on ids 0..n-1;
 * every vertex this file prints is id + 1 (`base: 1`), so messages, panels and the drawing match the template.
 */
import template from '../../../../../templates/graphs/path-cover-dag.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const code = extractBlock(template, 'bool augment(int u', 'int main()');
export const pathCoverLines = lineTable(code, {
	loop: 'for (int u = 1; u <= n; ++u) augment(',
	skip: 'if (seen[v] == stamp) continue;',
	mark: 'seen[v] = stamp;',
	test: 'if (prv[v] == 0 || augment(',
	take: 'nxt[u] = v;',
	fail: 'return false;',
	start: 'if (r.prv[s] != 0) continue;',
	follow: 'r.paths.push_back(path);',
	ret: ['r.paths.push_back(path);', 'return r;'],
});
const L = pathCoverLines;

export const messages = {
	en: {
		start: 'Search {u}: can vertex {u} get an outgoing path edge? A new stamp ({u}) makes every right copy untried.',
		skip: 'Edge {u} → {v}: {v} was already tried in this search, skip it.',
		free: 'Edge {u} → {v}: nobody enters {v} yet (prv[{v}] = 0), so the edge is free.',
		busy: 'Edge {u} → {v}: {v} is already entered from {w}. Ask {w} to move to another edge (recursive augment({w})).',
		take: 'Take {u} → {v}: nxt[{u}] = {v}, prv[{v}] = {u}. {k} edges chosen, so {n} − {k} = {p} paths so far.',
		reroute: 'Take {u} → {v}: {w} moved from {v} to {x}, which frees {v} for {u}. One augmenting path, one more edge: {k} edges.',
		fail: 'augment({u}) fails: every edge out of {u} is tried and no re-routing frees one. {u} ends its path.',
		path: 'Nobody enters {s} (prv[{s}] = 0), so a path starts there; following nxt gives {list}.',
		done: '{k} edges chosen out of {n} vertices: the minimum cover has {n} − {k} = {p} paths.',
	},
	vi: {
		start: 'Lượt tìm {u}: đỉnh {u} có lấy được một cạnh đi ra cho đường không? Dấu mới ({u}) coi mọi bản sao phải là chưa thử.',
		skip: 'Cạnh {u} → {v}: {v} đã được thử trong lượt tìm này, bỏ qua.',
		free: 'Cạnh {u} → {v}: chưa ai đi vào {v} (prv[{v}] = 0), nên cạnh này còn trống.',
		busy: 'Cạnh {u} → {v}: {v} đã được đi vào từ {w}. Nhờ {w} chuyển sang cạnh khác (gọi đệ quy augment({w})).',
		take: 'Lấy {u} → {v}: nxt[{u}] = {v}, prv[{v}] = {u}. Đã chọn {k} cạnh, nên hiện có {n} − {k} = {p} đường.',
		reroute: 'Lấy {u} → {v}: {w} chuyển từ {v} sang {x}, nhường {v} cho {u}. Một đường tăng, thêm một cạnh: {k} cạnh.',
		fail: 'augment({u}) thất bại: mọi cạnh ra từ {u} đã thử và không đổi hướng nào giải phóng được cạnh. {u} là đỉnh cuối của đường của nó.',
		path: 'Không ai đi vào {s} (prv[{s}] = 0), nên một đường bắt đầu ở đó; đi theo nxt được {list}.',
		done: 'Đã chọn {k} cạnh trên {n} đỉnh: phủ nhỏ nhất có {n} − {k} = {p} đường.',
	},
};

export interface PathCoverResult {
	/** nxt / prv as printed (1-based, 0 = none), index 0 unused */
	nxt: number[];
	prv: number[];
	/** the paths, 1-based labels */
	paths: number[][];
	matched: number;
	/** number of successful augmentations that re-routed an earlier edge */
	reroutes: number;
}

/** The template's algorithm, steps labelled 1..n. */
export function* pathCoverSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj: { to: number; id: number }[][] = Array.from({ length: n }, () => []);
	g.edges.forEach((e, id) => adj[e.u].push({ to: e.v, id }));
	const c = new Canvas(g);
	const nxt = Array(n).fill(-1);
	const nxtId = Array(n).fill(-1);
	const prv = Array(n).fill(-1);
	const seen = Array(n).fill(-1);
	const stack: number[] = [];
	const paths: number[][] = [];
	let matched = 0;
	let reroutes = 0;
	const lab = (v: number) => v + 1;
	const show = (x: number) => (x < 0 ? 0 : x + 1);
	const panels = (): Panel[] => [
		{
			kind: 'table',
			title: { en: 'chosen edges u → nxt[u]', vi: 'các cạnh đã chọn u → nxt[u]' },
			rows: [nxt.map(show), prv.map(show)],
			rowHeaders: ['nxt', 'prv'],
			colHeaders: Array.from({ length: n }, (_, v) => v + 1),
		},
		{ kind: 'stack', title: { en: 'augment calls', vi: 'các lời gọi augment' }, items: stack.map(lab), marks: stack.map((_, i) => (i === stack.length - 1 ? 'active' : 'candidate')) },
		...(paths.length ? [{ kind: 'chips', title: { en: 'paths', vi: 'các đường' }, items: paths.map((p) => ({ text: p.join(' → '), mark: 'done' as Mark })) } as Panel] : []),
	];
	const counts = () => ({ k: matched, n, p: n - matched });

	/** nxt[u] = v, prv[v] = u, as in the template; the edge u -> old nxt[u] is no longer on a path. */
	function setNext(u: number, v: number, id: number) {
		if (nxtId[u] >= 0) c.edgeMark[nxtId[u]] = undefined;
		nxt[u] = v;
		nxtId[u] = id;
		prv[v] = u;
		c.edgeMark[id] = 'done';
	}

	function* augment(u: number, stamp: number): Generator<GAStep, boolean> {
		stack.push(u);
		c.mark[u] = 'active';
		for (const { to: v, id } of adj[u]) {
			if (seen[v] === stamp) {
				yield c.step('skip', { line: L.skip, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v) }, edgeMarks: { [id]: 'muted' }, panels: panels() });
				continue;
			}
			seen[v] = stamp;
			if (prv[v] < 0) {
				yield c.step('free', { line: L.test, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v) }, edgeMarks: { [id]: 'active' }, nodeMarks: { [v]: 'candidate' }, panels: panels() });
				setNext(u, v, id);
				stack.pop();
				c.mark[u] = undefined;
				return true;
			}
			const w = prv[v];
			c.edgeMark[id] = 'active';
			yield c.step('busy', { line: L.test, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v), w: lab(w) }, nodeMarks: { [v]: 'candidate' }, panels: panels() });
			c.mark[u] = 'candidate';
			const ok = yield* augment(w, stamp);
			c.mark[u] = 'active';
			if (ok) {
				// w now leaves through nxt[w]; its old edge w -> v was unmarked by setNext(w, ...)
				setNext(u, v, id);
				reroutes += 1;
				stack.pop();
				c.mark[u] = undefined;
				if (stack.length === 0) {
					matched += 1;
					yield c.step('reroute', { line: L.take, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v), w: lab(w), x: lab(nxt[w]), ...counts() }, panels: panels() });
				}
				return true;
			}
			c.edgeMark[id] = undefined;
		}
		yield c.step('fail', { line: L.fail, vars: { u: lab(u) }, args: { u: lab(u) }, nodeMarks: { [u]: 'bad' }, panels: panels() });
		stack.pop();
		c.mark[u] = undefined;
		return false;
	}

	for (let u = 0; u < n; u += 1) {
		yield c.step('start', { line: L.loop, vars: { u: lab(u), stamp: lab(u) }, args: { u: lab(u) }, nodeMarks: { [u]: 'active' }, panels: panels() });
		const before = reroutes;
		const ok = yield* augment(u, u);
		if (ok && reroutes === before) {
			matched += 1;
			const v = nxt[u];
			yield c.step('take', { line: L.take, vars: { u: lab(u), v: lab(v) }, args: { u: lab(u), v: lab(v), ...counts() }, edgeMarks: { [nxtId[u]]: 'done' }, panels: panels() });
		}
	}
	for (let v = 0; v < n; v += 1) c.mark[v] = undefined;
	for (let s = 0; s < n; s += 1) {
		if (prv[s] >= 0) continue;
		const path: number[] = [];
		for (let v = s; v >= 0; v = nxt[v]) {
			path.push(v);
			c.mark[v] = 'done';
		}
		paths.push(path.map(lab));
		yield c.step('path', { line: L.follow, vars: { s: lab(s) }, args: { s: lab(s), list: path.map(lab).join(' → ') }, nodeMarks: { [s]: 'active' }, panels: panels() });
	}
	const result: PathCoverResult = { nxt: [0, ...nxt.map(show)], prv: [0, ...prv.map(show)], paths, matched, reroutes };
	yield c.step('done', { line: L.ret, args: counts(), panels: panels(), result: result as unknown as Record<string, unknown> });
}

/** The page's worked example: 1→2, 2→5, 2→3, 4→5, 5→6 (ids 0..5 here). Vertex 2 tries 5 before 3. */
export const EXAMPLE: GraphInput = {
	n: 6,
	directed: true,
	weighted: false,
	edges: [
		[1, 2],
		[2, 5],
		[2, 3],
		[4, 5],
		[5, 6],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

/** Hand positions: 1 → 2 → 3 on top, 4 → 5 → 6 below, 2 → 5 diagonal. */
export const POSITIONS = [
	{ x: 0.08, y: 0.15 },
	{ x: 0.5, y: 0.15 },
	{ x: 0.92, y: 0.15 },
	{ x: 0.08, y: 0.85 },
	{ x: 0.5, y: 0.85 },
	{ x: 0.92, y: 0.85 },
];

/** Random DAG: 5..8 vertices, edges forward in a hidden random order. */
export function randomDag(rand: () => number): GraphInput {
	const n = 5 + Math.floor(rand() * 4);
	const r = (k: number) => Math.floor(rand() * k);
	const perm = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
	const set = new Set<string>();
	const edges: { u: number; v: number; w: number }[] = [];
	const m = n + 1 + r(4);
	for (let t = 0; t < 4 * m && edges.length < m; t += 1) {
		const i = r(n - 1);
		const j = i + 1 + r(Math.min(3, n - 1 - i));
		const key = `${perm[i]}-${perm[j]}`;
		if (set.has(key)) continue;
		set.add(key);
		edges.push({ u: perm[i], v: perm[j], w: 1 });
	}
	return { n, directed: true, weighted: false, edges };
}

/** The input must be a DAG (Kahn places every vertex). */
export function isDag(g: GraphInput): boolean {
	const indeg = Array(g.n).fill(0);
	g.edges.forEach((e) => (indeg[e.v] += 1));
	const q = indeg.flatMap((d, v) => (d === 0 ? [v] : []));
	let placed = 0;
	while (q.length) {
		const u = q.shift()!;
		placed += 1;
		for (const e of g.edges) if (e.u === u && --indeg[e.v] === 0) q.push(e.v);
	}
	return placed === g.n;
}

const legend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'active', label: { en: 'current vertex / edge tried', vi: 'đỉnh / cạnh đang thử' } },
	{ mark: 'candidate', label: { en: 'waiting in an augment call / target', vi: 'đang chờ trong lời gọi augment / đỉnh đích' } },
	{ mark: 'done', label: { en: 'chosen path edge / finished path', vi: 'cạnh đã chọn / đường đã xong' } },
	{ mark: 'bad', label: { en: 'augment failed: the path ends here', vi: 'augment thất bại: đường kết thúc ở đây' } },
	{ mark: 'muted', label: { en: 'already tried in this search', vi: 'đã thử trong lượt tìm này' } },
];

export const pathCoverDef: GraphAlgoDef = {
	key: 'pathcover',
	code,
	messages,
	directed: true,
	weighted: false,
	example: EXAMPLE,
	positions: POSITIONS,
	layout: 'auto',
	base: 1,
	random: randomDag,
	check: (g) => (isDag(g) ? null : { en: 'the graph must be a DAG (no directed cycle)', vi: 'đồ thị phải là DAG (không có chu trình có hướng)' }),
	legend,
	run: pathCoverSteps,
};
