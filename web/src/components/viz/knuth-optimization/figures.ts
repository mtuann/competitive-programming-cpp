/**
 * Static figures and printed numbers of the Knuth Optimization page (EN and VI import the same functions).
 * Step figures are steps of knuthSteps (the template's knuth_interval_dp lines) picked by message and interval;
 * the overview and the counterexample are hand-built dp-table states computed from the model.
 * knuth.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpArrow, DpTableState } from '../engines/dp-table/dp-table';
import { COUNTER_MIN, EXAMPLE, fullScan, knuth, knuthSteps, minCost, sumCost } from './knuth';

export const steps = (): Step<DpTableState>[] => collect(knuthSteps(EXAMPLE));

/** Indices of the step figures in steps(). */
export function stepIndex(S: Step<DpTableState>[] = steps()) {
	const find = (msgs: string[], l: number, r: number, k?: number) =>
		S.findIndex((s) => msgs.includes(s.msg) && s.vars?.l === l && s.vars?.r === r && (k === undefined || s.vars?.k === k));
	return {
		len2: find(['set'], 4, 5),
		set13: find(['set'], 1, 3),
		win14: find(['window', 'windowSkip'], 1, 4),
		k14: find(['better', 'worse'], 1, 4, 2),
		win25: find(['window', 'windowSkip'], 2, 5),
		win15: find(['window', 'windowSkip'], 1, 5),
		end: S.length - 1,
	};
}

const tri = (n: number, val: (l: number, r: number) => string | null) =>
	Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j < i ? '–' : val(i + 1, j + 1))));
const lower = (n: number) => {
	const m: [number, number][] = [];
	for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) m.push([i, j]);
	return m;
};
const head = (n: number) => ({
	rowHeaders: Array.from({ length: n }, (_, i) => i + 1),
	colHeaders: Array.from({ length: n }, (_, j) => j + 1),
	corner: 'l \\ r',
});

/** Overview: dp[1][5] of the sample reads two opt values and tries ONE split instead of four. */
export function overview(lang: Lang): { state: DpTableState; caption: string } {
	const n = EXAMPLE.length;
	const { dp, opt } = knuth(n, sumCost(EXAMPLE));
	const cells = tri(n, (l, r) => (l === 1 && r === n ? null : `${dp[l][r]} (${opt[l][r]})`));
	const marks: Record<string, Mark> = {};
	// skipped splits k = 1, 3, 4: their cells (1,k) and (k+1,5), except the two window bounds
	for (const k of [1, 3, 4]) {
		marks[`0,${k - 1}`] = 'muted';
		marks[`${k},${n - 1}`] = 'muted';
	}
	marks['0,3'] = 'candidate'; // opt[1][4]
	marks['1,4'] = 'candidate'; // opt[2][5]
	marks['0,1'] = 'visited'; // dp[1][2]
	marks['2,4'] = 'visited'; // dp[3][5]
	const arrows: DpArrow[] = [
		{ from: [0, 3], to: [0, 4], label: `lo=${opt[1][4]}`, mark: 'candidate' },
		{ from: [1, 4], to: [0, 4], label: `hi=${opt[2][5]}`, mark: 'candidate' },
		{ from: [0, 1], to: [0, 4], label: 'k=2', mark: 'done' },
		{ from: [2, 4], to: [0, 4], label: 'k=2', mark: 'done' },
	];
	const caption = {
		en: `dp[1][5]: the plain DP tries k = 1, 2, 3, 4. Knuth reads opt[1][4] = ${opt[1][4]} and opt[2][5] = ${opt[2][5]} (purple), so the best split lies in [2, 2]: one candidate, dp[1][2] + dp[3][5] + 19 = ${dp[1][2]} + ${dp[3][5]} + 19 = ${dp[1][5]}. Gray: the cells of the skipped splits.`,
		vi: `dp[1][5]: DP thông thường thử k = 1, 2, 3, 4. Knuth đọc opt[1][4] = ${opt[1][4]} và opt[2][5] = ${opt[2][5]} (tím), nên điểm chia tốt nhất nằm trong [2, 2]: chỉ một ứng viên, dp[1][2] + dp[3][5] + 19 = ${dp[1][2]} + ${dp[3][5]} + 19 = ${dp[1][5]}. Xám: các ô của những điểm chia bị bỏ qua.`,
	}[lang];
	return { state: { ...head(n), title: `a = [${EXAMPLE.join(', ')}]`, cells, active: [0, n - 1], arrows, muted: lower(n), marks }, caption };
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'dp[1][5], being computed' },
				{ mark: 'candidate', label: 'opt bounds read' },
				{ mark: 'visited', label: 'the only split tried' },
				{ mark: 'muted', label: 'skipped, or l > r' },
			]
		: [
				{ mark: 'active', label: 'dp[1][5], ô đang tính' },
				{ mark: 'candidate', label: 'hai cận opt được đọc' },
				{ mark: 'visited', label: 'điểm chia duy nhất được thử' },
				{ mark: 'muted', label: 'bị bỏ qua, hoặc l > r' },
			];
}

/** Counterexample: cost = min(a[l..r]) on 1 3 4 2. The true opt[1][4] = 3 lies right of opt[2][4] = 2. */
export function counterexample(lang: Lang): { state: DpTableState; caption: string; truth: number; window: number } {
	const a = COUNTER_MIN;
	const n = a.length;
	const w = minCost(a);
	const full = fullScan(n, w);
	const kn = knuth(n, w);
	const cells = tri(n, (l, r) => `${full.dp[l][r]} (${full.opt[l][r]})`);
	const marks: Record<string, Mark> = { '1,3': 'candidate', '0,2': 'candidate' };
	const arrows: DpArrow[] = [
		{ from: [0, 2], to: [0, 3], label: `lo=${full.opt[1][3]}`, mark: 'candidate' },
		{ from: [1, 3], to: [0, 3], label: `hi=${full.opt[2][4]}`, mark: 'candidate' },
	];
	const caption = {
		en: `cost(l, r) = min(a[l..r]) on a = [1, 3, 4, 2] (full scan). dp[1][4] = ${full.dp[1][4]} is reached only at k = ${full.opt[1][4]} (red), outside the window [${full.opt[1][3]}, ${full.opt[2][4]}]; the window tries k = 2 only and returns ${kn.dp[1][4]}.`,
		vi: `cost(l, r) = min(a[l..r]) với a = [1, 3, 4, 2] (quét đủ). dp[1][4] = ${full.dp[1][4]} chỉ đạt tại k = ${full.opt[1][4]} (đỏ), ngoài cửa sổ [${full.opt[1][3]}, ${full.opt[2][4]}]; cửa sổ chỉ thử k = 2 và trả về ${kn.dp[1][4]}.`,
	}[lang];
	return {
		state: { ...head(n), title: 'a = [1, 3, 4, 2], cost = min', cells, active: null, bad: [[0, 3]], arrows, muted: lower(n), marks },
		caption,
		truth: full.dp[1][4],
		window: kn.dp[1][4],
	};
}

export function counterLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'candidate', label: 'window bounds' },
				{ mark: 'bad', label: 'opt outside the window' },
				{ mark: 'muted', label: 'l > r' },
			]
		: [
				{ mark: 'candidate', label: 'hai đầu cửa sổ' },
				{ mark: 'bad', label: 'opt nằm ngoài cửa sổ' },
				{ mark: 'muted', label: 'l > r' },
			];
}
