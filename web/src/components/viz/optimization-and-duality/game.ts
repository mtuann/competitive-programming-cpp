/**
 * Zero-sum matrix games on the dp-table engine (Optimization And Duality page).
 * `solveGame` is a line-by-line port of templates/advanced/zero-sum-game.cpp: shift by K = 1 - min a, run the
 * phase-2 simplex with Bland's rule on  max 1^T x, Bx <= 1, x >= 0,  then q = x / S, p = dual prices / S and
 * value = 1/S - K. `gameSteps` shows the certificate of the minimax theorem one check at a time.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/zero-sum-game.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

export const GAME_CODE = extractBlock(template, 'GameResult solve_game(const vector');
const L = lineTable(GAME_CODE, {
	shift: 'ld K = 1 - lo;',
	run: 'lp.run();',
	value: 'GameResult res{1 / S - K',
	q: 'res.q[lp.B[i]] = lp.D[i][n] / S;',
	p: 'res.p[lp.N[j] - n] = lp.D[m][j] / S;',
	ret: 'return res;',
});
export const GAME_LINES = L;

const EPS = 1e-9;

/** The page's example: the column player pays a[i][j]. Value 1/7, p = (3/7, 4/7), q = (0, 5/7, 2/7). */
export const EXAMPLE = [
	[2, -1, 3],
	[-1, 1, -2],
];
/** Rock-paper-scissors with unequal payoffs: value 20/81. */
export const RPS_BONUS = [
	[0, -2, 3],
	[3, 0, -4],
	[-2, 4, 0],
];

export interface GameResult {
	value: number;
	p: number[];
	q: number[];
	K: number;
	S: number;
	pivots: number;
}

/** templates/advanced/zero-sum-game.cpp, field for field. */
export function solveGame(a: number[][]): GameResult {
	const m = a.length;
	const n = a[0].length;
	let lo = a[0][0];
	for (const row of a) for (const v of row) lo = Math.min(lo, v);
	const K = 1 - lo;
	const D = a.map((row) => [...row.map((v) => v + K), 1]);
	D.push([...Array(n).fill(-1), 0]);
	const B = [...Array(m).keys()].map((i) => n + i);
	const N = [...Array(n).keys()];
	let pivots = 0;
	const pivot = (r: number, s: number) => {
		const inv = 1 / D[r][s];
		for (let i = 0; i <= m; i++)
			if (i !== r && D[i][s] !== 0) {
				const f = D[i][s] * inv;
				for (let j = 0; j <= n; j++) D[i][j] -= D[r][j] * f;
				D[i][s] = -f;
			}
		for (let j = 0; j <= n; j++) if (j !== s) D[r][j] *= inv;
		D[r][s] = inv;
		[B[r], N[s]] = [N[s], B[r]];
		pivots++;
	};
	for (;;) {
		let s = -1;
		for (let j = 0; j < n; j++) if (D[m][j] < -EPS && (s === -1 || N[j] < N[s])) s = j;
		if (s === -1) break;
		let r = -1;
		for (let i = 0; i < m; i++) {
			if (D[i][s] <= EPS) continue;
			if (r === -1) {
				r = i;
				continue;
			}
			const lhs = D[i][n] / D[i][s];
			const best = D[r][n] / D[r][s];
			if (lhs < best - EPS || (lhs < best + EPS && B[i] < B[r])) r = i;
		}
		pivot(r, s);
	}
	const S = D[m][n];
	const p = Array(m).fill(0);
	const q = Array(n).fill(0);
	for (let i = 0; i < m; i++) if (B[i] < n) q[B[i]] = D[i][n] / S;
	for (let j = 0; j < n; j++) if (N[j] >= n) p[N[j] - n] = D[m][j] / S;
	return { value: 1 / S - K, p, q, K, S, pivots };
}

/* ------------------------------------------------------------------ formatting */

/** A fraction with a small denominator when there is one ("1/7", "-2", "20/81"), else 4 decimals. */
export function frac(x: number): string {
	if (Math.abs(x) < 1e-9) return '0';
	for (let q = 1; q <= 400; q++) {
		const p = Math.round(x * q);
		if (Math.abs(x * q - p) < 1e-7 * q) return q === 1 ? String(p) : `${p}/${q}`;
	}
	return String(Math.round(x * 10000) / 10000);
}

/* ------------------------------------------------------------------ steps */

