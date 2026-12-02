/**
 * Static figures of the DP Foundations page (EN and VI), computed from min-coins.ts: the overview (naive
 * recursion tree with its repeated calls, then the memoized tree), the worked-example table steps (picked
 * from the same generator the visualizer plays) and the "each coin once" counterexample. Every number the
 * prose prints is asserted by figures.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { RecursionTreeState } from '../engines/recursion-tree/recursion-tree';
import { coinTable, coinTree, EXAMPLE, INF, minCoinsOnce, minCoinsTable, show } from './min-coins';

/** F1: the naive recursion best(6) for coins 1 3 4, repeated calls purple (last step of the generator). */
export function naiveTree(): Step<RecursionTreeState>[] {
	return collect(coinTree(EXAMPLE.coins, EXAMPLE.X, false));
}

/** F1 (second half): the memoized best(6). */
export function memoTree(): Step<RecursionTreeState>[] {
	return collect(coinTree(EXAMPLE.coins, EXAMPLE.X, true));
}

/** All steps of the worked example (coins 1 3 4, x = 6), shared by the step figures. */
export function workedSteps(lang: Lang): Step<DpTableState>[] {
	return collect(coinTable(EXAMPLE.coins, EXAMPLE.X, lang));
}

/** Indices of the steps shown in the worked example. */
export function workedFigureSteps() {
	const s = workedSteps('en');
	const at = (x: number) => s.findIndex((st) => st.msg === 'tb.cell' && st.vars?.x === x);
	return { total: s.length, init: 0, x1: at(1), x3: at(3), x4: at(4), x5: at(5), x6: at(6), answer: s.length - 1 };
}

const T = {
	en: { truth: 'true answer (each coin once)', wrong: 'the 1D DP is wrong here' },
	vi: { truth: 'đáp án đúng (mỗi đồng một lần)', wrong: 'DP một chiều sai ở đây' },
} as const;

/**
 * F4: coins 1 3 4, each usable at most once. The table of the page (state = x only) still says dp[6] = 2
 * by reading dp[3], which already contains the coin 3; the true answers (subsets) differ at x = 2 and 6.
 */
export function onceCounterexample(lang: Lang) {
	const t = T[lang];
	const { coins, X } = EXAMPLE;
	const dp = minCoinsTable(coins, X);
	const truth = minCoinsOnce(coins, X);
	const wrongAt = dp.map((v, x) => (v !== truth[x] ? x : -1)).filter((x) => x >= 0);
	const marks: Record<string, Mark | undefined> = {};
	for (const x of wrongAt) {
		marks[`0,${x}`] = 'done';
		marks[`1,${x}`] = 'bad';
	}
	const state: DpTableState = {
		cells: [truth.map(show), dp.map(show)],
		rowHeaders: [lang === 'en' ? 'true' : 'đúng', 'dp'],
		colHeaders: Array.from({ length: X + 1 }, (_, x) => x),
		corner: 'x',
		arrows: [{ from: [1, 3], to: [1, 6], label: 'c=3', mark: 'bad' }],
		marks,
	};
	return {
		state,
		legend: [
			{ mark: 'bad' as Mark, label: t.wrong },
			{ mark: 'done' as Mark, label: t.truth },
		],
		wrongAt,
		dp6: dp[6],
		truth6: truth[6] === INF ? '∞' : truth[6],
	};
}
