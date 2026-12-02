/**
 * Knapsack Family: the model behind every figure and the visualizer of the page. Generators mirror
 * templates/dp/knapsack-01.cpp line by line:
 *   - table2d: knapsack_table (the 0/1 table dp[i][j], one step per cell, then the reconstruction path);
 *   - row1d:   knapsack_01 (downward), knapsack_unbounded (upward) and the wrong "0/1 with an upward loop",
 *              drawn as two rows: the row before the current item and the row being updated.
 * Plus the plain numbers the text prints (brute force, limits, binary splitting, counting).
 */
import template from '../../../../../templates/dp/knapsack-01.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

/** Plain item lists (item k of the page, k = 1..n, is w[k - 1], v[k - 1]); every figure and message numbers items 1..n like the template. */
export interface Items {
	w: number[];
	v: number[];
	W: number;
}
export const EXAMPLE: Items = { w: [3, 4, 2], v: [4, 5, 3], W: 6 };
/** The counterexample of the loop direction: one item, weight 3, value 5, capacity 6. */
export const ONE: Items = { w: [3], v: [5], W: 6 };
/** CSES 1158 sample. */
export const SAMPLE = { h: [4, 8, 5, 3], s: [5, 12, 8, 1], x: 10, answer: 13 };

/* ------------------------------------------------------------------ plain model */

export function table01({ w, v, W }: Items): number[][] {
	const dp = [Array<number>(W + 1).fill(0)];
	for (let i = 1; i <= w.length; i++) {
		const row = [...dp[i - 1]];
		for (let j = w[i - 1]; j <= W; j++) row[j] = Math.max(dp[i - 1][j], dp[i - 1][j - w[i - 1]] + v[i - 1]);
		dp.push(row);
	}
	return dp;
}

/** 0/1 items taken (item numbers 1..n), walking back from dp[n][W] like `reconstruct`. */
export function reconstruct(dp: number[][], w: number[], W: number): { taken: number[]; path: Cell[] } {
	const taken: number[] = [];
	const path: Cell[] = [];
	let j = W;
	for (let i = w.length; i >= 1; i--) {
		path.push([i, j]);
		if (dp[i][j] !== dp[i - 1][j]) {
			taken.push(i);
			j -= w[i - 1];
		}
	}
	path.push([0, j]);
	return { taken: taken.reverse(), path };
}

export type Mode = 'down' | 'up' | 'wrong';

/** The 1D loop: 'down' = knapsack_01, 'up' = knapsack_unbounded, 'wrong' = 0/1 code with an upward loop. */
export function row1d({ w, v, W }: Items, mode: Mode): number[] {
	const dp = Array<number>(W + 1).fill(0);
	for (let i = 0; i < w.length; i++) {
		if (mode === 'down') for (let j = W; j >= w[i]; j--) dp[j] = Math.max(dp[j], dp[j - w[i]] + v[i]);
		else for (let j = w[i]; j <= W; j++) dp[j] = Math.max(dp[j], dp[j - w[i]] + v[i]);
	}
	return dp;
}

/** Best value over all subsets (0/1 brute force). */
export function brute01({ w, v, W }: Items): number {
	let best = 0;
	for (let mask = 0; mask < 1 << w.length; mask++) {
		let sw = 0;
		let sv = 0;
		for (let i = 0; i < w.length; i++) if ((mask >> i) & 1) (sw += w[i]), (sv += v[i]);
		if (sw <= W) best = Math.max(best, sv);
	}
	return best;
}

/** Best value over all counts of all items (unbounded brute force). */
export function bruteUnbounded({ w, v, W }: Items, k = 0): number {
	if (k === w.length) return 0;
	let best = 0;
	for (let c = 0; c * w[k] <= W; c++) best = Math.max(best, c * v[k] + bruteUnbounded({ w, v, W: W - c * w[k] }, k + 1));
	return best;
}

/** Binary splitting of a count c: 1, 2, 4, ... and the remainder. */
export function splitCount(c: number): number[] {
	const out: number[] = [];
	for (let k = 1; c > 0; k *= 2) {
		const take = Math.min(k, c);
		out.push(take);
		c -= take;
	}
	return out;
}

/** Every count 0..c is the sum of a subset of the bundles. */
export function subsetSums(parts: number[]): Set<number> {
	let s = new Set([0]);
	for (const p of parts) s = new Set([...s, ...[...s].map((x) => x + p)]);
	return s;
}

