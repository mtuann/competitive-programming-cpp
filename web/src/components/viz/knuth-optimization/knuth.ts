/**
 * Knuth optimization: the model behind every figure, number and the visualizer of the page. The generator mirrors
 * knuth_interval_dp of templates/dp/knuth-optimization.cpp line by line (dp-table engine): for each interval one
 * "window" step (opt[l][r-1] and opt[l+1][r]), one step per split inside the window, one step per finished cell,
 * then the optimal cut tree. Convention (as the template): a[1..n], S[0] = 0, closed intervals [l, r]; table cell
 * [l - 1][r - 1] shows dp[l][r] and, in brackets, opt[l][r].
 */
import template from '../../../../../templates/dp/knuth-optimization.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

/** CSES 2088 sample = the worked example. */
export const EXAMPLE = [2, 7, 3, 2, 5];
export const EXAMPLE_ANSWER = 43;

export const CODE = extractBlock(template, 'template <class Cost>');
const line = lineFinder(CODE);
export const LINES = {
	init: line('opt[i][i] = i;'),
	window: line('int lo = opt[l][r - 1]'),
	cand: line('long long cand ='),
	better: line('opt[l][r] = k;'),
	ret: line('return {dp, opt};'),
};

export type CostFn = (l: number, r: number) => number;
export interface IntervalDp {
	dp: number[][]; // 1-based, (n + 1) x (n + 1)
	opt: number[][];
	work: number; // split candidates evaluated
}

/** Prefix-sum cost sum(l, r) of a (a is 0-based here, intervals 1-based). */
export function sumCost(a: number[]): CostFn {
	const S = [0];
	for (const x of a) S.push(S[S.length - 1] + x);
	return (l, r) => S[r] - S[l - 1];
}

function solve(n: number, cost: CostFn, windowed: boolean, keepLargest = true): IntervalDp {
	const dp = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	const opt = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let i = 1; i <= n; i++) opt[i][i] = i;
	let work = 0;
	for (let len = 2; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			const lo = windowed ? opt[l][r - 1] : l;
			const hi = windowed ? Math.min(opt[l + 1][r], r - 1) : r - 1;
			dp[l][r] = Infinity;
			for (let k = lo; k <= hi; k++) {
				work++;
				const cand = dp[l][k] + dp[k + 1][r] + cost(l, r);
				if (keepLargest ? cand <= dp[l][r] : cand < dp[l][r]) {
					dp[l][r] = cand;
					opt[l][r] = k;
				}
			}
		}
	return { dp, opt, work };
}
/** knuth_interval_dp of the template (largest best k). */
export const knuth = (n: number, cost: CostFn, keepLargest = true) => solve(n, cost, true, keepLargest);
/** The plain O(n^3) interval DP (every split), same tie rule. */
export const fullScan = (n: number, cost: CostFn, keepLargest = true) => solve(n, cost, false, keepLargest);

/** Every split of every piece, no table (exponential): the brute force of the kit. */
export function bruteCut(a: number[]): number {
	if (a.length <= 1) return 0;
	const s = a.reduce((x, y) => x + y, 0);
	let best = Infinity;
	for (let k = 1; k < a.length; k++) best = Math.min(best, s + bruteCut(a.slice(0, k)) + bruteCut(a.slice(k)));
	return best;
}

/** Quadrangle inequality cost(a,c) + cost(b,d) <= cost(a,d) + cost(b,c) for all a <= b <= c <= d. */
export function quadrangle(n: number, w: CostFn): boolean {
	for (let a = 1; a <= n; a++)
		for (let b = a; b <= n; b++)
			for (let c = b; c <= n; c++) for (let d = c; d <= n; d++) if (w(a, c) + w(b, d) > w(a, d) + w(b, c)) return false;
	return true;
}
/** Monotone on nested intervals: cost(b, c) <= cost(a, d) for [b, c] inside [a, d]. */
export function monotone(n: number, w: CostFn): boolean {
	for (let a = 1; a <= n; a++)
		for (let b = a; b <= n; b++) for (let c = b; c <= n; c++) for (let d = c; d <= n; d++) if (w(b, c) > w(a, d)) return false;
	return true;
}
/** opt[l][r-1] <= opt[l][r] <= opt[l+1][r] for every interval of length >= 3. */
export function optMonotone(n: number, opt: number[][]): boolean {
	for (let len = 3; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			if (!(opt[l][r - 1] <= opt[l][r] && opt[l][r] <= opt[l + 1][r])) return false;
		}
	return true;
}

/** Window sizes of one length (the telescoping sum of the proof). */
export function diagonalWork(n: number, opt: number[][], len: number): number {
	let c = 0;
	for (let l = 1; l + len - 1 <= n; l++) {
		const r = l + len - 1;
		c += Math.min(opt[l + 1][r], r - 1) - opt[l][r - 1] + 1;
	}
	return c;
}

