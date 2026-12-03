/**
 * Interval DP: the model behind every figure, number and the visualizer of the page. The generator mirrors
 * merge_cost of templates/dp/interval-dp.cpp line by line (dp-table engine): rows l = 1..n, columns r = 1..n,
 * one step per split candidate k, one step per finished cell, then the optimal merge tree.
 * Convention (as the template): a[1..n], S[0] = 0, closed intervals [l, r], 1 <= l <= r <= n. JS arrays here
 * are 0-based, so a[i] of the page is arr[i - 1]; table cell [l - 1][r - 1] shows dp[l][r].
 */
import template from '../../../../../templates/dp/interval-dp.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

/** The worked example (and the counterexample to "merge the cheapest pair first"). */
export const EXAMPLE = [3, 3, 2, 4];
/** AtCoder EDPC N samples. */
export const SAMPLES: { a: number[]; answer: number }[] = [
	{ a: [10, 20, 30, 40], answer: 190 },
	{ a: [10, 10, 10, 10, 10], answer: 120 },
	{ a: [1e9, 1e9, 1e9], answer: 5e9 },
	{ a: [7, 6, 8, 6, 1, 1], answer: 68 },
];

export const CODE = extractBlock(template, 'IntervalDp merge_cost(');
const line = lineFinder(CODE);
export const LINES = {
	table: line('vector<vector<long long>> dp(n + 1'),
	inf: line('dp[l][r] = LLONG_MAX;'),
	cand: line('long long cand ='),
	better: line('opt[l][r] = k;'),
	ret: line('return {dp, opt};'),
};

/* ------------------------------------------------------------------ plain model */

export interface MergeDp {
	dp: number[][]; // dp[l][r], 1-based, (n + 1) x (n + 1)
	opt: number[][];
}

/** merge_cost: same loops as the template (smallest k on ties). */
export function mergeCost(arr: number[]): MergeDp {
	const n = arr.length;
	const a = [0, ...arr];
	const S = [0];
	for (let i = 1; i <= n; i++) S.push(S[i - 1] + a[i]);
	const dp = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	const opt = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	for (let len = 2; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			dp[l][r] = Infinity;
			for (let k = l; k < r; k++) {
				const cand = dp[l][k] + dp[k + 1][r] + (S[r] - S[l - 1]);
				if (cand < dp[l][r]) {
					dp[l][r] = cand;
					opt[l][r] = k;
				}
			}
		}
	return { dp, opt };
}

/** Brute force: every order of adjacent merges (exponential), independent of the DP. */
export function bruteMerge(p: number[]): number {
	if (p.length <= 1) return 0;
	let best = Infinity;
	for (let i = 0; i + 1 < p.length; i++) {
		const s = p[i] + p[i + 1];
		best = Math.min(best, s + bruteMerge([...p.slice(0, i), s, ...p.slice(i + 2)]));
	}
	return best;
}

/** The tempting greedy: always merge the adjacent pair with the smallest sum (leftmost on ties). */
export function greedyMerge(arr: number[]): { cost: number; merges: { at: number; sum: number }[] } {
	const p = [...arr];
	const merges: { at: number; sum: number }[] = [];
	let cost = 0;
	while (p.length > 1) {
		let i = 0;
		for (let j = 1; j + 1 < p.length; j++) if (p[j] + p[j + 1] < p[i] + p[i + 1]) i = j;
		const s = p[i] + p[i + 1];
		cost += s;
		merges.push({ at: i, sum: s });
		p.splice(i, 2, s);
	}
	return { cost, merges };
}

/** The optimal merge order as text, like parenthesize() of the template: "((3 3) (2 4))". */
export function parenthesize(arr: number[], opt: number[][], l: number, r: number): string {
	if (l === r) return String(arr[l - 1]);
	const k = opt[l][r];
	return `(${parenthesize(arr, opt, l, k)} ${parenthesize(arr, opt, k + 1, r)})`;
}

/** Intervals of the optimal merge tree (pre-order), each [l, r]. */
export function treeIntervals(opt: number[][], l: number, r: number): [number, number][] {
	if (l === r) return [[l, r]];
	const k = opt[l][r];
	return [[l, r], ...treeIntervals(opt, l, k), ...treeIntervals(opt, k + 1, r)];
}

