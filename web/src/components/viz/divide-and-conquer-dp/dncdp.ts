/**
 * Divide and conquer DP: the model behind every figure, number and the visualizer of the page.
 * `dncSteps` mirrors partition_dp / compute_dnc_row of templates/dp/divide-and-conquer-dp.cpp line by line
 * (dp-table engine). The cost is the one of the motivating problem (CF 321E Ciel and Gondolas): the sum of
 * u[a][b] over the pairs a < b inside a group, i.e. half the block sum of a 2D prefix sum.
 * Convention (as the template): people 1..n, prefixes 0..n, dp[g][i] = best split of 1..i into g groups,
 * cost(l, r) for the closed group l..r. JS matrices here are 0-based: u[a - 1][b - 1] is u_ab of the page.
 * Table layout: row g - 1 holds dp[g][0..n] (g = 1..K); the K - 1 rows below hold opt[g][0..n] (g = 2..K).
 */
import template from '../../../../../templates/dp/divide-and-conquer-dp.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { Cell, DpRead, DpTableState } from '../engines/dp-table/dp-table';

/* ------------------------------------------------------------------ data */

/** Worked example: 7 people, 3 gondolas, answer 3 (no ties in any layer). */
export const EXAMPLE = {
	k: 3,
	u: [
		[0, 0, 1, 2, 1, 1, 3],
		[0, 0, 3, 1, 0, 0, 0],
		[1, 3, 0, 3, 0, 2, 0],
		[2, 1, 3, 0, 0, 1, 3],
		[1, 0, 0, 0, 0, 3, 1],
		[1, 0, 2, 1, 3, 0, 0],
		[3, 0, 0, 3, 1, 0, 0],
	],
};

/** The three samples of CF 321E. */
export const SAMPLES: { k: number; u: number[][]; answer: number }[] = [
	{
		k: 2,
		u: [
			[0, 0, 1, 1, 1],
			[0, 0, 1, 1, 1],
			[1, 1, 0, 0, 0],
			[1, 1, 0, 0, 0],
			[1, 1, 0, 0, 0],
		],
		answer: 0,
	},
	{ k: 3, u: Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 0 : 1))), answer: 7 },
	{
		k: 2,
		u: [
			[0, 2, 0],
			[2, 0, 3],
			[0, 3, 0],
		],
		answer: 2,
	},
];

/** Counterexample: a negative entry (not allowed by the statement) breaks the quadrangle inequality. */
export const COUNTER = {
	k: 2,
	u: [
		[0, 0, 0, 0],
		[0, 0, 1, -2],
		[0, 1, 0, 0],
		[0, -2, 0, 0],
	],
};

/* ------------------------------------------------------------------ plain models */

/** cost(l, r) of the closed group l..r (1-based) through a 2D prefix sum, as in the solution. */
export function pairCost(u: number[][]): (l: number, r: number) => number {
	const n = u.length;
	const P = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) P[i][j] = u[i - 1][j - 1] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
	return (l, r) => (P[r][r] - P[l - 1][r] - P[r][l - 1] + P[l - 1][l - 1]) / 2;
}

export interface Layers {
	dp: number[][]; // dp[g][i], Infinity when impossible (i < g)
	opt: number[][]; // leftmost best split, -1 when undefined
	calls: number; // cost calls (divide and conquer only)
}

/** Every split of every layer (the brute force of the recurrence); leftmost best split. */
export function fullScan(n: number, K: number, cost: (l: number, r: number) => number): Layers {
	const dp = Array.from({ length: K + 1 }, () => Array<number>(n + 1).fill(Infinity));
	const opt = Array.from({ length: K + 1 }, () => Array<number>(n + 1).fill(-1));
	dp[0][0] = 0;
	let calls = 0;
	for (let g = 1; g <= K; g++)
		for (let i = g; i <= n; i++)
			for (let k = g - 1; k < i; k++) {
				calls++;
				const cand = dp[g - 1][k] + cost(k + 1, i);
				if (cand < dp[g][i]) (dp[g][i] = cand), (opt[g][i] = k);
			}
	return { dp, opt, calls };
}

