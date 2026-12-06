/**
 * Karp's minimum mean cycle on the graph-algo engine. Code panel = the `min_mean_cycle` function of
 * templates/graphs/min-mean-cycle.cpp (vertices 1..n, `base: 1`; `run` and `result` stay 0-based inside).
 * Steps: row 0 (all zeros), one step per row k = 1..n of the table d[k][v], one step per vertex (its fractions and
 * their max), the min over vertices, one step per edge of the walk back from v*, then the cycle cut at the first
 * repeated vertex. Fractions are exact (integer numerator and denominator), as in the template.
 */
import template from '../../../../../templates/graphs/min-mean-cycle.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';

export const karpCode = extractBlock(template, 'MeanCycleResult min_mean_cycle(');
export const karpLines = lineTable(karpCode, {
	init: 'for (int v = 1; v <= n; ++v) d[0][v] = 0;',
	row: 'for (int k = 1; k <= n; ++k)',
	skip: 'if (d[n][v] == INF) continue;',
	frac: 'if (hi_den == 0 ||',
	best: 'if (!found || (__int128)hi_num',
	none: 'if (!found) return',
	back: 'at[k - 1] = e.from, by[k] = i;',
	repeat: 'if (seen[at[k]] != -1) {',
	end: 'return {true, best_num / g',
});
const L = karpLines;

export const karpMessages = {
	en: {
		start: 'Row k = 0: d[0][v] = 0 for every v. A walk may start anywhere, and with 0 edges it weighs 0.',
		row: 'Row k = {k}: d[{k}][v] = min over edges u → v of d[{km}][u] + w(u, v), the lightest walk with exactly {k} edges ending at v. Row: [{list}].',
		skip: 'Vertex {v}: d[{n}][{v}] = ∞ (no walk with {n} edges ends here), so {v} is skipped.',
		vertex: 'Vertex {v}: (d[{n}][{v}] − d[k][{v}]) / ({n} − k) for k = 0..{nm} gives {fracs}. Their max is {max}.',
		best: 'The minimum of the maxima is {mean}, at v* = {v}. That is the minimum cycle mean.',
		none: 'No d[{n}][v] is finite: no walk has {n} edges, so (pigeonhole) the graph has no cycle.',
		back: 'Walk back: edge {u} → {v} is tight, d[{km}][{u}] + {w} = d[{k}][{v}] = {d}. The {k}-th vertex of the walk is {u}.',
		cycle: 'The walk is {walk}. Its first repeated vertex is {x}, which closes the cycle {cyc}: {sum} / {len} = {mean}.',
	},
	vi: {
		start: 'Hàng k = 0: d[0][v] = 0 với mọi v. Một đường đi (walk) có thể bắt đầu ở bất kỳ đâu, và với 0 cạnh nó nặng 0.',
		row: 'Hàng k = {k}: d[{k}][v] = min trên các cạnh u → v của d[{km}][u] + w(u, v), đường đi nhẹ nhất có đúng {k} cạnh kết thúc ở v. Hàng: [{list}].',
		skip: 'Đỉnh {v}: d[{n}][{v}] = ∞ (không đường đi nào có {n} cạnh kết thúc ở đây), nên bỏ qua {v}.',
		vertex: 'Đỉnh {v}: (d[{n}][{v}] − d[k][{v}]) / ({n} − k) với k = 0..{nm} cho {fracs}. Lớn nhất là {max}.',
		best: 'Nhỏ nhất trong các giá trị lớn nhất là {mean}, tại v* = {v}. Đó là trung bình nhỏ nhất của một chu trình.',
		none: 'Không d[{n}][v] nào hữu hạn: không đường đi nào có {n} cạnh, nên (nguyên lý Dirichlet) đồ thị không có chu trình.',
		back: 'Đi ngược: cạnh {u} → {v} khớp, d[{km}][{u}] + {w} = d[{k}][{v}] = {d}. Đỉnh thứ {k} của đường đi là {u}.',
		cycle: 'Đường đi là {walk}. Đỉnh lặp lại đầu tiên là {x}, nó khép chu trình {cyc}: {sum} / {len} = {mean}.',
	},
};

