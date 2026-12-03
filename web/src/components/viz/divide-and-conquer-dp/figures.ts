/**
 * Static figures and printed numbers of the Divide And Conquer DP page (EN and VI import the same functions).
 * Step figures are steps of dncSteps (the template's lines) picked by message and variables; the overview
 * (the candidate matrix of one layer) and the counterexample are hand-built dp-table states computed from the
 * model. dncdp.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';
import { COUNTER, dncBound, dncCalls, dncSteps, EXAMPLE, fullCandidates, fullScan, pairCost } from './dncdp';

export const figSteps = (): Step<DpTableState>[] => collect(dncSteps(EXAMPLE.u, EXAMPLE.k));

/** Indices of the step figures. */
export function stepIndex(S: Step<DpTableState>[] = figSteps()) {
	const find = (pred: (s: Step<DpTableState>) => boolean) => S.findIndex(pred);
	return {
		/** Layer 1 filled directly. */
		first: find((s) => s.msg === 'first'),
		/** Layer 2: the middle state 4 is solved by scanning every split. */
		mid4: find((s) => s.msg.startsWith('found') && s.vars?.g === 2 && s.vars?.mid === 4),
		/** Layer 2: the right call (states 5..7) starts at split 2. */
		right: find((s) => s.msg === 'call' && s.vars?.g === 2 && s.vars?.left === 5),
		/** Layer 2 complete: the opt row is a staircase. */
		layer2: find((s) => s.msg === 'layerDone' && s.vars?.g === 2),
		/** Layer 3: the middle state 5. */
		l3mid: find((s) => s.msg.startsWith('found') && s.vars?.g === 3 && s.vars?.mid === 5),
		/** The answer. */
		end: S.length - 1,
	};
}

/** Candidate matrix A[i][k] = dp[g - 1][k] + cost(k + 1, i) of one layer, with what divide and conquer scans. */
function candidateMatrix(u: number[][], K: number, g: number) {
	const n = u.length;
	const cost = pairCost(u);
	const { dp, opt } = fullScan(n, K, cost);
	const calls = dncCalls(n, K, cost).filter((c) => c.g === g);
	const rows = Array.from({ length: n - g + 1 }, (_, t) => g + t); // states i
	const cols = Array.from({ length: n - g + 1 }, (_, t) => g - 1 + t); // splits k
	const cells = rows.map((i) => cols.map((k) => (k < i ? dp[g - 1][k] + cost(k + 1, i) : '·')));
	const muted: Cell[] = [];
	rows.forEach((i, r) => cols.forEach((k, c) => k >= i && muted.push([r, c])));
	const scanned = new Set<string>();
	for (const c of calls) for (let k = c.optL; k <= Math.min(c.mid - 1, c.optR); k++) scanned.add(`${c.mid},${k}`);
	const dncOpt = new Map(calls.map((c) => [c.mid, c.best]));
	return { n, rows, cols, cells, muted, scanned, trueOpt: rows.map((i) => opt[g][i]), dncOpt: rows.map((i) => dncOpt.get(i)!), dp };
}

/** Overview: layer 2 of the worked example as a matrix; scanned cells blue, the leftmost minima green. */
export function overview(lang: Lang): { state: DpTableState; caption: string; scanned: number; total: number; opt: number[] } {
	const M = candidateMatrix(EXAMPLE.u, EXAMPLE.k, 2);
	const marks: Record<string, Mark> = {};
	M.rows.forEach((i, r) =>
		M.cols.forEach((k, c) => {
			if (M.scanned.has(`${i},${k}`) && k !== M.trueOpt[r]) marks[`${r},${c}`] = 'visited'; // the opt cell stays green (path)
		}),
	);
	const path: Cell[] = M.rows.map((i, r) => [r, M.cols.indexOf(M.trueOpt[r])] as Cell);
	const total = M.rows.reduce((s, i) => s + (i - 1), 0);
	const scanned = M.scanned.size;
	const caption = {
		en: `Layer g = 2 of the worked example: row i, column k holds dp[1][k] + cost(k + 1, i), the cost of putting people k + 1..i in the last gondola. dp[2][i] is the minimum of row i (green, the leftmost one): opt = ${M.trueOpt.join(', ')}, a staircase that never goes left. Divide and conquer evaluates only the ${scanned} blue and green cells of the ${total} possible ones.`,
		vi: `Tầng g = 2 của ví dụ minh họa: hàng i, cột k chứa dp[1][k] + cost(k + 1, i), chi phí khi cabin cuối chở người k + 1..i. dp[2][i] là giá trị nhỏ nhất của hàng i (xanh lá, ô trái nhất): opt = ${M.trueOpt.join(', ')}, một bậc thang không bao giờ lùi sang trái. Chia để trị chỉ tính ${scanned} ô xanh dương và xanh lá trong ${total} ô có thể.`,
	}[lang];
	return {
		state: { cells: M.cells, rowHeaders: M.rows, colHeaders: M.cols, corner: 'i \\ k', muted: M.muted, marks, path },
		caption,
		scanned,
		total,
		opt: M.trueOpt,
	};
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'leftmost minimum of the row = opt[i]' },
				{ mark: 'visited', label: 'evaluated by divide and conquer' },
				{ mark: 'muted', label: 'k ≥ i: the last gondola would be empty' },
			]
		: [
				{ mark: 'done', label: 'cực tiểu trái nhất của hàng = opt[i]' },
				{ mark: 'visited', label: 'chia để trị có tính' },
				{ mark: 'muted', label: 'k ≥ i: cabin cuối sẽ rỗng' },
			];
}

