/**
 * Functional graphs page model.
 *
 * - Plain runs (tests, tables): the k-th successor by walking, the jump table, Floyd and Brent cycle finding,
 *   the tail / cycle of every vertex, exactly as templates/graphs/functional-graph.cpp computes them.
 * - `jumpSteps`: the dp-table engine fills up[j][v] = up[j-1][up[j-1][v]] row by row, then answers one query
 *   by the set bits of k (code panel = the template's `Jumps`).
 * - `floydDef`: the graph-algo engine runs `floyd_cycle` (tortoise and hare) on a functional graph.
 * Vertices are 1..n as in the template: a successor array is `next[0..n]` with next[0] = 0 unused, so every
 * function here mirrors the C++ (the graph-algo engine is 0-based inside; `floydDef` converts and sets base: 1).
 * Colours follow viz/GUIDE.md: active = the cell / vertex of this step, visited = cells read or vertices walked,
 * done = answer, candidate = the hare, bad = a cell read before it was computed (counterexample).
 */
import template from '../../../../../templates/graphs/functional-graph.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, lineTable } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

/* ------------------------------------------------------------------ the worked example */

/** next[1..8] of the worked example (next[0] = 0 unused): tail 1 -> 2 -> 3, cycle 3 -> 4 -> 5 -> 6 -> 7 -> 3, and 8 -> 2. */
export const EXAMPLE_NEXT = [0, 2, 3, 4, 5, 6, 7, 3, 2];
export const EXAMPLE_QUERY = { x: 8, k: 11 };
/** A 1-based successor array from the list next[1..n]. */
export const fromList = (list: number[]) => [0, ...list];
/** The visualizer accepts k up to 15, so the table has 4 levels (2^0 .. 2^3). */
export const VIZ_MAX_K = 15;

/* ------------------------------------------------------------------ plain runs */

export function walk(next: number[], x: number, k: number): number {
	for (let i = 0; i < k; i++) x = next[x];
	return x;
}

/** Number of levels Jumps(next, maxK) builds: the bit length of maxK (at least 1). Works for maxK up to 2^62. */
export function levelsFor(maxK: bigint): number {
	let levels = 1;
	while (1n << BigInt(levels) <= maxK) levels++;
	return levels;
}

/** up[j][v] = 2^j-th successor, row-major in j, as the template fills it (column 0 stays 0). */
export function jumpTable(next: number[], levels: number): number[][] {
	const up = [next.slice()];
	for (let j = 1; j < levels; j++) up.push(next.map((_, v) => (v === 0 ? 0 : up[j - 1][up[j - 1][v]])));
	return up;
}

/** The jumps a query takes: one per set bit of k, from the lowest bit. */
export function kthTrace(up: number[][], x: number, k: number) {
	const jumps: { j: number; from: number; to: number }[] = [];
	let v = x;
	for (let j = 0; k > 0; j++, k >>= 1)
		if (k & 1) {
			const to = up[j][v];
			jumps.push({ j, from: v, to });
			v = to;
		}
	return { jumps, answer: v };
}

/** The walk x0, f(x0), ...: tail length mu and cycle length lambda (first repeat, naive). */
export function rhoOf(next: number[], x0: number): { mu: number; lambda: number } {
	const first = new Map<number, number>();
	let v = x0;
	let step = 0;
	while (!first.has(v)) first.set(v, step++), (v = next[v]);
	return { mu: first.get(v)!, lambda: step - first.get(v)! };
}

/** tail / cyc / entry of every vertex v = 1..n, as rho_shape returns them (index 0 is the unused self-loop). */
export function rhoShape(next: number[]) {
	return next.map((_, v) => {
		const { mu, lambda } = rhoOf(next, v);
		return { tail: mu, cyc: lambda, entry: walk(next, v, mu) };
	});
}

