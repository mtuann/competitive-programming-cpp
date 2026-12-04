/**
 * Markov chains and random walks: the model behind the figures and the visualizer of the topic page.
 * Exact rational arithmetic (BigInt fractions), so every number the page prints is checked exactly.
 * - `walkDist` mirrors templates/math/markov-chain.cpp (step_distribution inside walk_steps) on the dp-table
 *   engine: row t = the distribution after t steps of the walk from vertex 0, the exit n-1 absorbing.
 * - `gaussSnapshots` mirrors solve_linear (partial pivoting by |entry|, strict '>' so the first largest row
 *   wins, then back substitution) on the system (I - Q) h = 1 of hitting_times.
 */
import template from '../../../../../templates/math/markov-chain.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type DpTableState } from '../engines/dp-table/dp-table';

/* ------------------------------------------------------------------ fractions */

const babs = (x: bigint) => (x < 0n ? -x : x);
const bgcd = (a: bigint, b: bigint): bigint => (b === 0n ? babs(a) : bgcd(b, a % b));

export class Frac {
	readonly n: bigint;
	readonly d: bigint;
	constructor(n: bigint | number, d: bigint | number = 1n) {
		let N = BigInt(n);
		let D = BigInt(d);
		if (D === 0n) throw new Error('zero denominator');
		if (D < 0n) (N = -N), (D = -D);
		const g = bgcd(N, D) || 1n;
		this.n = N / g;
		this.d = D / g;
	}
	add(o: Frac) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
	sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
	mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d); }
	div(o: Frac) { return new Frac(this.n * o.d, this.d * o.n); }
	abs() { return new Frac(babs(this.n), this.d); }
	isZero() { return this.n === 0n; }
	/** this > o */
	gt(o: Frac) { return this.n * o.d > o.n * this.d; }
	eq(o: Frac) { return this.n === o.n && this.d === o.d; }
	toNumber() { return Number(this.n) / Number(this.d); }
	toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
}
export const F = (n: number | bigint, d: number | bigint = 1) => new Frac(n, d);
const ZERO = F(0);
const ONE = F(1);

/** Decimal text; VI uses a decimal comma. */
export function decimal(x: Frac, digits: number, lang: Lang = 'en'): string {
	const t = x.toNumber().toFixed(digits);
	return lang === 'vi' ? t.replace('.', ',') : t;
}

/** Short cell text: the fraction when its denominator has at most 3 digits, else 3 decimals. */
export function short(x: Frac, lang: Lang = 'en'): string {
	return x.d <= 999n ? x.toString() : decimal(x, 3, lang);
}

/* ------------------------------------------------------------------ graphs */

export interface Graph {
	n: number;
	edges: [number, number][];
	/** Neighbors in input order (the order the solution pushes them). */
	adj: number[][];
}

export function graph(n: number, edges: [number, number][]): Graph {
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of edges) adj[a].push(b), adj[b].push(a);
	return { n, edges, adj };
}

/** Kattis Lost In The Woods, sample 3: the worked example (start 0, exit 3). Answer 10/3. */
export const EXAMPLE = graph(4, [
	[0, 1],
	[1, 3],
	[3, 0],
	[0, 2],
]);
/** Sample 1 (triangle, answer 2) and sample 2 (answer 74/11 = 6.727273). */
export const SAMPLE1 = graph(3, [
	[0, 1],
	[1, 2],
	[0, 2],
]);
export const SAMPLE2 = graph(5, [
	[0, 1],
	[0, 2],
	[1, 2],
	[2, 4],
	[0, 3],
	[3, 4],
]);
/** The counterexample: a second component {2, 3} and an isolated vertex 4 (edge case 5 of the kit). */
export const SPLIT = graph(6, [
	[0, 1],
	[1, 5],
	[2, 3],
]);

/** Transition matrix of the walk: uniform over the neighbors; the exit n-1 (and any isolated vertex) stays put. */
export function transition(g: Graph): Frac[][] {
	const { n, adj } = g;
	const P = Array.from({ length: n }, () => Array.from({ length: n }, () => ZERO));
	for (let v = 0; v < n; v++) {
		if (v === n - 1 || adj[v].length === 0) {
			P[v][v] = ONE;
			continue;
		}
		for (const w of adj[v]) P[v][w] = P[v][w].add(F(1, adj[v].length));
	}
	return P;
}

