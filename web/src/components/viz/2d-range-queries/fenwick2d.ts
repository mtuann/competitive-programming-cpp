/**
 * Model of the 2D Range Queries page: the 2D Fenwick tree of templates/data-structures/fenwick-2d.cpp run on a
 * small Forest Queries II input (CSES format: a grid of '.' / '*', then "1 y x" toggles and "2 y1 x1 y2 x2"
 * questions). Pure TypeScript; the visualizer, the static figures and the tests all use it.
 *
 * Convention (as the template): 1-based grid a[1..n][1..n], bit[i][j] covers rows (i − lowbit(i), i] and
 * columns (j − lowbit(j), j]; inclusive rectangles. Arrays here are stored with an unused row/column 0.
 */
import type { Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import template from '../../../../../templates/data-structures/fenwick-2d.cpp?raw';

export const CODE = extractBlock(template, 'struct Fenwick2D');

export const lowbit = (x: number) => x & -x;
/** Indices the update loop visits: x, x + lowbit(x), ... while <= n. */
export function upPath(x: number, n: number): number[] {
	const out: number[] = [];
	for (let i = x; i <= n; i += lowbit(i)) out.push(i);
	return out;
}
/** Indices the prefix-sum loop visits: x, x − lowbit(x), ... while > 0. */
export function downPath(x: number): number[] {
	const out: number[] = [];
	for (let i = x; i > 0; i -= lowbit(i)) out.push(i);
	return out;
}
/** The block of grid cells bit[i][j] covers, inclusive, 1-based. */
export function blockOf(i: number, j: number) {
	return { r1: i - lowbit(i) + 1, c1: j - lowbit(j) + 1, r2: i, c2: j };
}

export type Op = { type: 1; y: number; x: number } | { type: 2; y1: number; x1: number; y2: number; x2: number };
export interface Forest {
	n: number;
	/** a[y][x] in 0/1, with an unused row 0 and column 0. */
	a: number[][];
	ops: Op[];
}

export const EXAMPLE_TEXT = '.*.. *.** **.. ****';
export const EXAMPLE_OPS_TEXT = '2 2 2 3 4; 1 3 3; 2 2 2 3 4';
export const MAX_N = 6;
export const MAX_OPS = 6;

/** Parses rows of '.' / '*' (separated by spaces or new lines) and ops "1 y x" / "2 y1 x1 y2 x2" separated by ';'. */
export function parseForest(gridText: string, opsText: string): Forest | null {
	const rows = gridText.trim().split(/\s+/).filter(Boolean);
	const n = rows.length;
	if (n < 1 || n > MAX_N || rows.some((r) => r.length !== n || !/^[.*]+$/.test(r))) return null;
	const a = Array.from({ length: n + 1 }, (_, y) => Array.from({ length: n + 1 }, (_, x) => (y && x && rows[y - 1][x - 1] === '*' ? 1 : 0)));
	const parts = opsText.split(';').map((s) => s.trim()).filter(Boolean);
	if (parts.length > MAX_OPS) return null;
	const ops: Op[] = [];
	const ok = (v: number) => Number.isInteger(v) && v >= 1 && v <= n;
	for (const p of parts) {
		const v = p.split(/\s+/).map(Number);
		if (v[0] === 1 && v.length === 3 && ok(v[1]) && ok(v[2])) ops.push({ type: 1, y: v[1], x: v[2] });
		else if (v[0] === 2 && v.length === 5 && v.slice(1).every(ok) && v[1] <= v[3] && v[2] <= v[4])
			ops.push({ type: 2, y1: v[1], x1: v[2], y2: v[3], x2: v[4] });
		else return null;
	}
	return { n, a, ops };
}

export const opsToText = (ops: Op[]) => ops.map((o) => (o.type === 1 ? `1 ${o.y} ${o.x}` : `2 ${o.y1} ${o.x1} ${o.y2} ${o.x2}`)).join('; ');
export const gridToText = (f: Forest) => f.a.slice(1).map((row) => row.slice(1).map((v) => (v ? '*' : '.')).join('')).join(' ');

/** Builds bit exactly like Fenwick2D::build (copy, rows, then columns); returns the three phases. */
export function buildPhases(a: number[][]): { copy: number[][]; rows: number[][]; full: number[][] } {
	const n = a.length - 1;
	const m = a[0].length - 1;
	const bit = a.map((r) => [...r]);
	const copy = bit.map((r) => [...r]);
	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= m; j++) {
			const p = j + lowbit(j);
			if (p <= m) bit[i][p] += bit[i][j];
		}
	const rows = bit.map((r) => [...r]);
	for (let i = 1; i <= n; i++) {
		const p = i + lowbit(i);
		if (p <= n) for (let j = 1; j <= m; j++) bit[p][j] += bit[i][j];
	}
	return { copy, rows, full: bit };
}

export function prefix(bit: number[][], x: number, y: number): number {
	let s = 0;
	for (const i of downPath(x)) for (const j of downPath(y)) s += bit[i][j];
	return s;
}

