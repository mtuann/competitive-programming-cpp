/**
 * Model and visualizer steps of the Simplex page (dp-table engine).
 * `Simplex` is a line-by-line port of templates/advanced/simplex-max-ax-le-b.cpp (same tableau D, same index
 * arrays B and N, Bland's rule, phase 1 with the artificial variable x0); `simplexSteps` yields one step per
 * decision of `run` / `solve`. `dantzigTrace` runs the largest-coefficient rule (NOT in the template) to show
 * cycling on Chvátal's example. Numbers are doubles; the template uses long double with the same EPS.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/simplex-max-ax-le-b.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

/** The code panel: run() and solve() of the template. */
export const SIMPLEX_CODE = extractBlock(template, '// Runs the simplex method', 'LPResult solve_lp');

export const EPS = 1e-9;

export interface LP {
	A: number[][];
	b: number[];
	c: number[];
}

/** The worked example: Cheese, If You Please, sample 1 (x1, x2 = pounds of blend 1 and blend 2). */
export const CHEESE: LP = {
	A: [
		[0.5, 0],
		[0.5, 0.5],
		[0, 0.5],
	],
	b: [100, 150, 100],
	c: [3.2, 2.8],
};

/** A small LP that needs phase 1: minimize x1 + 2 x2 with x1 + x2 >= 2, x1 <= 1 (the template's second demo). */
export const PHASE1: LP = {
	A: [
		[-1, -1],
		[1, 0],
	],
	b: [-2, 1],
	c: [-1, -2],
};

/** Chvátal, Linear Programming (1983), ch. 3: the largest-coefficient rule cycles on this LP. */
export const CHVATAL: LP = {
	A: [
		[0.5, -5.5, -2.5, 9],
		[0.5, -1.5, -0.5, 1],
		[1, 0, 0, 0],
	],
	b: [0, 0, 1],
	c: [10, -57, -9, -24],
};

export type Status = 'OPTIMAL' | 'INFEASIBLE' | 'UNBOUNDED';

/** The template's struct, field for field. */
export class Simplex {
	m: number;
	n: number;
	B: number[];
	N: number[];
	D: number[][];
	pivots = 0;

	constructor(lp: LP) {
		const { A, b, c } = lp;
		this.m = b.length;
		this.n = c.length;
		const { m, n } = this;
		this.B = Array(m).fill(0);
		this.N = Array(n + 1).fill(0);
		this.D = Array.from({ length: m + 2 }, () => Array(n + 2).fill(0));
		for (let i = 0; i < m; i++) {
			for (let j = 0; j < n; j++) this.D[i][j] = A[i][j];
			this.D[i][n] = -1;
			this.D[i][n + 1] = b[i];
			this.B[i] = n + i;
		}
		for (let j = 0; j < n; j++) {
			this.N[j] = j;
			this.D[m][j] = -c[j];
		}
		this.N[n] = -1;
		this.D[m + 1][n] = 1;
	}

	pivot(r: number, s: number) {
		const { m, n, D } = this;
		const inv = 1 / D[r][s];
		for (let i = 0; i < m + 2; i++)
			if (i !== r && Math.abs(D[i][s]) > EPS) {
				const f = D[i][s] * inv;
				for (let j = 0; j < n + 2; j++) D[i][j] -= D[r][j] * f;
				D[i][s] = -f;
			}
		for (let j = 0; j < n + 2; j++) if (j !== s) D[r][j] *= inv;
		D[r][s] = inv;
		[this.B[r], this.N[s]] = [this.N[s], this.B[r]];
		this.pivots++;
	}

	/** Bland: the improving column with the smallest variable index, or -1. */
	entering(obj: number): number {
		let s = -1;
		for (let j = 0; j <= this.n; j++)
			if (this.N[j] !== -1 || obj === this.m + 1) if (this.D[obj][j] < -EPS && (s === -1 || this.N[j] < this.N[s])) s = j;
		return s;
	}

