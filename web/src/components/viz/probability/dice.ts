/**
 * Probability: the model behind the figures and the visualizer of the Probability page. The generator `diceDist`
 * mirrors templates/math/probability-distribution-dp.cpp line by line (advance_distribution, repeated_distribution,
 * probability_range, expectation_value) on a fair die with `k` faces thrown `n` times, on the dp-table engine:
 * row i = the distribution after i throws, column s = the sum (the table is indexed by the sum itself).
 * Values are exact fractions num / k^i, so every number the page prints is checked exactly.
 */
import template from '../../../../../templates/math/probability-distribution-dp.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';

/** The worked example: a four-sided die thrown twice, P(5 <= sum <= 6). */
export const EXAMPLE = { k: 4, n: 2, a: 5, b: 6 };
/** CSES 1725 sample: n = 2 fair dice, P(9 <= sum <= 10) = 7/36 = 0.194444. */
export const SAMPLE = { k: 6, n: 2, a: 9, b: 10 };
/** Visualizer limits: the table has n + 1 rows and n * k + 1 columns. */
export const LIMITS = { kMin: 2, kMax: 6, nMax: 3, colsMax: 13 };

export const CODE = [
	extractBlock(template, 'vector<T> advance_distribution'),
	extractBlock(template, 'vector<T> repeated_distribution'),
	extractBlock(template, 'T probability_range'),
	extractBlock(template, 'T expectation_value'),
].join('\n\n');

/* ------------------------------------------------------------------ exact numbers */

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** cnt[i][s] = number of sequences of i throws (faces 1..k) with sum s; probability = cnt / k^i. */
export function diceCounts(k: number, n: number): number[][] {
	const rows = [[1]];
	for (let i = 0; i < n; i++) {
		const cur = rows[i];
		const nxt = Array<number>(cur.length + k).fill(0);
		for (let s = 0; s < cur.length; s++) for (let f = 1; f <= k; f++) nxt[s + f] += cur[s];
		rows.push(nxt);
	}
	return rows;
}

/** Brute force: enumerate all k^n sequences. */
export function bruteRange(k: number, n: number, a: number, b: number): number {
	let hit = 0;
	const go = (i: number, sum: number) => {
		if (i === n) {
			if (a <= sum && sum <= b) hit++;
			return;
		}
		for (let f = 1; f <= k; f++) go(i + 1, sum + f);
	};
	go(0, 0);
	return hit / k ** n;
}

/** Reduced fraction text "p/q" (or "0", "1"). */
export function frac(p: number, q: number): string {
	if (p === 0) return '0';
	const g = gcd(p, q);
	return q / g === 1 ? String(p / g) : `${p / g}/${q / g}`;
}

/** The 4 x 4 grid of the worked example's outcomes: cell (x, y) = x + y (overview figure, brute force). */
export function outcomeGrid(k: number, a: number, b: number) {
	const sums = Array.from({ length: k }, (_, x) => Array.from({ length: k }, (_, y) => x + y + 2));
	const hits = sums.flat().filter((s) => a <= s && s <= b).length;
	return { sums, hits, total: k * k };
}

/* ------------------------------------------------------------------ legend */

/** Legend of the figures and the visualizer (the engine's default texts speak of 'computing' cells). */
export const legend = {
	en: [
		{ mark: 'active' as Mark, label: 'cur[s] being pushed' },
		{ mark: 'candidate' as Mark, label: 'cells that receive mass' },
		{ mark: 'range' as Mark, label: 'finished row' },
		{ mark: 'done' as Mark, label: 'sums in [a, b]' },
		{ mark: 'muted' as Mark, label: 'not reachable' },
	],
	vi: [
		{ mark: 'active' as Mark, label: 'cur[s] đang được đẩy đi' },
		{ mark: 'candidate' as Mark, label: 'ô nhận thêm khối lượng' },
		{ mark: 'range' as Mark, label: 'hàng đã chốt' },
		{ mark: 'done' as Mark, label: 'tổng trong [a, b]' },
		{ mark: 'muted' as Mark, label: 'không đạt được' },
	],
};

/* ------------------------------------------------------------------ messages */

export const messages: Messages = {
	en: {
		'pd.init': 'dist = [1]: before any throw the sum is 0 with probability 1 (row i = 0).',
		'pd.skip': 'cur[{s}] = 0: no probability mass sits at sum {s}, so the loop skips it.',
		'pd.push': 'cur[{s}] = {p}: each face d = 1..{k} moves {p} · 1/{k} = {q} to sum {s} + d (columns {lo}..{hi}). Face d = 0 has step[0] = 0 and adds nothing.',
		'pd.layer': 'After {i} throw(s) the row is final: {cells} values with total mass {total}. Mass is conserved.',
		'pd.range': 'P({a} ≤ sum ≤ {b}) = {terms} = {p} ≈ {dec}.',
		'pd.expect': 'E[sum] = Σ s · P(s) = {e}. Check: one throw averages {half}, and expectations add, so {n} · {half} = {e}.',
	},
	vi: {
		'pd.init': 'dist = [1]: trước lần gieo nào, tổng là 0 với xác suất 1 (hàng i = 0).',
		'pd.skip': 'cur[{s}] = 0: không có khối lượng xác suất ở tổng {s}, nên vòng lặp bỏ qua.',
		'pd.push': 'cur[{s}] = {p}: mỗi mặt d = 1..{k} chuyển {p} · 1/{k} = {q} sang tổng {s} + d (cột {lo}..{hi}). Mặt d = 0 có step[0] = 0 nên không cộng gì.',
		'pd.layer': 'Sau {i} lần gieo, hàng này đã chốt: {cells} giá trị với tổng khối lượng {total}. Khối lượng được bảo toàn.',
		'pd.range': 'P({a} ≤ tổng ≤ {b}) = {terms} = {p} ≈ {dec}.',
		'pd.expect': 'E[tổng] = Σ s · P(s) = {e}. Kiểm tra: một lần gieo trung bình {half}, và kỳ vọng cộng được, nên {n} · {half} = {e}.',
	},
};