/** The counterexamples of the page. */
export const COUNTER_MIN = [1, 3, 4, 2]; // cost = min(a[l..r]): quadrangle holds, monotonicity fails
export const minCost = (a: number[]): CostFn => (l, r) => Math.min(...a.slice(l - 1, r));
export const COUNTER_SQRT = [4, 1, 1, 1, 1]; // cost = floor(sqrt(3 sum)): monotone, quadrangle fails
export function sqrtCost(a: number[]): CostFn {
	const s = sumCost(a);
	return (l, r) => Math.floor(Math.sqrt(3 * s(l, r)));
}

/** Cut tree as text: "((2 7) ((3 2) 5))". */
export function parenthesize(a: number[], opt: number[][], l: number, r: number): string {
	if (l === r) return String(a[l - 1]);
	const k = opt[l][r];
	return `(${parenthesize(a, opt, l, k)} ${parenthesize(a, opt, k + 1, r)})`;
}
export function treeIntervals(opt: number[][], l: number, r: number): [number, number][] {
	if (l === r) return [[l, r]];
	const k = opt[l][r];
	return [[l, r], ...treeIntervals(opt, l, k), ...treeIntervals(opt, k + 1, r)];
}

/** Numbers of How Far It Scales. */
export const fullSplits = (n: number) => (n * n * n - n) / 6;
export const bytesBoth = (n: number) => (n + 1) * (n + 1) * 12; // 8-byte dp + 4-byte opt

/* ------------------------------------------------------------------ the visualizer (dp-table engine) */

export const messages: Messages = {
	en: {
		start: 'a = [{a}]. Cell (l, r) shows dp[l][r] and, in brackets, opt[l][r]. The diagonal: dp[i][i] = 0 and opt[i][i] = i, so every length-2 window is defined.',
		window: 'Interval [{l}, {r}]: the window is opt[{l}][{r1}] = {lo} … min(opt[{l1}][{r}], r − 1) = {hi} (purple arrows). Try {cnt} split(s), all of them.',
		windowSkip: 'Interval [{l}, {r}]: the window is opt[{l}][{r1}] = {lo} … min(opt[{l1}][{r}], r − 1) = {hi} (purple arrows). Try {cnt} split(s) instead of {all}: k = {ks} is skipped (gray cells).',
		better: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {w} = {cand} ≤ {old}: new best, opt = {k}.',
		worse: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {w} = {cand}, worse than {best}.',
		set: 'dp[{l}][{r}] = {v}, opt[{l}][{r}] = {k}. Windows of length {len} so far: {work} split(s).',
		done: 'Answer dp[1][{n}] = {v} after {work} split candidates ({full} without the window). Green: the cut tree {tree}.',
	},
	vi: {
		start: 'a = [{a}]. Ô (l, r) ghi dp[l][r] và, trong ngoặc, opt[l][r]. Đường chéo: dp[i][i] = 0 và opt[i][i] = i, nên mọi cửa sổ độ dài 2 đều xác định.',
		window: 'Đoạn [{l}, {r}]: cửa sổ là opt[{l}][{r1}] = {lo} … min(opt[{l1}][{r}], r − 1) = {hi} (mũi tên tím). Thử {cnt} điểm chia, tức là tất cả.',
		windowSkip: 'Đoạn [{l}, {r}]: cửa sổ là opt[{l}][{r1}] = {lo} … min(opt[{l1}][{r}], r − 1) = {hi} (mũi tên tím). Thử {cnt} điểm chia thay vì {all}: bỏ qua k = {ks} (ô xám).',
		better: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {w} = {cand} ≤ {old}: tốt nhất mới, opt = {k}.',
		worse: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {w} = {cand}, kém hơn {best}.',
		set: 'dp[{l}][{r}] = {v}, opt[{l}][{r}] = {k}. Các cửa sổ độ dài {len} đến giờ: {work} điểm chia.',
		done: 'Đáp án dp[1][{n}] = {v} sau {work} lần thử điểm chia ({full} nếu không có cửa sổ). Xanh lá: cây cắt {tree}.',
	},
};

type CellV = string | number | null;
const show = (dp: number, opt: number) => `${dp} (${opt})`;