/** floyd_cycle exactly as the template runs it, with the positions of every round and the number of calls. */
export function floydRun(next: number[], x0: number) {
	let calls = 0;
	const f = (v: number) => (calls++, next[v]);
	let t = f(x0);
	let h = f(f(x0));
	const phase1: [number, number][] = [[t, h]];
	while (t !== h) (t = f(t)), (h = f(f(h))), phase1.push([t, h]);
	const meet = t;
	let mu = 0;
	t = x0;
	const phase2: [number, number][] = [[t, h]];
	while (t !== h) (t = f(t)), (h = f(h)), mu++, phase2.push([t, h]);
	let lambda = 1;
	h = f(t);
	while (t !== h) (h = f(h)), lambda++;
	return { phase1, meet, phase2, mu, lambda, entry: t, calls };
}

/** brent_cycle exactly as the template runs it. */
export function brentRun(next: number[], x0: number) {
	let calls = 0;
	const f = (v: number) => (calls++, next[v]);
	let power = 1;
	let lambda = 1;
	let t = x0;
	let h = f(x0);
	while (t !== h) {
		if (power === lambda) (t = h), (power *= 2), (lambda = 0);
		h = f(h);
		lambda++;
	}
	t = h = x0;
	for (let i = 0; i < lambda; i++) h = f(h);
	let mu = 0;
	while (t !== h) (t = f(t)), (h = f(h)), mu++;
	return { mu, lambda, calls };
}

/* ------------------------------------------------------------------ dp-table: the jump table */

export const JUMPS_CODE = extractBlock(template, 'struct Jumps {');
const JL = lineFinder(JUMPS_CODE);
export const jumpLines = {
	level0: JL('up.assign(levels, next);'),
	fill: JL('up[j][v] = up[j - 1][up[j - 1][v]];'),
	bit: JL('for (int j = 0; k > 0; ++j, k >>= 1)'),
	take: JL('if (k & 1) v = up[j][v];'),
	ret: JL('return v;'),
};

export const jumpMessages: Messages = {
	en: {
		level0: 'Row j = 0 is next itself: up[0][v] is the vertex one step after v.',
		fill: 'up[{j}][{v}]: jump 2^{jm} from {v} to {mid}, then 2^{jm} more from {mid}: up[{j}][{v}] = up[{jm}][{mid}] = {val}.',
		rowDone: 'Row j = {j} is complete: each cell is the vertex 2^{j} = {p} steps after its column.',
		query: 'Query: the {k}-th successor of x = {x}. k = {bits} in binary: take the jump of every set bit.',
		take: 'Bit {j} of k is 1: jump 2^{j} = {p} steps with up[{j}][{from}] = {to}.',
		skip: 'Bit {j} of k is 0: no jump of 2^{j} = {p} steps; stay at {v}.',
		answer: 'k is used up: the {k}-th successor of {x} is {v}, after {jumps} table look-ups instead of {k} steps.',
		bad: 'up[{j}][{v}] reads up[{jm}][{mid}], which is still empty in this order (it holds 0): the cell gets {got} instead of {val}.',
	},
	vi: {
		level0: 'Hàng j = 0 chính là next: up[0][v] là đỉnh ngay sau v một bước.',
		fill: 'up[{j}][{v}]: nhảy 2^{jm} bước từ {v} tới {mid}, rồi thêm 2^{jm} bước từ {mid}: up[{j}][{v}] = up[{jm}][{mid}] = {val}.',
		rowDone: 'Hàng j = {j} đã xong: mỗi ô là đỉnh cách cột của nó 2^{j} = {p} bước.',
		query: 'Truy vấn: đỉnh kế thứ {k} của x = {x}. k = {bits} ở hệ nhị phân: nhảy theo mọi bit bằng 1.',
		take: 'Bit {j} của k bằng 1: nhảy 2^{j} = {p} bước bằng up[{j}][{from}] = {to}.',
		skip: 'Bit {j} của k bằng 0: không nhảy 2^{j} = {p} bước; vẫn ở {v}.',
		answer: 'Đã dùng hết k: đỉnh kế thứ {k} của {x} là {v}, chỉ sau {jumps} lần tra bảng thay vì {k} bước.',
		bad: 'up[{j}][{v}] đọc up[{jm}][{mid}], ô này vẫn còn trống theo thứ tự này (đang là 0): ô nhận {got} thay vì {val}.',
	},
};