export const gameMessages: Messages = {
	en: {
		matrix: 'The payoff matrix ({m} × {n}): the row player picks a row, the column player a column, and the column player pays the entry. A mixed strategy is a probability for each row (p) or each column (q).',
		shift: 'Shift: K = 1 − (smallest entry) = {K}. Adding K to every entry adds K to every expected payoff, so the optimal strategies do not change, and every entry is now ≥ 1.',
		lp: 'Column player\'s LP: maximize Σ x_j with Σ_j (a_ij + K) x_j ≤ 1 for every row, x ≥ 0. Simplex (Bland) stops after {pivots} pivots with Σ x = S = {S}. Then q = x / S = ({q}) and the value is 1/S − K = {v}.',
		dual: 'The dual prices of the {m} rows, divided by S, are the row player\'s strategy: p = ({p}). They sum to 1 because the dual optimum equals the primal optimum S.',
		rowcheck: 'Check p: against each column the row player earns at least v = {v} (bottom row; minimum {minCol}). So the row player can guarantee {v}.',
		colcheck: 'Check q: against each row the column player concedes at most v = {v} (right column; maximum {maxRow}). So the column player can hold the row player to {v}. Both guarantees meet: {v} is the value of the game.',
		slack: 'Complementary slackness: a column that earns more than v against p (red) has q_j = 0, and a row that earns less than v against q (red) has p_i = 0. Here: {zero}.',
		slackNone: 'Complementary slackness: every column earns exactly v against p and every row exactly v against q, so no strategy is forced to probability 0.',
	},
	vi: {
		matrix: 'Ma trận thưởng ({m} × {n}): người chơi hàng chọn một hàng, người chơi cột chọn một cột, và người chơi cột trả số ở ô đó. Một chiến lược hỗn hợp là một xác suất cho mỗi hàng (p) hoặc mỗi cột (q).',
		shift: 'Dịch: K = 1 − (số nhỏ nhất) = {K}. Cộng K vào mọi ô làm mọi kỳ vọng tăng đúng K, nên chiến lược tối ưu không đổi, và giờ mọi ô đều ≥ 1.',
		lp: 'Quy hoạch tuyến tính của người chơi cột: cực đại Σ x_j với Σ_j (a_ij + K) x_j ≤ 1 cho mỗi hàng, x ≥ 0. Đơn hình (Bland) dừng sau {pivots} lần xoay với Σ x = S = {S}. Khi đó q = x / S = ({q}) và giá trị trò chơi là 1/S − K = {v}.',
		dual: 'Giá đối ngẫu của {m} hàng, chia cho S, chính là chiến lược của người chơi hàng: p = ({p}). Tổng của chúng bằng 1 vì tối ưu đối ngẫu bằng tối ưu gốc S.',
		rowcheck: 'Kiểm tra p: trước mỗi cột, người chơi hàng được ít nhất v = {v} (hàng dưới cùng; nhỏ nhất là {minCol}). Vậy người chơi hàng đảm bảo được {v}.',
		colcheck: 'Kiểm tra q: trước mỗi hàng, người chơi cột mất nhiều nhất v = {v} (cột bên phải; lớn nhất là {maxRow}). Vậy người chơi cột giữ được người chơi hàng ở mức {v}. Hai bảo đảm gặp nhau: {v} là giá trị của trò chơi.',
		slack: 'Độ lệch bù: cột nào cho nhiều hơn v trước p (đỏ) thì q_j = 0, hàng nào cho ít hơn v trước q (đỏ) thì p_i = 0. Ở đây: {zero}.',
		slackNone: 'Độ lệch bù: mọi cột cho đúng v trước p và mọi hàng cho đúng v trước q, nên không chiến lược nào bị buộc có xác suất 0.',
	},
};