/** partition_dp of the template (layer 1 directly, then compute_dnc_row per layer). */
export function dncLayers(n: number, K: number, cost: (l: number, r: number) => number): Layers {
	const dp = Array.from({ length: K + 1 }, () => Array<number>(n + 1).fill(Infinity));
	const opt = Array.from({ length: K + 1 }, () => Array<number>(n + 1).fill(-1));
	let calls = 0;
	for (let i = 1; i <= n; i++) (dp[1][i] = cost(1, i)), (opt[1][i] = 0), calls++;
	for (let g = 2; g <= K; g++) {
		const rec = (left: number, right: number, oL: number, oR: number) => {
			if (left > right) return;
			const mid = Math.floor((left + right) / 2);
			let best = Infinity;
			let bk = oL;
			for (let k = oL; k <= Math.min(mid - 1, oR); k++) {
				calls++;
				const cand = dp[g - 1][k] + cost(k + 1, mid);
				if (cand < best) (best = cand), (bk = k);
			}
			dp[g][mid] = best;
			opt[g][mid] = bk;
			rec(left, mid - 1, oL, bk);
			rec(mid + 1, right, bk, oR);
		};
		rec(g, n, g - 1, n - 1);
	}
	return { dp, opt, calls };
}

/** One call of compute_dnc_row in the order the recursion makes them. */
export interface Call {
	g: number;
	left: number;
	right: number;
	optL: number;
	optR: number;
	mid: number;
	best: number;
	depth: number;
	scanned: number;
}

/** The recursion tree of every layer (for the overview, the counts and the figures). */
export function dncCalls(n: number, K: number, cost: (l: number, r: number) => number): Call[] {
	const { dp } = fullScan(n, K, cost);
	const out: Call[] = [];
	for (let g = 2; g <= K; g++) {
		const rec = (left: number, right: number, oL: number, oR: number, depth: number) => {
			if (left > right) return;
			const mid = Math.floor((left + right) / 2);
			let best = Infinity;
			let bk = oL;
			for (let k = oL; k <= Math.min(mid - 1, oR); k++) {
				const cand = dp[g - 1][k] + cost(k + 1, mid);
				if (cand < best) (best = cand), (bk = k);
			}
			out.push({ g, left, right, optL: oL, optR: oR, mid, best: bk, depth, scanned: Math.min(mid - 1, oR) - oL + 1 });
			rec(left, mid - 1, oL, bk, depth + 1);
			rec(mid + 1, right, bk, oR, depth + 1);
		};
		rec(g, n, g - 1, n - 1, 0);
	}
	return out;
}

/** Brute force of the problem itself: every way to cut 1..n into K non-empty groups. */
export function bruteGondolas(u: number[][], K: number): number {
	const n = u.length;
	const cost = pairCost(u);
	let best = Infinity;
	const rec = (start: number, left: number, acc: number) => {
		if (left === 1) {
			best = Math.min(best, acc + cost(start, n));
			return;
		}
		for (let end = start; end <= n - left + 1; end++) rec(end + 1, left - 1, acc + cost(start, end));
	};
	rec(1, K, 0);
	return best;
}

/** Quadrangle inequality check on all a <= b <= c <= d; returns the first violation or null. */
export function qiViolation(n: number, cost: (l: number, r: number) => number): [number, number, number, number] | null {
	for (let a = 1; a <= n; a++)
		for (let b = a; b <= n; b++)
			for (let c = b; c <= n; c++)
				for (let d = c; d <= n; d++) if (cost(a, c) + cost(b, d) > cost(a, d) + cost(b, c)) return [a, b, c, d];
	return null;
}

/** Number of candidates of the full scan for layers 2..K: sum of m (m + 1) / 2, m = n - g + 1. */
export function fullCandidates(n: number, K: number): number {
	let s = 0;
	for (let g = 2; g <= K; g++) {
		const m = n - g + 1;
		s += (m * (m + 1)) / 2;
	}
	return s;
}

/** Upper bound of the template's cost calls for layers 2..K: D (m - 1) + m with D = ceil(log2(m + 1)). */
export function dncBound(n: number, K: number): number {
	let s = 0;
	for (let g = 2; g <= K; g++) {
		const m = n - g + 1;
		let D = 0;
		while (2 ** D < m + 1) D++;
		s += D * (m - 1) + m;
	}
	return s;
}