/** Number of split candidates of the O(n^3) loop: sum over len of (n - len + 1)(len - 1) = (n^3 - n) / 6. */
export const splitCount = (n: number) => (n * n * n - n) / 6;
/** Bytes of one (n + 1) x (n + 1) table of 8-byte long long. */
export const tableBytes = (n: number) => (n + 1) * (n + 1) * 8;
/** Number of merge orders up to the shape of the tree: Catalan(n - 1) full binary trees with n leaves. */
export function catalan(m: number): bigint {
	let c = 1n;
	for (let i = 0; i < m; i++) c = (c * 2n * BigInt(2 * i + 1)) / BigInt(i + 2);
	return c;
}

/** Removal Game: diff[l][r] with best play; first player's total = (sum + diff[1][n]) / 2. */
export function removalGame(arr: number[]): { diff: number[][]; first: number } {
	const n = arr.length;
	const a = [0, ...arr];
	const d = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let l = n; l >= 1; l--) {
		d[l][l] = a[l];
		for (let r = l + 1; r <= n; r++) d[l][r] = Math.max(a[l] - d[l + 1][r], a[r] - d[l][r - 1]);
	}
	const total = arr.reduce((x, y) => x + y, 0);
	return { diff: d, first: (total + d[1][n]) / 2 };
}

/** Removal Game brute force: plain minimax on the first player's total. */
export function bruteRemoval(arr: number[]): number {
	const go = (l: number, r: number, sum: number): number =>
		l > r ? 0 : Math.max(arr[l] + sum - arr[l] - go(l + 1, r, sum - arr[l]), arr[r] + sum - arr[r] - go(l, r - 1, sum - arr[r]));
	return go(0, arr.length - 1, arr.reduce((x, y) => x + y, 0));
}

/** "Take the larger end" greedy for Removal Game (first player's total). */
export function greedyRemoval(arr: number[]): number {
	let l = 0;
	let r = arr.length - 1;
	const got = [0, 0];
	for (let turn = 0; l <= r; turn ^= 1) got[turn] += arr[l] >= arr[r] ? arr[l++] : arr[r--];
	return got[0];
}

/** Longest palindromic subsequence, dp[l][r] with empty intervals (l > r) = 0. */
export function lps(s: string): number {
	const n = s.length;
	const d = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let l = n; l >= 1; l--) {
		d[l][l] = 1;
		for (let r = l + 1; r <= n; r++) d[l][r] = s[l - 1] === s[r - 1] ? d[l + 1][r - 1] + 2 : Math.max(d[l + 1][r], d[l][r - 1]);
	}
	return n ? d[1][n] : 0;
}

/** Matrix chain: dims p[0..n], matrix i is p[i-1] x p[i]; minimum scalar multiplications. */
export function matrixChain(p: number[]): number {
	const n = p.length - 1;
	const d = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	for (let len = 2; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			d[l][r] = Infinity;
			for (let k = l; k < r; k++) d[l][r] = Math.min(d[l][r], d[l][k] + d[k + 1][r] + p[l - 1] * p[k] * p[r]);
		}
	return d[1][n];
}

/** Clear the String (CF 1132F): fewest operations, one operation deletes a block of equal letters. */
export function clearString(s: string): number {
	const n = s.length;
	const d = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let l = n; l >= 1; l--)
		for (let r = l; r <= n; r++) {
			let best = 1 + d[l + 1][r];
			for (let k = l + 1; k <= r; k++) if (s[k - 1] === s[l - 1]) best = Math.min(best, d[l + 1][k - 1] + d[k][r]);
			d[l][r] = best;
		}
	return n ? d[1][n] : 0;
}

/** Convex polygon triangulation, vertices v[1..n], triangle weight = product: endpoints are shared (dp[l][k] + dp[k][r]). */
export function triangulation(v: number[]): number {
	const n = v.length;
	const a = [0, ...v];
	const d = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	for (let len = 3; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			d[l][r] = Infinity;
			for (let k = l + 1; k < r; k++) d[l][r] = Math.min(d[l][r], d[l][k] + d[k][r] + a[l] * a[k] * a[r]);
		}
	return d[1][n];
}

