/**
 * Monge arrays and SMAWK: the model behind every figure, number and the visualizer of the page.
 * Two generators mirror templates/dp/smawk.cpp line by line (dp-table engine): `smawkSteps` runs smawk()
 * (REDUCE, recursion on the odd rows, interpolation of the even rows) and `dncSteps` runs monotone_minima().
 * Convention (as the template): rows 0..H-1, columns 0..W-1, leftmost minimum ("column k beats j" means
 * A[i][k] < A[i][j]). Table cell [i][j] shows A[i][j].
 */
import template from '../../../../../templates/dp/smawk.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';

/* ------------------------------------------------------------------ data */

/** Worked example: A[i][j] = (x[i] - y[j])^2 + c[j] (house i, shop j at y[j] with price c[j]). */
export const EX = { x: [0, 4, 6, 7, 8], y: [0, 1, 3, 5, 6, 7, 8, 9], c: [10, 1, 2, 4, 13, 15, 16, 6] };
export const shopMatrix = (x: number[], y: number[], c: number[]) => x.map((xi) => y.map((yj, j) => (xi - yj) * (xi - yj) + c[j]));
export const EXAMPLE = shopMatrix(EX.x, EX.y, EX.c);
export const EXAMPLE_MINIMA = [1, 2, 3, 3, 7];

/** Library Checker sample: a convex, b arbitrary; matrix row k, column j = b[j] + a[k - j] inside the band. */
export const SAMPLE = { a: [3, 1, 0, 3], b: [5, 1, 3, 3, 2], c: [8, 4, 2, 1, 3, 3, 2, 5] };

/** Counterexample: not Monge (rows 0, 1 and columns 0, 2: 5 + 4 > 1 + 1); the minima go 2, 0, 2. */
export const COUNTER = [
	[5, 4, 1],
	[1, 3, 4],
	[4, 3, 2],
];

/** Band matrix of the min-plus convolution: null outside 0 <= k - j < n. */
export function bandMatrix(a: number[], b: number[]): (number | null)[][] {
	const n = a.length;
	const m = b.length;
	return Array.from({ length: n + m - 1 }, (_, k) => b.map((bj, j) => (k - j >= 0 && k - j < n ? bj + a[k - j] : null)));
}

/* ------------------------------------------------------------------ plain models */

/** Leftmost minimum of every row by scanning (the brute force). */
export function scanMinima(A: number[][]): number[] {
	return A.map((row) => row.reduce((best, v, j) => (v < row[best] ? j : best), 0));
}

/** 2 x 2 test on adjacent rows and columns; returns the first failing [i, j] or null. */
export function mongeViolation(A: number[][]): [number, number] | null {
	for (let i = 0; i + 1 < A.length; i++)
		for (let j = 0; j + 1 < A[i].length; j++) if (A[i][j] + A[i + 1][j + 1] > A[i][j + 1] + A[i + 1][j]) return [i, j];
	return null;
}

/** Total monotonicity, by definition on every 2 x 2 submatrix (not only adjacent ones). */
export function isTotallyMonotone(A: number[][]): boolean {
	const H = A.length;
	const W = A[0].length;
	for (let i = 0; i < H; i++)
		for (let i2 = i + 1; i2 < H; i2++)
			for (let j = 0; j < W; j++)
				for (let j2 = j + 1; j2 < W; j2++) if (A[i][j2] < A[i][j] && !(A[i2][j2] < A[i2][j])) return false;
	return true;
}

/** monotone_minima of the template; also counts comparisons. */
export function dncMinima(A: number[][]): { pos: number[]; comparisons: number } {
	const H = A.length;
	const W = A[0].length;
	const pos = Array<number>(H).fill(0);
	let comparisons = 0;
	const rec = (top: number, bot: number, lo: number, hi: number) => {
		if (top >= bot) return;
		const mid = Math.floor((top + bot) / 2);
		let best = lo;
		for (let c = lo + 1; c <= hi; c++) {
			comparisons++;
			if (A[mid][c] < A[mid][best]) best = c;
		}
		pos[mid] = best;
		rec(top, mid, lo, best);
		rec(mid + 1, bot, best, hi);
	};
	rec(0, H, 0, W - 1);
	return { pos, comparisons };
}