/** Steps of knuth_interval_dp on arr with cost = sum (n <= 7). */
export function* knuthSteps(arr: number[]): Generator<Step<DpTableState>> {
	const n = arr.length;
	const cost = sumCost(arr);
	const cells: CellV[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === i ? show(0, i + 1) : j < i ? '–' : null)));
	const dp = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	const opt = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let i = 1; i <= n; i++) opt[i][i] = i;
	const muted: Cell[] = [];
	for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) muted.push([i, j]);
	const head = {
		rowHeaders: Array.from({ length: n }, (_, i) => i + 1),
		colHeaders: Array.from({ length: n }, (_, j) => j + 1),
		corner: 'l \\ r',
		title: `a = [${arr.join(', ')}]`,
	};
	const c = (l: number, r: number): Cell => [l - 1, r - 1];
	const st = (extra: Partial<DpTableState>): DpTableState => ({ ...head, cells: copyTable(cells), muted, ...extra });
	let total = 0;

	yield { state: st({}), line: LINES.init, msg: 'start', args: { a: arr.join(', ') } };
	for (let len = 2; len <= n; len++) {
		let work = 0;
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			const lo = opt[l][r - 1];
			const hi = Math.min(opt[l + 1][r], r - 1);
			const w = cost(l, r);
			// splits outside the window: their two cells are grayed out
			const skipped: Record<string, Mark> = {};
			for (let k = l; k < r; k++) if (k < lo || k > hi) {
				skipped[`${l - 1},${k - 1}`] = 'muted';
				skipped[`${k},${r - 1}`] = 'muted';
			}
			const skippedKs = Array.from({ length: r - l }, (_, i) => l + i).filter((k) => k < lo || k > hi);
			yield {
				state: st({
					active: c(l, r),
					reads: [
						{ at: c(l, r - 1), label: `lo=${lo}`, mark: 'candidate', arrowMark: 'candidate' },
						{ at: c(l + 1, r), label: `hi=${opt[l + 1][r]}`, mark: 'candidate', arrowMark: 'candidate' },
					],
				}),
				line: LINES.window,
				msg: skippedKs.length ? 'windowSkip' : 'window',
				vars: { l, r, lo, hi },
				args: {
					r1: r - 1,
					l1: l + 1,
					cnt: hi - lo + 1,
					all: r - l,
					ks: skippedKs.join(', '),
				},
			};
			dp[l][r] = Infinity;
			for (let k = lo; k <= hi; k++) {
				work++;
				total++;
				const cand = dp[l][k] + dp[k + 1][r] + w;
				const old = dp[l][r];
				const ok = cand <= old;
				const reads: DpRead[] = [
					{ at: c(l, k), label: `k=${k}`, chosen: ok, arrowMark: ok ? 'done' : 'bad' },
					{ at: c(k + 1, r), label: `k=${k}`, chosen: ok, arrowMark: ok ? 'done' : 'bad' },
				];
				if (ok) {
					dp[l][r] = cand;
					opt[l][r] = k;
				}
				yield {
					state: st({ active: c(l, r), reads, marks: skipped }),
					line: ok ? LINES.better : LINES.cand,
					msg: ok ? 'better' : 'worse',
					vars: { l, r, k, cand, 'dp[l][r]': dp[l][r] },
					args: { k1: k + 1, x: dp[l][k], y: dp[k + 1][r], w, old: old === Infinity ? 'LLONG_MAX' : old, best: dp[l][r] },
				};
			}
			cells[l - 1][r - 1] = show(dp[l][r], opt[l][r]);
			const k = opt[l][r];
			yield {
				state: st({ active: c(l, r), reads: [{ at: c(l, k), chosen: true }, { at: c(k + 1, r), chosen: true }] }),
				line: LINES.better,
				msg: 'set',
				vars: { l, r, 'dp[l][r]': dp[l][r], 'opt[l][r]': k },
				args: { v: dp[l][r], k, len, work },
			};
		}
	}
	yield {
		state: st({ path: treeIntervals(opt, 1, n).map(([l, r]) => c(l, r)) }),
		line: LINES.ret,
		msg: 'done',
		vars: { 'dp[1][n]': dp[1][n] },
		args: { n, v: dp[1][n], work: total, full: fullSplits(n), tree: parenthesize(arr, opt, 1, n) },
	};
}

/** Visualizer input: 2..6 positive integers up to 99. */
export function parseArray(raw: string): number[] | null {
	const xs = raw.split(/[\s,;]+/).filter(Boolean);
	if (xs.length < 2 || xs.length > 6 || xs.some((x) => !/^\d{1,2}$/.test(x) || Number(x) < 1)) return null;
	return xs.map(Number);
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	const L = {
		en: { active: 'dp[l][r] being computed', candidate: 'window bounds opt[l][r−1], opt[l+1][r]', visited: 'the two parts of split k', done: 'best split so far / cut tree', bad: 'split not better', muted: 'skipped by the window, or l > r' },
		vi: { active: 'dp[l][r] đang tính', candidate: 'hai đầu cửa sổ opt[l][r−1], opt[l+1][r]', visited: 'hai phần của điểm chia k', done: 'điểm chia tốt nhất / cây cắt', bad: 'điểm chia không tốt hơn', muted: 'bị cửa sổ bỏ qua, hoặc l > r' },
	}[lang];
	return (['active', 'candidate', 'visited', 'done', 'bad', 'muted'] as Mark[]).map((m) => ({ mark: m, label: L[m as keyof typeof L] }));
}