const TABLE_TEXT = {
	en: { title: 'up[j][v]: the vertex 2^j steps after v' },
	vi: { title: 'up[j][v]: đỉnh cách v đúng 2^j bước' },
} satisfies Record<Lang, Record<string, string>>;

type Cell = readonly [number, number];

/** Fill the jump table (rows j, columns v) and answer one query, as Jumps does. */
export function* jumpSteps(next: number[], x: number, k: number, lang: Lang = 'en', maxK = VIZ_MAX_K): Generator<Step<DpTableState>> {
	const n = next.length - 1;
	const levels = levelsFor(BigInt(maxK));
	// cells[j][v] for v = 0..n like the C++ table; the figure shows columns 1..n (column c of the figure = vertex c + 1)
	const cells: (number | null)[][] = Array.from({ length: levels }, () => Array(n + 1).fill(null));
	const at = (j: number, v: number): Cell => [j, v - 1];
	const base = (extra: Partial<DpTableState> = {}): DpTableState => ({
		cells: cells.map((r) => r.slice(1)),
		rowHeaders: Array.from({ length: levels }, (_, j) => `j=${j}`),
		colHeaders: Array.from({ length: n }, (_, c) => c + 1),
		corner: 'j \\ v',
		title: TABLE_TEXT[lang].title,
		...extra,
	});
	cells[0] = next.slice();
	yield { state: base({ focusRow: 0 }), line: jumpLines.level0, msg: 'level0', vars: { n } };
	for (let j = 1; j < levels; j++) {
		for (let v = 1; v <= n; v++) {
			const mid = cells[j - 1][v]!;
			const val = cells[j - 1][mid]!;
			cells[j][v] = val;
			const reads = [
				{ at: at(j - 1, v), label: `→${mid}` },
				{ at: at(j - 1, mid), label: `→${val}`, chosen: true },
			];
			yield {
				state: base({ active: at(j, v), reads }),
				line: jumpLines.fill,
				msg: 'fill',
				vars: { j, v, 'up[j][v]': val },
				args: { jm: j - 1, mid, val },
			};
		}
	}
	yield { state: base({ focusRow: levels - 1 }), line: jumpLines.fill, msg: 'rowDone', args: { j: levels - 1, p: 2 ** (levels - 1) } };
	const bits = k.toString(2);
	yield { state: base({ focusCol: x - 1 }), line: jumpLines.bit, msg: 'query', vars: { x, k }, args: { bits } };
	const path: Cell[] = [];
	const arrows: { from: Cell; to: Cell; mark: 'done' }[] = [];
	let v = x;
	let left = k;
	let taken = 0;
	for (let j = 0; left > 0; j++, left >>= 1) {
		if (left & 1) {
			const to = cells[j][v]!;
			path.push(at(j, v));
			if (path.length > 1) arrows.push({ from: path[path.length - 2], to: at(j, v), mark: 'done' });
			taken++;
			yield {
				state: base({ active: at(j, v), path: path.slice(0, -1), arrows: arrows.slice() }),
				line: jumpLines.take,
				msg: 'take',
				vars: { j, v: to, k: left >> 1 },
				args: { from: v, to, p: 2 ** j },
			};
			v = to;
		} else {
			yield {
				state: base({ focusRow: j, path: path.slice(), arrows: arrows.slice() }),
				line: jumpLines.bit,
				msg: 'skip',
				vars: { j, v, k: left >> 1 },
				args: { p: 2 ** j },
			};
		}
	}
	yield { state: base({ path: path.slice(), arrows: arrows.slice() }), line: jumpLines.ret, msg: 'answer', vars: { v }, args: { x, k, jumps: taken } };
}

