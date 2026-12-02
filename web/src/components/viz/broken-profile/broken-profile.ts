import type { Messages, Step } from '../kit/types';

/** Default board: 3 rows × 4 columns (the article's widget uses a frontier of height 3); it has 11 tilings. */
export const EXAMPLE_ROWS = 3;
export const EXAMPLE_COLS = 4;
/** Input limits: the smaller side becomes the mask (≤ 4 bits), the larger side the sweep (≤ 6). */
export const MAX_SMALL = 4;
export const MAX_LARGE = 6;

export interface Placement {
	kind: 'h' | 'v';
	row: number;
}

export interface ProfileState {
	/** Mask height = min(rows, cols). */
	h: number;
	/** Sweep length = max(rows, cols). */
	w: number;
	/** Column being filled (w once the sweep is over). */
	col: number;
	/** Scan pointer inside the column (h = column fully resolved, -1 = not scanning). */
	row: number;
	/** Mask being expanded (occupancy entering the column), or null between expansions. */
	curMask: number | null;
	/** next_mask built so far on the current DFS path. */
	nextMask: number;
	/** Dominoes placed in the current column on the current DFS path. */
	placed: Placement[];
	/** Rows skipped in this step because they were already filled. */
	skipped: number[];
	/** dp[c][mask] = ways to fill columns 0..c-1 completely so that `mask` sticks into column c. null = not known yet. */
	dp: (number | null)[][];
	/** dp[col][mask] being read. */
	reading: number | null;
	/** dp[col + 1][mask] that was just increased. */
	added: number | null;
	result: number | null;
}

export const bit = (mask: number, r: number) => (mask >> r) & 1;
/** Mask in binary as the code sees it: bit 0 (row 0) is the rightmost digit. */
export const maskBin = (mask: number, h: number) => mask.toString(2).padStart(h, '0');