	/** Minimum ratio; ties within EPS go to the smallest basic-variable index; -1 when unbounded. */
	leaving(s: number): number {
		const { m, n, D, B } = this;
		let r = -1;
		for (let i = 0; i < m; i++) {
			if (D[i][s] <= EPS) continue;
			if (r === -1) {
				r = i;
				continue;
			}
			const lhs = D[i][n + 1] / D[i][s];
			const best = D[r][n + 1] / D[r][s];
			if (lhs < best - EPS || (lhs < best + EPS && B[i] < B[r])) r = i;
		}
		return r;
	}

	run(obj: number): boolean {
		for (;;) {
			const s = this.entering(obj);
			if (s === -1) return true;
			const r = this.leaving(s);
			if (r === -1) return false;
			this.pivot(r, s);
		}
	}

	/** The phase-1 start row (most negative b), or -1 when x = 0 is feasible. */
	phase1Row(): number {
		const { m, n, D } = this;
		let r = 0;
		for (let i = 1; i < m; i++) if (D[i][n + 1] < D[r][n + 1]) r = i;
		return m > 0 && D[r][n + 1] < -EPS ? r : -1;
	}

	/** Pivots x0 out of the basis after phase 1 when it is still basic (at 0). */
	cleanup() {
		const { m, n, D } = this;
		for (let i = 0; i < m; i++)
			if (this.B[i] === -1) {
				let s = -1;
				for (let j = 0; j <= n; j++) if (s === -1 || Math.abs(D[i][j]) > Math.abs(D[i][s])) s = j;
				if (s !== -1 && Math.abs(D[i][s]) > EPS) this.pivot(i, s);
			}
	}

	x(): number[] {
		const out = Array(this.n).fill(0);
		for (let i = 0; i < this.m; i++) if (this.B[i] >= 0 && this.B[i] < this.n) out[this.B[i]] = this.D[i][this.n + 1];
		return out;
	}

	solve(): { status: Status; value: number; x: number[] } {
		const r = this.phase1Row();
		if (r !== -1) {
			this.pivot(r, this.n);
			if (!this.run(this.m + 1) || this.D[this.m + 1][this.n + 1] < -EPS) return { status: 'INFEASIBLE', value: 0, x: [] };
			this.cleanup();
		}
		if (!this.run(this.m)) return { status: 'UNBOUNDED', value: 0, x: [] };
		return { status: 'OPTIMAL', value: this.D[this.m][this.n + 1], x: this.x() };
	}
}

export const solveLP = (lp: LP) => new Simplex(lp).solve();

/* ------------------------------------------------------------------ formatting */

/** At most 3 decimals, no trailing zeros, no "-0". */
export function fmt(v: number): string {
	const r = Math.round(v * 1000) / 1000;
	return String(Object.is(r, -0) || Math.abs(r) < 1e-12 ? 0 : r);
}

export const varName = (k: number, n: number) => (k === -1 ? 'x0' : k < n ? `x${k + 1}` : `s${k - n + 1}`);

/* ------------------------------------------------------------------ visualizer steps */

