/**
 * Static figures and printed numbers of the Probability page (EN and VI), computed from dice.ts. The vitest file
 * figures.test.ts asserts every number the prose prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { diceCounts, diceDist, EXAMPLE, frac, outcomeGrid } from './dice';

const T = {
	en: { first: '1st \\ 2nd', inRange: 'sum in [5, 6]: counted', truth: 'true (no replacement)', dp: 'DP (sum only)', wrong: 'DP differs', right: 'DP agrees' },
	vi: { first: 'lần 1 \\ lần 2', inRange: 'tổng trong [5, 6]: được đếm', truth: 'đúng (không hoàn lại)', dp: 'DP (chỉ theo tổng)', wrong: 'DP sai', right: 'DP đúng' },
} as const;

/** F1: the 16 equally likely outcomes of two throws of a four-sided die; the 7 with sum 5 or 6 in green. */
export function overview(lang: Lang) {
	const { k, a, b } = EXAMPLE;
	const g = outcomeGrid(k, a, b);
	const marks: Record<string, Mark | undefined> = {};
	g.sums.forEach((row, x) => row.forEach((s, y) => (marks[`${x},${y}`] = a <= s && s <= b ? 'done' : undefined)));
	const state: DpTableState = {
		cells: g.sums,
		rowHeaders: Array.from({ length: k }, (_, x) => x + 1),
		colHeaders: Array.from({ length: k }, (_, y) => y + 1),
		corner: T[lang].first,
		marks,
	};
	return { state, legend: [{ mark: 'done' as Mark, label: T[lang].inRange }], hits: g.hits, total: g.total, p: frac(g.hits, g.total) };
}

/** Every step of the worked example (k = 4, n = 2, range [5, 6]). */
export function workedSteps(lang: Lang): Step<DpTableState>[] {
	const { k, n, a, b } = EXAMPLE;
	return collect(diceDist(k, n, a, b, lang));
}

/** Indices of the step figures. */
export function stepIndex() {
	const s = workedSteps('en');
	const push = (i: number, sv: number) => s.findIndex((st) => st.msg === 'pd.push' && st.vars?.i === i && st.vars?.s === sv);
	const layer = (i: number) => s.findIndex((st) => st.msg === 'pd.layer' && st.vars?.i === i);
	return {
		total: s.length,
		push0: push(0, 0),
		layer1: layer(1),
		skip: s.findIndex((st) => st.msg === 'pd.skip'),
		push12: push(1, 2),
		layer2: layer(2),
		range: s.findIndex((st) => st.msg === 'pd.range'),
		expect: s.findIndex((st) => st.msg === 'pd.expect'),
	};
}

/** Numbers the worked example prints: rows as numerators over 4^i, the answer 7/16 and E = 5. */
export function workedNumbers() {
	const { k, n, a, b } = EXAMPLE;
	const cnt = diceCounts(k, n);
	let hit = 0;
	for (let s = a; s <= b; s++) hit += cnt[n][s];
	let e = 0;
	cnt[n].forEach((c, s) => (e += s * c));
	return { row1: cnt[1], row2: cnt[2], den: k ** n, hit, p: frac(hit, k ** n), dec: hit / k ** n, mean: e / k ** n };
}

/** F4: draw twice from the cards {1, 2, 3} without replacement. The DP over the sum alone assumes the second draw
 * is again uniform on {1, 2, 3}; the true distribution differs at sums 2, 3, 5, 6. */
export function noReplacement(lang: Lang) {
	const cards = [1, 2, 3];
	const sums = [2, 3, 4, 5, 6];
	const truthCnt = sums.map(() => 0);
	for (const x of cards) for (const y of cards) if (x !== y) truthCnt[x + y - 2]++;
	const dpCnt = sums.map(() => 0);
	for (const x of cards) for (const y of cards) dpCnt[x + y - 2]++;
	const truth = truthCnt.map((c) => frac(c, 6));
	const dp = dpCnt.map((c) => frac(c, 9));
	const marks: Record<string, Mark | undefined> = {};
	sums.forEach((_, j) => {
		const same = truthCnt[j] * 9 === dpCnt[j] * 6;
		marks[`1,${j}`] = same ? 'done' : 'bad';
	});
	const state: DpTableState = { cells: [truth, dp], rowHeaders: [T[lang].truth, T[lang].dp], colHeaders: sums, corner: 's', marks };
	return {
		state,
		legend: [
			{ mark: 'bad' as Mark, label: T[lang].wrong },
			{ mark: 'done' as Mark, label: T[lang].right },
		],
		truth,
		dp,
		differAt: sums.filter((_, j) => truthCnt[j] * 9 !== dpCnt[j] * 6),
	};
}

/** How Far It Scales: inner-loop count of the solution, memory of the two layers, brute force size. */
export function scaling() {
	const ops = (n: number) => 18 * n * (n - 1) + 6 * n; // sum over throws of (6i + 1) sums times 6 faces
	const LD = 16; // sizeof(long double) with GCC on x86-64 (80-bit value padded to 16 bytes)
	const layerBytes = (n: number) => (6 * n + 1) * LD;
	return {
		ops100: ops(100),
		layer100: layerBytes(100),
		both100: 2 * layerBytes(100),
		brute100: 6 ** 100,
		rows: [100, 1000, 10000, 30000].map((n) => ({ n, ops: ops(n), bytes: 2 * layerBytes(n) })),
	};
}

/** Expected value modulo 998244353: E[one fair die] = 7/2 = 7 * 2^-1. */
export function modExample() {
	const MOD = 998244353n;
	const pw = (b: bigint, e: bigint): bigint => {
		let r = 1n;
		for (b %= MOD; e > 0n; e >>= 1n, b = (b * b) % MOD) if (e & 1n) r = (r * b) % MOD;
		return r;
	};
	const inv2 = pw(2n, MOD - 2n);
	const inv36 = pw(36n, MOD - 2n);
	return { inv2: Number(inv2), sevenHalves: Number((7n * inv2) % MOD), sevenOver36: Number((7n * inv36) % MOD) };
}

/** Candy Lottery sample (n = 2, k = 3): E[max] = sum over m of P(max >= m) = 22/9. */
export function candySample() {
	const n = 2, k = 3;
	let e = 0;
	const terms: string[] = [];
	for (let m = 1; m <= k; m++) {
		const p = 1 - ((m - 1) / k) ** n;
		e += p;
		terms.push(frac(k ** n - (m - 1) ** n, k ** n));
	}
	return { e, terms, dec: e.toFixed(6) };
}

/** Numbers of the brute force and precision paragraphs. */
export function precisionNumbers() {
	return {
		mcError: 0.5 / Math.sqrt(1e6), // Monte Carlo with 10^6 trials
		epsDouble: 2 ** -53,
		epsLong: 2 ** -64,
		pow100: 100 * Math.log10(6), // 6^-100 = 10^-77.8
		pow1000: 1000 * Math.log10(6), // 6^-1000 = 10^-778.2
		minDouble: Number.MIN_VALUE,
		sevenTimesInv2: modExample().sevenHalves,
	};
}

/** Expected throws of a fair die until two sixes in a row (Check Yourself): E0 = 1 + 5/6 E0 + 1/6 E1, E1 = 1 + 5/6 E0. */
export function twoSixes() {
	// E0 (1 - 5/6 - 5/36) = 7/6
	return (7 / 6) / (1 - 5 / 6 - 5 / 36);
}