/** Vertices reachable from 0 (the friend's component). */
export function component(g: Graph, from = 0): boolean[] {
	const seen = Array<boolean>(g.n).fill(false);
	const stack = [from];
	seen[from] = true;
	while (stack.length) {
		const v = stack.pop()!;
		for (const w of g.adj[v]) if (!seen[w]) (seen[w] = true), stack.push(w);
	}
	return seen;
}

/* ------------------------------------------------------------------ Gaussian elimination (solve_linear) */

export type GaussKind = 'system' | 'column' | 'back';
export interface GaussSnapshot {
	kind: GaussKind;
	/** Rows of [A | b] after this stage, unknowns in the order `vars`. */
	a: Frac[][];
	b: Frac[];
	/** The column just eliminated (kind 'column'). */
	col?: number;
	/** Whether rows were swapped for the pivot of `col`. */
	swapped?: boolean;
	/** The solution (kind 'back'). */
	x?: Frac[];
}

/** The system (I - Q) h = 1 of hitting_times: unknowns = the exit's component without the exit. */
export function hittingSystem(g: Graph): { vars: number[]; a: Frac[][]; b: Frac[] } {
	const exit = g.n - 1;
	const seen = component(g, exit); // undirected: exactly the vertices that can reach the exit
	const vars: number[] = [];
	const id = Array<number>(g.n).fill(-1);
	for (let v = 0; v < g.n; v++) if (seen[v] && v !== exit) (id[v] = vars.length), vars.push(v);
	const P = transition(g);
	const a = vars.map((v, i) => vars.map((w, j) => (i === j ? ONE : ZERO).sub(P[v][w])));
	return { vars, a, b: vars.map(() => ONE) };
}

/** solve_linear step by step: the start, the state after each column, the solution. */
export function gaussSnapshots(a0: Frac[][], b0: Frac[]): GaussSnapshot[] {
	const a = a0.map((r) => [...r]);
	const b = [...b0];
	const n = a.length;
	const snap = (kind: GaussKind, extra: Partial<GaussSnapshot> = {}): GaussSnapshot => ({ kind, a: a.map((r) => [...r]), b: [...b], ...extra });
	const out: GaussSnapshot[] = [snap('system')];
	for (let c = 0; c < n; c++) {
		let piv = c;
		for (let r = c + 1; r < n; r++) if (a[r][c].abs().gt(a[piv][c].abs())) piv = r;
		[a[c], a[piv]] = [a[piv], a[c]];
		[b[c], b[piv]] = [b[piv], b[c]];
		for (let r = c + 1; r < n; r++) {
			const f = a[r][c].div(a[c][c]);
			if (f.isZero()) continue;
			for (let j = c; j < n; j++) a[r][j] = a[r][j].sub(f.mul(a[c][j]));
			b[r] = b[r].sub(f.mul(b[c]));
		}
		if (c < n - 1) out.push(snap('column', { col: c, swapped: piv !== c }));
	}
	const x = Array.from({ length: n }, () => ZERO);
	for (let r = n - 1; r >= 0; r--) {
		let s = b[r];
		for (let j = r + 1; j < n; j++) s = s.sub(a[r][j].mul(x[j]));
		x[r] = s.div(a[r][r]);
	}
	out.push(snap('back', { x }));
	return out;
}

/** Exact hitting times of the exit from every vertex: 0 at the exit, null (infinite) outside the component of 0. */
export function hittingTimes(g: Graph): (Frac | null)[] {
	const { vars, a, b } = hittingSystem(g);
	const h: (Frac | null)[] = Array(g.n).fill(null);
	h[g.n - 1] = ZERO;
	if (vars.length) {
		const x = gaussSnapshots(a, b).at(-1)!.x!;
		vars.forEach((v, i) => (h[v] = x[i]));
	}
	return h;
}

