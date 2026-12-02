/**
 * Static figures of the two-pointers page (EN and VI), computed from the same model as the visualizer
 * (slidingWindow runs the template's loop), so every number in a figure or a trace table is computed,
 * never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { bruteLongest, EXAMPLE_LIMIT, EXAMPLE_VALUES, slidingWindow, type TwoPointersState } from './two-pointers';

type Marks = Record<number, Mark | undefined>;
type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		window: 'in the window',
		added: 'just added a[r]',
		removed: 'removed in this step',
		gone: 'left the window earlier',
		best: 'best window',
		sum: 'sum',
		length: 'length',
		heavy: 'too heavy (l < L(r)): skipped for good',
		boundary: 'the window the loop keeps: (L(r), r)',
		shorter: 'valid but shorter: never needed',
		grid: 'S(l, r) for every window: row l, column r',
		ceR0: 'r = 0: sum 3 > 2, so a[0] is removed',
		ceEnd: 'loop answer: {loop}, true answer: {truth}',
		step: 'step',
		pairEarlier: 'dropped earlier',
		pairDropped: 'dropped now: no partner left can work',
		pairNow: 'compared now',
		pairFound: 'the pair found',
	},
	vi: {
		window: 'trong cửa sổ',
		added: 'vừa thêm a[r]',
		removed: 'bị bỏ ở bước này',
		gone: 'đã rời cửa sổ trước đó',
		best: 'cửa sổ tốt nhất',
		sum: 'tổng',
		length: 'độ dài',
		heavy: 'quá nặng (l < L(r)): bỏ qua vĩnh viễn',
		boundary: 'cửa sổ vòng lặp giữ lại: (L(r), r)',
		shorter: 'hợp lệ nhưng ngắn hơn: không cần xét',
		grid: 'S(l, r) của mọi cửa sổ: hàng l, cột r',
		ceR0: 'r = 0: tổng 3 > 2, nên a[0] bị bỏ',
		ceEnd: 'vòng lặp in {loop}, đáp án đúng {truth}',
		step: 'bước',
		pairEarlier: 'đã bị bỏ trước đó',
		pairDropped: 'bị bỏ ở bước này: không còn phần tử nào ghép được',
		pairNow: 'đang so sánh',
		pairFound: 'cặp tìm được',
	},
} as const;

const sumOf = (a: number[], l: number, r: number) => a.slice(l, r + 1).reduce((s, x) => s + x, 0);

/** All model steps of the loop (the code panel is not needed for figures). */
function run(a: number[], K: number) {
	return collect(slidingWindow(a, K, '')).map((s) => s.state);
}

export interface TraceRow {
	r: number;
	ar: number;
	afterAdd: number;
	removed: number[];
	l: number;
	sum: number;
	best: number;
	/** The sum through the step: after the add, minus each removed value, = the sum after the repair. */
	repair: string;
}

/** One row per r: the value added, the sum right after adding, the values removed, the window and best after the repair. */
export function traceRows(a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT): TraceRow[] {
	const states = run(a, K);
	const rows: TraceRow[] = [];
	for (const s of states) {
		if (s.phase === 'add') rows.push({ r: s.r, ar: a[s.r], afterAdd: s.sum, removed: [], l: s.l, sum: s.sum, best: s.best, repair: '' });
		if (s.phase === 'shrink') rows[rows.length - 1].removed.push(a[s.removed]);
		if (s.phase === 'best') Object.assign(rows[rows.length - 1], { l: s.l, sum: s.sum, best: s.best });
	}
	for (const row of rows) row.repair = row.removed.length ? `${row.afterAdd} ${row.removed.map((v) => `− ${v}`).join(' ')} = ${row.sum}` : String(row.sum);
	return rows;
}

/** Pointer moves over the whole run: r moves n times, l moves once per removed element. */
export function moves(a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT) {
	const rows = traceRows(a, K);
	const lMoves = rows.reduce((s, row) => s + row.removed.length, 0);
	return { lMoves, rMoves: a.length, total: lMoves + a.length, bound: 2 * a.length };
}