/* ------------------------------------------------------------------ generator */

/**
 * Steps: init, then for each layer i one step per sum s of row i (push or skip) and one "layer done" step,
 * then the range sum and the expectation. The worked example (k = 4, n = 2) gives 11 steps.
 */
export function* diceDist(k: number, n: number, a: number, b: number, _lang: Lang = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const W = n * k;
	const den = (i: number) => k ** i;
	const num: (number | null)[][] = Array.from({ length: n + 1 }, () => Array<number | null>(W + 1).fill(null));
	const len = (i: number) => i * k + 1;
	const cellText = (i: number, s: number): string | number | null => {
		const v = num[i][s];
		if (v === null) return s < len(i) ? null : '';
		return v === 0 ? 0 : i === 0 ? String(v) : `${v}/${den(i)}`;
	};
	const cells = () => num.map((row, i) => row.map((_, s) => cellText(i, s)));
	const outside = (upTo: number): Cell[] => {
		const out: Cell[] = [];
		for (let i = 0; i <= upTo; i++) for (let s = len(i); s <= W; s++) out.push([i, s]);
		return out;
	};
	const base = {
		rowHeaders: Array.from({ length: n + 1 }, (_, i) => i),
		colHeaders: Array.from({ length: W + 1 }, (_, s) => s),
		corner: 'i \\ s',
	};
	const snap = (shown: number, extra: Partial<DpTableState> = {}): DpTableState => ({
		...base,
		cells: copyTable(cells()),
		muted: outside(shown),
		...extra,
	});

	num[0][0] = 1;
	yield { state: snap(0, { active: [0, 0] }), line: line('vector<T> dist(1, T(1));'), msg: 'pd.init', vars: { i: 0 } };

	for (let i = 0; i < n; i++) {
		for (let s = 0; s < len(i + 1); s++) num[i + 1][s] = 0;
		for (let s = 0; s < len(i); s++) {
			const v = num[i][s]!;
			if (v === 0) {
				yield { state: snap(i + 1, { active: [i, s], marks: { [`${i},${s}`]: 'muted' } }), line: line('if (cur[s] == T(0)) continue;'), msg: 'pd.skip', vars: { i, s, 'cur[s]': 0 }, args: { s } };
				continue;
			}
			const marks: Record<string, Mark | undefined> = {};
			for (let d = 1; d <= k; d++) {
				num[i + 1][s + d]! += v; // v / k^i * 1/k = v / k^(i+1)
				marks[`${i + 1},${s + d}`] = 'candidate';
			}
			const p = i === 0 ? String(v) : `${v}/${den(i)}`;
			yield {
				state: snap(i + 1, { active: [i, s], marks }),
				line: line('nxt[s + d] += cur[s] * step[d];'),
				msg: 'pd.push',
				vars: { i, s, 'cur[s]': p },
				args: { s, p, k, q: `${v}/${den(i + 1)}`, lo: s + 1, hi: s + k },
			};
		}
		const total = num[i + 1].reduce<number>((acc, x) => acc + (x ?? 0), 0);
		yield {
			state: snap(i + 1, { focusRow: i + 1 }),
			line: line('for (int i = 0; i < steps; ++i)'),
			msg: 'pd.layer',
			vars: { i: i + 1 },
			args: { i: i + 1, cells: len(i + 1), total: frac(total, den(i + 1)) },
		};
	}

	const lo = Math.max(a, 0);
	const hi = Math.min(b, W);
	const path: Cell[] = [];
	let hit = 0;
	const parts: string[] = [];
	for (let s = lo; s <= hi; s++) {
		path.push([n, s]);
		hit += num[n][s]!;
		parts.push(`${num[n][s]}/${den(n)}`);
	}
	yield {
		state: snap(n, { path }),
		line: line('for (int s = l; s <= r; ++s) ans += dist[s];'),
		msg: 'pd.range',
		vars: { l: a, r: b },
		args: { a, b, terms: parts.length ? parts.join(' + ') : '0', p: frac(hit, den(n)), dec: (hit / den(n)).toFixed(6) },
	};
	let ex = 0;
	for (let s = 0; s <= W; s++) ex += s * (num[n][s] ?? 0);
	yield {
		state: snap(n, { focusRow: n }),
		line: line('ans += T(s) * dist[s];'),
		msg: 'pd.expect',
		vars: { n },
		args: { e: frac(ex, den(n)), half: frac(k + 1, 2), n },
	};
}

/** Parse "k n a b" for the visualizer; null when invalid. */
export function parseDice(raw: string): { k: number; n: number; a: number; b: number } | null {
	const v = raw.trim().split(/[\s,;]+/).filter(Boolean).map(Number);
	if (v.length !== 4 || v.some((x) => !Number.isInteger(x))) return null;
	const [k, n, a, b] = v;
	if (k < LIMITS.kMin || k > LIMITS.kMax || n < 1 || n > LIMITS.nMax || n * k + 1 > LIMITS.colsMax) return null;
	if (a < 0 || b < a || b > n * k) return null;
	return { k, n, a, b };
}