/**
 * Counterexample: fill the table vertex by vertex (v = 1..n outer, j inner) in a table of zeros. Level j - 1 of a
 * later vertex is still empty (0, not a vertex) when it is read, so the first such read gives a wrong cell; a 0
 * then reads column 0, which stays 0. Returns the final table, the first wrong cell and the wrong cells [j, v].
 */
export function wrongOrder(next: number[], levels: number) {
	const n = next.length - 1;
	const cells: number[][] = Array.from({ length: levels }, (_, j) => (j === 0 ? next.slice() : Array(n + 1).fill(0)));
	const filled: boolean[][] = Array.from({ length: levels }, (_, j) => Array(n + 1).fill(j === 0));
	const truth = jumpTable(next, levels);
	let first: { j: number; v: number; mid: number; got: number; val: number } | null = null;
	for (let v = 1; v <= n; v++)
		for (let j = 1; j < levels; j++) {
			const mid = cells[j - 1][v];
			cells[j][v] = cells[j - 1][mid];
			if (!first && !filled[j - 1][mid]) first = { j, v, mid, got: cells[j][v], val: truth[j][v] };
			filled[j][v] = true;
		}
	const wrong = cells.flatMap((row, j) => row.map((c, v) => (v > 0 && c !== truth[j][v] ? ([j, v] as Cell) : null)).filter((c): c is Cell => c !== null));
	return { cells, truth, first: first!, wrong };
}

/** The counterexample as one dp-table state (wrong cells red, the bad read blue). */
export function wrongOrderState(next: number[], levels: number, lang: Lang = 'en'): DpTableState {
	const w = wrongOrder(next, levels);
	const { j, v, mid } = w.first;
	return {
		cells: w.cells.map((r) => r.slice(1)),
		rowHeaders: Array.from({ length: levels }, (_, r) => `j=${r}`),
		colHeaders: Array.from({ length: next.length - 1 }, (_, c) => c + 1),
		corner: 'j \\ v',
		title: TABLE_TEXT[lang].title,
		bad: w.wrong.map(([r, c]) => [r, c - 1] as Cell),
		active: [j, v - 1],
		reads: [{ at: [j - 1, mid - 1], mark: 'bad' }],
	};
}

/* ------------------------------------------------------------------ graph-algo: Floyd's tortoise and hare */

const FLOYD_CODE = extractBlock(template, 'pair<long long, long long> floyd_cycle(');
const FL = lineTable(FLOYD_CODE, {
	start: 'int t = f(x0), h = f(f(x0));',
	round: 'while (t != h) t = f(t), h = f(f(h));',
	restart: 't = x0;',
	both: 'while (t != h) t = f(t), h = f(h), ++mu;',
	around: 'h = f(t);',
	lap: 'while (t != h) h = f(h), ++lambda;',
	ret: 'return {mu, lambda};',
});
export const floydLines = FL;