/** smawk of the template; also counts comparisons. */
export function smawkMinima(A: number[][]): { pos: number[]; comparisons: number } {
	let comparisons = 0;
	const sel = (i: number, j: number, k: number) => (comparisons++, A[i][k] < A[i][j]);
	const rec = (rows: number[], cols: number[]): number[] => {
		const n = rows.length;
		if (n === 0) return [];
		const st: number[] = [];
		for (const c of cols) {
			while (st.length && sel(rows[st.length - 1], st[st.length - 1], c)) st.pop();
			if (st.length < n) st.push(c);
		}
		const odd = rows.filter((_, i) => i % 2 === 1);
		const sub = rec(odd, st);
		const ans = Array<number>(n).fill(0);
		sub.forEach((v, i) => (ans[2 * i + 1] = v));
		for (let i = 0, j = 0; i < n; i += 2) {
			const last = i + 1 < n ? ans[i + 1] : st[st.length - 1];
			ans[i] = st[j];
			while (st[j] !== last) {
				j++;
				if (sel(rows[i], ans[i], st[j])) ans[i] = st[j];
			}
		}
		return ans;
	};
	return { pos: rec([...A.keys()], [...A[0].keys()]), comparisons };
}

/** min-plus convolution by the definition. */
export function minPlusBrute(a: number[], b: number[]): number[] {
	const c = Array<number>(a.length + b.length - 1).fill(Infinity);
	a.forEach((ai, i) => b.forEach((bj, j) => (c[i + j] = Math.min(c[i + j], ai + bj))));
	return c;
}

/** (min,+) product C[i][k] = min_j A[i][j] + B[j][k]. */
export function minPlusProduct(A: number[][], B: number[][]): number[][] {
	return A.map((row) => B[0].map((_, k) => Math.min(...row.map((v, j) => v + B[j][k]))));
}

/** Random Monge matrix from a first row, a first column and non-positive 2 x 2 densities. */
export function randomMonge(rnd: () => number, H: number, W: number, span = 9): number[][] {
	const r = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
	const A = Array.from({ length: H }, () => Array<number>(W).fill(0));
	for (let j = 0; j < W; j++) A[0][j] = r(0, span);
	for (let i = 1; i < H; i++) A[i][0] = r(0, span);
	for (let i = 0; i + 1 < H; i++)
		for (let j = 0; j + 1 < W; j++) A[i + 1][j + 1] = A[i][j + 1] + A[i + 1][j] - A[i][j] - (rnd() < 0.3 ? 0 : r(0, span));
	return A;
}

/** Random "shops" matrix for the visualizer: sorted x, y in 0..9, prices 0..20. */
export function randomShops(rnd: () => number): { x: number[]; y: number[]; c: number[] } {
	const r = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
	const H = r(3, 6);
	const W = r(5, 8);
	const x = Array.from({ length: H }, () => r(0, 9)).sort((p, q) => p - q);
	const y = Array.from({ length: W }, () => r(0, 9)).sort((p, q) => p - q);
	const c = Array.from({ length: W }, () => r(0, 20));
	return { x, y, c };
}

/* ------------------------------------------------------------------ code panel */

export const SMAWK_CODE = extractBlock(template, '// SMAWK (Aggarwal', '// select for a matrix');
export const DNC_CODE = extractBlock(template, '// Divide and conquer: the middle row', '// SMAWK (Aggarwal');
const sLine = lineFinder(SMAWK_CODE);
const dLine = lineFinder(DNC_CODE);
export const SMAWK_LINES = {
	level: sLine('int n = rows.size();'),
	compare: sLine('while (!st.empty() && select('),
	push: sLine('if ((int)st.size() < n) st.push_back(c);'),
	recurse: sLine('vector<int> sub = self(self, odd, st);'),
	receive: sLine('ans[2 * i + 1] = sub[i];'),
	even: sLine('int last = '),
	scan: sLine('if (select(rows[i], ans[i], st[j]))'),
	ret: sLine('return ans;'),
};
export const DNC_LINES = {
	mid: dLine('int mid = (top + bot) / 2'),
	scan: dLine('if (select(mid, best, c)) best = c;'),
	found: dLine('pos[mid] = best;'),
	ret: dLine('rec(rec, 0, H, 0, W - 1);'),
};

