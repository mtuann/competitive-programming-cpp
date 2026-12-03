/**
 * Figures and printed numbers of the Probabilistic Analysis And Tail Bounds page (EN and VI import the same
 * functions). figures.test.ts asserts every number the prose prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, addF, exactDist, expected, fracText, pGreater, pairProb, quicksortSteps, variance, type Frac } from './quicksort';

type LegendItem = { mark: Mark; label: string };

/** The sample of CSES Inversion Probability. */
export const SAMPLE = [5, 2, 7];

const T = {
	en: {
		corner: 'a \\ b',
		pair: 'P(x_a > x_b), one indicator per pair a < b',
		notPair: 'not a pair a < b',
		rank: 'rank i \\ j',
		cmp: 'P(ranks i and j are compared) = 2 / (j − i + 1)',
		adjacent: 'adjacent ranks: always compared',
		far: 'the extreme pair (1, 5)',
		c: 'comparisons c',
		p: 'P(C = c)',
		tail: 'the tail C ≥ 10',
		mean: 'mean side',
	},
	vi: {
		corner: 'a \\ b',
		pair: 'P(x_a > x_b), một biến chỉ thị cho mỗi cặp a < b',
		notPair: 'không phải cặp a < b',
		rank: 'hạng i \\ j',
		cmp: 'P(hạng i và j được so sánh) = 2 / (j − i + 1)',
		adjacent: 'hai hạng liền nhau: luôn được so sánh',
		far: 'cặp xa nhất (1, 5)',
		c: 'số phép so sánh c',
		p: 'P(C = c)',
		tail: 'phần đuôi C ≥ 10',
		mean: 'phía trung bình',
	},
} as const;

/** F1 overview: the 3 x 3 matrix of pair probabilities for the sample, with the sum. */
export function overview(lang: Lang): { state: DpTableState; legend: LegendItem[]; pairs: string[]; total: Frac; decimal: string } {
	const n = SAMPLE.length;
	const cells: (string | null)[][] = [];
	const marks: Record<string, Mark | undefined> = {};
	const pairs: string[] = [];
	let total: Frac = [0, 1];
	for (let a = 0; a < n; a++) {
		const row: (string | null)[] = [];
		for (let b = 0; b < n; b++) {
			if (a < b) {
				const p = pGreater(SAMPLE[a], SAMPLE[b]);
				row.push(fracText(p));
				pairs.push(fracText(p));
				total = addF(total, p);
				marks[`${a},${b}`] = 'visited';
			} else {
				row.push('·');
				marks[`${a},${b}`] = 'muted';
			}
		}
		cells.push(row);
	}
	return {
		state: {
			cells,
			rowHeaders: SAMPLE.map((r, a) => `a=${a + 1} (r=${r})`),
			colHeaders: SAMPLE.map((r, b) => `b=${b + 1} (r=${r})`),
			corner: T[lang].corner,
			marks,
		},
		legend: [
			{ mark: 'visited', label: T[lang].pair },
			{ mark: 'muted', label: T[lang].notPair },
		],
		pairs,
		total,
		decimal: (total[0] / total[1]).toFixed(6),
	};
}

/** Step indices of the worked quicksort run (a = 4 1 5 3 2, seed 1) that the page shows. */
export function stepIndex() {
	const s = collect(quicksortSteps(EXAMPLE, 'en'));
	const all = (m: string) => s.map((x, i) => (x.msg === m ? i : -1)).filter((i) => i >= 0);
	return { pick1: all('pick')[0], place1: all('place')[0], place2: all('place')[1], end: s.length - 1, total: s.length };
}