/** Random symmetric matrix with a zero diagonal, entries lo..hi. */
export function randomMatrix(rnd: () => number, n: number, lo = 0, hi = 9): number[][] {
	const u = Array.from({ length: n }, () => Array<number>(n).fill(0));
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) u[i][j] = u[j][i] = lo + Math.floor(rnd() * (hi - lo + 1));
	return u;
}

/* ------------------------------------------------------------------ code panel */

export const CODE = extractBlock(template, '// One layer: for every i', 'int main()');
const line = lineFinder(CODE);
export const LINES = {
	first: line('prev[i] = cost(1, i);'),
	layer: line('compute_dnc_row(g, n, g - 1, n - 1'),
	mid: line('int mid = (left + right) / 2;'),
	cand: line('long long cand = prev[k] + cost(k + 1, mid);'),
	better: line('if (cand < best) best = cand, best_k = k;'),
	found: line('cur[mid] = best;'),
	ret: line('return prev[n];'),
};

/* ------------------------------------------------------------------ messages and legend */

export const messages: Messages = {
	en: {
		first: 'Layer g = 1: one gondola takes people 1..i, so dp[1][i] = cost(1, i) = [{row}].',
		layer: 'Layer g = {g}: compute dp[{g}][{g}..{n}] from layer {pg}. Every best split lies in {lo}..{hi} (a group needs at least one person).',
		call: 'Call: states i = {left}..{right}, splits k = {optL}..{optR}. Middle state i = {mid}: try k = {optL}..{hi}.',
		better: 'k = {k}: dp[{pg}][{k}] + cost({l}, {mid}) = {p} + {c} = {cand} < best {old}: new best k = {k}.',
		worse: 'k = {k}: dp[{pg}][{k}] + cost({l}, {mid}) = {p} + {c} = {cand}, not below best {old}: keep k = {bk}.',
		found: 'dp[{g}][{mid}] = {v} with opt = {bk}. Left states {left}..{lm} search only k ≤ {bk}; right states {rm}..{right} only k ≥ {bk}.',
		foundL: 'dp[{g}][{mid}] = {v} with opt = {bk}. Left states {left}..{lm} search only k ≤ {bk}.',
		foundR: 'dp[{g}][{mid}] = {v} with opt = {bk}. Right states {rm}..{right} search only k ≥ {bk}.',
		foundLeaf: 'dp[{g}][{mid}] = {v} with opt = {bk}. No states left in this call.',
		layerDone: 'Layer g = {g} done: opt[{g}] = [{opts}] never decreases. {scanned} candidates instead of {full}.',
		done: 'Answer dp[{K}][{n}] = {v}. Divide and conquer evaluated {calls} candidates; the full scan needs {full}.',
	},
	vi: {
		first: 'Tầng g = 1: một cabin chở người 1..i, nên dp[1][i] = cost(1, i) = [{row}].',
		layer: 'Tầng g = {g}: tính dp[{g}][{g}..{n}] từ tầng {pg}. Mọi điểm chia tốt nhất nằm trong {lo}..{hi} (mỗi nhóm cần ít nhất một người).',
		call: 'Lời gọi: trạng thái i = {left}..{right}, điểm chia k = {optL}..{optR}. Trạng thái giữa i = {mid}: thử k = {optL}..{hi}.',
		better: 'k = {k}: dp[{pg}][{k}] + cost({l}, {mid}) = {p} + {c} = {cand} < tốt nhất {old}: k tốt nhất mới = {k}.',
		worse: 'k = {k}: dp[{pg}][{k}] + cost({l}, {mid}) = {p} + {c} = {cand}, không nhỏ hơn {old}: giữ k = {bk}.',
		found: 'dp[{g}][{mid}] = {v} với opt = {bk}. Các trạng thái trái {left}..{lm} chỉ tìm k ≤ {bk}; các trạng thái phải {rm}..{right} chỉ tìm k ≥ {bk}.',
		foundL: 'dp[{g}][{mid}] = {v} với opt = {bk}. Các trạng thái trái {left}..{lm} chỉ tìm k ≤ {bk}.',
		foundR: 'dp[{g}][{mid}] = {v} với opt = {bk}. Các trạng thái phải {rm}..{right} chỉ tìm k ≥ {bk}.',
		foundLeaf: 'dp[{g}][{mid}] = {v} với opt = {bk}. Lời gọi này không còn trạng thái nào khác.',
		layerDone: 'Xong tầng g = {g}: opt[{g}] = [{opts}] không bao giờ giảm. {scanned} ứng viên thay vì {full}.',
		done: 'Đáp án dp[{K}][{n}] = {v}. Chia để trị xét {calls} ứng viên; duyệt hết cần {full}.',
	},
};

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	const L = {
		en: {
			active: 'state being computed (the middle)',
			visited: 'dp[g − 1][k] being tried',
			range: 'split window k = opt_left..min(mid − 1, opt_right)',
			candidate: 'states of the current call',
			done: 'opt found',
			muted: 'impossible (fewer people than gondolas)',
		},
		vi: {
			active: 'trạng thái đang tính (ở giữa)',
			visited: 'dp[g − 1][k] đang thử',
			range: 'cửa sổ điểm chia k = opt_left..min(mid − 1, opt_right)',
			candidate: 'các trạng thái của lời gọi hiện tại',
			done: 'đã tìm được opt',
			muted: 'không thể (ít người hơn số cabin)',
		},
	}[lang];
	return (['active', 'visited', 'range', 'candidate', 'done', 'muted'] as Mark[]).map((m) => ({ mark: m, label: L[m as keyof typeof L] }));
}