/* ------------------------------------------------------------------ messages and legend */

export const messages: Messages = {
	en: {
		level: 'Level {d}: rows [{rows}], columns [{cols}]. REDUCE keeps at most as many columns as rows ({n}).',
		pop: 'Row {r}: column {c} ({vc}) < stack top {t} ({vt}). By total monotonicity {c} beats {t} in row {r} and every lower row; in the rows above, the stack invariant already rules {t} out. {t} is never a leftmost minimum: pop it.',
		keep: 'Row {r}: column {c} ({vc}) does not beat stack top {t} ({vt}). Keep {t}.',
		push: 'Push column {c}: stack = [{stack}].',
		discard: 'The stack is full ({n} columns). Column {c} lost the last row to {t}, so it loses every row: discard {c}.',
		recurse: 'REDUCE left [{stack}]. Recurse on the odd rows [{odd}] with these columns only.',
		receive: 'Back at level {d}: the odd rows know their minima ({known}).',
		even: 'Row {r}: its minimum lies in the surviving columns from {from} to {to} (bounded by the minima of the odd rows next to it). Start with column {from} ({v}).',
		scanBetter: 'Row {r}: column {c} ({vc}) < best {b} ({vb}): new best.',
		scanWorse: 'Row {r}: column {c} ({vc}) does not beat best {b} ({vb}).',
		evenDone: 'Row {r}: minimum at column {b} ({v}).',
		done: 'All row minima: columns [{pos}] (green). {cmp} comparisons for a {H} × {W} matrix; a full scan needs {scan}.',
		dmid: 'Rows {top}..{bot}, columns {lo}..{hi}: scan the middle row {mid}. Start with column {lo} ({v}).',
		dscanBetter: 'Row {mid}: column {c} ({vc}) < best {b} ({vb}): new best.',
		dscanWorse: 'Row {mid}: column {c} ({vc}) does not beat best {b} ({vb}).',
		dfound: 'Row {mid}: minimum at column {b} ({v}). Rows above search only columns {lo}..{b}, rows below only {b}..{hi}.',
		ddone: 'All row minima: columns [{pos}] (green). {cmp} comparisons; a full scan needs {scan}.',
	},
	vi: {
		level: 'Tầng {d}: các hàng [{rows}], các cột [{cols}]. REDUCE giữ không quá số hàng ({n}) cột.',
		pop: 'Hàng {r}: cột {c} ({vc}) < đỉnh ngăn xếp {t} ({vt}). Theo tính đơn điệu toàn phần, {c} thắng {t} ở hàng {r} và mọi hàng dưới; ở các hàng trên, bất biến của ngăn xếp đã loại {t}. {t} không bao giờ là cực tiểu trái nhất: bỏ nó ra.',
		keep: 'Hàng {r}: cột {c} ({vc}) không thắng đỉnh ngăn xếp {t} ({vt}). Giữ {t}.',
		push: 'Đẩy cột {c} vào: ngăn xếp = [{stack}].',
		discard: 'Ngăn xếp đã đầy ({n} cột). Cột {c} thua {t} ở hàng cuối, nên thua ở mọi hàng: loại {c}.',
		recurse: 'REDUCE còn lại [{stack}]. Đệ quy trên các hàng lẻ [{odd}] chỉ với các cột này.',
		receive: 'Quay lại tầng {d}: các hàng lẻ đã biết cực tiểu ({known}).',
		even: 'Hàng {r}: cực tiểu nằm trong các cột còn lại từ {from} đến {to} (bị chặn bởi cực tiểu của các hàng lẻ kề nó). Bắt đầu với cột {from} ({v}).',
		scanBetter: 'Hàng {r}: cột {c} ({vc}) < tốt nhất {b} ({vb}): tốt hơn.',
		scanWorse: 'Hàng {r}: cột {c} ({vc}) không thắng tốt nhất {b} ({vb}).',
		evenDone: 'Hàng {r}: cực tiểu ở cột {b} ({v}).',
		done: 'Mọi cực tiểu hàng: các cột [{pos}] (xanh lá). {cmp} phép so sánh cho ma trận {H} × {W}; duyệt hết cần {scan}.',
		dmid: 'Hàng {top}..{bot}, cột {lo}..{hi}: duyệt hàng giữa {mid}. Bắt đầu với cột {lo} ({v}).',
		dscanBetter: 'Hàng {mid}: cột {c} ({vc}) < tốt nhất {b} ({vb}): tốt hơn.',
		dscanWorse: 'Hàng {mid}: cột {c} ({vc}) không thắng tốt nhất {b} ({vb}).',
		dfound: 'Hàng {mid}: cực tiểu ở cột {b} ({v}). Các hàng trên chỉ tìm trong cột {lo}..{b}, các hàng dưới chỉ trong {b}..{hi}.',
		ddone: 'Mọi cực tiểu hàng: các cột [{pos}] (xanh lá). {cmp} phép so sánh; duyệt hết cần {scan}.',
	},
};

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	const L = {
		en: {
			active: 'entry being compared',
			visited: 'current best / stack top',
			done: 'row minimum found',
			bad: 'column removed here',
			muted: 'outside the current subproblem',
		},
		vi: {
			active: 'phần tử đang so sánh',
			visited: 'tốt nhất hiện tại / đỉnh ngăn xếp',
			done: 'đã tìm được cực tiểu hàng',
			bad: 'cột bị loại ở bước này',
			muted: 'ngoài bài toán con hiện tại',
		},
	}[lang];
	return (['active', 'visited', 'done', 'bad', 'muted'] as Mark[]).map((m) => ({ mark: m, label: L[m as keyof typeof L] }));
}

