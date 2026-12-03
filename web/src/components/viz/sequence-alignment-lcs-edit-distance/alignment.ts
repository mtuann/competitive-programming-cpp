/**
 * Sequence alignment (LCS / edit distance): the model behind every figure, number and the visualizer of the page.
 * editSteps mirrors edit_table + edit_script of templates/dp/edit-distance.cpp line by line (dp-table engine):
 * one step for the base row and column, one step per cell (i, j), the answer, then the walk back.
 * Convention (as the templates): 0-based strings a (length n), b (length m); dp[i][j] over prefix lengths,
 * dp[0..n][0..m]; table cell [i][j] of the engine shows dp[i][j] directly (row 0 / column 0 = empty prefix).
 */
import editTemplate from '../../../../../templates/dp/edit-distance.cpp?raw';
import lcsTemplate from '../../../../../templates/dp/lcs-with-path.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpArrow, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

/** The worked example: the CSES Edit Distance sample (answer 2). */
export const EXAMPLE = { a: 'LOVE', b: 'MOVIE' };
/** The LCS example of Variants (and of the Hirschberg figure). */
export const LCS_EXAMPLE = { a: 'ABCBDA', b: 'BDCAB' };

export const CODE = `${extractBlock(editTemplate, 'vector<vector<int>> edit_table(')}\n\n${extractBlock(editTemplate, 'vector<string> edit_script(')}`;
export const LCS_CODE = extractBlock(lcsTemplate, 'string lcs_string(');
const line = lineFinder(CODE);
export const LINES = {
	base: line('dp[i][0] = i;'),
	cell: line('dp[i][j] = min({'),
	ret: line('return dp;'),
	diag: line('if (i > 0 && j > 0 && dp[i][j] =='),
	replace: line('ops.push_back(string("replace'),
	del: line('ops.push_back(string("delete'),
	ins: line('ops.push_back(string("insert'),
	rev: line('reverse(ops.begin()'),
};

/* ------------------------------------------------------------------ plain model */

/** edit_table: the full table, same recurrence as the template. */
export function editTable(a: string, b: string): number[][] {
	const n = a.length;
	const m = b.length;
	const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= m; j++)
			dp[i][j] = Math.min(dp[i - 1][j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0), dp[i - 1][j] + 1, dp[i][j - 1] + 1);
	return dp;
}

export type Op = { kind: 'keep' | 'replace' | 'delete' | 'insert'; i: number; j: number; ca?: string; cb?: string };

/** edit_script's walk back (diagonal first, then delete, then insert), including the free "keep" moves. */
export function editWalk(a: string, b: string, dp = editTable(a, b)): Op[] {
	const ops: Op[] = [];
	let i = a.length;
	let j = b.length;
	while (i > 0 || j > 0) {
		if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0)) {
			ops.push({ kind: a[i - 1] === b[j - 1] ? 'keep' : 'replace', i, j, ca: a[i - 1], cb: b[j - 1] });
			i--;
			j--;
		} else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
			ops.push({ kind: 'delete', i, j, ca: a[i - 1] });
			i--;
		} else {
			ops.push({ kind: 'insert', i, j, cb: b[j - 1] });
			j--;
		}
	}
	return ops.reverse();
}

/** Brute force: BFS over strings (delete / insert / replace one letter), independent of the DP. */
export function bruteEdit(a: string, b: string): number {
	const alpha = [...new Set(a + b)];
	const cap = Math.max(a.length, b.length) + 1;
	const dist = new Map<string, number>([[a, 0]]);
	const q = [a];
	for (let h = 0; h < q.length; h++) {
		const s = q[h];
		const d = dist.get(s)!;
		if (s === b) return d;
		const next: string[] = [];
		for (let p = 0; p < s.length; p++) next.push(s.slice(0, p) + s.slice(p + 1));
		if (s.length < cap) for (let p = 0; p <= s.length; p++) for (const c of alpha) next.push(s.slice(0, p) + c + s.slice(p));
		for (let p = 0; p < s.length; p++) for (const c of alpha) next.push(s.slice(0, p) + c + s.slice(p + 1));
		for (const t of next) if (!dist.has(t)) (dist.set(t, d + 1), q.push(t));
	}
	return -1;
}