export const messages: Messages = {
	en: {
		init: 'Dictionary of {m} rows: each basic variable (row) = b − Σ coefficient × nonbasic variable (column). All nonbasic variables are 0, so we stand at x = ({x}), z = {z}.',
		phase1: 'b = {b} < 0 in row {row}: x = 0 is infeasible. Phase 1: the artificial x0 enters on the most negative row, which makes every b ≥ 0. Row w is the phase-1 objective, maximize −x0.',
		enter: 'Bland: the smallest-index column with a negative entry in row {obj} is {v} (entry {d}). Raising {v} raises {obj}.',
		ratio: 'Ratio test on column {v}: rows with a positive entry limit its growth by b / entry. The minimum is {t} in row {leave}, so {leave} leaves.',
		ratioTie: 'Ratio test on column {v}: the minimum {t} is reached by several rows (a degenerate vertex); Bland takes the smallest variable index, {leave}.',
		pivot: 'Pivot: {v} enters, {leave} leaves. Now x = ({x}), z = {z}.',
		pivotSame: 'Pivot: {v} enters, {leave} leaves at step length 0 (degenerate): the basis changed, the point x = ({x}) did not, z = {z}.',
		phase1Done: 'Phase 1 done: w = 0, so the LP is feasible and x = ({x}) is a vertex. Column x0 is never entered again; phase 2 optimizes z.',
		infeasible: 'Phase 1 stops with w = {w} < 0: even the best choice leaves x0 > 0, so no x satisfies Ax ≤ b. INFEASIBLE.',
		unbounded: 'No row has a positive entry in column {v}: {v} can grow forever and z with it. UNBOUNDED.',
		optimal: 'Row z has no negative entry: no variable can raise z. OPTIMAL: z = {z} at x = ({x}) after {pivots} pivots.',
	},
	vi: {
		init: 'Từ điển gồm {m} hàng: mỗi biến cơ sở (hàng) = b − Σ hệ số × biến phi cơ sở (cột). Mọi biến phi cơ sở bằng 0, nên ta đang đứng ở x = ({x}), z = {z}.',
		phase1: 'b = {b} < 0 ở hàng {row}: x = 0 không khả thi. Pha 1: biến giả x0 vào cơ sở tại hàng âm nhất, làm mọi b ≥ 0. Hàng w là hàm mục tiêu pha 1, cực đại −x0.',
		enter: 'Bland: cột có chỉ số nhỏ nhất mang hệ số âm ở hàng {obj} là {v} (hệ số {d}). Tăng {v} làm {obj} tăng.',
		ratio: 'Kiểm tra tỉ số trên cột {v}: các hàng có hệ số dương chặn mức tăng bằng b / hệ số. Nhỏ nhất là {t} ở hàng {leave}, nên {leave} rời cơ sở.',
		ratioTie: 'Kiểm tra tỉ số trên cột {v}: giá trị nhỏ nhất {t} đạt ở nhiều hàng (đỉnh suy biến); Bland chọn biến có chỉ số nhỏ nhất, {leave}.',
		pivot: 'Xoay: {v} vào, {leave} ra. Giờ x = ({x}), z = {z}.',
		pivotSame: 'Xoay: {v} vào, {leave} ra với bước dài 0 (suy biến): cơ sở đổi nhưng điểm x = ({x}) giữ nguyên, z = {z}.',
		phase1Done: 'Xong pha 1: w = 0, nên quy hoạch khả thi và x = ({x}) là một đỉnh. Cột x0 không bao giờ được chọn nữa; pha 2 tối ưu z.',
		infeasible: 'Pha 1 dừng với w = {w} < 0: dù chọn tốt nhất vẫn còn x0 > 0, nên không có x nào thỏa Ax ≤ b. VÔ NGHIỆM (INFEASIBLE).',
		unbounded: 'Không hàng nào có hệ số dương ở cột {v}: {v} tăng mãi được và z cũng vậy. KHÔNG BỊ CHẶN (UNBOUNDED).',
		optimal: 'Hàng z không còn hệ số âm: không biến nào làm z tăng được. TỐI ƯU: z = {z} tại x = ({x}) sau {pivots} lần xoay.',
	},
};

/** Snapshot of the tableau as the dp-table engine draws it (phase-1 column and row only when phase 1 runs). */
function snapshot(sx: Simplex, withPhase1: boolean, inPhase1: boolean): DpTableState {
	const { m, n, D, B, N } = sx;
	// Without phase 1 the x0 column is never used: hide it. In phase 2 hide whichever column holds x0.
	const cols = [...Array(withPhase1 ? n + 1 : n).keys()].filter((j) => inPhase1 || !withPhase1 || N[j] !== -1);
	const rows = [...Array(m).keys(), m, ...(withPhase1 && inPhase1 ? [m + 1] : [])];
	return {
		cells: rows.map((i) => [...cols.map((j) => fmt(D[i][j])), fmt(D[i][n + 1])]),
		rowHeaders: rows.map((i) => (i < m ? varName(B[i], n) : i === m ? 'z' : 'w')),
		colHeaders: [...cols.map((j) => varName(N[j], n)), 'b'],
		corner: 'basis',
	};
}

const colIndex = (cols: (string | number)[] | undefined, name: string) => (cols ?? []).indexOf(name);