/** Ways to pay x with unlimited coins: 'sets' (coin loop outside) or 'sequences' (total loop outside). */
export function countWays(coins: number[], x: number, kind: 'sets' | 'sequences' | 'once'): number {
	const ways = Array<number>(x + 1).fill(0);
	ways[0] = 1;
	if (kind === 'sets') for (const c of coins) for (let s = c; s <= x; s++) ways[s] += ways[s - c];
	else if (kind === 'once') for (const c of coins) for (let s = x; s >= c; s--) ways[s] += ways[s - c];
	else for (let s = 1; s <= x; s++) for (const c of coins) if (c <= s) ways[s] += ways[s - c];
	return ways[x];
}

/** Grouped knapsack (at most one item per group), with the snapshot or wrongly in place. */
export function grouped(groups: { w: number; v: number }[][], W: number, snapshot: boolean): number {
	let dp = Array<number>(W + 1).fill(0);
	for (const g of groups) {
		const old = snapshot ? [...dp] : dp;
		const next = snapshot ? [...dp] : dp;
		for (const { w, v } of g) for (let j = W; j >= w; j--) next[j] = Math.max(next[j], old[j - w] + v);
		dp = next;
	}
	return dp[W];
}

/** Max value with total weight EXACTLY W ('exact', -inf start) vs at most W (0 start), 0/1 items. */
export function exactVsAtMost({ w, v, W }: Items): { atMost: number; exact: number } {
	const NEG = -Infinity;
	const a = Array<number>(W + 1).fill(0);
	const e = Array<number>(W + 1).fill(NEG);
	e[0] = 0;
	for (let i = 0; i < w.length; i++)
		for (let j = W; j >= w[i]; j--) {
			a[j] = Math.max(a[j], a[j - w[i]] + v[i]);
			e[j] = Math.max(e[j], e[j - w[i]] + v[i]);
		}
	return { atMost: a[W], exact: e[W] };
}

/** Value-indexed 0/1 knapsack: minw[s] = least weight reaching value exactly s; answer = max s with minw[s] <= W. */
export function byValue({ w, v, W }: Items): number {
	const V = v.reduce((a, b) => a + b, 0);
	const minw = Array<number>(V + 1).fill(Infinity);
	minw[0] = 0;
	for (let i = 0; i < w.length; i++) for (let s = V; s >= v[i]; s--) minw[s] = Math.min(minw[s], minw[s - v[i]] + w[i]);
	let best = 0;
	for (let s = 0; s <= V; s++) if (minw[s] <= W) best = s;
	return best;
}

/* ------------------------------------------------------------------ code panels */

export const TABLE_CODE = extractBlock(template, 'vector<vector<ll>> knapsack_table');
export const DOWN_CODE = extractBlock(template, 'vector<ll> knapsack_01');
export const UP_CODE = extractBlock(template, 'vector<ll> knapsack_unbounded');
/** knapsack_01 with the upward loop of knapsack_unbounded: the classic bug. */
export const WRONG_CODE = DOWN_CODE.split('\n')
	.map((l) => (l.includes('for (int j = W; j >= w[i]; --j)') ? l.replace(/for \(int j = W; j >= w\[i\]; --j\).*$/, 'for (int j = w[i]; j <= W; ++j)  // WRONG for 0/1: upward') : l))
	.join('\n');
export const CODE: Record<Mode, string> = { down: DOWN_CODE, up: UP_CODE, wrong: WRONG_CODE };

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? `{${k}}`));

/* ------------------------------------------------------------------ 2D table (dp-table engine) */

export const tableMessages: Messages = {
	en: {
		't.init': 'Row 0: no items yet, so every capacity j is worth 0.',
		't.skip': 'dp[{i}][{j}]: item {i} (weight {w}) does not fit in capacity {j}, so only "skip" is possible: dp[{i}][{j}] = dp[{pi}][{j}] = {val}.',
		't.cell': 'dp[{i}][{j}] = max(skip: dp[{pi}][{j}] = {skip}, take: dp[{pi}][{jw}] + {v} = {take}) = {val}: {best}.',
		't.answer': 'Answer dp[{n}][{W}] = {val}. Walking back up the green path: the value changes on rows {rows}, so the items taken are {items}.',
		bestSkip: 'skipping item {i} is better',
		bestTake: 'taking item {i} is better',
		bestTie: 'a tie, skip and take are equal',
	},
	vi: {
		't.init': 'Hàng 0: chưa có món nào, nên mọi sức chứa j đều có giá trị 0.',
		't.skip': 'dp[{i}][{j}]: món {i} (khối lượng {w}) không vừa sức chứa {j}, nên chỉ có thể "bỏ": dp[{i}][{j}] = dp[{pi}][{j}] = {val}.',
		't.cell': 'dp[{i}][{j}] = max(bỏ: dp[{pi}][{j}] = {skip}, lấy: dp[{pi}][{jw}] + {v} = {take}) = {val}: {best}.',
		't.answer': 'Đáp án dp[{n}][{W}] = {val}. Đi ngược theo đường xanh lá: giá trị đổi ở các hàng {rows}, nên các món được lấy là {items}.',
		bestSkip: 'bỏ món {i} tốt hơn',
		bestTake: 'lấy món {i} tốt hơn',
		bestTie: 'hòa, bỏ và lấy bằng nhau',
	},
};