export function* gameSteps(a: number[][]): Generator<Step<DpTableState>> {
	const m = a.length;
	const n = a[0].length;
	const g = solveGame(a);
	const v = g.value;
	const rowHeaders = (withP: boolean) => a.map((_, i) => (withP ? `${i + 1}: p=${frac(g.p[i])}` : `${i + 1}`));
	const colHeaders = (withQ: boolean) => a[0].map((_, j) => (withQ ? `${j + 1}: q=${frac(g.q[j])}` : `${j + 1}`));
	const cells = (shift = 0) => a.map((row) => row.map((x) => frac(x + shift)));
	const colPay = a[0].map((_, j) => a.reduce((s, row, i) => s + g.p[i] * row[j], 0));
	const rowPay = a.map((row) => row.reduce((s, x, j) => s + x * g.q[j], 0));
	const corner = 'i \\ j';

	yield { msg: 'matrix', line: 1, args: { m, n }, state: { cells: cells(), rowHeaders: rowHeaders(false), colHeaders: colHeaders(false), corner } };
	yield { msg: 'shift', line: L.shift, args: { K: frac(g.K) }, vars: { K: frac(g.K) }, state: { cells: cells(g.K), rowHeaders: rowHeaders(false), colHeaders: colHeaders(false), corner: `a + ${frac(g.K)}` } };
	yield {
		msg: 'lp',
		line: L.value,
		args: { pivots: g.pivots, S: frac(g.S), q: g.q.map(frac).join(', '), v: frac(v) },
		vars: { S: frac(g.S), value: frac(v) },
		state: { cells: cells(), rowHeaders: rowHeaders(false), colHeaders: colHeaders(true), corner },
	};
	yield { msg: 'dual', line: L.p, args: { m, p: g.p.map(frac).join(', ') }, vars: { value: frac(v) }, state: { cells: cells(), rowHeaders: rowHeaders(true), colHeaders: colHeaders(true), corner } };

	const bottom = [...colPay.map(frac), ''];
	const right = rowPay.map(frac);
	const withBottom = cells().map((r) => [...r, null as string | null]);
	const rowMarks: Record<string, Mark> = {};
	colPay.forEach((x, j) => (rowMarks[`${m},${j}`] = x > v + 1e-9 ? 'visited' : 'done'));
	yield {
		msg: 'rowcheck',
		line: L.p,
		args: { v: frac(v), minCol: frac(Math.min(...colPay)) },
		vars: { value: frac(v) },
		state: { cells: [...withBottom, bottom], rowHeaders: [...rowHeaders(true), 'pᵀa'], colHeaders: [...colHeaders(true), 'a q'], corner, marks: rowMarks },
	};
	const full = [...cells().map((r, i) => [...r, right[i]]), bottom];
	const both: Record<string, Mark> = { ...rowMarks };
	rowPay.forEach((x, i) => (both[`${i},${n}`] = x < v - 1e-9 ? 'visited' : 'done'));
	yield {
		msg: 'colcheck',
		line: L.q,
		args: { v: frac(v), maxRow: frac(Math.max(...rowPay)) },
		vars: { value: frac(v) },
		state: { cells: full, rowHeaders: [...rowHeaders(true), 'pᵀa'], colHeaders: [...colHeaders(true), 'a q'], corner, marks: both },
	};
	const slackMarks: Record<string, Mark> = {};
	const zero: string[] = [];
	colPay.forEach((x, j) => {
		if (x > v + 1e-9) {
			slackMarks[`${m},${j}`] = 'bad';
			zero.push(`q${j + 1} = 0`);
		} else slackMarks[`${m},${j}`] = 'done';
	});
	rowPay.forEach((x, i) => {
		if (x < v - 1e-9) {
			slackMarks[`${i},${n}`] = 'bad';
			zero.push(`p${i + 1} = 0`);
		} else slackMarks[`${i},${n}`] = 'done';
	});
	yield {
		msg: zero.length ? 'slack' : 'slackNone',
		line: L.ret,
		args: { zero: zero.join(', ') },
		vars: { value: frac(v) },
		state: { cells: full, rowHeaders: [...rowHeaders(true), 'pᵀa'], colHeaders: [...colHeaders(true), 'a q'], corner, marks: slackMarks },
	};
}

/** Input: rows separated by semicolons, entries by spaces; 1 to 4 rows and columns, integers up to 99. */
export function parseGame(s: string): number[][] | null {
	const rows = s
		.split(';')
		.map((r) => r.trim())
		.filter((r) => r.length);
	if (rows.length < 1 || rows.length > 4) return null;
	const a = rows.map((r) => r.split(/[\s,]+/).map(Number));
	const n = a[0].length;
	if (n < 1 || n > 4 || a.some((r) => r.length !== n || r.some((x) => !Number.isInteger(x) || Math.abs(x) > 99))) return null;
	return a;
}
export const formatGame = (a: number[][]) => a.map((r) => r.join(' ')).join('; ');