/** One step per decision of solve() on `lp`. */
export function* simplexSteps(lp: LP): Generator<Step<DpTableState>> {
	const line = lineFinder(SIMPLEX_CODE);
	const sx = new Simplex(lp);
	const { m, n } = sx;
	const p1 = sx.phase1Row();
	const withPhase1 = p1 !== -1;
	const xs = () => sx.x().map(fmt).join(', ');
	const z = () => fmt(sx.D[m][n + 1]);
	let inPhase1 = withPhase1;
	const snap = () => snapshot(sx, withPhase1, inPhase1);
	const rhsCol = (st: DpTableState) => st.cells[0]?.length - 1;

	yield { state: snap(), line: line('LPResult solve()'), msg: 'init', vars: { z: z() }, args: { m, x: xs(), z: z() } };

	if (withPhase1) {
		const st = snap();
		const c = colIndex(st.colHeaders, 'x0');
		yield {
			state: { ...st, focusRow: p1, marks: { [`${p1},${rhsCol(st)}`]: 'bad', [`${p1},${c}`]: 'active' } },
			line: line('pivot(r, n);'),
			msg: 'phase1',
			args: { b: fmt(sx.D[p1][n + 1]), row: varName(sx.B[p1], n) },
		};
		sx.pivot(p1, n);
	}

	for (;;) {
		const obj = inPhase1 ? m + 1 : m;
		const objName = inPhase1 ? 'w' : 'z';
		const s = sx.entering(obj);
		const st0 = snap();
		const objRow = st0.rowHeaders!.indexOf(objName);
		if (s === -1) {
			if (inPhase1) {
				const w = sx.D[m + 1][n + 1];
				if (w < -EPS) {
					yield { state: { ...st0, marks: { [`${objRow},${rhsCol(st0)}`]: 'bad' } }, line: line('return {LPStatus::INFEASIBLE'), msg: 'infeasible', args: { w: fmt(w) } };
					return;
				}
				sx.cleanup();
				inPhase1 = false;
				yield { state: snap(), line: line('if (B[i] == -1)'), msg: 'phase1Done', vars: { z: z() }, args: { x: xs() } };
				continue;
			}
			const fin = snap();
			const zr = fin.rowHeaders!.indexOf('z');
			const path: [number, number][] = [[zr, rhsCol(fin)]];
			for (let i = 0; i < m; i++) if (sx.B[i] >= 0 && sx.B[i] < n) path.push([i, rhsCol(fin)]);
			yield { state: { ...fin, path }, line: line('return {LPStatus::OPTIMAL'), msg: 'optimal', vars: { z: z() }, args: { z: z(), x: xs(), pivots: sx.pivots } };
			return;
		}
		const v = varName(sx.N[s], n);
		const c = colIndex(st0.colHeaders, v);
		yield {
			state: { ...st0, focusCol: c, active: [objRow, c] },
			line: line('if (s == -1) return true;'),
			msg: 'enter',
			args: { obj: objName, v, d: fmt(sx.D[obj][s]) },
		};
		const r = sx.leaving(s);
		const marks: Record<string, Mark> = {};
		const rc = rhsCol(st0);
		let tieCount = 0;
		const best = r === -1 ? 0 : sx.D[r][n + 1] / sx.D[r][s];
		for (let i = 0; i < m; i++) {
			if (sx.D[i][s] <= EPS) {
				marks[`${i},${c}`] = 'muted';
				continue;
			}
			const ratio = sx.D[i][n + 1] / sx.D[i][s];
			if (Math.abs(ratio - best) <= EPS) tieCount++;
			marks[`${i},${c}`] = i === r ? 'done' : 'visited';
			marks[`${i},${rc}`] = i === r ? 'done' : 'visited';
		}
		if (r === -1) {
			yield { state: { ...st0, focusCol: c, marks }, line: line('if (r == -1) return false;'), msg: 'unbounded', args: { v } };
			return;
		}
		const leave = varName(sx.B[r], n);
		yield {
			state: { ...st0, marks, arrows: [], focusCol: c },
			line: line('if (r == -1) return false;'),
			msg: tieCount > 1 ? 'ratioTie' : 'ratio',
			args: { v, t: fmt(best), leave },
		};
		sx.pivot(r, s);
		const st1 = snap();
		const c1 = colIndex(st1.colHeaders, leave);
		yield {
			state: { ...st1, active: [r, c1], marks: { [`${r},${rc}`]: 'done' } },
			line: line('pivot(r, s);'),
			msg: Math.abs(best) <= EPS ? 'pivotSame' : 'pivot',
			vars: { z: z() },
			args: { v, leave, x: xs(), z: z() },
		};
	}
}