/** Counterexample: a negative entry; divide and conquer misses the best split of state 4. */
export function counter(lang: Lang): { state: DpTableState; caption: string; truth: number; got: number } {
	const M = candidateMatrix(COUNTER.u, COUNTER.k, 2);
	const marks: Record<string, Mark> = {};
	M.rows.forEach((i, r) => {
		marks[`${r},${M.cols.indexOf(M.trueOpt[r])}`] = 'done';
		if (M.dncOpt[r] !== M.trueOpt[r]) marks[`${r},${M.cols.indexOf(M.dncOpt[r])}`] = 'bad';
	});
	const n = M.n;
	const truth = M.dp[2][n];
	const got = M.cells[M.rows.indexOf(n)][M.cols.indexOf(M.dncOpt[M.rows.indexOf(n)])] as number;
	const caption = {
		en: `u(2, 3) = 1 and u(2, 4) = −2 (a negative entry, which the statement forbids). The minima of the rows are at k = ${M.trueOpt.join(', ')} (green): the staircase goes left. Divide and conquer solves state 3 first (k = ${M.dncOpt[1]}), then searches state 4 only in k ≥ ${M.dncOpt[1]} and answers ${got} (red) instead of ${truth}.`,
		vi: `u(2, 3) = 1 và u(2, 4) = −2 (một số âm, đề bài không cho phép). Cực tiểu các hàng ở k = ${M.trueOpt.join(', ')} (xanh lá): bậc thang lùi sang trái. Chia để trị giải trạng thái 3 trước (k = ${M.dncOpt[1]}), rồi chỉ tìm trạng thái 4 trong k ≥ ${M.dncOpt[1]} và trả lời ${got} (đỏ) thay vì ${truth}.`,
	}[lang];
	return {
		state: { cells: M.cells, rowHeaders: M.rows, colHeaders: M.cols, corner: 'i \\ k', muted: M.muted, marks },
		caption,
		truth,
		got,
	};
}

export function counterLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'true leftmost minimum' },
				{ mark: 'bad', label: 'what divide and conquer returns' },
			]
		: [
				{ mark: 'done', label: 'cực tiểu trái nhất thật' },
				{ mark: 'bad', label: 'kết quả của chia để trị' },
			];
}

/** "Fits in the time limit?" rows: full scan candidates vs the template's bound, layers 2..k. */
export function scaleRows(): { n: number; k: number; full: number; bound: number }[] {
	return [
		[100, 20],
		[1000, 200],
		[4000, 2],
		[4000, 800],
	].map(([n, k]) => ({ n, k, full: fullCandidates(n, k), bound: dncBound(n, k) }));
}

/** Bytes of the int prefix table of the solution at n = 4000. */
export const prefixBytes = (n: number) => (n + 1) * (n + 1) * 4;

/** The worked example's matrix u with the optimal gondolas 1..2 | 3..5 | 6..7 as blocks (Matrix kit props). */
export const BEST_GROUPS: [number, number][] = [
	[1, 2],
	[3, 5],
	[6, 7],
];
export function exampleMatrix(lang: Lang): { rows: number[][]; rowHeaders: number[]; colHeaders: number[]; marks: Record<string, Mark>; caption: string } {
	const u = EXAMPLE.u;
	const marks: Record<string, Mark> = {};
	const paid: string[] = [];
	for (const [l, r] of BEST_GROUPS)
		for (let a = l; a <= r; a++)
			for (let b = l; b <= r; b++) {
				const v = u[a - 1][b - 1];
				marks[`${a - 1},${b - 1}`] = v > 0 ? 'bad' : 'range';
				if (v > 0 && a < b) paid.push(`u(${a}, ${b}) = ${v}`);
			}
	const caption = {
		en: `u for 7 people (symmetric, zero diagonal). The best way into 3 gondolas is 1..2 | 3..5 | 6..7 (shaded blocks); inside the blocks only ${paid.join(', ')} is paid (red, it appears twice in the block), so the answer is 3.`,
		vi: `u cho 7 người (đối xứng, đường chéo bằng 0). Cách xếp tốt nhất vào 3 cabin là 1..2 | 3..5 | 6..7 (các khối tô màu); trong các khối chỉ phải trả ${paid.join(', ')} (đỏ, xuất hiện hai lần trong khối), nên đáp án là 3.`,
	}[lang];
	return { rows: u.map((r) => [...r]), rowHeaders: u.map((_, i) => i + 1), colHeaders: u.map((_, i) => i + 1), marks, caption };
}

export function exampleLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'range', label: 'pair inside one gondola' },
				{ mark: 'bad', label: 'unfamiliarity paid' },
			]
		: [
				{ mark: 'range', label: 'cặp trong cùng một cabin' },
				{ mark: 'bad', label: 'độ lạ phải trả' },
			];
}