/** Reference count by plain backtracking over the board, for tests. */
export function bruteTilings(rows: number, cols: number): number {
	const used = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
	function go(k: number): number {
		if (k === rows * cols) return 1;
		const r = Math.floor(k / cols);
		const c = k % cols;
		if (used[r][c]) return go(k + 1);
		let total = 0;
		if (c + 1 < cols && !used[r][c + 1]) {
			used[r][c] = used[r][c + 1] = true;
			total += go(k + 1);
			used[r][c] = used[r][c + 1] = false;
		}
		if (r + 1 < rows) {
			used[r][c] = used[r + 1][c] = true;
			total += go(k + 1);
			used[r][c] = used[r + 1][c] = false;
		}
		return total;
	}
	return go(0);
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Code panel: generate_next_masks + count_domino_tilings from the template (main() and the header are left out). */
export function extractCode(template: string): string {
	const start = template.indexOf('void generate_next_masks');
	const fn = template.indexOf('int count_domino_tilings', start);
	const end = template.indexOf('\n}', fn);
	if (start < 0 || fn < 0 || end < 0) return template;
	return template.slice(start, end + 2);
}

export function* brokenProfile(rows: number, cols: number, code: string): Generator<Step<ProfileState>> {
	const h = Math.min(rows, cols);
	const w = Math.max(rows, cols);
	const L = {
		odd: lineOf(code, '(rows * cols) & 1'),
		init: lineOf(code, 'dp[0] = 1;'),
		gen: lineOf(code, 'generate_next_masks(0, height, mask, 0, dp[mask], next_dp);'),
		add: lineOf(code, 'next_dp[next_mask] += ways;'),
		skip: lineOf(code, 'if (cur_mask & (1 << row))'),
		horiz: lineOf(code, 'next_mask | (1 << row)'),
		vert: lineOf(code, 'generate_next_masks(row + 2'),
		swap: lineOf(code, 'dp.swap(next_dp)'),
		ret: lineOf(code, 'return dp[0];'),
	};
	const size = 1 << h;
	const dp: (number | null)[][] = Array.from({ length: w + 1 }, () => Array<number | null>(size).fill(null));

	let col = 0;
	let curMask: number | null = null;
	let reading: number | null = null;
	const placed: Placement[] = [];

	const snap = (extra: Partial<ProfileState> = {}): ProfileState => ({
		h,
		w,
		col,
		row: -1,
		curMask,
		nextMask: 0,
		placed: placed.map((p) => ({ ...p })),
		skipped: [],
		dp: dp.map((r) => [...r]),
		reading,
		added: null,
		result: null,
		...extra,
	});
	const rowsList = (mask: number) =>
		Array.from({ length: h }, (_, r) => r)
			.filter((r) => bit(mask, r))
			.join(', ');

	if ((rows * cols) & 1) {
		yield { state: snap(), line: L.odd, msg: 'odd', vars: { rows, cols }, args: { cells: rows * cols } };
		yield { state: snap({ result: 0 }), line: L.odd, msg: 'oddDone', vars: { answer: 0 } };
		return;
	}

	dp[0].fill(0);
	dp[0][0] = 1;
	yield {
		state: snap(),
		line: L.init,
		msg: rows > cols ? 'startRotated' : 'start',
		vars: { height: h, width: w },
		args: { rows, cols, states: size },
	};

	function* dfs(row: number, cur: number, next: number, ways: number): Generator<Step<ProfileState>> {
		if (row === h) {
			const target = dp[col + 1] as number[];
			target[next] += ways;
			yield {
				state: snap({ row, nextMask: next, added: next }),
				line: L.add,
				msg: 'add',
				vars: { col, cur_mask: maskBin(cur, h), next_mask: maskBin(next, h), ways },
				args: { total: target[next], nextDec: next, next: maskBin(next, h), c1: col + 1 },
			};
			return;
		}
		if (bit(cur, row)) {
			let r = row;
			const skipped: number[] = [];
			while (r < h && bit(cur, r)) skipped.push(r++);
			yield {
				state: snap({ row, nextMask: next, skipped }),
				line: L.skip,
				msg: skipped.length > 1 ? 'skipMany' : 'skip',
				vars: { row, cur_mask: maskBin(cur, h), next_mask: maskBin(next, h) },
				args: { rowsText: skipped.join(', ') },
			};
			yield* dfs(r, cur, next, ways);
			return;
		}
		const verticalOk = row + 1 < h && !bit(cur, row + 1);
		placed.push({ kind: 'h', row });
		yield {
			state: snap({ row, nextMask: next | (1 << row) }),
			line: L.horiz,
			msg: 'horiz',
			vars: { row, cur_mask: maskBin(cur, h), next_mask: maskBin(next | (1 << row), h) },
			args: { c1: col + 1 },
		};
		yield* dfs(row + 1, cur, next | (1 << row), ways);
		placed.pop();
		if (verticalOk) {
			placed.push({ kind: 'v', row });
			yield {
				state: snap({ row, nextMask: next }),
				line: L.vert,
				msg: 'vert',
				vars: { row, cur_mask: maskBin(cur, h), next_mask: maskBin(next, h) },
				args: { r1: row + 1 },
			};
			yield* dfs(row + 2, cur, next, ways);
			placed.pop();
		}
	}

	for (col = 0; col < w; col++) {
		dp[col + 1].fill(0);
		for (let mask = 0; mask < size; mask++) {
			const ways = dp[col][mask] as number;
			if (ways === 0) continue;
			curMask = mask;
			reading = mask;
			const filled = rowsList(mask);
			yield {
				state: snap({ row: 0 }),
				line: L.gen,
				msg: filled ? 'expand' : 'expandEmpty',
				vars: { col, mask: maskBin(mask, h), [`dp[${mask}]`]: ways },
				args: { filled, ways, dec: mask },
			};
			yield* dfs(0, mask, 0, ways);
		}
		curMask = null;
		reading = null;
		const reached = (dp[col + 1] as number[]).filter((v) => v > 0).length;
		yield {
			state: snap({ col: col + 1 }),
			line: L.swap,
			msg: col + 1 < w ? 'swap' : 'swapLast',
			vars: { col: col + 1 },
			args: { reached, c1: col + 1, w },
		};
	}

	const result = dp[w][0] as number;
	yield {
		state: snap({ col: w, result }),
		line: L.ret,
		msg: 'done',
		vars: { 'dp[0]': result },
		args: { rows, cols, result },
	};
}

export const messages: Messages = {
	en: {
		odd: 'The board has {cells} cells, an odd number, and every domino covers 2 cells.',
		oddDone: 'So there is no tiling at all: the answer is 0.',
		start:
			'Board {rows} × {cols}. The mask has one bit per row (height = {height}), so there are {states} possible masks. Start: before column 0 nothing sticks in, dp[0] = 1.',
		startRotated:
			'Board {rows} × {cols}: we rotate it so the smaller side ({height}) is the mask. Start: before column 0 nothing sticks in, dp[0] = 1.',
		expand:
			'Column {col}, cur_mask = {mask}₂: row(s) {filled} are already covered by dominoes from the left. dp[{dec}] = {ways} ways lead here; now fill the rest of the column.',
		expandEmpty:
			'Column {col}, cur_mask = {mask}₂: nothing sticks in from the left. dp[{dec}] = {ways} way(s) lead here; fill the column from the top.',
		skip: 'Row {row} is already covered (its bit in cur_mask is 1), so move on.',
		skipMany: 'Rows {rowsText} are already covered (their bits in cur_mask are 1), so move on.',
		horiz:
			'Row {row} is empty: lay a horizontal domino. It sticks into column {c1}, so set bit {row} of next_mask (1 << {row}).',
		vert: 'Go back to row {row} and try the other choice: a vertical domino on rows {row} and {r1}. It stays inside this column, so next_mask does not change.',
		add: 'The column is full. This way of filling it leaves next_mask = {next}₂ = {nextDec}: next_dp[{nextDec}] += {ways} → {total}.',
		swap: 'Every mask of this column is done. dp now counts the ways to reach column {c1}; {reached} masks are reachable.',
		swapLast: 'All {w} columns are done. Only dp[0] matters: nothing may stick out past the right edge.',
		done: 'There are {result} domino tilings of a {rows} × {cols} board.',
	},
	vi: {
		odd: 'Bảng có {cells} ô, là số lẻ, mà mỗi quân domino phủ đúng 2 ô.',
		oddDone: 'Vì vậy không có cách lát nào: đáp án là 0.',
		start:
			'Bảng {rows} × {cols}. Mặt nạ (mask) có một bit cho mỗi hàng (height = {height}), nên có {states} mask. Bắt đầu: trước cột 0 không có gì lấn sang, dp[0] = 1.',
		startRotated:
			'Bảng {rows} × {cols}: xoay bảng để cạnh nhỏ hơn ({height}) làm mask. Bắt đầu: trước cột 0 không có gì lấn sang, dp[0] = 1.',
		expand:
			'Cột {col}, cur_mask = {mask}₂: hàng {filled} đã bị domino từ cột bên trái phủ. dp[{dec}] = {ways} cách dẫn tới đây; giờ lấp phần còn lại của cột.',
		expandEmpty:
			'Cột {col}, cur_mask = {mask}₂: không có gì lấn sang từ bên trái. dp[{dec}] = {ways} cách dẫn tới đây; lấp cột từ trên xuống.',
		skip: 'Hàng {row} đã được phủ (bit của nó trong cur_mask là 1), đi tiếp.',
		skipMany: 'Các hàng {rowsText} đã được phủ (bit trong cur_mask là 1), đi tiếp.',
		horiz: 'Hàng {row} còn trống: đặt domino nằm ngang. Nó lấn sang cột {c1}, nên bật bit {row} của next_mask (1 << {row}).',
		vert: 'Quay lui về hàng {row} và thử lựa chọn còn lại: domino đứng phủ hàng {row} và {r1}. Nó nằm gọn trong cột này nên next_mask không đổi.',
		add: 'Cột đã kín. Cách lấp này để lại next_mask = {next}₂ = {nextDec}: next_dp[{nextDec}] += {ways} → {total}.',
		swap: 'Đã xử lý mọi mask của cột này. Giờ dp đếm số cách đi tới cột {c1}; có {reached} mask đạt được.',
		swapLast: 'Đã đi hết {w} cột. Chỉ dp[0] có ý nghĩa: không được có domino nào thò ra ngoài mép phải.',
		done: 'Có {result} cách lát domino cho bảng {rows} × {cols}.',
	},
};
