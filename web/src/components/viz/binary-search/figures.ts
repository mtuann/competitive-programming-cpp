/**
 * Static figures and tables of the binary-search page (EN and VI), computed from the same model as the visualizer
 * (`search` in binary-search.ts), so every number in a figure or a trace table is computed, never typed by hand.
 * Colours follow viz/GUIDE.md: the unknown part (l, r] is `range`, `mid` is `active`, the discarded halves are `muted`,
 * the returned index is `done`. The visualizer draws its array with `stripOf` too.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE_TARGET, EXAMPLE_VALUES, search, type BinarySearchState, type Variant } from './binary-search';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		predicate: 'good(i) = a[i] ≥ {x}',
		lastBad: 'last bad = {i}',
		firstGood: 'first good = {i}',
		isFalse: 'good(i) is false',
		isTrue: 'good(i) is true',
		unknown: 'unknown: (l, r]',
		range: 'answer still inside (l, r]',
		mid: 'mid, being tested',
		discarded: 'discarded (known bad ✗ or known good ✓)',
		answer: 'answer',
		lengths: 'good(x): some window of length exactly x has sum ≥ {K}',
		probed: 'probed by the loop',
		missed: 'the true first good point, never probed',
		returned: 'returned',
	},
	vi: {
		predicate: 'good(i) = a[i] ≥ {x}',
		lastBad: 'sai cuối cùng = {i}',
		firstGood: 'đúng đầu tiên = {i}',
		isFalse: 'good(i) sai',
		isTrue: 'good(i) đúng',
		unknown: 'chưa biết: (l, r]',
		range: 'vùng còn chứa đáp án (l, r]',
		mid: 'mid, đang được thử',
		discarded: 'đã loại (biết chắc sai ✗ hoặc đúng ✓)',
		answer: 'đáp án',
		lengths: 'good(x): có cửa sổ độ dài đúng bằng x với tổng ≥ {K}',
		probed: 'vòng lặp đã thử',
		missed: 'điểm đúng đầu tiên thật sự, không bao giờ được thử',
		returned: 'được trả về',
	},
} as const;

const put = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k]));

/* ------------------------------------------------------------------ the array strip (shared with the visualizer) */

/** Strip position p shows index p − 1: position 0 is the virtual −∞ cell, position n + 1 the virtual +∞ cell. */
export function stripValues(s: BinarySearchState): (string | number)[] {
	return ['−∞', ...s.a, '+∞'];
}

/** ✗ / ✓ under every index whose predicate is known (the sentinels are bad and good by definition). */
export function stripSubs(s: BinarySearchState): (string | undefined)[] {
	const n = s.a.length;
	return Array.from({ length: n + 2 }, (_, p) => {
		const i = p - 1;
		if (i === -1) return '✗';
		if (i === n) return '✓';
		return i in s.checked ? (s.checked[i] ? '✓' : '✗') : undefined;
	});
}

/** GUIDE.md marks: (l, r] (first_true) or [l, r) (last_false) is `range`, mid `active`, the rest `muted`; at the end only the answer is `done`. */
export function stripMarks(s: BinarySearchState): Marks {
	const n = s.a.length;
	const marks: Marks = {};
	const lo = s.variant === 'first' ? s.l + 1 : s.l;
	const hi = s.variant === 'first' ? s.r : s.r - 1;
	for (let i = -1; i <= n; i++) {
		if (s.answer !== null) marks[i + 1] = i === s.answer ? 'done' : 'muted';
		else if (i === s.mid) marks[i + 1] = 'active';
		else marks[i + 1] = i >= lo && i <= hi ? 'range' : 'muted';
	}
	return marks;
}

export function stripBracket(s: BinarySearchState): [number, number] | null {
	if (s.answer !== null) return null;
	return s.variant === 'first' ? [s.l + 2, s.r + 1] : [s.l + 1, s.r];
}

export function stripPointers(s: BinarySearchState) {
	const out = [
		{ at: s.l + 1, label: 'l' },
		{ at: s.r + 1, label: 'r' },
	];
	if (s.mid !== null) out.push({ at: s.mid + 1, label: 'mid' });
	return out;
}

/** All ArrayStrip props for one state of the search. */
export function stripOf(s: BinarySearchState, title?: string) {
	return {
		values: stripValues(s),
		subs: stripSubs(s),
		marks: stripMarks(s),
		indexBase: -1,
		pointers: stripPointers(s),
		bracket: stripBracket(s),
		bracketLabel: s.variant === 'first' ? '(l, r]' : '[l, r)',
		title,
	};
}

/** Legend of the search figures (same items as the visualizer). */
export function searchLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'range' as Mark, label: t.range },
		{ mark: 'active' as Mark, label: t.mid },
		{ mark: 'muted' as Mark, label: t.discarded },
		{ mark: 'done' as Mark, label: t.answer },
	];
}

/* ------------------------------------------------------------------ generic traces */

export interface TraceRow {
	step: number;
	l: number;
	r: number;
	mid: number;
	good: boolean;
}

/** The template's loop on an arbitrary predicate: one row per probe, with l and r before the update. */
export function trace(l0: number, r0: number, good: (x: number) => boolean) {
	let l = l0;
	let r = r0;
	const rows: TraceRow[] = [];
	while (r - l > 1) {
		const mid = l + Math.floor((r - l) / 2);
		const g = good(mid);
		rows.push({ step: rows.length + 1, l, r, mid, good: g });
		if (g) r = mid;
		else l = mid;
	}
	return { rows, l, r, probes: rows.map((row) => row.mid), firstTrue: r, lastFalse: l };
}