/** Plain answers (brute force on the grid), for tests. */
export function bruteAnswers(f: Forest): number[] {
	const a = f.a.map((r) => [...r]);
	const out: number[] = [];
	for (const o of f.ops) {
		if (o.type === 1) a[o.y][o.x] ^= 1;
		else {
			let s = 0;
			for (let y = o.y1; y <= o.y2; y++) for (let x = o.x1; x <= o.x2; x++) s += a[y][x];
			out.push(s);
		}
	}
	return out;
}

export type Cell = [number, number];
export interface Rect {
	r1: number;
	c1: number;
	r2: number;
	c2: number;
}
export interface F2State {
	n: number;
	a: number[][];
	bit: number[][];
	/** bit cell being read or written. */
	active?: Cell;
	/** bit cells already read / written in this operation. */
	used: Cell[];
	/** grid cells covered by the active bit cell. */
	block?: Rect;
	/** the question's rectangle. */
	rect?: Rect;
	/** the toggled grid cell. */
	changed?: Cell;
	/** a row or column pass of the build, for the figure title. */
	phase?: 'copy' | 'rows' | 'full';
	/** answers printed so far. */
	answers: number[];
}

export const messages: Messages = {
	en: {
		'build.copy': 'build: copy the grid into bit; bit[i][j] = a[i][j] for now.',
		'build.rows': 'build, row pass: each bit[i][j] is added into bit[i][j + lowbit(j)]; every row is now a 1D Fenwick tree.',
		'build.full': 'build, column pass: each finished row i is added into row i + lowbit(i). bit[i][j] now holds the sum of its block.',
		'ask.start': 'Question rows {r1}..{r2} × columns {c1}..{c2}: four prefix sums, sum({r2},{c2}) − sum({py},{c2}) − sum({r2},{px}) + sum({py},{px}).',
		'sum.read': 'sum({r},{c}): read bit[{i}][{j}] = {v}, the block rows {r1}..{r2} × columns {c1}..{c2}; s = {s}.',
		'sum.empty': 'sum({r},{c}) = 0: a 0 index means an empty prefix, the loop does not run.',
		'term.done': 'sum({r},{c}) = {s}, counted with sign {sign}.',
		'ask.done': 'Answer {A} − {B} − {C} + {D} = {ans}.',
		'flip.start': 'Toggle ({r},{c}): a[{r}][{c}] becomes {nv}, so add({r},{c},{d}).',
		'add.write': 'add: bit[{i}][{j}] += {d} → {v}; its block rows {r1}..{r2} × columns {c1}..{c2} contains ({r},{c}).',
		'flip.done': 'add({r},{c},{d}) changed {k} cells of bit: one per pair (row on the up path, column on the up path).',
	},
	vi: {
		'build.copy': 'build: chép lưới vào bit; tạm thời bit[i][j] = a[i][j].',
		'build.rows': 'build, lượt theo hàng: mỗi bit[i][j] được cộng vào bit[i][j + lowbit(j)]; giờ mỗi hàng là một cây Fenwick 1D.',
		'build.full': 'build, lượt theo cột: mỗi hàng i đã xong được cộng vào hàng i + lowbit(i). Giờ bit[i][j] giữ tổng khối của nó.',
		'ask.start': 'Truy vấn hàng {r1}..{r2} × cột {c1}..{c2}: bốn tổng tiền tố, sum({r2},{c2}) − sum({py},{c2}) − sum({r2},{px}) + sum({py},{px}).',
		'sum.read': 'sum({r},{c}): đọc bit[{i}][{j}] = {v}, khối hàng {r1}..{r2} × cột {c1}..{c2}; s = {s}.',
		'sum.empty': 'sum({r},{c}) = 0: chỉ số 0 nghĩa là tiền tố rỗng, vòng lặp không chạy.',
		'term.done': 'sum({r},{c}) = {s}, được tính với dấu {sign}.',
		'ask.done': 'Đáp án {A} − {B} − {C} + {D} = {ans}.',
		'flip.start': 'Đổi trạng thái ô ({r},{c}): a[{r}][{c}] thành {nv}, nên gọi add({r},{c},{d}).',
		'add.write': 'add: bit[{i}][{j}] += {d} → {v}; khối hàng {r1}..{r2} × cột {c1}..{c2} của nó chứa ({r},{c}).',
		'flip.done': 'add({r},{c},{d}) đã đổi {k} ô của bit: mỗi cặp (hàng trên đường đi lên, cột trên đường đi lên) một ô.',
	},
};

const clone = (t: number[][]) => t.map((r) => [...r]);

