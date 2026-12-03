/**
 * Static figures and printed numbers of the Interval DP page (EN and VI import the same functions).
 * Step figures are steps of mergeSteps (the template's merge_cost lines) picked by their message;
 * the overview is a hand-built dp-table state computed from mergeCost; the counterexample draws two merge
 * trees with the kit TreeView. figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, greedyMerge, mergeCost, mergeSteps, splitCount, tableBytes, catalan } from './interval-dp';

export const steps = (): Step<DpTableState>[] => collect(mergeSteps(EXAMPLE));

/** Indices of the step figures in steps(). */
export function stepIndex(S: Step<DpTableState>[] = steps()) {
	const find = (msg: string, l: number, r: number, k?: number) =>
		S.findIndex((s) => s.msg === msg && s.vars?.l === l && s.vars?.r === r && (k === undefined || s.vars?.k === k));
	return {
		len2: find('set', 3, 4),
		set13: find('set', 1, 3),
		k1: find('worse', 1, 4, 1) >= 0 ? find('worse', 1, 4, 1) : find('better', 1, 4, 1),
		k2: find('better', 1, 4, 2),
		k3: find('worse', 1, 4, 3),
		end: S.length - 1,
	};
}

/** Overview: dp[1][4] of the worked example reads the pairs (dp[1][k], dp[k+1][4]) for k = 1, 2, 3. */
export function overview(lang: Lang): { state: DpTableState; caption: string } {
	const n = EXAMPLE.length;
	const { dp, opt } = mergeCost(EXAMPLE);
	const cells = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j < i ? '–' : j === n - 1 && i === 0 ? null : dp[i + 1][j + 1])));
	const muted: [number, number][] = [];
	for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) muted.push([i, j]);
	const best = opt[1][n];
	const reads = [];
	for (let k = 1; k < n; k++) {
		reads.push({ at: [0, k - 1] as [number, number] });
		reads.push({ at: [k, n - 1] as [number, number] });
	}
	// Only the best split's pair gets arrows (six arrows would hide the cells); the caption names the other pairs.
	const arrows = [
		{ from: [0, best - 1] as [number, number], to: [0, n - 1] as [number, number], label: `k=${best}`, mark: 'done' as Mark },
		{ from: [best, n - 1] as [number, number], to: [0, n - 1] as [number, number], label: `k=${best}`, mark: 'done' as Mark },
	];
	const caption = {
		en: `dp[1][4] = min over k of dp[1][k] + dp[k+1][4] + sum(1, 4): the cells to its left in row 1 pair with the cells below it in column 4 (k = 1: 0 and 14, k = 2: 6 and 6, k = 3: 13 and 0). Every one of them is a shorter interval, so filling by length makes them ready. Best: k = ${best} (arrows).`,
		vi: `dp[1][4] = min theo k của dp[1][k] + dp[k+1][4] + sum(1, 4): các ô bên trái nó trong hàng 1 ghép cặp với các ô bên dưới nó trong cột 4 (k = 1: 0 và 14, k = 2: 6 và 6, k = 3: 13 và 0). Mỗi ô là một đoạn ngắn hơn, nên điền theo độ dài thì chúng đã sẵn sàng. Tốt nhất: k = ${best} (mũi tên).`,
	}[lang];
	return {
		state: { cells, rowHeaders: [1, 2, 3, 4], colHeaders: [1, 2, 3, 4], corner: 'l \\ r', title: `a = [${EXAMPLE.join(', ')}]`, active: [0, n - 1], reads, arrows, muted },
		caption,
	};
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'dp[1][4], the cell being computed' },
				{ mark: 'visited', label: 'shorter intervals it reads' },
				{ mark: 'done', label: 'arrows of the best split' },
				{ mark: 'muted', label: 'l > r: not an interval' },
			]
		: [
				{ mark: 'active', label: 'dp[1][4], ô đang tính' },
				{ mark: 'visited', label: 'các đoạn ngắn hơn được đọc' },
				{ mark: 'done', label: 'mũi tên của điểm chia tốt nhất' },
				{ mark: 'muted', label: 'l > r: không phải đoạn' },
			];
}

export interface MergeTreeNode {
	id: number;
	parent: number | null;
	label: number;
	sub?: string;
	mark?: Mark;
}

/** Merge trees for the counterexample: the optimal one ((3 3) (2 4)) and the greedy one ((3 (3 2)) 4). */
export function counterTrees(lang: Lang): { optimal: MergeTreeNode[]; greedy: MergeTreeNode[]; optCost: number; greedyCost: number; optCaption: string; greedyCaption: string } {
	const cost = lang === 'en' ? 'cost' : 'chi phí';
	const leaf = (id: number, parent: number, i: number): MergeTreeNode => ({ id, parent, label: EXAMPLE[i - 1], sub: `a[${i}]` });
	const optimal: MergeTreeNode[] = [
		{ id: 0, parent: null, label: 12, sub: `${cost} 12`, mark: 'done' },
		{ id: 1, parent: 0, label: 6, sub: `${cost} 6`, mark: 'done' },
		{ id: 2, parent: 0, label: 6, sub: `${cost} 6`, mark: 'done' },
		leaf(3, 1, 1),
		leaf(4, 1, 2),
		leaf(5, 2, 3),
		leaf(6, 2, 4),
	];
	const greedy: MergeTreeNode[] = [
		{ id: 0, parent: null, label: 12, sub: `${cost} 12` },
		{ id: 1, parent: 0, label: 8, sub: `${cost} 8` },
		leaf(2, 0, 4),
		leaf(3, 1, 1),
		{ id: 4, parent: 1, label: 5, sub: `${cost} 5`, mark: 'bad' },
		leaf(5, 4, 2),
		leaf(6, 4, 3),
	];
	const optCost = mergeCost(EXAMPLE).dp[1][4];
	const greedyCost = greedyMerge(EXAMPLE).cost;
	return {
		optimal,
		greedy,
		optCost,
		greedyCost,
		optCaption: lang === 'en' ? `Optimal (interval DP): 6 + 6 + 12 = ${optCost}` : `Tối ưu (QHĐ đoạn): 6 + 6 + 12 = ${optCost}`,
		greedyCaption:
			lang === 'en'
				? `Greedy "cheapest pair first" merges 3 + 2 = 5 first (red): 5 + 8 + 12 = ${greedyCost}`
				: `Tham lam "cặp rẻ nhất trước" gộp 3 + 2 = 5 trước (đỏ): 5 + 8 + 12 = ${greedyCost}`,
	};
}

/** Numbers of How Far It Scales. */
export function scaleRows() {
	return [10, 100, 400, 1000, 2000, 5000].map((n) => ({ n, splits: splitCount(n), bytes: tableBytes(n) }));
}
export const catalanOf = (n: number) => catalan(n - 1);