/* ------------------------------------------------------------------ generators */

interface Frame {
	rows: number[]; // rows of the current subproblem
	cols: number[]; // columns still in play
	known: Map<number, number>; // row -> minimum column
	active?: Cell;
	reads?: Cell[];
	bad?: Cell[];
	readMark?: Mark;
}

function snapshot(A: number[][], f: Frame): DpTableState {
	const H = A.length;
	const W = A[0].length;
	const rowSet = new Set(f.rows);
	const colSet = new Set(f.cols);
	const muted: Cell[] = [];
	for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) if (!rowSet.has(i) || !colSet.has(j)) muted.push([i, j]);
	const marks: Record<string, Mark> = {};
	for (const [r, c] of f.known) marks[`${r},${c}`] = 'done';
	return {
		cells: A.map((row) => [...row]),
		rowHeaders: [...A.keys()],
		colHeaders: [...A[0].keys()],
		corner: 'i \\ j',
		active: f.active ?? null,
		reads: (f.reads ?? []).map((at) => ({ at, mark: f.readMark ?? 'visited' })),
		arrows: [],
		bad: f.bad ?? [],
		muted,
		marks,
	};
}

/** Steps of smawk() on A (H <= 6, W <= 8 for a readable player). */
export function* smawkSteps(A: number[][]): Generator<Step<DpTableState>> {
	const H = A.length;
	const W = A[0].length;
	const known = new Map<number, number>();
	let cmp = 0;
	const fmt = (xs: number[]) => xs.join(', ');
	function* rec(rows: number[], cols: number[], d: number): Generator<Step<DpTableState>, number[]> {
		const n = rows.length;
		if (n === 0) return [];
		let live = [...cols];
		yield {
			state: snapshot(A, { rows, cols: live, known }),
			line: SMAWK_LINES.level,
			msg: 'level',
			vars: { depth: d, rows: fmt(rows), cols: fmt(cols) },
			args: { d, rows: fmt(rows), cols: fmt(cols), n },
		};
		const st: number[] = [];
		for (const c of cols) {
			while (st.length) {
				const r = rows[st.length - 1];
				const t = st[st.length - 1];
				cmp++;
				const wins = A[r][c] < A[r][t];
				if (wins) {
					st.pop();
					yield {
						state: snapshot(A, { rows, cols: live, known, active: [r, c], reads: [[r, t]], bad: rows.map((i) => [i, t] as Cell).filter(([i]) => i !== r) }),
						line: SMAWK_LINES.compare,
						msg: 'pop',
						vars: { depth: d, row: r, c, top: t, stack: fmt(st) },
						args: { r, c, t, vc: A[r][c], vt: A[r][t] },
					};
					live = live.filter((x) => x !== t);
				} else {
					yield {
						state: snapshot(A, { rows, cols: live, known, active: [r, c], reads: [[r, t]] }),
						line: SMAWK_LINES.compare,
						msg: 'keep',
						vars: { depth: d, row: r, c, top: t, stack: fmt(st) },
						args: { r, c, t, vc: A[r][c], vt: A[r][t] },
					};
					break;
				}
			}
			if (st.length < n) {
				st.push(c);
				yield {
					state: snapshot(A, { rows, cols: live, known, reads: rows.slice(0, Math.min(st.length, n)).map((i, p) => [i, st[p]] as Cell), readMark: 'visited' }),
					line: SMAWK_LINES.push,
					msg: 'push',
					vars: { depth: d, stack: fmt(st) },
					args: { c, stack: fmt(st) },
				};
			} else {
				const r = rows[n - 1];
				const t = st[n - 1];
				yield {
					state: snapshot(A, { rows, cols: live, known, bad: rows.map((i) => [i, c] as Cell) }),
					line: SMAWK_LINES.push,
					msg: 'discard',
					vars: { depth: d, c, stack: fmt(st) },
					args: { c, n, r, t },
				};
				live = live.filter((x) => x !== c);
			}
		}
		const odd = rows.filter((_, i) => i % 2 === 1);
		if (odd.length) {
			yield {
				state: snapshot(A, { rows: odd, cols: st, known }),
				line: SMAWK_LINES.recurse,
				msg: 'recurse',
				vars: { depth: d, stack: fmt(st), odd: fmt(odd) },
				args: { stack: fmt(st), odd: fmt(odd) },
			};
		}
		const sub: number[] = yield* rec(odd, st, d + 1);
		const ans = Array<number>(n).fill(0);
		sub.forEach((v, i) => (ans[2 * i + 1] = v));
		if (odd.length) {
			yield {
				state: snapshot(A, { rows, cols: st, known }),
				line: SMAWK_LINES.receive,
				msg: 'receive',
				vars: { depth: d },
				args: { d, known: odd.map((r) => `${r}→${known.get(r)}`).join(', ') },
			};
		}
		for (let i = 0, j = 0; i < n; i += 2) {
			const last = i + 1 < n ? ans[i + 1] : st[st.length - 1];
			const r = rows[i];
			ans[i] = st[j];
			yield {
				state: snapshot(A, { rows, cols: st, known, reads: [[r, ans[i]]] }),
				line: SMAWK_LINES.even,
				msg: 'even',
				vars: { depth: d, row: r, from: st[j], to: last },
				args: { r, from: st[j], to: last, v: A[r][st[j]] },
			};
			while (st[j] !== last) {
				j++;
				cmp++;
				const better = A[r][st[j]] < A[r][ans[i]];
				const b = ans[i];
				if (better) ans[i] = st[j];
				yield {
					state: snapshot(A, { rows, cols: st, known, active: [r, st[j]], reads: [[r, b]] }),
					line: SMAWK_LINES.scan,
					msg: better ? 'scanBetter' : 'scanWorse',
					vars: { depth: d, row: r, c: st[j], best: ans[i] },
					args: { r, c: st[j], vc: A[r][st[j]], b, vb: A[r][b] },
				};
			}
			known.set(r, ans[i]);
			yield {
				state: snapshot(A, { rows, cols: st, known }),
				line: SMAWK_LINES.scan,
				msg: 'evenDone',
				vars: { depth: d, row: r, best: ans[i] },
				args: { r, b: ans[i], v: A[r][ans[i]] },
			};
		}
		return ans;
	}
	const pos: number[] = yield* rec([...A.keys()], [...A[0].keys()], 0);
	yield {
		state: snapshot(A, { rows: [...A.keys()], cols: [...A[0].keys()], known }),
		line: SMAWK_LINES.ret,
		msg: 'done',
		vars: { comparisons: cmp },
		args: { pos: pos.join(', '), cmp, H, W, scan: H * (W - 1) },
	};
}