/** One step per cell dp[i][j] (row by row), then the answer with the reconstruction path. */
export function* table2d(items: Items, lang: Lang = 'en'): Generator<Step<DpTableState>> {
	const { w, v, W } = items;
	const n = w.length;
	const m = tableMessages[lang];
	const line = lineFinder(TABLE_CODE);
	const dp = table01(items);
	const cells: (string | number | null)[][] = Array.from({ length: n + 1 }, () => Array<string | number | null>(W + 1).fill(null));
	const base = {
		rowHeaders: Array.from({ length: n + 1 }, (_, i) => (i === 0 ? '0' : `${i}: ${w[i - 1]}/${v[i - 1]}`)),
		colHeaders: Array.from({ length: W + 1 }, (_, j) => j),
		corner: 'i \\ j',
	};
	const snap = (extra: Partial<DpTableState>): DpTableState => ({ ...base, cells: copyTable(cells), ...extra });
	cells[0] = dp[0].map((x) => x);
	yield { state: snap({ focusRow: 0 }), line: line('dp(n + 1'), msg: 't.init', vars: { i: 0 } };
	for (let i = 1; i <= n; i++)
		for (let j = 0; j <= W; j++) {
			cells[i][j] = dp[i][j];
			const wi = w[i - 1];
			const vi = v[i - 1];
			const skip = dp[i - 1][j];
			if (wi > j) {
				yield {
					state: snap({ active: [i, j], reads: [{ at: [i - 1, j], label: lang === 'en' ? 'skip' : 'bỏ', chosen: true }] }),
					line: line('dp[i][j] = dp[i - 1][j];'),
					msg: 't.skip',
					vars: { i, j, 'dp[i][j]': dp[i][j] },
					args: { i, j, pi: i - 1, w: wi, val: dp[i][j] },
				};
				continue;
			}
			const take = dp[i - 1][j - wi] + vi;
			const reads: DpRead[] = [
				{ at: [i - 1, j], label: lang === 'en' ? 'skip' : 'bỏ', chosen: skip >= take },
				{ at: [i - 1, j - wi], label: `+${vi}`, chosen: take > skip },
			];
			const best = fill(skip > take ? m.bestSkip : take > skip ? m.bestTake : m.bestTie, { i });
			yield {
				state: snap({ active: [i, j], reads }),
				line: line('if (w[i] <= j)'),
				msg: 't.cell',
				vars: { i, j, 'dp[i][j]': dp[i][j] },
				args: { i, j, pi: i - 1, jw: j - wi, v: vi, skip, take, val: dp[i][j], best },
			};
		}
	const { taken, path } = reconstruct(dp, w, W);
	const rows = taken; // item numbers 1..n, as reconstruct returns them
	yield {
		state: snap({ path }),
		line: line('return dp;'),
		msg: 't.answer',
		vars: { 'dp[n][W]': dp[n][W] },
		args: { n, W, val: dp[n][W], rows: rows.join(', '), items: rows.map((r) => `${r} (${w[r - 1]}/${v[r - 1]})`).join(', ') },
	};
}

/* ------------------------------------------------------------------ 1D row (dp-table engine), three loop modes */