/* ------------------------------------------------------------------ generator */

const show = (v: number) => (v === Infinity ? '∞' : v);

/** Steps of partition_dp(n, K, cost) on the matrix u (n <= 7, K <= 4 for a readable player). */
export function* dncSteps(u: number[][], K: number): Generator<Step<DpTableState>> {
	const n = u.length;
	const cost = pairCost(u);
	const dp = Array.from({ length: K + 1 }, () => Array<number>(n + 1).fill(Infinity));
	const opt = Array.from({ length: K + 1 }, () => Array<number | null>(n + 1).fill(null));
	const doneOpt = new Set<string>(); // "g,i" of opt cells already found
	let calls = 0;
	const rowOf = (g: number) => g - 1; // dp row
	const optRow = (g: number) => K + g - 2; // opt row, g >= 2
	const rowHeaders = [...Array.from({ length: K }, (_, g) => `dp[${g + 1}]`), ...Array.from({ length: Math.max(0, K - 1) }, (_, g) => `opt[${g + 2}]`)];
	const colHeaders = Array.from({ length: n + 1 }, (_, i) => i);
	function snap(extra: Partial<DpTableState> & { winL?: number; winR?: number; g?: number; left?: number; right?: number }): DpTableState {
		const cells: (string | number | null)[][] = [];
		for (let g = 1; g <= K; g++)
			cells.push(dp[g].map((v, i) => (i < g ? '∞' : v === Infinity ? null : v)));
		for (let g = 2; g <= K; g++) cells.push(opt[g].map((v, i) => (i < g ? '' : v)));
		const muted: Cell[] = [];
		for (let g = 1; g <= K; g++) for (let i = 0; i < g && i <= n; i++) muted.push([rowOf(g), i]);
		for (let g = 2; g <= K; g++) for (let i = 0; i < g && i <= n; i++) muted.push([optRow(g), i]);
		const marks: Record<string, Mark> = {};
		for (const key of doneOpt) {
			const [g, i] = key.split(',').map(Number);
			marks[`${optRow(g)},${i}`] = 'done';
		}
		const { winL, winR, g, left, right } = extra;
		if (g !== undefined && left !== undefined && right !== undefined)
			for (let i = left; i <= right; i++) if (!(`${optRow(g)},${i}` in marks)) marks[`${rowOf(g)},${i}`] = 'candidate';
		if (g !== undefined && winL !== undefined && winR !== undefined) for (let k = winL; k <= winR; k++) marks[`${rowOf(g - 1)},${k}`] = 'range';
		for (const r of extra.reads ?? []) delete marks[`${r.at[0]},${r.at[1]}`]; // a read shows as read, not as window
		return { cells, rowHeaders, colHeaders, corner: 'g \\ i', muted, marks, active: extra.active ?? null, reads: extra.reads ?? [], arrows: extra.arrows };
	}
	for (let i = 1; i <= n; i++) dp[1][i] = cost(1, i);
	calls += n;
	yield {
		state: snap({}),
		line: LINES.first,
		msg: 'first',
		vars: { g: 1 },
		args: { row: dp[1].slice(1).join(', ') },
	};
	for (let g = 2; g <= K; g++) {
		yield {
			state: snap({ g, left: g, right: n, winL: g - 1, winR: n - 1 }),
			line: LINES.layer,
			msg: 'layer',
			vars: { g },
			args: { g, pg: g - 1, n, lo: g - 1, hi: n - 1 },
		};
		let scannedLayer = 0;
		function* rec(left: number, right: number, oL: number, oR: number): Generator<Step<DpTableState>> {
			if (left > right) return;
			const mid = Math.floor((left + right) / 2);
			const hi = Math.min(mid - 1, oR);
			const base = { g, left, right, winL: oL, winR: hi };
			yield {
				state: snap({ ...base, active: [rowOf(g), mid] }),
				line: LINES.mid,
				msg: 'call',
				vars: { g, left, right, opt_left: oL, opt_right: oR, mid },
				args: { left, right, optL: oL, optR: oR, mid, hi },
			};
			let best = Infinity;
			let bk = oL;
			for (let k = oL; k <= hi; k++) {
				calls++;
				scannedLayer++;
				const p = dp[g - 1][k];
				const c = cost(k + 1, mid);
				const cand = p + c;
				const old = best;
				const better = cand < best;
				if (better) (best = cand), (bk = k);
				const read: DpRead = { at: [rowOf(g - 1), k], label: `+${c}`, chosen: better };
				yield {
					state: snap({ ...base, active: [rowOf(g), mid], reads: [read] }),
					line: better ? LINES.better : LINES.cand,
					msg: better ? 'better' : 'worse',
					vars: { g, mid, k, cand, best, best_k: bk },
					args: { k, pg: g - 1, l: k + 1, mid, p, c, cand, old: show(old), bk },
				};
			}
			dp[g][mid] = best;
			opt[g][mid] = bk;
			doneOpt.add(`${g},${mid}`);
			yield {
				state: snap({
					g,
					left,
					right,
					active: [rowOf(g), mid],
					reads: [{ at: [rowOf(g - 1), bk], chosen: true, label: `+${cost(bk + 1, mid)}` }],
				}),
				line: LINES.found,
				msg: left < mid ? (mid < right ? 'found' : 'foundL') : mid < right ? 'foundR' : 'foundLeaf',
				vars: { g, mid, 'cur[mid]': best, 'opt[mid]': bk },
				args: { g, mid, v: best, bk, left, right, lm: mid - 1, rm: mid + 1 },
			};
			yield* rec(left, mid - 1, oL, bk);
			yield* rec(mid + 1, right, bk, oR);
		}
		yield* rec(g, n, g - 1, n - 1);
		let full = 0;
		for (let i = g; i <= n; i++) full += i - g + 1;
		yield {
			state: snap({}),
			line: LINES.layer,
			msg: 'layerDone',
			vars: { g, scanned: scannedLayer },
			args: { g, opts: opt[g].slice(g).join(', '), scanned: scannedLayer, full },
		};
	}
	const answer = dp[K][n];
	const path: Cell[] = [[rowOf(K), n]];
	yield {
		state: { ...snap({}), path },
		line: LINES.ret,
		msg: 'done',
		vars: { answer },
		args: { K, n, v: answer, calls: calls - n, full: fullCandidates(n, K) },
	};
}

/** Parse the visualizer input: a matrix as rows separated by "/" (as in the samples). */
export function parseMatrix(s: string): number[][] | null {
	const rows = s
		.split('/')
		.map((r) => r.trim())
		.filter(Boolean)
		.map((r) => r.split(/[\s,]+/).map(Number));
	const n = rows.length;
	if (n < 1 || n > 7) return null;
	for (let i = 0; i < n; i++) {
		if (rows[i].length !== n) return null;
		for (let j = 0; j < n; j++) {
			const v = rows[i][j];
			if (!Number.isInteger(v) || v < 0 || v > 9) return null;
			if (i === j && v !== 0) return null;
		}
	}
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rows[i][j] !== rows[j][i]) return null;
	return rows;
}

export const showMatrix = (u: number[][]) => u.map((r) => r.join(' ')).join(' / ');