/** Worked example, figure 3: the comparison probabilities of all pairs of ranks for n = 5. */
export function pairMatrix(lang: Lang, n = 5): { state: DpTableState; legend: LegendItem[]; sum: Frac } {
	const cells: (string | null)[][] = [];
	const marks: Record<string, Mark | undefined> = {};
	let sum: Frac = [0, 1];
	for (let i = 1; i <= n; i++) {
		const row: string[] = [];
		for (let j = 1; j <= n; j++) {
			if (i < j) {
				const p = pairProb(i, j);
				sum = addF(sum, p);
				row.push(fracText(p));
				if (j === i + 1) marks[`${i - 1},${j - 1}`] = 'done';
				if (i === 1 && j === n) marks[`${i - 1},${j - 1}`] = 'active';
			} else {
				row.push('·');
				marks[`${i - 1},${j - 1}`] = 'muted';
			}
		}
		cells.push(row);
	}
	return {
		state: {
			cells,
			rowHeaders: Array.from({ length: n }, (_, i) => i + 1),
			colHeaders: Array.from({ length: n }, (_, j) => j + 1),
			corner: T[lang].rank,
			marks,
		},
		legend: [
			{ mark: 'done', label: T[lang].adjacent },
			{ mark: 'active', label: T[lang].far },
		],
		sum,
	};
}

/** Worked example, figure 4: the exact distribution of C_5, with the tail C >= 10 in red. */
export function distTable(lang: Lang, n = 5, tailFrom = 10) {
	const d = [...exactDist(n).entries()].sort((x, y) => x[0] - y[0]);
	const marks: Record<string, Mark | undefined> = {};
	d.forEach(([c], k) => {
		if (c >= tailFrom) marks[`0,${k}`] = 'bad';
	});
	let tail: Frac = [0, 1];
	for (const [c, p] of d) if (c >= tailFrom) tail = addF(tail, p);
	const mu = expected(n);
	const v = variance(n);
	return {
		state: {
			cells: [d.map(([, p]) => fracText(p))],
			rowHeaders: [T[lang].p],
			colHeaders: d.map(([c]) => c),
			corner: T[lang].c,
			marks,
		} as DpTableState,
		legend: [{ mark: 'bad' as Mark, label: T[lang].tail }],
		dist: d.map(([c, p]) => [c, fracText(p)] as [number, string]),
		mean: mu,
		variance: v,
		tail: fracText(tail),
		tailValue: tail[0] / tail[1],
		markov: mu / tailFrom,
		chebyshev: v / (tailFrom - mu) ** 2,
	};
}

/** Numbers printed in How Far It Scales, the tail-bound comparison and the birthday section. */
export function numbers() {
	const n = 100000;
	const mu = expected(n);
	const sd = Math.sqrt(variance(n));
	// Bin(100, 1/2): P(X >= 75) by each bound and exactly.
	const N = 100;
	let exact = 0;
	const logC = (k: number) => {
		let s = 0;
		for (let i = 1; i <= k; i++) s += Math.log((N - k + i) / i);
		return s;
	};
	for (let k = 75; k <= N; k++) exact += Math.exp(logC(k) - N * Math.log(2));
	const muB = 50;
	const delta = 0.5;
	const chernoff = Math.exp(muB * (delta - (1 + delta) * Math.log(1 + delta)));
	const birthday = (m: number, M: number) => ({ upper: Math.min(1, (m * (m - 1)) / (2 * M)), lower: 1 - Math.exp((-m * (m - 1)) / (2 * M)) });
	return {
		quick: { n, mean: Math.round(mu), sd: Math.round(sd), perNLog2: mu / (n * Math.log2(n)), cheb: variance(n) / (mu / 2) ** 2 },
		coin: { markov: muB / 75, chebyshev: 25 / 625, chernoff, exact },
		birthday: {
			m1e5p1e9: birthday(1e5, 1e9 + 7),
			m1e5p61: birthday(1e5, 2 ** 61 - 1),
			m1e6p61: birthday(1e6, 2 ** 61 - 1),
			half1e9: Math.ceil(Math.sqrt(2 * Math.LN2 * (1e9 + 7))),
		},
		hiringH: (k: number) => {
			let h = 0;
			for (let i = 1; i <= k; i++) h += 1 / i;
			return h;
		},
	};
}
