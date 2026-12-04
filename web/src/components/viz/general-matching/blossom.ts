/**
 * Edmonds' blossom algorithm exactly as templates/graphs/edmonds-blossom.cpp runs it (vertices 1..n, 0 = unmatched):
 * max_matching() calls find_path(root) for every free root in order 1..n; find_path is a BFS over alternating paths
 * with parent[] (tree edge into an odd vertex), base[] (blossom representative) and the shrink step. The same
 * adjacency order as the template (input order, both directions), so the same events happen.
 *
 * `naive: true` runs the search that never shrinks (an even-even edge is skipped): the page's counterexample.
 */
import template from '../../../../../templates/graphs/edmonds-blossom.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem, type Panel } from '../engines/graph-algo/types';

export const blossomCode = extractBlock(template, 'int lca(int a, int b) {', 'int main() {');
export const blossomLines = lineTable(blossomCode, {
	root: 'q[qt++] = root;',
	skip: 'if (base[v] == base[u] || match[v] == u) continue;',
	blossom: 'int b = lca(v, u);',
	shrink: 'base[i] = b;',
	grow: 'parent[u] = v;  // u becomes odd',
	augment: 'match[x] = pv, match[pv] = x;',
	fail: ['bool find_path', 'return false;'],
	count: 'if (match[v] == 0 && find_path(v)) ++size;',
	size: 'return size;',
});
const L = blossomLines;

export const blossomMessages = {
	en: {
		root: 'Search from the free vertex {r}: it is the root of an alternating tree and the first even vertex in the queue.',
		grow: 'Edge {v} – {u}: {u} is matched to {w}. The tree grows by two: {u} becomes odd, {w} becomes even and joins the queue.',
		blossom: 'Edge {v} – {u} joins two even vertices: it closes the odd cycle {cycle}. Shrink it to its base {b}: every vertex of the cycle now has base {b} and counts as even ({added} join the queue).',
		naiveSkip: 'Edge {v} – {u} joins two even vertices. A search that never shrinks skips it, so the odd vertices {odd} are never explored.',
		augment: 'Edge {v} – {u}: {u} is free. Augmenting path {path}: flip it. Matching size {k}.',
		fail: 'The queue is empty: no augmenting path starts at {r}. Size stays {k}.',
		done: 'Every free vertex has searched: no augmenting path is left, so the matching of size {k} is maximum (Berge).',
	},
	vi: {
		root: 'Tìm từ đỉnh tự do {r}: nó là gốc của một cây xen kẽ và là đỉnh chẵn đầu tiên trong hàng đợi.',
		grow: 'Cạnh {v} – {u}: {u} đang ghép với {w}. Cây lớn thêm hai đỉnh: {u} thành đỉnh lẻ, {w} thành đỉnh chẵn và vào hàng đợi.',
		blossom: 'Cạnh {v} – {u} nối hai đỉnh chẵn: nó khép chu trình lẻ {cycle}. Co nó về gốc bông hoa {b}: mọi đỉnh của chu trình giờ có base {b} và được coi là chẵn ({added} vào hàng đợi).',
		naiveSkip: 'Cạnh {v} – {u} nối hai đỉnh chẵn. Phép tìm không bao giờ co bỏ qua cạnh này, nên các đỉnh lẻ {odd} không bao giờ được duyệt.',
		augment: 'Cạnh {v} – {u}: {u} còn tự do. Đường tăng {path}: lật nó. Cặp ghép có {k} cạnh.',
		fail: 'Hàng đợi rỗng: không có đường tăng nào xuất phát từ {r}. Kích thước vẫn là {k}.',
		done: 'Mọi đỉnh tự do đã tìm: không còn đường tăng, nên cặp ghép {k} cạnh là cực đại (Berge).',
	},
};

export const blossomLegend: LegendItem[] = [
	{ mark: 'done', label: { en: 'matched edge', vi: 'cạnh ghép' } },
	{ mark: 'visited', label: { en: 'even vertex / tree edge', vi: 'đỉnh chẵn / cạnh cây' } },
	{ mark: 'candidate', label: { en: 'odd vertex', vi: 'đỉnh lẻ' } },
	{ mark: 'range', label: { en: 'shrunk blossom', vi: 'bông hoa đã co' } },
	{ mark: 'active', label: { en: 'edge scanned / augmenting path', vi: 'cạnh đang xét / đường tăng' } },
];

