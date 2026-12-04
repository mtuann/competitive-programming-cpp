/**
 * Static figures of the Heuristic Optimization page (EN and VI), computed from model.ts and sa-demo.ts.
 * The worked-example figures are frames of the visualizer itself, picked by message so the page never types an index.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import { seeded } from '../kit/stepper/rng';
import type { ApBracket, ApFrame, ApRow } from '../engines/array-pointers/types';
import { MINI, State, bruteOptimum, gap, greedy, hillClimb, score, days, type Instance } from './model';
import { SA_EXAMPLE, saDemo } from './sa-demo';

const T = {
	en: {
		sRow: (i: number, c: number) => `s, type ${i + 1} (c = ${c})`,
		greedy: 'greedy, day by day',
		hill: 'hill climbing from the greedy',
		sa: 'best of the annealing',
		diff: 'day changed from the greedy',
		statG: 'greedy',
		statH: 'hill climbing',
		statA: 'annealing',
		statO: 'optimum (brute force)',
		before: (i: number) => `type ${i + 1}: days held, before`,
		after: (i: number) => `type ${i + 1}: days held, after`,
		held: 'day the type is held (0 and 9: sentinels)',
		moved: 'day 3',
		dS: 'Δ from s',
		dP: (i: number) => `Δ penalty, type ${i + 1}`,
		dTotal: 'Δ total',
	},
	vi: {
		sRow: (i: number, c: number) => `s, loại ${i + 1} (c = ${c})`,
		greedy: 'tham lam, từng ngày',
		hill: 'leo đồi từ lịch tham lam',
		sa: 'lịch tốt nhất của mô phỏng tôi luyện',
		diff: 'ngày khác lịch tham lam',
		statG: 'tham lam',
		statH: 'leo đồi',
		statA: 'tôi luyện',
		statO: 'tối ưu (vét cạn)',
		before: (i: number) => `loại ${i + 1}: các ngày tổ chức, trước`,
		after: (i: number) => `loại ${i + 1}: các ngày tổ chức, sau`,
		held: 'ngày tổ chức loại đó (0 và 9: lính canh)',
		moved: 'ngày 3',
		dS: 'Δ từ s',
		dP: (i: number) => `Δ phạt, loại ${i + 1}`,
		dTotal: 'Δ tổng',
	},
};

const sRows = (x: Instance, lang: Lang): ApRow[] =>
	x.c.map((c, i) => ({ title: T[lang].sRow(i, c), values: x.s.map((row) => row[i]), indexBase: null }));

function scheduleRow(title: string, t: number[], base: number[] | null, mark: Mark, indexBase: number | null = null): ApRow {
	return {
		title,
		values: t.map((v) => v + 1),
		marks: base ? Object.fromEntries(t.map((v, d) => [d, v !== base[d] ? mark : undefined])) : {},
		indexBase,
	};
}

/** The annealing run of the page (seed 25, T from 10 to 0.5, 40 iterations). */
export function exampleRun() {
	const steps = stepsOf(saDemo, SA_EXAMPLE, 'en');
	const last = steps.at(-1)!;
	return { steps, best: Number(last.vars!.best), current: Number(last.vars!.S) };
}

/** Overview: greedy, then hill climbing stuck at a local optimum, then the annealing at the optimum. */
export function overview(lang: Lang): ApFrame & { totals: { greedy: number; hill: number; anneal: number; opt: number }; schedules: number[][] } {
	const t = T[lang];
	const g = greedy(MINI);
	const h = hillClimb(MINI, g);
	const steps = stepsOf(saDemo, SA_EXAMPLE, lang);
	const bestRow = steps.at(-1)!.state.rows.at(-1)!;
	const a = bestRow.values.map((v) => Number(v) - 1);
	const opt = bruteOptimum(MINI);
	return {
		rows: [
			...sRows(MINI, lang),
			scheduleRow(t.greedy, g, null, 'candidate', 1),
			scheduleRow(t.hill, h.t, g, 'candidate'),
			scheduleRow(t.sa, a, g, 'candidate'),
		],
		stats: [
			{ label: t.statG, value: score(MINI, g) },
			{ label: t.statH, value: h.score },
			{ label: t.statA, value: score(MINI, a), mark: 'done' },
			{ label: t.statO, value: opt.score },
		],
		legend: [{ mark: 'candidate', label: t.diff }],
		totals: { greedy: score(MINI, g), hill: h.score, anneal: score(MINI, a), opt: opt.score },
		schedules: [g, h.t, a, opt.t],
	};
}