/** Exact distribution after t steps from vertex 0, for t = 0..T. */
export function distributions(g: Graph, T: number): Frac[][] {
	const P = transition(g);
	const rows: Frac[][] = [Array.from({ length: g.n }, (_, v) => (v === 0 ? ONE : ZERO))];
	for (let t = 0; t < T; t++) {
		const p = rows[t];
		const nxt = Array.from({ length: g.n }, () => ZERO);
		for (let x = 0; x < g.n; x++) {
			if (p[x].isZero()) continue;
			for (let y = 0; y < g.n; y++) nxt[y] = nxt[y].add(p[x].mul(P[x][y]));
		}
		rows.push(nxt);
	}
	return rows;
}

/** P(T > t) = mass not yet at the exit, for t = 0..T. */
export function survival(g: Graph, T: number): Frac[] {
	return distributions(g, T).map((p) => ONE.sub(p[g.n - 1]));
}

/** Stationary distribution of an irreducible chain, exactly as stationary_distribution sets it up. */
export function stationary(P: Frac[][]): Frac[] {
	const m = P.length;
	const a = Array.from({ length: m }, (_, y) => Array.from({ length: m }, (_, x) => (y === m - 1 ? ONE : P[x][y].sub(x === y ? ONE : ZERO))));
	const b = Array.from({ length: m }, (_, y) => (y === m - 1 ? ONE : ZERO));
	return gaussSnapshots(a, b).at(-1)!.x!;
}

/** Transition matrix of the plain random walk (no absorbing state). */
export function walkMatrix(g: Graph): Frac[][] {
	return Array.from({ length: g.n }, (_, v) => Array.from({ length: g.n }, (_, w) => F(g.adj[v].filter((u) => u === w).length, g.adj[v].length)));
}

/** Expected steps of a chain on 0..n with the given step probabilities (gambler's ruin), exact; both ends absorbing. */
export function gamblerChain(n: number, p: Frac): { duration: Frac[]; win: Frac[] } {
	const m = n + 1;
	const idx = Array.from({ length: n - 1 }, (_, i) => i + 1);
	const q = ONE.sub(p);
	const a = idx.map((k) => idx.map((j) => (j === k ? ONE : j === k + 1 ? p.mul(F(-1)) : j === k - 1 ? q.mul(F(-1)) : ZERO)));
	const dur = idx.length ? gaussSnapshots(a, idx.map(() => ONE)).at(-1)!.x! : [];
	const win = idx.length ? gaussSnapshots(a, idx.map((k) => (k === n - 1 ? p : ZERO))).at(-1)!.x! : [];
	const duration = Array.from({ length: m }, (_, k) => (k === 0 || k === n ? ZERO : dur[k - 1]));
	const w = Array.from({ length: m }, (_, k) => (k === 0 ? ZERO : k === n ? ONE : win[k - 1]));
	return { duration, win: w };
}

/** Harmonic number H_n, exact. */
export function harmonic(n: number): Frac {
	let s = ZERO;
	for (let i = 1; i <= n; i++) s = s.add(F(1, i));
	return s;
}

/* ------------------------------------------------------------------ the visualizer */

export const CODE = [extractBlock(template, 'vector<double> step_distribution'), extractBlock(template, 'vector<double> walk_steps')].join('\n\n');

/** Visualizer limits: n vertices (start 0, exit n-1), T steps. */
export const LIMITS = { nMin: 2, nMax: 6, tMax: 8 };
export const WALK_T = 6;

export const legend = {
	en: [
		{ mark: 'active' as Mark, label: 'p[x] being pushed' },
		{ mark: 'candidate' as Mark, label: 'cells that receive mass' },
		{ mark: 'range' as Mark, label: 'finished row' },
		{ mark: 'done' as Mark, label: 'exit (absorbing)' },
		{ mark: 'muted' as Mark, label: 'no mass here' },
	],
	vi: [
		{ mark: 'active' as Mark, label: 'p[x] đang được đẩy đi' },
		{ mark: 'candidate' as Mark, label: 'ô nhận thêm khối lượng' },
		{ mark: 'range' as Mark, label: 'hàng đã chốt' },
		{ mark: 'done' as Mark, label: 'lối ra (hấp thụ)' },
		{ mark: 'muted' as Mark, label: 'không có khối lượng' },
	],
};