/** The page's mistake 3: sum(l, r) written S[r] - S[l] (a[l] dropped). */
export function mergeSumBug(arr: number[]): number {
	const n = arr.length;
	const S = [0];
	for (let i = 1; i <= n; i++) S.push(S[i - 1] + arr[i - 1]);
	const d = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let len = 2; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			d[l][r] = Infinity;
			for (let k = l; k < r; k++) d[l][r] = Math.min(d[l][r], d[l][k] + d[k + 1][r] + S[r] - S[l]);
		}
	return d[1][n];
}

/** The page's mistake 1: row-major order (l = 1..n, r = l+1..n) reads dp[k+1][r] before it is filled (still 0). */
export function mergeRowMajorBug(arr: number[]): number {
	const n = arr.length;
	const S = [0];
	for (let i = 1; i <= n; i++) S.push(S[i - 1] + arr[i - 1]);
	const d = Array.from({ length: n + 2 }, () => Array<number>(n + 2).fill(0));
	for (let l = 1; l <= n; l++)
		for (let r = l + 1; r <= n; r++) {
			d[l][r] = Infinity;
			for (let k = l; k < r; k++) d[l][r] = Math.min(d[l][r], d[l][k] + d[k + 1][r] + S[r] - S[l - 1]);
		}
	return d[1][n];
}

/** Stone merging on a circle: copy the array, answer = min over windows of length n. */
export function circularMerge(arr: number[]): number {
	const n = arr.length;
	if (n <= 1) return 0;
	const { dp } = mergeCost([...arr, ...arr]);
	let best = Infinity;
	for (let i = 1; i <= n; i++) best = Math.min(best, dp[i][i + n - 1]);
	return best;
}

/** Knuth's bound opt[l][r-1] <= opt[l][r] <= opt[l+1][r] (holds for merge costs; checked in the test). */
export function knuthHolds(arr: number[]): boolean {
	const { opt } = mergeCost(arr);
	const n = arr.length;
	for (let len = 3; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			if (!(opt[l][r - 1] <= opt[l][r] && opt[l][r] <= opt[l + 1][r])) return false;
		}
	return true;
}

/* ------------------------------------------------------------------ the visualizer (dp-table engine) */

export const messages: Messages = {
	en: {
		start: 'a = [{a}] (a[1..{n}]). dp[l][r] = cheapest way to merge a[l..r] into one; every single pile costs nothing: dp[i][i] = 0 on the diagonal. Gray cells (l > r) are not intervals.',
		open: 'Interval [{l}, {r}] (length {len}): start with dp[l][r] = LLONG_MAX and try every first split l ≤ k < r. sum({l}, {r}) = {sum}.',
		better: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {sum} = {cand} < {old}: new best, opt = {k}.',
		worse: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {sum} = {cand}, not better than {best}.',
		set: 'dp[{l}][{r}] = {v} (best split k = {k}). Every interval of length {len} is built only from shorter ones, already final.',
		done: 'Answer dp[1][{n}] = {v}. Green: the intervals of the optimal merge tree {tree}, read back through opt.',
	},
	vi: {
		start: 'a = [{a}] (a[1..{n}]). dp[l][r] = chi phí nhỏ nhất để gộp a[l..r] thành một; một đống đơn không tốn gì: dp[i][i] = 0 trên đường chéo. Ô xám (l > r) không phải đoạn.',
		open: 'Đoạn [{l}, {r}] (độ dài {len}): đặt dp[l][r] = LLONG_MAX rồi thử mọi điểm chia đầu tiên l ≤ k < r. sum({l}, {r}) = {sum}.',
		better: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {sum} = {cand} < {old}: tốt hơn, opt = {k}.',
		worse: 'k = {k}: dp[{l}][{k}] + dp[{k1}][{r}] + sum = {x} + {y} + {sum} = {cand}, không tốt hơn {best}.',
		set: 'dp[{l}][{r}] = {v} (điểm chia tốt nhất k = {k}). Mọi đoạn độ dài {len} chỉ dựng từ các đoạn ngắn hơn, đã tính xong.',
		done: 'Đáp án dp[1][{n}] = {v}. Màu xanh lá: các đoạn của cây gộp tối ưu {tree}, lần lại qua opt.',
	},
};

type CellV = string | number | null;