/** Number of windows with sum <= K, as the sum of r - l + 1 after each repair (the counting variant). */
export function countValid(a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT) {
	const terms = traceRows(a, K).map((row) => row.r - row.l + 1);
	return { terms, total: terms.reduce((s, x) => s + x, 0) };
}

/** O(n^2) count of windows with sum <= K (reference for countValid). */
export function bruteCount(a: number[], K: number) {
	let c = 0;
	for (let l = 0; l < a.length; l++) for (let r = l; r < a.length; r++) if (sumOf(a, l, r) <= K) c++;
	return c;
}

/** Legend shared by the step figures. */
export function stepLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'range' as Mark, label: t.window },
		{ mark: 'active' as Mark, label: t.added },
		{ mark: 'bad' as Mark, label: t.removed },
		{ mark: 'muted' as Mark, label: t.gone },
		{ mark: 'done' as Mark, label: t.best },
	];
}

/**
 * The window at step r, either right after a[r] was added ('add', before the repair) or after the repair ('best').
 * Cells removed during this step are 'bad', cells removed earlier 'muted'.
 */
export function windowStep(lang: Lang, r: number, phase: 'add' | 'best', a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT) {
	const states = run(a, K);
	const lBefore = states.find((s) => s.phase === 'add' && s.r === r)!.l;
	const s = states.find((x) => x.phase === phase && x.r === r) as TwoPointersState;
	const marks: Marks = {};
	for (let i = 0; i < s.l; i++) marks[i] = i >= lBefore ? 'bad' : 'muted';
	for (let i = s.l; i <= s.r; i++) marks[i] = 'range';
	if (r === s.r && s.l <= r) marks[r] = 'active';
	const len = s.r - s.l + 1;
	const over = s.sum > K;
	return {
		strip: {
			values: a,
			marks,
			pointers: [
				...(s.l < a.length ? [{ at: s.l, label: 'l' }] : []),
				{ at: s.r, label: 'r' },
			],
			bracket: s.l <= s.r ? ([s.l, s.r] as [number, number]) : null,
			bracketLabel: `sum = ${s.sum}${over ? ' > K' : ''}${phase === 'best' && s.improved ? `, ${T[lang].length} ${len}` : ''}`,
		},
		l: s.l,
		sum: s.sum,
		best: s.best,
		len,
		removed: a.slice(lBefore, s.l),
	};
}

/** The final answer: the best window marked done. */
export function bestWindow(a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT) {
	const states = run(a, K);
	const last = states[states.length - 1];
	const [l, r] = last.bestRange ?? [0, -1];
	const marks: Marks = {};
	for (let i = l; i <= r; i++) marks[i] = 'done';
	return {
		strip: { values: a, marks, bracket: [l, r] as [number, number], bracketLabel: `best = ${last.best}` },
		best: last.best,
		from: l,
		to: r,
		foundAt: states.find((s) => s.phase === 'best' && s.improved && s.best === last.best)!.r,
	};
}

/**
 * Overview: the table of all windows S(l, r) (l <= r). For each r the loop keeps exactly one cell, (L(r), r);
 * every cell left of it is too heavy and skipped forever, every cell right of it is valid but shorter.
 * The kept cells form a staircase that only moves down and right: that is why the scan is linear.
 */
export function overview(lang: Lang, a = EXAMPLE_VALUES, K = EXAMPLE_LIMIT) {
	const t = T[lang];
	const n = a.length;
	const L = traceRows(a, K).map((row) => row.l);
	const rows: (string | number)[][] = [];
	const marks: CellMarks = {};
	for (let l = 0; l < n; l++) {
		const row: (string | number)[] = [];
		for (let r = 0; r < n; r++) {
			if (r < l) {
				row.push('');
				continue;
			}
			row.push(sumOf(a, l, r));
			marks[`${l},${r}`] = l < L[r] ? 'bad' : l === L[r] ? 'active' : 'muted';
		}
		rows.push(row);
	}
	return {
		matrix: {
			rows,
			rowHeaders: a.map((_, i) => `l=${i}`),
			colHeaders: a.map((_, i) => `r=${i}`),
			marks,
			title: `${t.grid}, K = ${K}`,
		},
		legend: [
			{ mark: 'bad' as Mark, label: t.heavy },
			{ mark: 'active' as Mark, label: t.boundary },
			{ mark: 'muted' as Mark, label: t.shorter },
		],
		L,
		windows: (n * (n + 1)) / 2,
		kept: n,
	};
}

