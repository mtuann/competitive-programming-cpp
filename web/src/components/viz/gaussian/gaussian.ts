import type { Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';

/** The worked example of topics/math/gaussian-elimination (mod 7): 3y + 6z = 5, 2x + y + 4z = 3, 4x + 5y = 4. */
export const EXAMPLE_ROWS = [
	[0, 3, 6, 5],
	[2, 1, 4, 3],
	[4, 5, 0, 4],
];
export const EXAMPLE_MOD = 7;
export const MODS = [2, 3, 5, 7, 11, 13];
export const MAX_ROWS = 5;
export const MAX_COLS = 6;

export type GaussKind = 'start' | 'search' | 'noPivot' | 'swap' | 'normalize' | 'eliminate' | 'inconsistent' | 'result';

export interface GaussState {
	kind: GaussKind;
	/** Augmented matrix, entries in [0, mod). */
	a: number[][];
	/** Next pivot row and current column (-1 when not in the main loop). */
	row: number;
	col: number;
	/** Row holding the pivot that was found (search) or the row being eliminated (eliminate). */
	other: number;
	/** where[col] = pivot row of that column, or -1. */
	where: number[];
	/** Solution (result step only). */
	x: number[] | null;
}

export const varNames = (m: number) => (m <= 4 ? ['x', 'y', 'z', 'w'].slice(0, m) : Array.from({ length: m }, (_, j) => `x${j + 1}`));

export const norm = (x: number, mod: number) => ((x % mod) + mod) % mod;

export function powMod(a: number, e: number, mod: number): number {
	let result = 1 % mod;
	a = norm(a, mod);
	while (e > 0) {
		if (e & 1) result = (result * a) % mod;
		a = (a * a) % mod;
		e >>= 1;
	}
	return result;
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** The function shown in the code panel: gauss_mod_prime() from the template. */
export function extractCode(template: string): string {
	const start = template.indexOf('GaussResult gauss_mod_prime');
	const end = template.indexOf('\n}\n', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 2);
}

/** Parses rows separated by ';' or new lines, numbers by spaces or commas. */
export function parseMatrix(text: string): number[][] | null {
	const rows = text
		.split(/[;\n]+/)
		.map((r) => r.split(/[\s,]+/).filter(Boolean))
		.filter((r) => r.length);
	if (rows.length === 0 || rows.length > MAX_ROWS) return null;
	const k = rows[0].length;
	if (k < 2 || k > MAX_COLS || rows.some((r) => r.length !== k)) return null;
	const out = rows.map((r) => r.map(Number));
	if (out.flat().some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return null;
	return out;
}

export function formatMatrix(rows: number[][]): string {
	return rows.map((r) => r.join(' ')).join('; ');
}

/** A random 3 x 3 system; often the first pivot needs a swap, sometimes a row is dependent. */
export function randomMatrix(mod: number, rand: () => number = Math.random): number[][] {
	const n = 3;
	const m = 3;
	const val = () => (rand() < 0.25 ? 0 : 1 + Math.floor(rand() * (mod - 1)));
	const a = Array.from({ length: n }, () => Array.from({ length: m + 1 }, val));
	if (rand() < 0.5) a[0][0] = 0;
	if (rand() < 0.25) {
		// make the last row a combination of the first two: rank drops, the answer is "many" or "none"
		const f = Math.floor(rand() * mod);
		a[2] = a[0].map((v, j) => norm(v + f * a[1][j], mod));
		if (rand() < 0.5) a[2][m] = norm(a[2][m] + 1, mod);
	}
	return a;
}

const fmtRow = (r: number[], m: number) => `[${r.slice(0, m).join(', ')} | ${r[m]}]`;

export function* gauss(input: number[][], mod: number, code: string): Generator<Step<GaussState>> {
	const a = input.map((r) => r.map((v) => norm(v, mod)));
	const n = a.length;
	const m = a[0].length - 1;
	const V = varNames(m);
	const R = (i: number) => `R${i + 1}`;
	const where = Array<number>(m).fill(-1);
	const lines = {
		start: lineOf(code, 'vector<int> where(m, -1)'),
		search: lineOf(code, 'while (sel < n && a[sel][col] == 0)'),
		noPivot: lineOf(code, 'if (sel == n) continue;'),
		swap: lineOf(code, 'swap(a[sel], a[row])'),
		normalize: lineOf(code, 'long long inv = pow_mod'),
		eliminate: lineOf(code, 'a[i][j] = (a[i][j] - factor * a[row][j] % mod + mod) % mod'),
		inconsistent: lineOf(code, 'return {0, row, {}, where}'),
		result: lineOf(code, 'return {row < m ? 2 : 1, row, x, where}'),
	};
	const snap = (kind: GaussKind, row: number, col: number, other = -1, x: number[] | null = null): GaussState => ({
		kind,
		a: a.map((r) => [...r]),
		row,
		col,
		other,
		where: [...where],
		x,
	});

	yield { state: snap('start', -1, -1), line: lines.start, msg: 'start', vars: { n, m, mod }, args: { p: mod } };

	let row = 0;
	for (let col = 0; col < m && row < n; col++) {
		let sel = row;
		while (sel < n && a[sel][col] === 0) sel++;
		if (sel === n) {
			yield { state: snap('noPivot', row, col), line: lines.noPivot, msg: 'noPivot', vars: { col: V[col], row: R(row) }, args: { v: V[col] } };
			continue;
		}
		yield {
			state: snap('search', row, col, sel),
			line: lines.search,
			msg: sel === row ? 'searchHere' : 'search',
			vars: { col: V[col], row: R(row), sel: R(sel) },
			args: { v: V[col], value: a[sel][col], skipped: sel - row },
		};
		if (sel !== row) {
			[a[sel], a[row]] = [a[row], a[sel]];
			yield { state: snap('swap', row, col, sel), line: lines.swap, msg: 'swap', vars: { row: R(row), sel: R(sel) } };
		}
		const pivot = a[row][col];
		const inv = powMod(pivot, mod - 2, mod);
		for (let j = col; j <= m; j++) a[row][j] = (a[row][j] * inv) % mod;
		yield {
			state: snap('normalize', row, col),
			line: lines.normalize,
			msg: pivot === 1 ? 'normalizeOne' : 'normalize',
			vars: { pivot, inv, row: R(row) },
			args: { p: mod, p2: mod - 2, newRow: fmtRow(a[row], m) },
		};
		for (let i = 0; i < n; i++) {
			if (i === row) continue;
			const factor = a[i][col];
			if (factor === 0) continue;
			const before = fmtRow(a[i], m);
			for (let j = col; j <= m; j++) a[i][j] = norm(a[i][j] - factor * a[row][j], mod);
			yield {
				state: snap('eliminate', row, col, i),
				line: lines.eliminate,
				msg: 'eliminate',
				vars: { i: R(i), row: R(row), factor },
				args: { p: mod, before, pivotRow: fmtRow(a[row], m), after: fmtRow(a[i], m), v: V[col] },
			};
		}
		where[col] = row;
		row++;
	}

	for (let i = row; i < n; i++) {
		if (a[i][m] !== 0) {
			yield { state: snap('inconsistent', -1, -1, i), line: lines.inconsistent, msg: 'inconsistent', vars: { status: 0, rank: row }, args: { r: R(i), b: a[i][m] } };
			return;
		}
	}
	const x = Array.from({ length: m }, (_, c) => (where[c] === -1 ? 0 : a[where[c]][m]));
	const free = V.filter((_, c) => where[c] === -1);
	const answer = V.map((v, c) => `${v} = ${x[c]}`).join(', ');
	yield {
		state: snap('result', -1, -1, -1, x),
		line: lines.result,
		msg: free.length ? 'many' : 'unique',
		vars: { status: free.length ? 2 : 1, rank: row },
		args: { answer, free: free.join(', '), p: mod },
	};
}

/** Brute force for the tests: all solutions of the system (small mod, few variables). */
export function bruteSolutions(input: number[][], mod: number): number[][] {
	const m = input[0].length - 1;
	const out: number[][] = [];
	const x = Array<number>(m).fill(0);
	const rec = (j: number) => {
		if (j === m) {
			if (input.every((r) => norm(r.slice(0, m).reduce((acc, c, k) => acc + c * x[k], 0) - r[m], mod) === 0)) out.push([...x]);
			return;
		}
		for (let v = 0; v < mod; v++) {
			x[j] = v;
			rec(j + 1);
		}
	};
	rec(0);
	return out;
}

export const messages: Messages = {
	en: {
		start: 'The augmented matrix [A | b], every number taken mod {p}. Goal: in each column one pivot equal to 1 and zeros above and below it.',
		search: 'Column {v}: look down from {row} for a nonzero entry. {skipped} zero(s) skipped (red); {sel} has {value} ≠ 0, so it will give the pivot.',
		searchHere: 'Column {v}: {row} already has {value} ≠ 0 there, so it is the pivot row.',
		noPivot: 'Column {v} is 0 in every row from {row} down: no pivot. {v} is a free variable; keep the same row and move on.',
		swap: 'Swap {row} and {sel}. Reordering equations never changes the solutions.',
		normalize: 'Make the pivot 1: multiply {row} by inv = {pivot}^({p2}) mod {p} = {inv}, because {pivot} · {inv} ≡ 1 (mod {p}). Now {row} = {newRow}.',
		normalizeOne: 'The pivot is already 1 (inv = 1), so {row} stays {newRow}.',
		eliminate: 'Clear {v} from {i}: {i} ← {i} − {factor}·{row} (mod {p}). {before} − {factor}·{pivotRow} = {after}.',
		inconsistent: '{r} now says 0 = {b}: impossible. The system has no solution.',
		unique: 'Every column has a pivot, so the solution is unique: {answer} (mod {p}). Read it straight from the last column.',
		many: 'No contradiction, but {free} has no pivot (free). Many solutions; setting free variables to 0 gives {answer}.',
	},
	vi: {
		start: 'Ma trận mở rộng [A | b], mọi số lấy theo mod {p}. Mục tiêu: mỗi cột có một phần tử trụ (pivot) bằng 1, phía trên và dưới nó đều là 0.',
		search: 'Cột {v}: tìm từ {row} trở xuống một phần tử khác 0. Bỏ qua {skipped} số 0 (màu đỏ); {sel} có {value} ≠ 0 nên sẽ cho phần tử trụ.',
		searchHere: 'Cột {v}: {row} đã có {value} ≠ 0 ở cột này, nên nó là hàng trụ.',
		noPivot: 'Cột {v} bằng 0 ở mọi hàng từ {row} trở xuống: không có phần tử trụ. {v} là biến tự do; giữ nguyên hàng, sang cột tiếp theo.',
		swap: 'Đổi chỗ {row} và {sel}. Đổi thứ tự các phương trình không làm thay đổi nghiệm.',
		normalize: 'Đưa phần tử trụ về 1: nhân {row} với inv = {pivot}^({p2}) mod {p} = {inv}, vì {pivot} · {inv} ≡ 1 (mod {p}). Giờ {row} = {newRow}.',
		normalizeOne: 'Phần tử trụ đã bằng 1 (inv = 1), nên {row} giữ nguyên {newRow}.',
		eliminate: 'Khử {v} khỏi {i}: {i} ← {i} − {factor}·{row} (mod {p}). {before} − {factor}·{pivotRow} = {after}.',
		inconsistent: '{r} giờ nói 0 = {b}: vô lý. Hệ vô nghiệm.',
		unique: 'Cột nào cũng có phần tử trụ nên hệ có nghiệm duy nhất: {answer} (mod {p}). Đọc thẳng từ cột cuối.',
		many: 'Không có mâu thuẫn, nhưng {free} không có phần tử trụ (biến tự do). Hệ có nhiều nghiệm; cho biến tự do bằng 0 ta được {answer}.',
	},
};

/** Cell marks of one state (shared by the visualizer and the static figures). */
export function gaussCellMarks(s: GaussState): Record<string, Mark | undefined> {
	const out: Record<string, Mark | undefined> = {};
	const n = s.a.length;
	const m = s.a[0].length - 1;
	s.where.forEach((r, c) => {
		if (r >= 0) out[`${r},${c}`] = 'done';
	});
	if (s.kind === 'search') {
		for (let r = s.row; r < s.other; r++) out[`${r},${s.col}`] = 'bad';
		out[`${s.other},${s.col}`] = 'active';
	} else if (s.kind === 'noPivot') {
		for (let r = s.row; r < n; r++) out[`${r},${s.col}`] = 'bad';
	} else if (s.kind === 'normalize' || s.kind === 'eliminate') {
		out[`${s.row},${s.col}`] = 'done';
	} else if (s.kind === 'result') {
		s.where.forEach((r) => {
			if (r >= 0) out[`${r},${m}`] = 'done';
		});
	}
	return out;
}

/** Whole-row marks of one state. */
export function gaussRowMarks(s: GaussState): Record<number, Mark | undefined> {
	if (s.kind === 'swap') return { [s.row]: 'active', [s.other]: 'active' };
	if (s.kind === 'normalize') return { [s.row]: 'active' };
	if (s.kind === 'eliminate') return { [s.row]: 'visited', [s.other]: 'active' };
	if (s.kind === 'inconsistent') return { [s.other]: 'bad' };
	return {};
}