/** ceil(log2(d)) for d >= 1: the bound of Lemma 3. */
export const ceilLog2 = (d: number) => (d <= 1 ? 0 : Math.ceil(Math.log2(d) - 1e-12));

/* ------------------------------------------------------------------ the worked example */

/** Overview: the predicate a[i] ≥ x under each cell, with the two sentinels and the boundary. */
export function overview(lang: Lang, a = EXAMPLE_VALUES, x = EXAMPLE_TARGET) {
	const t = T[lang];
	const n = a.length;
	let first = a.findIndex((v) => v >= x);
	if (first < 0) first = n;
	const marks: Marks = {};
	const subs: string[] = [];
	for (let i = -1; i <= n; i++) {
		const good = i >= first;
		marks[i + 1] = good ? 'done' : 'bad';
		subs.push(good ? 'T' : 'F');
	}
	return {
		strip: {
			values: ['−∞', ...a, '+∞'],
			indexBase: -1,
			subs,
			marks,
			pointers: [
				{ at: first, label: put(t.lastBad, { i: first - 1 }) },
				{ at: first + 1, label: put(t.firstGood, { i: first }) },
			],
			title: put(t.predicate, { x }),
		},
		legend: [
			{ mark: 'bad' as Mark, label: t.isFalse },
			{ mark: 'done' as Mark, label: t.isTrue },
		],
		first,
		lastBad: first - 1,
	};
}

/** The worked example as figures: one per probe (state when mid is tested), then the final state. */
export function arraySteps(lang: Lang, a = EXAMPLE_VALUES, x = EXAMPLE_TARGET, variant: Variant = 'first') {
	const steps = collect(search(a, x, variant, ''));
	const probes = steps.filter((s) => s.msg === 'mid.good' || s.msg === 'mid.bad');
	const last = steps[steps.length - 1].state;
	const title = put(T[lang].predicate, { x });
	return {
		probes: probes.map((s) => ({
			strip: stripOf(s.state, title),
			l: s.state.l,
			r: s.state.r,
			mid: s.state.mid as number,
			half: Math.floor((s.state.r - s.state.l) / 2),
			value: a[s.state.mid as number],
			good: s.msg === 'mid.good',
		})),
		final: { strip: stripOf(last, title), l: last.l, r: last.r, answer: last.answer as number },
		bound: ceilLog2(a.length + 1),
	};
}

/** Example 2: smallest x with x² ≥ target, searched on (l0, r0]. */
export function squareTrace(target = 30, l0 = 0, r0 = 30) {
	const t = trace(l0, r0, (x) => x * x >= target);
	return { ...t, rows: t.rows.map((row) => ({ ...row, sq: row.mid * row.mid })), bound: ceilLog2(r0 - l0) };
}

/** Factory Machines: products made in t seconds. */
export const products = (k: number[], t: number) => k.reduce((s, ki) => s + Math.floor(t / ki), 0);

/** Example 3: the factory sample, l = 0, r = min(k)·m. */
export function factoryTrace(k = [3, 2, 5], m = 7) {
	const r0 = Math.min(...k) * m;
	const t = trace(0, r0, (time) => products(k, time) >= m);
	return {
		...t,
		r0,
		pr0: products(k, r0),
		rows: t.rows.map((row) => ({ ...row, terms: k.map((ki) => Math.floor(row.mid / ki)), made: products(k, row.mid) })),
		bound: ceilLog2(r0),
	};
}

/* ------------------------------------------------------------------ the counterexample (F4) */

/** good(x) = "some window of length exactly x has sum ≥ K": not monotone when a has negative values. */
export function windowPredicate(a: number[], K: number) {
	return (x: number) => {
		if (x <= 0 || x > a.length) return false;
		for (let i = 0; i + x <= a.length; i++) if (a.slice(i, i + x).reduce((s, v) => s + v, 0) >= K) return true;
		return false;
	};
}

export const COUNTER_A = [5, -10, 1, 1, 1, 1, 1];

/** The non-monotone counterexample: predicate over lengths 1..n, the probes of the loop from l = 0, r = 5. */
export function counterexample(lang: Lang, a = COUNTER_A, K = 5, l0 = 0, r0 = 5) {
	const t = T[lang];
	const good = windowPredicate(a, K);
	const lengths = Array.from({ length: a.length }, (_, i) => i + 1);
	const answers = lengths.map(good);
	const run = trace(l0, r0, good);
	const trueFirst = lengths.find((x) => good(x)) as number;
	const marks: Marks = {};
	lengths.forEach((x, i) => {
		if (x === trueFirst) marks[i] = 'bad';
		else if (x === run.firstTrue) marks[i] = 'done';
		else if (run.probes.includes(x)) marks[i] = 'active';
	});
	return {
		strip: {
			values: lengths,
			indexBase: null,
			subs: answers.map((g) => (g ? 'T' : 'F')),
			marks,
			title: put(t.lengths, { K }),
		},
		legend: [
			{ mark: 'active' as Mark, label: t.probed },
			{ mark: 'done' as Mark, label: t.returned },
			{ mark: 'bad' as Mark, label: t.missed },
		],
		pattern: answers.map((g) => (g ? 'T' : 'F')).join(' '),
		probes: run.probes,
		returned: run.firstTrue,
		trueFirst,
	};
}

/** Lower bound on a sorted array (first index with a[i] >= x, n if none), by the model. */
export function lowerBound(a: number[], x: number) {
	return collect(search(a, x, 'first', '')).at(-1)!.state.answer as number;
}