/** The delta of one change (day 3: type 1 -> type 2 on the greedy schedule) read off the gaps of two types. */
export const DELTA_MOVE = { d: 3, q: 1 };
export function deltaFigure(lang: Lang): ApFrame & { parts: { s: number; p: number; q: number; total: number; before: number; after: number } } {
	const t = T[lang];
	const D = days(MINI);
	const g = greedy(MINI);
	const p = g[DELTA_MOVE.d - 1];
	const q = DELTA_MOVE.q;
	const st = new State(MINI, g);
	const before = st.score;
	const listsBefore = st.daysOf.map((l) => [...l]);
	const total = st.change(DELTA_MOVE.d, q);
	const listsAfter = st.daysOf.map((l) => [...l]);
	const row = (title: string, type: number, list: number[]): ApRow => {
		const brackets: ApBracket[] = [];
		for (let k = 1; k < list.length; k++) {
			const gp = gap(list[k - 1], list[k]);
			if (gp > 0) brackets.push({ from: list[k - 1], to: list[k], label: `${MINI.c[type]}·${gp}` });
		}
		const marks: Record<number, Mark | undefined> = {};
		for (const d of list) marks[d] = d === 0 || d === D + 1 ? 'muted' : 'visited';
		if (list.includes(DELTA_MOVE.d)) marks[DELTA_MOVE.d] = 'active';
		return { title, values: Array.from({ length: D + 2 }, (_, d) => (list.includes(d) ? '●' : '·')), marks, brackets, indexBase: 0 };
	};
	const pen = (type: number, list: number[]) => list.slice(1).reduce((acc, v, k) => acc + MINI.c[type] * gap(list[k], v), 0);
	const dp = -(pen(p, listsAfter[p]) - pen(p, listsBefore[p]));
	const dq = -(pen(q, listsAfter[q]) - pen(q, listsBefore[q]));
	const ds = MINI.s[DELTA_MOVE.d - 1][q] - MINI.s[DELTA_MOVE.d - 1][p];
	return {
		rows: [row(t.before(p), p, listsBefore[p]), row(t.after(p), p, listsAfter[p]), row(t.before(q), q, listsBefore[q]), row(t.after(q), q, listsAfter[q])],
		stats: [
			{ label: t.dS, value: ds },
			{ label: t.dP(p), value: dp },
			{ label: t.dP(q), value: dq },
			{ label: t.dTotal, value: total, mark: 'done' },
		],
		legend: [
			{ mark: 'visited', label: t.held },
			{ mark: 'active', label: t.moved },
		],
		parts: { s: ds, p: dp, q: dq, total, before, after: st.score },
	};
}

/** Step indices of the visualizer on the example run, found by message. */
export function stepIndex() {
	const steps = stepsOf(saDemo, SA_EXAMPLE, 'en');
	const idx = (pred: (msg: string) => boolean, nth = 0) => {
		let seen = 0;
		for (let k = 0; k < steps.length; k++) if (pred(steps[k].msg) && seen++ === nth) return k;
		throw new Error('no such step');
	};
	return {
		total: steps.length,
		start: 0,
		firstUp: idx((m) => m.startsWith('up')),
		firstReject: idx((m) => m.startsWith('reject')),
		firstWorse: idx((m) => m.startsWith('worse')),
		optimum: steps.findIndex((s) => Number(s.vars?.best) === bruteOptimum(MINI).score),
		done: steps.length - 1,
	};
}

/** Hill climbing from random starts: how many of `n` restarts end at the optimum (best-improvement, deterministic). */
export function restarts(n: number, seed: number): { hits: number; best: number; worst: number } {
	const rnd = seeded(seed);
	const opt = bruteOptimum(MINI).score;
	let hits = 0;
	let best = -Infinity;
	let worst = Infinity;
	for (let k = 0; k < n; k++) {
		const start = MINI.s.map(() => Math.floor(rnd() * MINI.c.length));
		const h = hillClimb(MINI, start);
		hits += h.score === opt ? 1 : 0;
		best = Math.max(best, h.score);
		worst = Math.min(worst, h.score);
	}
	return { hits, best, worst };
}