/** Steps of monotone_minima() on A. */
export function* dncSteps(A: number[][]): Generator<Step<DpTableState>> {
	const H = A.length;
	const W = A[0].length;
	const known = new Map<number, number>();
	const pos = Array<number>(H).fill(0);
	let cmp = 0;
	const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k);
	function* rec(top: number, bot: number, lo: number, hi: number): Generator<Step<DpTableState>> {
		if (top >= bot) return;
		const mid = Math.floor((top + bot) / 2);
		let best = lo;
		const rows = range(top, bot - 1);
		const cols = range(lo, hi);
		yield {
			state: snapshot(A, { rows, cols, known, reads: [[mid, lo]] }),
			line: DNC_LINES.mid,
			msg: 'dmid',
			vars: { top, bot, lo, hi, mid },
			args: { top, bot: bot - 1, lo, hi, mid, v: A[mid][lo] },
		};
		for (let c = lo + 1; c <= hi; c++) {
			cmp++;
			const b = best;
			const better = A[mid][c] < A[mid][best];
			if (better) best = c;
			yield {
				state: snapshot(A, { rows, cols, known, active: [mid, c], reads: [[mid, b]] }),
				line: DNC_LINES.scan,
				msg: better ? 'dscanBetter' : 'dscanWorse',
				vars: { mid, c, best },
				args: { mid, c, vc: A[mid][c], b, vb: A[mid][b] },
			};
		}
		pos[mid] = best;
		known.set(mid, best);
		yield {
			state: snapshot(A, { rows, cols, known }),
			line: DNC_LINES.found,
			msg: 'dfound',
			vars: { mid, best },
			args: { mid, b: best, v: A[mid][best], lo, hi },
		};
		yield* rec(top, mid, lo, best);
		yield* rec(mid + 1, bot, best, hi);
	}
	yield* rec(0, H, 0, W - 1);
	yield {
		state: snapshot(A, { rows: [...A.keys()], cols: [...A[0].keys()], known }),
		line: DNC_LINES.ret,
		msg: 'ddone',
		vars: { comparisons: cmp },
		args: { pos: pos.join(', '), cmp, scan: H * (W - 1) },
	};
}

/** Parse "x | y | c" for the visualizer: three lists of 0..20 / sorted. */
export function parseShops(s: string): { x: number[]; y: number[]; c: number[] } | null {
	const parts = s.split('|').map((p) => p.trim().split(/[\s,]+/).filter(Boolean).map(Number));
	if (parts.length !== 3) return null;
	const [x, y, c] = parts;
	const ok = (v: number[], lo: number, hi: number) => v.every((t) => Number.isInteger(t) && t >= lo && t <= hi);
	if (x.length < 1 || x.length > 6 || y.length < 1 || y.length > 8 || c.length !== y.length) return null;
	if (!ok(x, 0, 9) || !ok(y, 0, 9) || !ok(c, 0, 20)) return null;
	const sorted = (v: number[]) => v.every((t, i) => i === 0 || v[i - 1] <= t);
	if (!sorted(x) || !sorted(y)) return null;
	return { x, y, c };
}