export const floydMessages: Messages = {
	en: {
		start: 'Start at x0 = {x0}: the tortoise T takes one step (to {t}), the hare H two steps (to {h}).',
		round: 'Phase 1, round {i}: T moves 1 step to {t}, H moves 2 steps to {h}. They differ, keep going.',
		meet: 'Phase 1 ends: T and H meet at {t} after {i} rounds. Both are on the cycle, and i = {i} is a multiple of the cycle length.',
		restart: 'Phase 2: put T back at x0 = {x0}; H stays at the meeting point {h}. Now both move 1 step at a time.',
		both: 'Phase 2: T moves to {t}, H moves to {h} (mu = {mu}).',
		entry: 'T and H meet at {t}, the first vertex of the cycle: the tail has mu = {mu} vertices.',
		around: 'Phase 3: H walks once around the cycle from the entry {t}; lambda counts the steps.',
		lap: 'H moves to {h} (lambda = {lambda}).',
		done: 'H is back at {t}: the cycle has lambda = {lambda} vertices. Answer: mu = {mu}, lambda = {lambda}, after {calls} calls of f.',
	},
	vi: {
		start: 'Bắt đầu tại x0 = {x0}: con rùa T đi một bước (tới {t}), con thỏ H đi hai bước (tới {h}).',
		round: 'Pha 1, vòng {i}: T đi 1 bước tới {t}, H đi 2 bước tới {h}. Hai con khác nhau, đi tiếp.',
		meet: 'Pha 1 kết thúc: T và H gặp nhau tại {t} sau {i} vòng. Cả hai đều trên chu trình, và i = {i} là bội của độ dài chu trình.',
		restart: 'Pha 2: đưa T về x0 = {x0}; H đứng yên ở điểm gặp {h}. Giờ cả hai cùng đi 1 bước mỗi lần.',
		both: 'Pha 2: T đi tới {t}, H đi tới {h} (mu = {mu}).',
		entry: 'T và H gặp nhau tại {t}, đỉnh đầu tiên của chu trình: phần đuôi có mu = {mu} đỉnh.',
		around: 'Pha 3: H đi một vòng quanh chu trình từ điểm vào {t}; lambda đếm số bước.',
		lap: 'H đi tới {h} (lambda = {lambda}).',
		done: 'H đã quay lại {t}: chu trình có lambda = {lambda} đỉnh. Kết quả: mu = {mu}, lambda = {lambda}, sau {calls} lần gọi f.',
	},
};

/**
 * next[0..n] (1-based, next[0] = 0) of a functional graph given as an engine edge list (0-based inside; the editor
 * shows 1..n); null if some vertex has no or several out-edges.
 */
export function successorsOf(g: GraphInput): number[] | null {
	const next = Array(g.n + 1).fill(-1);
	next[0] = 0;
	for (const e of g.edges) {
		if (next[e.u + 1] !== -1) return null;
		next[e.u + 1] = e.v + 1;
	}
	return next.includes(-1) ? null : next;
}

/** The engine graph (0-based inside) of a 1-based successor array next[0..n]. */
export const toGraph = (next: number[]): GraphInput => ({
	n: next.length - 1,
	directed: true,
	weighted: false,
	edges: next.slice(1).map((v, i) => ({ u: i, v: v - 1, w: 1 })),
});

function* floydSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const next = successorsOf(g)!;
	const x0 = Math.min(sel.start ?? 0, g.n - 1) + 1; // the picker gives the engine's 0-based id; vertices are 1..n
	const c = new Canvas(g);
	let calls = 0;
	const f = (v: number) => (calls++, next[v]);
	const walked = new Set<number>();
	const show = (t: number, h: number, extra: { done?: number[] } = {}) => {
		for (let v = 1; v <= g.n; v++) {
			c.sub[v - 1] = v === t && v === h ? 'T H' : v === t ? 'T' : v === h ? 'H' : undefined;
			c.mark[v - 1] = extra.done?.includes(v) ? 'done' : v === t ? 'active' : v === h ? 'candidate' : walked.has(v) ? 'visited' : undefined;
		}
	};
	const panels = (mu: number | string, lambda: number | string): Panel[] => [
		{ kind: 'table', title: { en: 'state', vi: 'trạng thái' }, rows: [[mu, lambda, calls]], rowHeaders: [''], colHeaders: ['mu', 'lambda', 'calls'] },
	];
	let t = f(x0);
	let h = f(f(x0));
	walked.add(x0).add(t).add(next[x0]).add(h);
	show(t, h);
	yield c.step('start', { line: FL.start, vars: { t, h }, args: { x0, t, h }, panels: panels('?', '?') });
	let i = 1;
	while (t !== h) {
		t = f(t);
		const mid = f(h);
		h = f(mid);
		i++;
		walked.add(t).add(mid).add(h);
		show(t, h);
		yield c.step(t === h ? 'meet' : 'round', { line: FL.round, vars: { t, h }, args: { i, t, h }, panels: panels('?', '?') });
	}
	let mu = 0;
	t = x0;
	walked.clear();
	walked.add(x0);
	show(t, h);
	yield c.step('restart', { line: FL.restart, vars: { t, h, mu }, args: { x0, h }, panels: panels(mu, '?') });
	while (t !== h) {
		t = f(t);
		h = f(h);
		mu++;
		walked.add(t);
		show(t, h);
		yield c.step(t === h ? 'entry' : 'both', { line: FL.both, vars: { t, h, mu }, args: { t, h, mu }, panels: panels(mu, '?') });
	}
	const entry = t;
	let lambda = 1;
	h = f(t);
	const cycle = [entry, h];
	walked.clear();
	show(t, h, { done: [entry] });
	yield c.step('around', { line: FL.around, vars: { t, h, lambda }, args: { t }, panels: panels(mu, lambda) });
	while (t !== h) {
		h = f(h);
		lambda++;
		cycle.push(h);
		show(t, h, { done: cycle.slice(0, -1) });
		if (t !== h) yield c.step('lap', { line: FL.lap, vars: { t, h, lambda }, args: { h, lambda }, panels: panels(mu, lambda) });
	}
	for (const [id, e] of g.edges.entries()) if (cycle.includes(e.u + 1) && cycle.includes(e.v + 1) && next[e.u + 1] === e.v + 1) c.edgeMark[id] = 'done';
	show(t, h, { done: cycle });
	yield c.step('done', { line: FL.ret, vars: { mu, lambda }, args: { t, mu, lambda, calls }, panels: panels(mu, lambda), result: { mu, lambda, entry, calls } });
}

/** Random functional graph without self-loops (the editor does not accept u-u): 5..8 vertices. */
function randomFunctional(rand: () => number): GraphInput {
	const n = 5 + Math.floor(rand() * 4);
	const list = Array.from({ length: n }, (_, i) => {
		const u = i + 1;
		let v = 1 + Math.floor(rand() * (n - 1));
		if (v >= u) v++;
		return v;
	});
	return toGraph(fromList(list));
}

/** Hand positions of vertices 1..8 (entry i is vertex i + 1). */
export const EXAMPLE_POSITIONS = [
	{ x: 0.05, y: 0.75 },
	{ x: 0.27, y: 0.75 },
	{ x: 0.5, y: 0.75 },
	{ x: 0.6, y: 0.15 },
	{ x: 0.88, y: 0.15 },
	{ x: 0.98, y: 0.62 },
	{ x: 0.75, y: 0.95 },
	{ x: 0.12, y: 0.12 },
];

export const floydDef: GraphAlgoDef = {
	key: 'floyd',
	code: FLOYD_CODE,
	messages: floydMessages,
	directed: true,
	weighted: false,
	base: 1,
	example: toGraph(EXAMPLE_NEXT),
	positions: EXAMPLE_POSITIONS,
	layout: 'circle',
	selectors: [{ id: 'start', label: { en: 'Start x0', vi: 'Đỉnh xuất phát x0' }, default: 0 }],
	check: (g) => (successorsOf(g) ? null : { en: 'Every vertex needs exactly one outgoing edge u-v (a functional graph).', vi: 'Mỗi đỉnh cần đúng một cạnh đi ra u-v (đồ thị hàm).' }),
	random: randomFunctional,
	legend: [
		{ mark: 'active', label: { en: 'tortoise T', vi: 'con rùa T' } },
		{ mark: 'candidate', label: { en: 'hare H', vi: 'con thỏ H' } },
		{ mark: 'visited', label: { en: 'walked in this phase', vi: 'đã đi qua trong pha này' } },
		{ mark: 'done', label: { en: 'the cycle found', vi: 'chu trình tìm được' } },
	],
	run: floydSteps,
};