/** Steps of merge_cost on arr (n <= 7). Table cell [l-1][r-1] = dp[l][r]; cells with l > r are muted. */
export function* mergeSteps(arr: number[]): Generator<Step<DpTableState>> {
	const n = arr.length;
	const a = [0, ...arr];
	const S = [0];
	for (let i = 1; i <= n; i++) S.push(S[i - 1] + a[i]);
	const cells: CellV[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === i ? 0 : j < i ? '–' : null)));
	const dp = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	const opt = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	const muted: Cell[] = [];
	for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) muted.push([i, j]);
	const head = {
		rowHeaders: Array.from({ length: n }, (_, i) => i + 1),
		colHeaders: Array.from({ length: n }, (_, j) => j + 1),
		corner: 'l \\ r',
		title: `a = [${arr.join(', ')}]`,
	};
	const st = (extra: Partial<DpTableState>): DpTableState => ({ ...head, cells: copyTable(cells), muted, ...extra });
	const c = (l: number, r: number): Cell => [l - 1, r - 1];

	yield { state: st({}), line: LINES.table, msg: 'start', args: { a: arr.join(', '), n } };
	for (let len = 2; len <= n; len++)
		for (let l = 1; l + len - 1 <= n; l++) {
			const r = l + len - 1;
			const sum = S[r] - S[l - 1];
			dp[l][r] = Infinity;
			for (let k = l; k < r; k++) {
				const cand = dp[l][k] + dp[k + 1][r] + sum;
				const old = dp[l][r];
				const ok = cand < old;
				const reads: DpRead[] = [
					{ at: c(l, k), label: `k=${k}`, chosen: ok, arrowMark: ok ? 'done' : 'bad' },
					{ at: c(k + 1, r), label: `k=${k}`, chosen: ok, arrowMark: ok ? 'done' : 'bad' },
				];
				if (ok) {
					dp[l][r] = cand;
					opt[l][r] = k;
				}
				yield {
					state: st({ active: c(l, r), reads }),
					line: ok ? LINES.better : LINES.cand,
					msg: ok ? 'better' : 'worse',
					vars: { l, r, k, cand, 'dp[l][r]': dp[l][r] },
					args: { k1: k + 1, x: dp[l][k], y: dp[k + 1][r], sum, old: old === Infinity ? 'LLONG_MAX' : old, best: dp[l][r] },
				};
			}
			cells[l - 1][r - 1] = dp[l][r];
			const k = opt[l][r];
			yield {
				state: st({ active: c(l, r), reads: [{ at: c(l, k), chosen: true }, { at: c(k + 1, r), chosen: true }] }),
				line: LINES.better,
				msg: 'set',
				vars: { l, r, 'dp[l][r]': dp[l][r], 'opt[l][r]': k },
				args: { v: dp[l][r], k, len },
			};
		}
	const tree = treeIntervals(opt, 1, n);
	yield {
		state: st({ path: tree.map(([l, r]) => c(l, r)) }),
		line: LINES.ret,
		msg: 'done',
		vars: { 'dp[1][n]': dp[1][n] },
		args: { n, v: dp[1][n], tree: parenthesize(arr, opt, 1, n) },
	};
}

/** Visualizer input: 2..7 positive integers up to 99. */
export function parseArray(raw: string): number[] | null {
	const xs = raw.split(/[\s,;]+/).filter(Boolean);
	if (xs.length < 2 || xs.length > 7 || xs.some((x) => !/^\d{1,2}$/.test(x) || Number(x) < 1)) return null;
	return xs.map(Number);
}

/** Legend of the visualizer and the step figures. */
export function legend(lang: Lang): { mark: Mark; label: string }[] {
	const L = {
		en: { active: 'dp[l][r] being computed', visited: 'the two parts of split k', done: 'best split so far / optimal tree', bad: 'split not better (red arrows)', muted: 'l > r: not an interval' },
		vi: { active: 'dp[l][r] đang tính', visited: 'hai phần của điểm chia k', done: 'điểm chia tốt nhất / cây tối ưu', bad: 'điểm chia không tốt hơn (mũi tên đỏ)', muted: 'l > r: không phải đoạn' },
	}[lang];
	return (['active', 'visited', 'done', 'bad', 'muted'] as Mark[]).map((m) => ({ mark: m, label: L[m as keyof typeof L] }));
}