/* ------------------------------------------------------------------ Dantzig's rule (not in the template) */

/**
 * The largest-coefficient rule: entering = most negative entry of row z (ties: smallest variable index),
 * leaving = minimum ratio (ties: smallest variable index). Returns the bases visited, up to `limit` pivots.
 */
export function dantzigTrace(lp: LP, limit = 12) {
	const sx = new Simplex(lp);
	const { m, n } = sx;
	const out: { enter: string; leave: string; basis: string[]; z: number; x: number[] }[] = [];
	for (let k = 0; k < limit; k++) {
		let s = -1;
		for (let j = 0; j < n; j++)
			if (sx.D[m][j] < -EPS && (s === -1 || sx.D[m][j] < sx.D[m][s] - EPS || (Math.abs(sx.D[m][j] - sx.D[m][s]) <= EPS && sx.N[j] < sx.N[s]))) s = j;
		if (s === -1) break;
		const r = sx.leaving(s);
		if (r === -1) break;
		const enter = varName(sx.N[s], n);
		const leave = varName(sx.B[r], n);
		sx.pivot(r, s);
		out.push({ enter, leave, basis: sx.B.map((b) => varName(b, n)), z: sx.D[m][n + 1], x: sx.x() });
	}
	return out;
}

/** The bases (as sorted name lists) Bland's rule visits on `lp`, phase 2 only. */
export function blandTrace(lp: LP) {
	const sx = new Simplex(lp);
	const { m, n } = sx;
	const out: { enter: string; leave: string; basis: string[]; z: number }[] = [];
	for (;;) {
		const s = sx.entering(m);
		if (s === -1) break;
		const r = sx.leaving(s);
		if (r === -1) break;
		const enter = varName(sx.N[s], n);
		const leave = varName(sx.B[r], n);
		sx.pivot(r, s);
		out.push({ enter, leave, basis: sx.B.map((b) => varName(b, n)), z: sx.D[m][n + 1] });
	}
	return out;
}

/* ------------------------------------------------------------------ input parsing (visualizer) */

/**
 * "3.2 2.8; 0.5 0 <= 100; 0.5 0.5 <= 150; 0 0.5 <= 100": the objective (maximize), then the rows.
 * 1 to 3 variables, 1 to 4 rows, |numbers| up to 1000.
 */
export function parseLP(s: string): LP | null {
	const parts = s
		.split(';')
		.map((p) => p.trim())
		.filter(Boolean);
	if (parts.length < 2 || parts.length > 5) return null;
	const nums = (t: string) => t.split(/[\s,]+/).filter(Boolean).map(Number);
	const c = nums(parts[0]);
	if (c.length < 1 || c.length > 3 || c.some((v) => !Number.isFinite(v) || Math.abs(v) > 1000)) return null;
	const A: number[][] = [];
	const b: number[] = [];
	for (const p of parts.slice(1)) {
		const [lhs, rhs, extra] = p.split('<=');
		if (rhs === undefined || extra !== undefined) return null;
		const a = nums(lhs);
		const bv = nums(rhs);
		if (a.length !== c.length || bv.length !== 1) return null;
		if ([...a, ...bv].some((v) => !Number.isFinite(v) || Math.abs(v) > 1000)) return null;
		A.push(a);
		b.push(bv[0]);
	}
	return { A, b, c };
}

export function formatLP(lp: LP): string {
	return [lp.c.join(' '), ...lp.A.map((row, i) => `${row.join(' ')} <= ${lp.b[i]}`)].join('; ');
}