export const rowMessages: Messages = {
	en: {
		'r.init': 'dp[j] = 0 for every j: with no items every capacity is worth 0 (dp[j] means "total weight at most j").',
		'r.item': 'Item {i}: weight {w}, value {v}. The top row keeps dp before this item. The loop goes {dir}.',
		'r.cell': 'j = {j}: max(dp[{j}] = {keep}, dp[{jw}] + {v} = {take}) = {val}.{src}',
		'r.answer': 'Every item is done. dp[{W}] = {val}.{note}',
		down: 'downward, from j = {W} to {w}',
		up: 'upward, from j = {w} to {W}',
		old: ' dp[{jw}] is still the value before item {i} (equal to the top row).',
		freshWrong: ' But dp[{jw}] was already updated with item {i} in this pass: item {i} is taken a second time.',
		freshOk: ' dp[{jw}] was already updated with item {i} in this pass: one more copy of item {i}, which is allowed here.',
		noteWrong: ' The true 0/1 answer is {truth}: the upward loop reused an item.',
		noteDown: ' Each item was used at most once (0/1).',
		noteUp: ' Items could be reused (unbounded).',
	},
	vi: {
		'r.init': 'dp[j] = 0 với mọi j: chưa có món nào thì mọi sức chứa đều có giá trị 0 (dp[j] nghĩa là "tổng khối lượng không quá j").',
		'r.item': 'Món {i}: khối lượng {w}, giá trị {v}. Hàng trên giữ dp trước món này. Vòng lặp đi {dir}.',
		'r.cell': 'j = {j}: max(dp[{j}] = {keep}, dp[{jw}] + {v} = {take}) = {val}.{src}',
		'r.answer': 'Đã xét xong mọi món. dp[{W}] = {val}.{note}',
		down: 'xuống, từ j = {W} tới {w}',
		up: 'lên, từ j = {w} tới {W}',
		old: ' dp[{jw}] vẫn là giá trị trước món {i} (bằng hàng trên).',
		freshWrong: ' Nhưng dp[{jw}] đã được cập nhật với món {i} trong lượt này: món {i} bị lấy lần thứ hai.',
		freshOk: ' dp[{jw}] đã được cập nhật với món {i} trong lượt này: thêm một bản nữa của món {i}, điều được phép ở đây.',
		noteWrong: ' Đáp án 0/1 đúng là {truth}: vòng lặp đi lên đã dùng lại một món.',
		noteDown: ' Mỗi món được dùng nhiều nhất một lần (0/1).',
		noteUp: ' Các món được dùng lại (không giới hạn).',
	},
};

const LEG = {
	en: {
		active: 'cell being computed',
		visited: 'cell it reads (before this item)',
		candidate: 'already updated with this item',
		bad: 'read of an updated cell: item used twice',
		okFresh: 'read of an updated cell: another copy',
		done: 'better option / answer',
		muted: 'not touched by this item',
	},
	vi: {
		active: 'ô đang tính',
		visited: 'ô được đọc (trước món này)',
		candidate: 'đã cập nhật với món này',
		bad: 'đọc ô đã cập nhật: món bị dùng hai lần',
		okFresh: 'đọc ô đã cập nhật: thêm một bản',
		done: 'lựa chọn tốt hơn / đáp án',
		muted: 'món này không chạm tới',
	},
} as const;

/** Legend of the 1D player and figures for a mode. */
export function rowLegend(lang: Lang, mode: Mode): { mark: Mark; label: string }[] {
	const t = LEG[lang];
	const out: { mark: Mark; label: string }[] = [
		{ mark: 'active', label: t.active },
		{ mark: 'visited', label: t.visited },
		{ mark: 'candidate', label: mode === 'up' ? `${t.candidate}; ${t.okFresh}` : t.candidate },
	];
	if (mode === 'wrong') out.push({ mark: 'bad', label: t.bad });
	out.push({ mark: 'done', label: t.done }, { mark: 'muted', label: t.muted });
	return out;
}

/**
 * Two rows: row 0 = dp before the current item, row 1 = dp being updated. One step per update (plus one per
 * item, init and answer). A read of a cell already changed by the current item is 'bad' in mode 'wrong' and
 * 'candidate' in mode 'up'; in mode 'down' it never happens.
 */
