/**
 * Broken profile DP, cell by cell (templates/dp/broken-profile-domino-tiling.cpp, count_domino_tilings).
 * Rows 0..n-1, columns 0..m-1 (after the transposition that makes n <= m). Cells are processed column by
 * column, top to bottom. Before cell (i, j): bit r < i of the profile is cell (r, j+1), bit r >= i is cell (r, j);
 * 1 = already covered. One step per (cell, profile with ways > 0), one step per finished cell.
 */
import type { Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';

/** Default board: the worked example, 3 rows × 4 columns, 11 tilings. */
export const EXAMPLE_ROWS = 3;
export const EXAMPLE_COLS = 4;
/** Input limits of the visualizer: the shorter side (the profile) ≤ 3, the longer ≤ 6 (at most 71 steps). */
export const MAX_SMALL = 3;
export const MAX_LARGE = 6;
export const MOD = 1_000_000_007;

export type Move = 'F' | 'H' | 'V';

export interface Target {
	kind: Move;
	to: number;
	/** Drawn in red: a transition the template does NOT take (counterexample figure). */
	bad?: boolean;
}

export interface ProfileState {
	/** Profile height (shorter side) and sweep length after the transposition. */
	n: number;
	m: number;
	/** Current cell; for a 'swap' step the cell just finished; i = -1 before the first cell. */
	i: number;
	j: number;
	phase: 'start' | 'cell' | 'swap' | 'done';
	/** Profile being expanded (null outside 'cell' steps). */
	mask: number | null;
	targets: Target[];
	/** Why no vertical domino: the cell below is covered, or there is no row below. */
	vBlocked: 'covered' | 'edge' | null;
	/** dp before the current cell (for 'swap' / 'done': the new dp). */
	dp: number[];
	/** nxt being built during a cell (null otherwise). */
	nxt: number[] | null;
	result: number | null;
}

export const bit = (mask: number, r: number) => (mask >> r) & 1;
/** Mask in binary as the code sees it: bit 0 (row 0) is the rightmost digit. */
export const maskBin = (mask: number, n: number) => mask.toString(2).padStart(n, '0');

/** The profile cells before cell (i, j): row r maps to column j+1 when r < i, else column j. */
export function profileCells(n: number, i: number, j: number): [number, number][] {
	return Array.from({ length: n }, (_, r) => [r, r < i ? j + 1 : j] as [number, number]);
}

/** Code panel: count_domino_tilings from the template. */
export function extractCode(template: string): string {
	return extractBlock(template, 'int count_domino_tilings');
}

/** The template's DP in plain TypeScript (exact numbers for n·m small, modulo MOD otherwise). */
export function countTilings(
	rows: number,
	cols: number,
	opts: { checkBelow?: boolean; sumAll?: boolean; wrongBit?: boolean } = {},
): number {
	const { checkBelow = true, sumAll = false, wrongBit = false } = opts;
	const n = Math.min(rows, cols);
	const m = Math.max(rows, cols);
	let dp = Array<number>(1 << n).fill(0);
	dp[0] = 1;
	for (let j = 0; j < m; j++)
		for (let i = 0; i < n; i++) {
			const nxt = Array<number>(1 << n).fill(0);
			for (let mask = 0; mask < 1 << n; mask++) {
				const w = dp[mask];
				if (!w) continue;
				if (bit(mask, i)) nxt[mask ^ (1 << i)] = (nxt[mask ^ (1 << i)] + w) % MOD;
				else {
					nxt[mask | (1 << i)] = (nxt[mask | (1 << i)] + w) % MOD;
					const v = wrongBit ? mask | (1 << i) : mask | (1 << (i + 1));
					if (i + 1 < n && (!checkBelow || !bit(mask, i + 1))) nxt[v] = (nxt[v] + w) % MOD;
				}
			}
			dp = nxt;
		}
	return sumAll ? dp.reduce((a, b) => (a + b) % MOD, 0) : dp[0];
}

/**
 * Going Deeper variants on the same profile (exact counts, small boards): `blocked` cells ("r,c") act as covered
 * cells that no domino may enter; `mono` also allows 1 × 1 tiles (the cell is covered alone, the bit stays 0).
 */
export function countGeneral(n: number, m: number, opts: { blocked?: Set<string>; mono?: boolean } = {}): number {
	const { blocked = new Set<string>(), mono = false } = opts;
	let dp = Array<number>(1 << n).fill(0);
	dp[0] = 1;
	for (let j = 0; j < m; j++)
		for (let i = 0; i < n; i++) {
			const nxt = Array<number>(1 << n).fill(0);
			for (let mask = 0; mask < 1 << n; mask++) {
				const w = dp[mask];
				if (!w) continue;
				if (blocked.has(`${i},${j}`)) {
					if (!bit(mask, i)) nxt[mask] += w; // a domino entering a blocked cell dies here
					continue;
				}
				if (bit(mask, i)) nxt[mask ^ (1 << i)] += w;
				else {
					nxt[mask | (1 << i)] += w;
					if (i + 1 < n && !bit(mask, i + 1)) nxt[mask | (1 << (i + 1))] += w;
					if (mono) nxt[mask] += w;
				}
			}
			dp = nxt;
		}
	return dp[0];
}

/** Reference count by plain backtracking over the board (no profile), for tests. */
export function bruteTilings(rows: number, cols: number): number {
	const used = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
	function go(k: number): number {
		while (k < rows * cols && used[Math.floor(k / cols)][k % cols]) k++;
		if (k === rows * cols) return 1;
		const r = Math.floor(k / cols);
		const c = k % cols;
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

/** Transitions the template takes from `mask` at cell (i, j) of a board with n rows. */
export function transitions(n: number, i: number, mask: number): { targets: Target[]; vBlocked: 'covered' | 'edge' | null } {
	if (bit(mask, i)) return { targets: [{ kind: 'F', to: mask ^ (1 << i) }], vBlocked: null };
	const targets: Target[] = [{ kind: 'H', to: mask | (1 << i) }];
	let vBlocked: 'covered' | 'edge' | null = null;
	if (i + 1 >= n) vBlocked = 'edge';
	else if (bit(mask, i + 1)) vBlocked = 'covered';
	else targets.push({ kind: 'V', to: mask | (1 << (i + 1)) });
	return { targets, vBlocked };
}

export function* brokenProfile(rows: number, cols: number, code: string): Generator<Step<ProfileState>> {
	const line = lineFinder(code);
	const L = {
		swapNM: line('if (n > m) swap(n, m);'),
		init: line('dp[0] = 1;'),
		F: line('int to = mask ^ (1 << i);'),
		H: line('int to = mask | (1 << i);'),
		V: line('to = mask | (1 << (i + 1));'),
		vIf: line('if (i + 1 < n && !(mask >> (i + 1) & 1))'),
		swap: line('swap(dp, nxt);'),
		ret: line('return dp[0];'),
	};
	const n = Math.min(rows, cols);
	const m = Math.max(rows, cols);
	const size = 1 << n;
	let dp = Array<number>(size).fill(0);
	dp[0] = 1;
	const base: Pick<ProfileState, 'n' | 'm' | 'mask' | 'targets' | 'vBlocked' | 'nxt' | 'result'> = {
		n,
		m,
		mask: null,
		targets: [],
		vBlocked: null,
		nxt: null,
		result: null,
	};
	yield {
		state: { ...base, i: -1, j: 0, phase: 'start', targets: [], dp: [...dp] },
		line: rows > cols ? L.swapNM : L.init,
		msg: rows > cols ? 'startRotated' : 'start',
		vars: { n, m },
		args: { rows, cols, n, m, states: size },
	};
	for (let j = 0; j < m; j++)
		for (let i = 0; i < n; i++) {
			const nxt = Array<number>(size).fill(0);
			for (let mask = 0; mask < size; mask++) {
				const ways = dp[mask];
				if (ways === 0) continue;
				const { targets, vBlocked } = transitions(n, i, mask);
				for (const t of targets) nxt[t.to] = (nxt[t.to] + ways) % MOD;
				const kind = targets[0].kind === 'F' ? 'filled' : vBlocked === null ? 'both' : vBlocked === 'edge' ? 'hEdge' : 'hCovered';
				const [h, v] = [targets[0].to, targets[1]?.to ?? 0];
				yield {
					state: { ...base, i, j, phase: 'cell', mask, targets, vBlocked, dp: [...dp], nxt: [...nxt] },
					line: kind === 'filled' ? L.F : kind === 'both' ? L.V : kind === 'hCovered' ? L.vIf : L.H,
					msg: kind,
					vars: { i, j, mask: maskBin(mask, n), ways },
					args: {
						i,
						j,
						i1: i + 1,
						j1: j + 1,
						mask: maskBin(mask, n),
						ways,
						to: maskBin(h, n),
						toDec: h,
						total: nxt[h],
						vto: maskBin(v, n),
						vDec: v,
						vtotal: nxt[v],
					},
				};
			}
			dp = nxt;
			const last = i === n - 1 && j === m - 1;
			const reached = dp.filter((v) => v > 0).length;
			yield {
				state: { ...base, i, j, phase: 'swap', dp: [...dp] },
				line: L.swap,
				msg: last ? 'swapLast' : i === n - 1 ? 'swapColumn' : 'swap',
				vars: { i, j },
				args: { i, j, j1: j + 1, reached, list: profileList(dp, n) },
			};
		}
	const stuck = dp.reduce((a, v, k) => (k > 0 ? a + v : a), 0);
	yield {
		state: { ...base, i: n - 1, j: m - 1, phase: 'done', dp: [...dp], result: dp[0] },
		line: L.ret,
		msg: stuck > 0 ? 'doneStuck' : 'done',
		vars: { 'dp[0]': dp[0] },
		args: { rows, cols, result: dp[0], stuck },
	};
}

/** "001: 1, 100: 1, 111: 1" — the profiles with ways > 0. */
export function profileList(dp: number[], n: number): string {
	return dp
		.map((v, k) => [k, v] as const)
		.filter(([, v]) => v > 0)
		.map(([k, v]) => `${maskBin(k, n)}: ${v}`)
		.join(', ');
}

export const messages: Messages = {
	en: {
		start: 'Board {rows} × {cols}: the profile has n = {n} bits, so {states} profiles. Before cell (0, 0) nothing is covered: dp[000…] = 1.',
		startRotated:
			'Board {rows} × {cols}: swap the sides so the profile runs over the shorter one (n = {n}, m = {m}); the count does not change. Then dp[000…] = 1.',
		filled:
			'Cell ({i}, {j}), profile {mask} ({ways} way(s)): bit {i} is 1, the cell is already covered. Clear the bit (cell ({i}, {j1}) is still free): nxt[{to}] += {ways} → {total}.',
		both: 'Cell ({i}, {j}), profile {mask} ({ways} way(s)): the cell is free. Horizontal domino → set bit {i}: nxt[{to}] → {total}. Vertical domino (cell ({i1}, {j}) is free) → set bit {i1}: nxt[{vto}] → {vtotal}.',
		hCovered:
			'Cell ({i}, {j}), profile {mask} ({ways} way(s)): the cell is free, but bit {i1} is 1 (cell ({i1}, {j}) is covered), so no vertical domino. Horizontal only: nxt[{to}] → {total}.',
		hEdge: 'Cell ({i}, {j}), profile {mask} ({ways} way(s)): the cell is free and it is the last row, so no vertical domino. Horizontal only: nxt[{to}] → {total}.',
		swap: 'Cell ({i}, {j}) is done; nxt becomes dp. Profiles now: {list}.',
		swapColumn: 'Column {j} is done: the profile now describes column {j1} exactly. Profiles: {list}.',
		swapLast: 'The last cell is done. The profile now describes column {j1}, outside the board. Profiles: {list}.',
		done: 'Only dp[0] counts: nothing may stick out of the board. {rows} × {cols} has {result} tilings.',
		doneStuck: 'Only dp[0] counts: the other profiles ({stuck} way(s)) stick out of the right edge. {rows} × {cols} has {result} tilings.',
	},
	vi: {
		start: 'Bảng {rows} × {cols}: biên (profile) có n = {n} bit, nên có {states} trạng thái biên. Trước ô (0, 0) chưa có ô nào bị phủ: dp[000…] = 1.',
		startRotated:
			'Bảng {rows} × {cols}: đổi hai cạnh để biên chạy theo cạnh ngắn hơn (n = {n}, m = {m}); số cách lát không đổi. Rồi dp[000…] = 1.',
		filled:
			'Ô ({i}, {j}), biên {mask} ({ways} cách): bit {i} bằng 1, ô đã bị phủ. Xóa bit (ô ({i}, {j1}) vẫn trống): nxt[{to}] += {ways} → {total}.',
		both: 'Ô ({i}, {j}), biên {mask} ({ways} cách): ô còn trống. Domino nằm ngang → bật bit {i}: nxt[{to}] → {total}. Domino đứng (ô ({i1}, {j}) trống) → bật bit {i1}: nxt[{vto}] → {vtotal}.',
		hCovered:
			'Ô ({i}, {j}), biên {mask} ({ways} cách): ô còn trống nhưng bit {i1} bằng 1 (ô ({i1}, {j}) đã bị phủ), nên không đặt domino đứng. Chỉ nằm ngang: nxt[{to}] → {total}.',
		hEdge: 'Ô ({i}, {j}), biên {mask} ({ways} cách): ô còn trống và là hàng cuối, nên không đặt domino đứng. Chỉ nằm ngang: nxt[{to}] → {total}.',
		swap: 'Xong ô ({i}, {j}); nxt trở thành dp. Các biên hiện có: {list}.',
		swapColumn: 'Xong cột {j}: biên giờ mô tả đúng cột {j1}. Các biên: {list}.',
		swapLast: 'Xong ô cuối cùng. Biên giờ mô tả cột {j1}, nằm ngoài bảng. Các biên: {list}.',
		done: 'Chỉ dp[0] được tính: không domino nào được thò ra ngoài bảng. Bảng {rows} × {cols} có {result} cách lát.',
		doneStuck: 'Chỉ dp[0] được tính: các biên còn lại ({stuck} cách) thò ra ngoài mép phải. Bảng {rows} × {cols} có {result} cách lát.',
	},
};