export const messages: Messages = {
	en: {
		'mw.init': 'Row t = 0: the walk starts at vertex 0 with probability 1. The last column is P(T > t), the mass not yet at the exit {exit}.',
		'mw.skip': 'p[{x}] = 0 after {t} step(s): no mass at vertex {x}, the loop skips it.',
		'mw.push': 'p[{x}] = {p}: vertex {x} has {deg} neighbor(s), so each of {to} gets {p} · 1/{deg} = {q}.',
		'mw.exit': 'p[{x}] = {p} is at the exit: P[{x}][{x}] = 1 (absorbing), so the mass stays at {x}.',
		'mw.layer': 'After {t} step(s) the row is final. P(T > {t}) = 1 − p[{exit}] = {alive}; running sum of P(T > s) for s ≤ {t}: {sum}.',
		'mw.sum': 'E[T] = Σ P(T > t) over all t ≥ 0. The first {terms} terms add up to {sum} ≈ {dec}; the exact hitting time from (I − Q) h = 1 is {h} ≈ {hdec}.',
		'mw.sumInf': 'The first {terms} terms of Σ P(T > t) add up to {sum}, but some mass can never reach the exit (it sits in a part of the graph without the exit): E[T] is infinite.',
	},
	vi: {
		'mw.init': 'Hàng t = 0: bước đi bắt đầu ở đỉnh 0 với xác suất 1. Cột cuối là P(T > t), khối lượng chưa tới lối ra {exit}.',
		'mw.skip': 'p[{x}] = 0 sau {t} bước: không có khối lượng ở đỉnh {x}, vòng lặp bỏ qua.',
		'mw.push': 'p[{x}] = {p}: đỉnh {x} có {deg} đỉnh kề, nên mỗi đỉnh trong {to} nhận {p} · 1/{deg} = {q}.',
		'mw.exit': 'p[{x}] = {p} đang ở lối ra: P[{x}][{x}] = 1 (hấp thụ), nên khối lượng ở lại {x}.',
		'mw.layer': 'Sau {t} bước, hàng này đã chốt. P(T > {t}) = 1 − p[{exit}] = {alive}; tổng dồn của P(T > s) với s ≤ {t}: {sum}.',
		'mw.sum': 'E[T] = Σ P(T > t) trên mọi t ≥ 0. {terms} số hạng đầu có tổng {sum} ≈ {dec}; thời gian chạm chính xác từ (I − Q) h = 1 là {h} ≈ {hdec}.',
		'mw.sumInf': '{terms} số hạng đầu của Σ P(T > t) có tổng {sum}, nhưng có khối lượng không bao giờ tới được lối ra (nó nằm trong phần đồ thị không chứa lối ra): E[T] là vô hạn.',
	},
};

/**
 * Steps of walk_steps(p, P, T) from vertex 0: init, then per step t one push (or skip) per vertex and a
 * "row final" step, then the sum of P(T > t). The worked example (n = 4, T = 6) gives 1 + 6 · 5 + 1 = 32 steps.
 */