export function* row1dSteps(items: Items, mode: Mode, lang: Lang = 'en'): Generator<Step<DpTableState>> {
	const { w, v, W } = items;
	const m = rowMessages[lang];
	const line = lineFinder(CODE[mode]);
	const dp = Array<number>(W + 1).fill(0);
	let before = [...dp];
	const base = {
		rowHeaders: lang === 'en' ? ['before', 'dp'] : ['trước', 'dp'],
		colHeaders: Array.from({ length: W + 1 }, (_, j) => j),
		corner: 'j',
	};
	const snap = (extra: Partial<DpTableState>): DpTableState => ({ ...base, cells: [[...before], [...dp]], ...extra });
	yield { state: snap({}), line: line('vector<ll> dp(W + 1, 0);'), msg: 'r.init', vars: {} };
	const loopLine = mode === 'down' ? 'for (int j = W; j >= w[i]; --j)' : 'for (int j = w[i]; j <= W; ++j)';
	for (let i = 0; i < w.length; i++) {
		before = [...dp];
		const changed = new Set<number>();
		const muted: Cell[] = [];
		for (let j = 0; j < Math.min(w[i], W + 1); j++) muted.push([1, j]);
		const dir = fill(mode === 'down' ? m.down : m.up, { W, w: w[i] });
		yield { state: snap({ focusRow: 0, muted }), line: line(loopLine), msg: 'r.item', vars: { i: i + 1 }, args: { i: i + 1, w: w[i], v: v[i], dir } };
		const js: number[] = [];
		if (mode === 'down') for (let j = W; j >= w[i]; j--) js.push(j);
		else for (let j = w[i]; j <= W; j++) js.push(j);
		for (const j of js) {
			const jw = j - w[i];
			const keep = dp[j];
			const take = dp[jw] + v[i];
			const fresh = changed.has(jw);
			dp[j] = Math.max(keep, take);
			if (dp[j] !== keep) changed.add(j);
			const marks: Record<string, Mark | undefined> = {};
			for (const c of changed) if (c !== jw && c !== j) marks[`1,${c}`] = 'candidate';
			const readMark: Mark | undefined = fresh ? (mode === 'wrong' ? 'bad' : 'candidate') : undefined;
			const src = fill(fresh ? (mode === 'wrong' ? m.freshWrong : m.freshOk) : m.old, { jw, i: i + 1 });
			yield {
				state: snap({ active: [1, j], reads: [{ at: [1, jw], label: `+${v[i]}`, chosen: take > keep && readMark !== 'bad', mark: readMark }], muted, marks }),
				line: line('dp[j] = max(dp[j], dp[j - w[i]] + v[i]);'),
				msg: 'r.cell',
				vars: { i: i + 1, j, 'dp[j]': dp[j] },
				args: { j, jw, v: v[i], keep, take, val: dp[j], src },
			};
		}
	}
	before = [...dp];
	const note = mode === 'wrong' ? fill(m.noteWrong, { truth: brute01(items) }) : mode === 'down' ? m.noteDown : m.noteUp;
	yield { state: snap({ path: [[1, W]] }), line: line('return dp;'), msg: 'r.answer', vars: { 'dp[W]': dp[W] }, args: { W, val: dp[W], note } };
}

/** "3:4 4:5 2:3" + W -> items (1-4 items, weights 1..9, values 1..20, W 0..maxW), or null. */
export function parseItems(raw: string, rawW: string, maxW = 12): Items | null {
	const parts = raw.trim().split(/[\s,;]+/).filter(Boolean);
	if (parts.length < 1 || parts.length > 4) return null;
	const w: number[] = [];
	const v: number[] = [];
	for (const p of parts) {
		const m = /^(\d+)[:/](\d+)$/.exec(p);
		if (!m) return null;
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a < 1 || a > 9 || b < 1 || b > 20) return null;
		w.push(a);
		v.push(b);
	}
	if (!/^\d+$/.test(rawW.trim())) return null;
	const W = Number(rawW);
	if (W < 0 || W > maxW) return null;
	return { w, v, W };
}

/* ------------------------------------------------------------------ the overview figure */

const OV = {
	en: { rows: ['i − 1', 'i'], skip: 'skip', zo: '0/1: +v', unb: 'unbounded: +v', prev: 'layer before item i', fresh: 'layer with item i' },
	vi: { rows: ['i − 1', 'i'], skip: 'bỏ', zo: '0/1: +v', unb: 'không giới hạn: +v', prev: 'tầng trước món i', fresh: 'tầng đã có món i' },
} as const;

/** Where the "take" option reads from: the row before (0/1) or the same row (unbounded). */
export function overview(lang: Lang) {
	const t = OV[lang];
	const state: DpTableState = {
		cells: [
			['dp[i−1][j−w]', 'dp[i−1][j]'],
			['dp[i][j−w]', '?'],
		],
		rowHeaders: [...t.rows],
		colHeaders: ['j − w', 'j'],
		corner: 'i \\ j',
		active: [1, 1],
		arrows: [
			{ from: [0, 1], to: [1, 1], label: t.skip, mark: 'visited' },
			{ from: [0, 0], to: [1, 1], label: t.zo, mark: 'visited' },
			{ from: [1, 0], to: [1, 1], label: t.unb, mark: 'candidate' },
		],
		marks: { '0,0': 'visited', '0,1': 'visited', '1,0': 'candidate' },
	};
	return {
		state,
		legend: [
			{ mark: 'active' as Mark, label: lang === 'en' ? 'dp[i][j], being computed' : 'dp[i][j], đang tính' },
			{ mark: 'visited' as Mark, label: t.prev },
			{ mark: 'candidate' as Mark, label: t.fresh },
		],
	};
}