/** Runs the solution of the motivating problem on `f`, one step per bit cell read or written. */
export function* forestQueries(f: Forest, code = CODE): Generator<Step<F2State>> {
	const line = lineFinder(code);
	const n = f.n;
	const a = clone(f.a);
	const phases = buildPhases(a);
	const answers: number[] = [];
	const snap = (bit: number[][], extra: Partial<F2State> = {}): F2State => ({ n, a: clone(a), bit: clone(bit), used: [], answers: [...answers], ...extra });

	yield { state: snap(phases.copy, { phase: 'copy' }), line: line('bit[i][j] = a[i][j]'), msg: 'build.copy', vars: { n } };
	yield { state: snap(phases.rows, { phase: 'rows' }), line: line('bit[i][p] += bit[i][j]'), msg: 'build.rows', vars: { n } };
	const bit = phases.full;
	yield { state: snap(bit, { phase: 'full' }), line: line('bit[p][j] += bit[i][j]'), msg: 'build.full', vars: { n } };

	for (const o of f.ops) {
		if (o.type === 2) {
			const rect = { r1: o.y1, c1: o.x1, r2: o.y2, c2: o.x2 };
			yield {
				state: snap(bit, { rect }),
				line: line('return sum(r2, c2) - sum(r1 - 1, c2)'),
				msg: 'ask.start',
				vars: { r1: o.y1, c1: o.x1, r2: o.y2, c2: o.x2 },
				args: { py: o.y1 - 1, px: o.x1 - 1 },
			};
			const terms: [number, number, number][] = [ // (row, column, sign)
				[o.y2, o.x2, +1],
				[o.y1 - 1, o.x2, -1],
				[o.y2, o.x1 - 1, -1],
				[o.y1 - 1, o.x1 - 1, +1],
			];
			const values: number[] = [];
			for (const [r, c, sign] of terms) {
				let s = 0;
				const used: Cell[] = [];
				if (r === 0 || c === 0) {
					values.push(0);
					yield { state: snap(bit, { rect }), line: line('for (int i = r; i > 0; i -= i & -i)'), msg: 'sum.empty', vars: { r, c, s: 0 } };
					continue;
				}
				for (const i of downPath(r))
					for (const j of downPath(c)) {
						s += bit[i][j];
						const b = blockOf(i, j);
						yield {
							state: snap(bit, { rect, active: [i, j], used: [...used], block: b }),
							line: line('s += bit[i][j]'),
							msg: 'sum.read',
							vars: { r, c, i, j, s },
							args: { v: bit[i][j], ...b },
						};
						used.push([i, j]);
					}
				values.push(s);
				yield { state: snap(bit, { rect, used: [...used] }), line: line('return s;'), msg: 'term.done', vars: { r, c, s }, args: { sign: sign > 0 ? '+' : '−' } };
			}
			const ans = values[0] - values[1] - values[2] + values[3];
			answers.push(ans);
			yield {
				state: snap(bit, { rect }),
				line: line('return sum(r2, c2) - sum(r1 - 1, c2)'),
				msg: 'ask.done',
				vars: { answer: ans },
				args: { A: values[0], B: values[1], C: values[2], D: values[3], ans },
			};
		} else {
			const d = a[o.y][o.x] ? -1 : 1;
			a[o.y][o.x] += d;
			const changed: Cell = [o.y, o.x];
			yield { state: snap(bit, { changed }), line: line('void add('), msg: 'flip.start', vars: { r: o.y, c: o.x, delta: d }, args: { nv: a[o.y][o.x], d } };
			const used: Cell[] = [];
			for (const i of upPath(o.y, n))
				for (const j of upPath(o.x, n)) {
					bit[i][j] += d;
					const b = blockOf(i, j);
					yield {
						state: snap(bit, { changed, active: [i, j], used: [...used], block: b }),
						line: line('bit[i][j] += delta'),
						msg: 'add.write',
						vars: { i, j, 'bit[i][j]': bit[i][j] },
						args: { d, v: bit[i][j], r: o.y, c: o.x, ...b },
					};
					used.push([i, j]);
				}
			yield { state: snap(bit, { changed, used: [...used] }), line: line('void add('), msg: 'flip.done', vars: { delta: d }, args: { r: o.y, c: o.x, d, k: used.length } };
		}
	}
}

/* ------------------------------------------------------------------ numbers of How Far It Scales */

/** Most iterations of the prefix loop for indices 1..n: the largest popcount. */
export function maxDown(n: number): number {
	let best = 0;
	for (let x = 1; x <= n; x++) best = Math.max(best, downPath(x).length);
	return best;
}
/** Most iterations of the update loop for indices 1..n. */
export function maxUp(n: number): number {
	let best = 0;
	for (let x = 1; x <= n; x++) best = Math.max(best, upPath(x, n).length);
	return best;
}

/** Bytes of a (rows + 1) x (cols + 1) table of `bytes`-sized numbers, payload only. */
export const tableBytes = (rows: number, cols: number, bytes: number) => (rows + 1) * (cols + 1) * bytes;

/** Values a merge-sort tree stores for n elements: each element once per level of its leaf path. */
export function mergeSortTreeValues(n: number): number {
	const go = (tl: number, tr: number): number => (tl === tr ? 1 : tr - tl + 1 + go(tl, (tl + tr) >> 1) + go(((tl + tr) >> 1) + 1, tr));
	return go(1, n);
}

/** Largest node index of the recursive segment tree on [1, n] (node 1, children 2v, 2v + 1). */
export function maxNode(n: number): number {
	const go = (v: number, tl: number, tr: number): number => (tl === tr ? v : Math.max(go(2 * v, tl, (tl + tr) >> 1), go(2 * v + 1, ((tl + tr) >> 1) + 1, tr)));
	return go(1, 1, n);
}