/** The worked example: a stem 7 – 2 = 1 into the 5-cycle 1 – 3 = 4 – 5 = 6 – 1, and the exit 3 – 8 (0-based edges). */
export const blossomExample: GraphInput = {
	n: 8,
	directed: false,
	weighted: false,
	edges: [
		[1, 2],
		[3, 4],
		[5, 6],
		[1, 3],
		[4, 5],
		[6, 1],
		[2, 7],
		[3, 8],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};
export const blossomPositions = [
	{ x: 0.42, y: 0.5 }, // 1
	{ x: 0.22, y: 0.5 }, // 2
	{ x: 0.6, y: 0.06 }, // 3
	{ x: 0.9, y: 0.2 }, // 4
	{ x: 0.9, y: 0.8 }, // 5
	{ x: 0.6, y: 0.94 }, // 6
	{ x: 0.02, y: 0.5 }, // 7
	{ x: 0.3, y: 0.06 }, // 8
];

/** The counterexample: a 5-cycle 4 – 5 – 2 – 1 – 3 – 4 with the chord 2 – 3 and vertex 6 next to 3 and 5. */
export const cexGraph: GraphInput = {
	n: 6,
	directed: false,
	weighted: false,
	edges: [
		[5, 4],
		[3, 6],
		[3, 4],
		[5, 6],
		[3, 1],
		[5, 2],
		[2, 3],
		[1, 2],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

export interface BlossomResult {
	size: number;
	match: number[]; // 1-based, match[0] = 0
	blossoms: number;
	paths: string[];
}

/** Runs the template on g (0-based edges, drawn 1..n) and yields one step per event. */
export function* blossomRun(g: GraphInput, naive = false): Generator<GAStep> {
	const n = g.n;
	const adj: number[][] = Array.from({ length: n + 1 }, () => []);
	const eid = new Map<string, number>();
	g.edges.forEach((e, i) => {
		const u = e.u + 1;
		const v = e.v + 1;
		if (u === v) return;
		adj[u].push(v);
		adj[v].push(u);
		if (!eid.has(`${u}-${v}`)) eid.set(`${u}-${v}`, i), eid.set(`${v}-${u}`, i);
	});
	const E = (a: number, b: number) => eid.get(`${a}-${b}`)!;
	const match = Array(n + 1).fill(0);
	const parent = Array(n + 1).fill(0);
	const base = Array.from({ length: n + 1 }, (_, i) => i);
	const used = Array(n + 1).fill(false);
	const c = new Canvas(g);
	let size = 0;
	let blossoms = 0;
	const paths: string[] = [];
	let queue: number[] = [];
	let qh = 0;
	let searching = false;

	const paint = () => {
		for (let v = 1; v <= n; v += 1) {
			const shrunk = searching && base[v] !== v;
			const inShrunk = searching && (shrunk || base.some((b, i) => i >= 1 && i !== v && b === v && base[i] !== i));
			c.mark[v - 1] = !searching ? undefined : inShrunk ? 'range' : used[v] ? 'visited' : parent[v] ? 'candidate' : undefined;
			c.sub[v - 1] = shrunk ? `b=${base[v]}` : undefined;
		}
		c.edgeMark.fill(undefined);
		for (let v = 1; v <= n; v += 1) {
			if (match[v] > v) c.edgeMark[E(v, match[v])] = 'done';
			if (searching && parent[v] && match[v] !== parent[v] && parent[v] !== 0) {
				const id = eid.get(`${v}-${parent[v]}`);
				if (id !== undefined && c.edgeMark[id] === undefined) c.edgeMark[id] = 'visited';
			}
		}
	};
	const panels = (): Panel[] => {
		const ps: Panel[] = [{ kind: 'array', title: 'match', values: match.slice(1), indexBase: 1 }];
		if (searching) {
			ps.push({ kind: 'array', title: 'base', values: base.slice(1), indexBase: 1, marks: Object.fromEntries(base.slice(1).map((b, i) => [i, b !== i + 1 ? ('range' as Mark) : undefined])) });
			ps.push({ kind: 'queue', title: { en: 'queue (even vertices)', vi: 'hàng đợi (đỉnh chẵn)' }, items: queue.slice(qh) });
		}
		return ps;
	};
	const result = (): BlossomResult => ({ size, match: [...match], blossoms, paths: [...paths] });

	const lca = (a: number, b: number) => {
		const seen = new Set<number>();
		for (;;) {
			a = base[a];
			seen.add(a);
			if (match[a] === 0) break;
			a = parent[match[a]];
		}
		for (;;) {
			b = base[b];
			if (seen.has(b)) return b;
			b = parent[match[b]];
		}
	};
	const inBlossom = Array(n + 1).fill(false);
	const markPath = (v: number, b: number, child: number) => {
		while (base[v] !== b) {
			inBlossom[base[v]] = inBlossom[base[match[v]]] = true;
			parent[v] = child;
			child = match[v];
			v = parent[match[v]];
		}
	};
	/** Tree path from x up to the root (through bases), for the message. */
	const cyclePath = (v: number, b: number) => {
		const out: number[] = [];
		for (let x = v; ; ) {
			out.push(x);
			if (base[x] === b || x === b) break;
			out.push(match[x]);
			x = parent[match[x]];
		}
		return out;
	};

	function* findPath(root: number): Generator<GAStep, boolean> {
		used.fill(false);
		parent.fill(0);
		for (let i = 0; i <= n; i += 1) base[i] = i;
		queue = [root];
		qh = 0;
		used[root] = true;
		searching = true;
		paint();
		yield c.step('root', { line: L.root, args: { r: root }, nodeMarks: { [root - 1]: 'active' }, panels: panels() });
		while (qh < queue.length) {
			const v = queue[qh++];
			for (const u of adj[v]) {
				if (base[v] === base[u] || match[v] === u) continue;
				if (u === root || (match[u] !== 0 && parent[match[u]] !== 0)) {
					if (naive) {
						const odd = [];
						for (let x = 1; x <= n; x += 1) if (parent[x] && !used[x]) odd.push(x);
						paint();
						yield c.step('naiveSkip', { line: L.skip, args: { v, u, odd: odd.join(', ') }, edgeMarks: { [E(v, u)]: 'active' }, panels: panels() });
						continue;
					}
					const b = lca(v, u);
					const left = cyclePath(v, b);
					const right = cyclePath(u, b);
					const cycle = [...left, ...right.reverse()];
					if (cycle[0] !== b && cycle[cycle.length - 1] !== b) cycle.push(b);
					inBlossom.fill(false);
					markPath(v, b, u);
					markPath(u, b, v);
					const added: number[] = [];
					for (let i = 1; i <= n; i += 1)
						if (inBlossom[base[i]]) {
							base[i] = b;
							if (!used[i]) (used[i] = true), queue.push(i), added.push(i);
						}
					blossoms += 1;
					paint();
					const cyc = [...new Set(cycle)];
					yield c.step('blossom', {
						line: L.shrink,
						args: { v, u, b, cycle: [...cyc, cyc[0]].join(' – '), added: added.join(', ') || '—' },
						edgeMarks: { [E(v, u)]: 'active' },
						panels: panels(),
					});
				} else if (parent[u] === 0) {
					parent[u] = v;
					if (match[u] === 0) {
						const pathV: number[] = [];
						const pathE: number[] = [];
						for (let x = u; x !== 0; ) {
							const pv = parent[x];
							const nx = match[pv];
							pathV.push(x, pv);
							pathE.push(E(x, pv));
							if (nx) pathE.push(E(pv, nx));
							match[x] = pv;
							match[pv] = x;
							x = nx;
						}
						size += 1;
						const text = pathV.join(' – ');
						paths.push(text);
						searching = false;
						paint();
						yield c.step('augment', {
							line: L.augment,
							args: { v, u, path: text, k: size },
							edgeMarks: Object.fromEntries(pathE.map((id) => [id, 'active' as Mark])),
							nodeMarks: Object.fromEntries(pathV.map((x) => [x - 1, 'active' as Mark])),
							panels: panels(),
						});
						return true;
					}
					used[match[u]] = true;
					queue.push(match[u]);
					paint();
					yield c.step('grow', { line: L.grow, args: { v, u, w: match[u] }, edgeMarks: { [E(v, u)]: 'active' }, panels: panels() });
				}
			}
		}
		paint();
		yield c.step('fail', { line: L.fail, args: { r: root, k: size }, panels: panels() });
		searching = false;
		return false;
	}

	for (let v = 1; v <= n; v += 1) if (match[v] === 0) yield* findPath(v);
	searching = false;
	paint();
	yield c.step('done', { line: L.size, args: { k: size }, panels: panels(), result: result() as unknown as Record<string, unknown> });
}

export const blossomDef: GraphAlgoDef = {
	key: 'blossom',
	code: blossomCode,
	messages: blossomMessages,
	directed: false,
	weighted: false,
	example: blossomExample,
	positions: blossomPositions,
	layout: 'circle',
	legend: blossomLegend,
	base: 1,
	run: (g) => blossomRun(g),
};

/** The search that never shrinks, on the counterexample (static figure only). */
export const naiveDef: GraphAlgoDef = {
	...blossomDef,
	key: 'blossom-naive',
	example: cexGraph,
	positions: [
		{ x: 0.05, y: 0.5 }, // 1
		{ x: 0.35, y: 0.9 }, // 2
		{ x: 0.35, y: 0.1 }, // 3
		{ x: 0.65, y: 0.3 }, // 4
		{ x: 0.65, y: 0.75 }, // 5
		{ x: 0.98, y: 0.1 }, // 6
	],
	run: (g) => blossomRun(g, true),
};
export const cexDef: GraphAlgoDef = { ...naiveDef, key: 'blossom-cex', run: (g) => blossomRun(g) };