const L1 = (v: number) => v + 1;
const fmt = (d: number) => (d === Infinity ? '∞' : String(d));
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** a / b as printed on the page: unreduced "a/b"; "0" when a = 0, "a" when b = 1. */
export const fracRaw = (a: number, b: number) => (a === 0 ? '0' : b === 1 ? String(a) : `${a}/${b}`);
/** a / b reduced: "3/2", or "3" when the denominator becomes 1. */
export const fracReduced = (a: number, b: number) => {
	const g = gcd(a, b) || 1;
	return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`;
};

export interface KarpResult {
	/** d[k][v], k = 0..n, v = 0..n-1 (0-based vertex, Infinity when no walk). */
	d: number[][];
	/** per vertex: the max fraction [num, den], or null when d[n][v] = ∞. */
	maxima: ([number, number] | null)[];
	hasCycle: boolean;
	num: number;
	den: number;
	/** v* (0-based), -1 without a cycle. */
	best: number;
	/** the n-edge walk into v*, at[0..n] (0-based vertices). */
	walk: number[];
	/** the optimal cycle as 0-based vertices in walking order. */
	cycle: number[];
}

/** The whole computation, exactly as the template (first tight edge in input order on the way back). */
export function karp(g: GraphInput): KarpResult {
	const n = g.n;
	const d = Array.from({ length: n + 1 }, (_, k) => Array<number>(n).fill(k === 0 ? 0 : Infinity));
	for (let k = 1; k <= n; k += 1) for (const e of g.edges) if (d[k - 1][e.u] !== Infinity) d[k][e.v] = Math.min(d[k][e.v], d[k - 1][e.u] + e.w);
	const maxima: ([number, number] | null)[] = [];
	let found = false;
	let bn = 0;
	let bd = 1;
	let best = -1;
	for (let v = 0; v < n; v += 1) {
		if (d[n][v] === Infinity) {
			maxima.push(null);
			continue;
		}
		let hn = 0;
		let hd = 0;
		for (let k = 0; k < n; k += 1) {
			if (d[k][v] === Infinity) continue;
			const a = d[n][v] - d[k][v];
			const b = n - k;
			if (hd === 0 || a * hd > hn * b) (hn = a), (hd = b);
		}
		maxima.push([hn, hd]);
		if (!found || hn * bd < bn * hd) (found = true), (bn = hn), (bd = hd), (best = v);
	}
	if (!found) return { d, maxima, hasCycle: false, num: 0, den: 1, best: -1, walk: [], cycle: [] };
	const at = Array<number>(n + 1).fill(-1);
	const by = Array<number>(n + 1).fill(-1);
	at[n] = best;
	for (let k = n; k >= 1; k -= 1) {
		for (const [i, e] of g.edges.entries()) {
			if (e.v === at[k] && d[k - 1][e.u] !== Infinity && d[k - 1][e.u] + e.w === d[k][at[k]]) {
				at[k - 1] = e.u;
				by[k] = i;
				break;
			}
		}
	}
	const seen = Array<number>(n).fill(-1);
	let cycle: number[] = [];
	for (let k = 0; k <= n; k += 1) {
		if (seen[at[k]] !== -1) {
			cycle = at.slice(seen[at[k]], k);
			break;
		}
		seen[at[k]] = k;
	}
	const gg = gcd(bn, bd) || 1;
	return { d, maxima, hasCycle: true, num: bn / gg, den: bd / gg, best, walk: at, cycle };
}

export function* karpSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const r = karp(g);
	const c = new Canvas(g);
	const maxRow = (upto: number) => r.maxima.map((m, v) => (v > upto ? '' : m === null ? '–' : fracReduced(m[0], m[1])));
	const panels = (rows: number, opt: { marks?: Record<string, Mark | undefined>; colMarks?: Record<number, Mark | undefined>; upto?: number; walkFrom?: number } = {}): Panel[] => {
		const out: Panel[] = [
			{
				kind: 'table',
				title: { en: 'd[k][v] (row k, column v)', vi: 'd[k][v] (hàng k, cột v)' },
				rows: r.d.slice(0, rows + 1).map((row) => row.map(fmt)),
				rowHeaders: Array.from({ length: rows + 1 }, (_, k) => k),
				colHeaders: Array.from({ length: n }, (_, v) => L1(v)),
				marks: opt.marks ?? {},
				colMarks: opt.colMarks ?? {},
			},
		];
		if (opt.upto !== undefined)
			out.push({ kind: 'array', title: { en: 'max over k', vi: 'max theo k' }, values: maxRow(opt.upto), indexBase: 1, marks: r.best >= 0 && opt.upto >= n ? { [r.best]: 'done' } : {} });
		if (opt.walkFrom !== undefined)
			out.push({ kind: 'array', title: { en: 'walk at[k]', vi: 'đường đi at[k]' }, values: r.walk.map((v, k) => (k >= opt.walkFrom! ? L1(v) : '')), indexBase: 0 });
		return out;
	};
	const rowMarks = (k: number, m: Mark) => Object.fromEntries(Array.from({ length: n }, (_, v) => [`${k},${v}`, m]));

	yield c.step('start', { line: L.init, panels: panels(0, { marks: rowMarks(0, 'active') }) });
	for (let k = 1; k <= n; k += 1) {
		yield c.step('row', {
			line: L.row,
			vars: { k },
			args: { k, km: k - 1, list: r.d[k].map(fmt).join(', ') },
			panels: panels(k, { marks: rowMarks(k, 'active') }),
		});
	}
	for (let v = 0; v < n; v += 1) {
		const m = r.maxima[v];
		if (m === null) {
			yield c.step('skip', { line: L.skip, vars: { v: L1(v) }, args: { v: L1(v), n }, nodeMarks: { [v]: 'muted' }, panels: panels(n, { colMarks: { [v]: 'muted' }, upto: v }) });
			continue;
		}
		const fracs: string[] = [];
		let argK = -1;
		for (let k = 0; k < n; k += 1) {
			if (r.d[k][v] === Infinity) continue;
			const a = r.d[n][v] - r.d[k][v];
			fracs.push(fracRaw(a, n - k));
			if (argK < 0 && a * m[1] === m[0] * (n - k)) argK = k;
		}
		const marks: Record<string, Mark | undefined> = { [`${n},${v}`]: 'visited', [`${argK},${v}`]: 'candidate' };
		yield c.step('vertex', {
			line: L.frac,
			vars: { v: L1(v), hi: fracReduced(m[0], m[1]) },
			args: { v: L1(v), n, nm: n - 1, fracs: fracs.join(', '), max: fracReduced(m[0], m[1]) },
			nodeMarks: { [v]: 'active' },
			panels: panels(n, { colMarks: { [v]: 'active' }, marks, upto: v }),
		});
	}
	if (!r.hasCycle) {
		c.mark = c.mark.map(() => 'muted');
		yield c.step('none', { line: L.none, args: { n }, panels: panels(n, { upto: n }), result: { hasCycle: false } });
		return;
	}
	const mean = fracReduced(r.num, r.den);
	c.mark[r.best] = 'done';
	yield c.step('best', { line: L.best, vars: { v: L1(r.best) }, args: { mean, v: L1(r.best) }, panels: panels(n, { colMarks: { [r.best]: 'done' }, upto: n }) });
	const edgeOf = (k: number) => g.edges.findIndex((e) => e.v === r.walk[k] && r.d[k - 1][e.u] !== Infinity && r.d[k - 1][e.u] + e.w === r.d[k][r.walk[k]]);
	for (let k = n; k >= 1; k -= 1) {
		const i = edgeOf(k);
		const e = g.edges[i];
		c.edgeMark[i] = 'visited';
		const marks: Record<string, Mark | undefined> = {};
		for (let j = k - 1; j <= n; j += 1) marks[`${j},${r.walk[j]}`] = 'visited';
		marks[`${k - 1},${e.u}`] = 'active';
		yield c.step('back', {
			line: L.back,
			vars: { k, 'e.from': L1(e.u) },
			args: { u: L1(e.u), v: L1(e.v), w: e.w, k, km: k - 1, d: r.d[k][e.v] },
			nodeMarks: { [e.u]: 'active' },
			edgeMarks: { [i]: 'active' },
			panels: panels(n, { marks, upto: n, walkFrom: k - 1 }),
		});
	}
	c.edgeMark = c.edgeMark.map(() => undefined);
	const cyc = r.cycle;
	let sum = 0;
	for (let j = 0; j < cyc.length; j += 1) {
		const u = cyc[j];
		const v = cyc[(j + 1) % cyc.length];
		// the edge the walk used between these two visits
		const k = r.walk.findIndex((x, t) => t > 0 && r.walk[t - 1] === u && x === v);
		const i = edgeOf(k);
		c.edgeMark[i] = 'done';
		sum += g.edges[i].w;
	}
	c.mark = c.mark.map((_, v) => (cyc.includes(v) ? 'done' : undefined));
	yield c.step('cycle', {
		line: L.repeat,
		args: { walk: r.walk.map(L1).join(' → '), x: L1(cyc[0]), cyc: [...cyc, cyc[0]].map(L1).join(' → '), sum, len: cyc.length, mean },
		panels: panels(n, { upto: n, walkFrom: 0 }),
		result: { hasCycle: true, num: r.num, den: r.den, best: L1(r.best), walk: r.walk.map(L1), cycle: cyc.map(L1), sum, len: cyc.length },
	});
}

/** The worked example: vertices 1..4, edges 1→2 (1), 2→3 (4), 3→1 (1), 2→4 (2), 4→2 (1), 3→4 (0) (engine ids 0-based). */
export const karpExample: GraphInput = {
	n: 4,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 1, v: 2, w: 4 },
		{ u: 2, v: 0, w: 1 },
		{ u: 1, v: 3, w: 2 },
		{ u: 3, v: 1, w: 1 },
		{ u: 2, v: 3, w: 0 },
	],
};
export const karpPositions = [
	{ x: 0, y: 0 },
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: 1, y: 1 },
];

export const karpDef: GraphAlgoDef = {
	key: 'karp',
	code: karpCode,
	messages: karpMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-9, 20],
	example: karpExample,
	positions: karpPositions,
	layout: 'circle',
	random: (rand) => {
		const n = 3 + Math.floor(rand() * 3);
		const edges: GraphInput['edges'] = [];
		const seen = new Set<string>();
		const add = (u: number, v: number, w: number) => {
			if (u === v || seen.has(`${u}>${v}`)) return;
			seen.add(`${u}>${v}`);
			edges.push({ u, v, w });
		};
		for (let v = 0; v < n; v += 1) add(v, (v + 1) % n, Math.floor(rand() * 10) - 2);
		for (let k = 0; k < n; k += 1) add(Math.floor(rand() * n), Math.floor(rand() * n), Math.floor(rand() * 12) - 3);
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'active', label: { en: 'row / vertex / edge worked on now', vi: 'hàng / đỉnh / cạnh đang xét' } },
		{ mark: 'candidate', label: { en: 'the k that gives the max', vi: 'k cho giá trị lớn nhất' } },
		{ mark: 'visited', label: { en: 'd[n][v] / the walk back', vi: 'd[n][v] / đường đi ngược' } },
		{ mark: 'done', label: { en: 'v* and the optimal cycle', vi: 'v* và chu trình tối ưu' } },
	],
	run: karpSteps,
};