/** The counterexample with a negative value: what the loop does, and the brute-force answer. */
export function counterexample(lang: Lang, a = [3, -5, 4], K = 2) {
	const t = T[lang];
	const states = run(a, K);
	const last = states[states.length - 1];
	const truth = bruteLongest(a, K);
	const afterR0 = states.find((s) => s.phase === 'best' && s.r === 0)!;
	return {
		first: {
			values: a,
			marks: { 0: 'bad' } as Marks,
			pointers: [
				{ at: afterR0.l, label: 'l' },
				{ at: 0, label: 'r' },
			],
			title: t.ceR0,
		},
		end: {
			values: a,
			marks: { 0: 'muted', 1: 'range', 2: 'active' } as Marks,
			pointers: [
				{ at: last.l, label: 'l' },
				{ at: a.length - 1, label: 'r' },
			],
			bracket: [last.l, a.length - 1] as [number, number],
			bracketLabel: t.ceEnd.replace('{loop}', String(last.best)).replace('{truth}', String(truth)),
		},
		loop: last.best,
		truth,
		total: sumOf(a, 0, a.length - 1),
	};
}

export interface PairRow {
	step: number;
	l: number;
	r: number;
	sum: number;
	action: 'l++' | 'r--' | 'found';
}

/** The sorted two-end scan for a pair with sum x: one row per comparison. */
export function twoEndRows(a: number[], x: number): PairRow[] {
	const rows: PairRow[] = [];
	let l = 0;
	let r = a.length - 1;
	while (l < r) {
		const sum = a[l] + a[r];
		const action = sum < x ? 'l++' : sum > x ? 'r--' : 'found';
		rows.push({ step: rows.length + 1, l, r, sum, action });
		if (action === 'found') break;
		if (action === 'l++') l++;
		else r--;
	}
	return rows;
}

export const PAIR_A = [1, 2, 5, 7, 9, 11];
export const PAIR_X = 14;

/** The two-end scan at a given step: dropped indices muted, the compared pair active (or done when found). */
export function twoEndStep(lang: Lang, step: number, a = PAIR_A, x = PAIR_X) {
	const t = T[lang];
	const row = twoEndRows(a, x)[step - 1];
	const marks: Marks = {};
	for (let i = 0; i < a.length; i++) if (i < row.l || i > row.r) marks[i] = 'muted';
	const found = row.action === 'found';
	marks[row.l] = found ? 'done' : 'active';
	marks[row.r] = found ? 'done' : row.action === 'r--' ? 'bad' : 'active';
	if (row.action === 'l++') marks[row.l] = 'bad';
	const rel = row.sum < x ? '<' : row.sum > x ? '>' : '=';
	return {
		strip: {
			values: a,
			marks,
			pointers: [
				{ at: row.l, label: 'l' },
				{ at: row.r, label: 'r' },
			],
			title: `${t.step} ${step}: ${a[row.l]} + ${a[row.r]} = ${row.sum}${rel === '=' ? '' : ` ${rel} ${x}`}`,
		},
		legend: [
			{ mark: 'muted' as Mark, label: t.pairEarlier },
			{ mark: (found ? 'done' : 'active') as Mark, label: found ? t.pairFound : t.pairNow },
			...(found ? [] : [{ mark: 'bad' as Mark, label: t.pairDropped }]),
		],
		row,
		pairs: (a.length * (a.length - 1)) / 2,
	};
}