export function* walkDist(g: Graph, T: number, lang: Lang = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const { n } = g;
	const exit = n - 1;
	const P = transition(g);
	const cols = n + 1;
	const cells: (string | null)[][] = Array.from({ length: T + 1 }, () => Array<string | null>(cols).fill(null));
	const p: Frac[][] = [Array.from({ length: n }, (_, v) => (v === 0 ? ONE : ZERO))];
	const alive = (t: number) => ONE.sub(p[t][exit]);
	const fill = (t: number) => {
		p[t].forEach((v, x) => (cells[t][x] = short(v, lang)));
		cells[t][n] = short(alive(t), lang);
	};
	const zeroCells = (t: number) =>
		p[t].flatMap((v, x) => (v.isZero() ? [[t, x] as const] : []));
	const base = {
		rowHeaders: Array.from({ length: T + 1 }, (_, t) => t),
		colHeaders: [...Array.from({ length: n }, (_, v) => (v === exit ? `${v} (exit)` : String(v))), 'P(T>t)'],
		corner: 't \\ v',
	};
	if (lang === 'vi') base.colHeaders[exit] = `${exit} (ra)`;
	const exitMarks = (upTo: number) => {
		const m: Record<string, Mark | undefined> = {};
		for (let t = 0; t <= upTo; t++) m[`${t},${exit}`] = 'done';
		return m;
	};
	const muted = (upTo: number) => Array.from({ length: upTo + 1 }, (_, t) => zeroCells(t)).flat();
	const snap = (shown: number, extra: Partial<DpTableState> = {}): DpTableState => ({
		...base,
		cells: copyTable(cells),
		muted: muted(shown),
		...extra,
		marks: { ...exitMarks(shown), ...(extra.marks ?? {}) },
	});

	fill(0);
	yield { state: snap(0, { active: [0, 0] }), line: line('vector<double> walk_steps('), msg: 'mw.init', vars: { t: 0 }, args: { exit } };
	let sum = alive(0);
	for (let t = 0; t < T; t++) {
		const nxt = Array.from({ length: n }, () => ZERO);
		for (let x = 0; x < n; x++) {
			const v = p[t][x];
			if (v.isZero()) {
				yield { state: snap(t, { active: [t, x] }), line: line('if (p[x] == 0) continue;'), msg: 'mw.skip', vars: { t, x, 'p[x]': 0 }, args: { t, x } };
				continue;
			}
			const marks: Record<string, Mark | undefined> = {};
			const to: number[] = [];
			for (let y = 0; y < n; y++)
				if (!P[x][y].isZero()) {
					nxt[y] = nxt[y].add(v.mul(P[x][y]));
					marks[`${t + 1},${y}`] = 'candidate';
					to.push(y);
				}
			for (const y of to) cells[t + 1][y] = short(nxt[y], lang);
			const isExit = x === exit;
			yield {
				state: snap(t, { active: [t, x], marks }),
				line: line('for (int y = 0; y < m; ++y) nxt[y] += p[x] * P[x][y];'),
				msg: isExit ? 'mw.exit' : 'mw.push',
				vars: { t, x, 'p[x]': short(v, lang) },
				args: { x, p: v.toString(), deg: g.adj[x].length, to: to.join(', '), q: v.mul(F(1, Math.max(1, g.adj[x].length))).toString() },
			};
		}
		p.push(nxt);
		fill(t + 1);
		sum = sum.add(alive(t + 1));
		yield {
			state: snap(t + 1, { focusRow: t + 1 }),
			line: line('for (long long t = 0; t < k; ++t) p = step_distribution(p, P);'),
			msg: 'mw.layer',
			vars: { t: t + 1 },
			args: { t: t + 1, exit, alive: alive(t + 1).toString(), sum: sum.toString() },
		};
	}
	const h = hittingTimes(g)[0];
	const path = Array.from({ length: T + 1 }, (_, t) => [t, n] as const);
	yield {
		state: snap(T, { path }),
		line: line('return p;'),
		msg: h ? 'mw.sum' : 'mw.sumInf',
		vars: { k: T },
		args: { terms: T + 1, sum: sum.toString(), dec: decimal(sum, 4, lang), h: h ? h.toString() : '∞', hdec: h ? decimal(h, 4, lang) : '∞' },
	};
}

/** Parse "n T u-v u-v ..." for the visualizer (start 0, exit n-1); null when invalid. */
export function parseWalk(raw: string): { g: Graph; T: number } | null {
	const parts = raw.trim().split(/[\s,;]+/).filter(Boolean);
	if (parts.length < 2) return null;
	const n = Number(parts[0]);
	const T = Number(parts[1]);
	if (!Number.isInteger(n) || !Number.isInteger(T) || n < LIMITS.nMin || n > LIMITS.nMax || T < 1 || T > LIMITS.tMax) return null;
	const edges: [number, number][] = [];
	const seen = new Set<string>();
	for (const e of parts.slice(2)) {
		const m = /^(\d+)-(\d+)$/.exec(e);
		if (!m) return null;
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a >= n || b >= n || a === b) return null;
		const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
		if (seen.has(key)) return null;
		seen.add(key);
		edges.push([a, b]);
	}
	if (!edges.length) return null;
	const g = graph(n, edges);
	if (g.adj[0].length === 0) return null; // the walk must be able to leave vertex 0
	return { g, T };
}

export function formatWalk(g: Graph, T: number): string {
	return `${g.n} ${T} ${g.edges.map(([a, b]) => `${a}-${b}`).join(' ')}`;
}