/** LCS table (lcs_string of lcs-with-path.cpp) and its walk back. */
export function lcsTable(a: string, b: string): number[][] {
	const dp = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
	for (let i = 1; i <= a.length; i++)
		for (let j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
	return dp;
}
export function lcsWalk(a: string, b: string, dp = lcsTable(a, b)): { s: string; path: Cell[]; matches: Cell[] } {
	let i = a.length;
	let j = b.length;
	let s = '';
	const path: Cell[] = [[i, j]];
	const matches: Cell[] = [];
	while (i > 0 && j > 0) {
		if (a[i - 1] === b[j - 1]) {
			s = a[i - 1] + s;
			matches.push([i, j]);
			i--;
			j--;
		} else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
		else j--;
		path.push([i, j]);
	}
	return { s, path, matches };
}
export function isSubseq(s: string, t: string): boolean {
	let p = 0;
	for (const c of t) if (p < s.length && s[p] === c) p++;
	return p === s.length;
}
/** Brute force LCS length: every subsequence of a. */
export function bruteLcs(a: string, b: string): number {
	let best = 0;
	for (let mask = 0; mask < 1 << a.length; mask++) {
		let sub = '';
		for (let i = 0; i < a.length; i++) if ((mask >> i) & 1) sub += a[i];
		if (sub.length > best && isSubseq(sub, b)) best = sub.length;
	}
	return best;
}

/** lcs_row of hirschberg-lcs.cpp on whole strings: row[k] = LCS(a[a0..a1), prefix (or suffix) of b of length k). */
export function lcsRow(a: string, a0: number, a1: number, b: string, reversed: boolean): number[] {
	const lb = b.length;
	let prev = Array<number>(lb + 1).fill(0);
	let cur = Array<number>(lb + 1).fill(0);
	for (let t = 0; t < a1 - a0; t++) {
		const c = reversed ? a[a1 - 1 - t] : a[a0 + t];
		for (let k = 1; k <= lb; k++) {
			const d = reversed ? b[lb - k] : b[k - 1];
			cur[k] = c === d ? prev[k - 1] + 1 : Math.max(prev[k], cur[k - 1]);
		}
		[prev, cur] = [cur, prev];
	}
	return prev;
}
/** Hirschberg's first split: F (top half, prefixes of b), B (bottom half, suffixes of b), best k. */
export function hirschbergSplit(a: string, b: string) {
	const mid = Math.floor(a.length / 2);
	const F = lcsRow(a, 0, mid, b, false);
	const B = lcsRow(a, mid, a.length, b, true);
	const m = b.length;
	const sums = F.map((f, k) => f + B[m - k]);
	let k = 0;
	for (let t = 1; t <= m; t++) if (sums[t] > sums[k]) k = t;
	return { mid, F, B, sums, k };
}
/** Full Hirschberg (same rules as the template), for the test. */
export function hirschberg(a: string, b: string): string {
	if (!a.length || !b.length) return '';
	if (a.length === 1) return b.includes(a) ? a : '';
	const { mid, k } = hirschbergSplit(a, b);
	return hirschberg(a.slice(0, mid), b.slice(0, k)) + hirschberg(a.slice(mid), b.slice(k));
}

/** Bit-parallel LCS row update (lcs-bit-parallel.cpp) with BigInt words, for the test. */
export function lcsBits(a: string, b: string): number {
	const m = b.length;
	const mask = (1n << BigInt(m)) - 1n;
	const match = new Map<string, bigint>();
	for (let j = 0; j < m; j++) match.set(b[j], (match.get(b[j]) ?? 0n) | (1n << BigInt(j)));
	let V = mask;
	for (const c of a) {
		const U = V & (match.get(c) ?? 0n);
		V = ((V + U) | (V - U)) & mask;
	}
	let zeros = 0;
	for (let j = 0; j < m; j++) if (!((V >> BigInt(j)) & 1n)) zeros++;
	return zeros;
}

/* ------------------------------------------------------------------ sizes (How Far It Scales) */

/** Bytes of the full (n + 1) x (m + 1) table of 4-byte int. */
export const tableBytes = (n: number, m: number) => 4 * (n + 1) * (m + 1);
/** Bytes of two rows of m + 1 ints. */
export const twoRowBytes = (m: number) => 8 * (m + 1);
/** Cells computed by the O(nm) loops. */
export const cells = (n: number, m: number) => n * m;
/** Words touched by the bit-parallel row update: n * ceil(m / 64). */
export const bitWords = (n: number, m: number) => n * Math.ceil(m / 64);
/** Number of different alignments (paths from (0,0) to (n,m) with right / down / diagonal moves): Delannoy D(n, m). */
export function delannoy(n: number, m: number): bigint {
	const d = Array.from({ length: n + 1 }, () => Array<bigint>(m + 1).fill(1n));
	for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = d[i - 1][j] + d[i][j - 1] + d[i - 1][j - 1];
	return d[n][m];
}

/* ------------------------------------------------------------------ the visualizer (edit distance) */

export const messages: Messages = {
	en: {
		base: 'Row 0: turning the empty prefix into b[0..j) takes j insertions. Column 0: turning a[0..i) into the empty string takes i deletions.',
		match: "a[{ia}] = b[{jb}] = '{c}': keep it for free. dp[{i}][{j}] = min(keep {d}, delete {u}, insert {l}) = {v}.",
		diff: "a[{ia}] = '{ca}' ≠ b[{jb}] = '{cb}': dp[{i}][{j}] = min(replace {d}, delete {u}, insert {l}) = {v}.",
		answer: 'The table is full: dp[{n}][{m}] = {v} operations turn "{a}" into "{b}". Walk back from the corner to list them.',
		keep: "'{ca}' is kept (dp[{i}][{j}] = dp[{pi}][{pj}]): move up-left, no operation.",
		replace: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 with '{ca}' ≠ '{cb}': replace '{ca}' by '{cb}', move up-left.",
		delete: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 from above: delete '{ca}', move up.",
		insert: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 from the left: insert '{cb}', move left.",
		done: 'Back at dp[0][0]. In order, the operations are: {ops}.',
	},
	vi: {
		base: 'Hàng 0: biến tiền tố rỗng thành b[0..j) cần j lần chèn. Cột 0: biến a[0..i) thành xâu rỗng cần i lần xóa.',
		match: "a[{ia}] = b[{jb}] = '{c}': giữ nguyên, không tốn phép nào. dp[{i}][{j}] = min(giữ {d}, xóa {u}, chèn {l}) = {v}.",
		diff: "a[{ia}] = '{ca}' ≠ b[{jb}] = '{cb}': dp[{i}][{j}] = min(thay {d}, xóa {u}, chèn {l}) = {v}.",
		answer: 'Bảng đã đầy: dp[{n}][{m}] = {v} phép biến "{a}" thành "{b}". Bạn đi ngược từ góc để liệt kê chúng.',
		keep: "'{ca}' được giữ (dp[{i}][{j}] = dp[{pi}][{pj}]): đi chéo lên trái, không tốn phép nào.",
		replace: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 và '{ca}' ≠ '{cb}': thay '{ca}' bằng '{cb}', đi chéo lên trái.",
		delete: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 từ ô trên: xóa '{ca}', đi lên.",
		insert: "dp[{i}][{j}] = dp[{pi}][{pj}] + 1 từ ô trái: chèn '{cb}', đi sang trái.",
		done: 'Đã về dp[0][0]. Theo thứ tự, các phép là: {ops}.',
	},
};

const LABELS = {
	en: { keep: 'keep', replace: 'repl', delete: 'del', insert: 'ins' },
	vi: { keep: 'giữ', replace: 'thay', delete: 'xóa', insert: 'chèn' },
};

export function opText(op: Op, lang: Lang): string {
	const t = {
		en: { replace: `replace ${op.ca} by ${op.cb}`, delete: `delete ${op.ca}`, insert: `insert ${op.cb}`, keep: `keep ${op.ca}` },
		vi: { replace: `thay ${op.ca} bằng ${op.cb}`, delete: `xóa ${op.ca}`, insert: `chèn ${op.cb}`, keep: `giữ ${op.ca}` },
	};
	return t[lang][op.kind];
}

/** Header labels: row i is the prefix a[0..i), shown by its last letter (∅ for the empty prefix). */
export const headers = (s: string) => ['∅', ...s];

/** Reads of cell (i, j) with labels and the chosen option (first minimum in the order diagonal, up, left). */
export function cellReads(a: string, b: string, dp: number[][], i: number, j: number, lang: Lang): DpRead[] {
	const L = LABELS[lang];
	const same = a[i - 1] === b[j - 1];
	const d = dp[i - 1][j - 1] + (same ? 0 : 1);
	const u = dp[i - 1][j] + 1;
	const l = dp[i][j - 1] + 1;
	const best = Math.min(d, u, l);
	const pick = d === best ? 0 : u === best ? 1 : 2;
	return [
		{ at: [i - 1, j - 1], label: same ? L.keep : L.replace, chosen: pick === 0 },
		{ at: [i - 1, j], label: L.delete, chosen: pick === 1 },
		{ at: [i, j - 1], label: L.insert, chosen: pick === 2 },
	];
}

export function* editSteps(a: string, b: string, lang: Lang = 'en'): Generator<Step<DpTableState>> {
	const n = a.length;
	const m = b.length;
	const dp = editTable(a, b);
	const cells: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : null)));
	const base = { rowHeaders: headers(a), colHeaders: headers(b), corner: 'a \\ b' };
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });
	yield { state: snap(), line: LINES.base, msg: 'base', vars: { n, m } };
	for (let i = 1; i <= n; i++)
		for (let j = 1; j <= m; j++) {
			cells[i][j] = dp[i][j];
			const same = a[i - 1] === b[j - 1];
			yield {
				state: snap({ active: [i, j], reads: cellReads(a, b, dp, i, j, lang) }),
				line: LINES.cell,
				msg: same ? 'match' : 'diff',
				vars: { i, j, 'dp[i][j]': dp[i][j] },
				args: {
					ia: i - 1,
					jb: j - 1,
					c: a[i - 1],
					ca: a[i - 1],
					cb: b[j - 1],
					d: dp[i - 1][j - 1] + (same ? 0 : 1),
					u: dp[i - 1][j] + 1,
					l: dp[i][j - 1] + 1,
					v: dp[i][j],
				},
			};
		}
	yield { state: snap({ path: [[n, m]] }), line: LINES.ret, msg: 'answer', vars: { 'dp[n][m]': dp[n][m] }, args: { n, m, v: dp[n][m], a, b } };

	const walk = editWalk(a, b, dp);
	const path: Cell[] = [[n, m]];
	const arrows: DpArrow[] = [];
	const done: string[] = [];
	const marks: Record<string, Mark> = {};
	for (let t = walk.length - 1; t >= 0; t--) {
		const op = walk[t];
		const to: Cell = op.kind === 'delete' ? [op.i - 1, op.j] : op.kind === 'insert' ? [op.i, op.j - 1] : [op.i - 1, op.j - 1];
		path.push(to);
		arrows.push({ from: [op.i, op.j], to, mark: op.kind === 'keep' ? 'done' : 'bad', label: op.kind === 'keep' ? undefined : LABELS[lang][op.kind] });
		if (op.kind !== 'keep') {
			done.unshift(opText(op, lang));
			marks[`${op.i},${op.j}`] = 'bad';
		}
		const ln = op.kind === 'keep' || op.kind === 'replace' ? (op.kind === 'keep' ? LINES.diag : LINES.replace) : op.kind === 'delete' ? LINES.del : LINES.ins;
		yield {
			state: snap({ path: [...path], arrows: [...arrows], marks: { ...marks } }),
			line: ln,
			msg: op.kind,
			vars: { i: to[0], j: to[1] },
			args: { i: op.i, j: op.j, pi: to[0], pj: to[1], ca: op.ca ?? '', cb: op.cb ?? '' },
		};
	}
	yield {
		state: snap({ path, arrows, marks }),
		line: LINES.rev,
		msg: 'done',
		vars: { 'dp[n][m]': dp[n][m] },
		args: { ops: done.join(', ') || '—' },
	};
}

/** Input check for the visualizer: two words of 1-7 capital letters. */
export function parseInput(raw: string): { a: string; b: string } | null {
	const parts = raw.trim().toUpperCase().split(/[\s,;]+/);
	if (parts.length !== 2) return null;
	if (!parts.every((p) => /^[A-Z]{1,7}$/.test(p))) return null;
	return { a: parts[0], b: parts[1] };
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'dp[i][j] being computed' },
				{ mark: 'visited', label: 'the three cells it reads' },
				{ mark: 'done', label: 'chosen option / path back' },
				{ mark: 'bad', label: 'a paid operation on the path' },
			]
		: [
				{ mark: 'active', label: 'ô dp[i][j] đang tính' },
				{ mark: 'visited', label: 'ba ô nó đọc' },
				{ mark: 'done', label: 'phương án được chọn / đường đi ngược' },
				{ mark: 'bad', label: 'một phép tốn chi phí trên đường đi' },
			];
}
