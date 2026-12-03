/**
 * Figures and printed numbers of the Open-Groups DP page (EN and VI import the same functions).
 * open-groups.test.ts asserts every number the text prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, paidInInputOrder, stepsFor } from './open-groups';

const T = {
	en: { teamA: 'team A', teamB: 'team B', teamC: 'team C (alone)', paidL: 'gap actually paid', bad: 'negative payment', one: 'one team of all three', skills: 'skills, sorted (letter = team)', open: 'teams open after it', gap: 'gap to the next skill', paid: 'paid = open × gap', total: 'sum of paid', pen: 'sum of max − min', input: 'skills in input order', step: 'gap paid by the open team', real: 'real max − min', got: 'gaps add up to' },
	vi: { teamA: 'đội A', teamB: 'đội B', teamC: 'đội C (một mình)', paidL: 'khoảng cách thực sự phải trả', bad: 'khoản trả âm', one: 'một đội gồm cả ba', skills: 'kỹ năng đã sắp (chữ = đội)', open: 'số đội mở sau nó', gap: 'khoảng cách tới kỹ năng sau', paid: 'trả = số đội mở × khoảng cách', total: 'tổng đã trả', pen: 'tổng max − min', input: 'kỹ năng theo thứ tự đầu vào', step: 'khoảng cách đội đang mở trả', real: 'max − min thật', got: 'cộng các khoảng cách' },
} as const;

/** Overview: one division of six coders, its teams as brackets, and the gap payments that add up to its penalty. */
export const OVERVIEW = { t: [1, 2, 4, 4, 7, 9], team: ['A', 'B', 'A', 'B', 'A', 'C'] };
export function decomposition() {
	const { t, team } = OVERVIEW;
	const names = [...new Set(team)];
	const span = names.map((k) => {
		const idx = team.flatMap((x, i) => (x === k ? [i] : []));
		return { k, from: idx[0], to: idx[idx.length - 1], pen: t[idx[idx.length - 1]] - t[idx[0]] };
	});
	const open = t.slice(0, -1).map((_, i) => span.filter((s) => s.from <= i && s.to > i).length);
	const gap = t.slice(0, -1).map((v, i) => t[i + 1] - v);
	const paid = open.map((o, i) => o * gap[i]);
	return { span, open, gap, paid, total: paid.reduce((a, b) => a + b, 0), penalty: span.reduce((a, s) => a + s.pen, 0) };
}
export function overviewFrame(lang: Lang): ApFrame {
	const tx = T[lang];
	const d = decomposition();
	const markOf: Record<string, Mark> = { A: 'visited', B: 'candidate', C: 'muted' };
	return {
		rows: [
			{
				title: tx.skills,
				values: [...OVERVIEW.t],
				subs: [...OVERVIEW.team],
				marks: Object.fromEntries(OVERVIEW.team.map((k, i) => [i, markOf[k]])),
				brackets: d.span.map((s) => ({ from: s.from, to: s.to, label: `${s.k}: ${s.pen}`, mark: markOf[s.k] })),
			},
			{ title: tx.open, values: [...d.open, ''], indexBase: null },
			{ title: tx.gap, values: [...d.gap, ''], indexBase: null },
			{ title: tx.paid, values: [...d.paid, ''], indexBase: null, marks: Object.fromEntries(d.paid.map((p, i) => [i, p ? ('done' as Mark) : undefined])) },
		],
		stats: [
			{ label: tx.total, value: d.total, mark: 'done' },
			{ label: tx.pen, value: d.span.map((s) => s.pen).join(' + ') + ` = ${d.penalty}` },
		],
		legend: [
			{ mark: 'visited', label: tx.teamA },
			{ mark: 'candidate', label: tx.teamB },
			{ mark: 'muted', label: tx.teamC },
			{ mark: 'done', label: tx.paidL },
		],
	};
}

/** Counterexample: skip the sort. Skills 2 5 3 in input order, all three in one team. */
export const UNSORTED = [2, 5, 3];
export function unsortedNumbers() {
	const g = [0, 1, 2];
	return { paid: paidInInputOrder(UNSORTED, g), real: Math.max(...UNSORTED) - Math.min(...UNSORTED), steps: [UNSORTED[1] - UNSORTED[0], UNSORTED[2] - UNSORTED[1]] };
}
export function unsortedFrame(lang: Lang): ApFrame {
	const tx = T[lang];
	const u = unsortedNumbers();
	return {
		rows: [
			{ title: tx.input, values: [...UNSORTED], marks: { 0: 'visited', 1: 'visited', 2: 'visited' }, brackets: [{ from: 0, to: 2, label: `${tx.real} ${u.real}`, mark: 'visited' }] },
			{ title: tx.step, values: [...u.steps.map((s) => (s > 0 ? `+${s}` : `${s}`)), ''], indexBase: null, marks: { 1: 'bad' } },
		],
		stats: [
			{ label: tx.got, value: u.paid, mark: 'bad' },
			{ label: tx.real, value: u.real, mark: 'done' },
		],
		legend: [
			{ mark: 'visited', label: tx.one },
			{ mark: 'bad', label: tx.bad },
		],
	};
}

/** Step indices of the worked example (the sample), found by message, never hard-coded. */
export function workedSteps() {
	const s = stepsFor(EXAMPLE.t, EXAMPLE.X, 'en');
	const all = (msg: string) => s.flatMap((x, i) => (x.msg === msg ? [i] : []));
	return { total: s.length, init: 0, first: all('first')[0], gaps: all('gap'), places: all('place'), answer: s.length - 1 };
}

/** How Far It Scales: Bell numbers (all divisions) against the DP's n^2 * X cell visits. */
export function bell(n: number): bigint {
	let row = [1n];
	for (let i = 0; i < n; i++) {
		const next = [row[row.length - 1]];
		for (const v of row) next.push(next[next.length - 1] + v);
		row = next;
	}
	return row[0];
}
export function scaleRows() {
	return [10, 20, 100].map((n) => ({ n, divisions: bell(n), dp: n * n * 5000 }));
}
/** Memory at the real limits: two layers of (n + 2) x (X + 1) long long. */
export const memoryBytes = (n = 100, X = 5000) => 2 * (n + 2) * (X + 1) * 8;
