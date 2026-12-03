/**
 * Figures and printed numbers of the "greedy with regret" section (Heaps And Ordered Sets). Step figures are frames of
 * the regret demo on the CSES 3402 sample gaps; the pairing figure shows the chosen pairs as brackets over the sorted
 * numbers. regret.test.ts asserts every printed number.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, regretRun, regretSteps, SAMPLE_X } from './regret';

/** Step indices of the worked example (found by message, never hard-coded). */
export function regretWorkedSteps() {
	const s = collect(regretSteps(EXAMPLE, 'en'));
	const all = (msg: string) => s.flatMap((x, i) => (x.msg === msg ? [i] : []));
	return { total: s.length, takes: all('take'), regrets: all('takeRegret'), merges: all('merge'), ends: all('mergeEnd'), done: s.length - 1 };
}

/** Minimum cost of k disjoint pairs by trying every set of pairs (brute force, n <= 10). */
export function pairsBrute(x: number[]): number[] {
	const n = x.length;
	const best = Array<number>(Math.floor(n / 2) + 1).fill(Infinity);
	const rec = (i: number, used: number, k: number, c: number) => {
		if (i === n) return void (best[k] = Math.min(best[k], c));
		if ((used >> i) & 1) return rec(i + 1, used, k, c);
		rec(i + 1, used, k, c);
		for (let j = i + 1; j < n; j++) if (!((used >> j) & 1)) rec(i + 1, used | (1 << j), k + 1, c + Math.abs(x[i] - x[j]));
	};
	rec(0, 0, 0, 0);
	return best.slice(1);
}

const T = {
	en: { sorted: 'sorted numbers, brackets = pairs', gaps: 'gap to the next number', pair: 'paired', gap: 'chosen gap', cost: 'cost for k' },
	vi: { sorted: 'các số đã sắp, ngoặc = cặp', gaps: 'khoảng cách tới số kế tiếp', pair: 'được ghép', gap: 'khoảng cách được chọn', cost: 'chi phí với k' },
} as const;

/** The sample's optimal pairing for a given k, read from the greedy's chosen gaps. */
export function pairingFrame(lang: Lang, k: number): ApFrame {
	const t = T[lang];
	const s = [...SAMPLE_X].sort((p, q) => p - q);
	const ev = regretRun(EXAMPLE).events[k - 1];
	const chosen = ev.chosen;
	const brackets = chosen.flatMap((c, i) => (c ? [{ from: i, to: i + 1, label: String(s[i + 1] - s[i]), mark: 'done' as Mark }] : []));
	const marks: Record<number, Mark | undefined> = {};
	chosen.forEach((c, i) => c && ((marks[i] = 'done'), (marks[i + 1] = 'done')));
	return {
		rows: [
			{ title: t.sorted, values: s, marks, brackets },
			{ title: t.gaps, values: [...EXAMPLE, ''], indexBase: null, marks: Object.fromEntries(chosen.map((c, i) => [i, c ? ('done' as Mark) : undefined])) },
		],
		stats: [{ label: `${t.cost} = ${k}`, value: ev.total, mark: 'done' }],
		legend: [
			{ mark: 'done', label: `${t.pair} / ${t.gap}` },
		],
	};
}

/** The counterexample of the plain greedy: gaps 5 1 5 (numbers 1 6 7 12). */
export const TRAP = [5, 1, 5];
export function plainGreedy(a: number[], k: number): number | null {
	const alive = a.map(() => true);
	let total = 0;
	for (let t = 0; t < k; t++) {
		let b = -1;
		alive.forEach((ok, i) => ok && (b < 0 || a[i] < a[b]) && (b = i));
		if (b < 0) return null;
		total += a[b];
		for (const j of [b - 1, b, b + 1]) if (j >= 0 && j < a.length) alive[j] = false;
	}
	return total;
}
