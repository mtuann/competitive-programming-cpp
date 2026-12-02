/**
 * Static figures of the difference-arrays page (EN and VI), computed by the same model as the visualizer
 * (`differenceArray`, `bruteForce`), so every number in a figure is computed, never typed by hand.
 * Each helper returns kit props (ArrayStrip / Matrix / Legend) plus the numbers the prose quotes;
 * figures.test.ts asserts those numbers.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { bruteForce, differenceArray, type DiffState, type Update } from './difference-arrays';

type Marks = Record<number, Mark | undefined>;
type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		cover: 'cover[t] for t = {lo}..{hi} (admissible when cover ≥ k = {k})',
		admissible: 'admissible: cover ≥ {k}',
		notAdmissible: 'not admissible',
		diff: 'diff (n + 1 cells)',
		a: 'a = prefix sums of diff',
		start: 'start: diff[l] += x',
		stop: 'stop: diff[r + 1] −= x',
		range: 'a[l..r] received x',
		spare: 'spare cell diff[n]',
		after: 'diff after update {k}: add {x} to a[{l}..{r}]',
		changed: 'changed by this update',
		effect: 'effect of each update',
		sums: 'column sums = final a',
		wrong: 'only diff[l] += 1: prefix sums of the marks',
		right: 'with the stop mark diff[r + 1] −= 1',
		leak: 'wrong: the effect leaks past r',
		d2: 'd2: three marks',
		pass1: 'first prefix pass',
		pass2: 'second prefix pass = added values',
		D: 'D: four corner marks',
		grid: '2D prefix sum of D = the grid',
		plus: '+x corner',
		minus: '−x corner',
		rect: 'rectangle that received +{x}',
	},
	vi: {
		cover: 'cover[t] với t = {lo}..{hi} (chấp nhận được khi cover ≥ k = {k})',
		admissible: 'chấp nhận được: cover ≥ {k}',
		notAdmissible: 'không chấp nhận được',
		diff: 'diff (n + 1 ô)',
		a: 'a = tổng tiền tố của diff',
		start: 'bắt đầu: diff[l] += x',
		stop: 'kết thúc: diff[r + 1] −= x',
		range: 'a[l..r] được cộng x',
		spare: 'ô dự phòng diff[n]',
		after: 'diff sau cập nhật {k}: cộng {x} vào a[{l}..{r}]',
		changed: 'bị cập nhật này thay đổi',
		effect: 'tác dụng của từng cập nhật',
		sums: 'tổng theo cột = mảng a cuối cùng',
		wrong: 'chỉ có diff[l] += 1: tổng tiền tố của các dấu',
		right: 'có dấu kết thúc diff[r + 1] −= 1',
		leak: 'sai: tác dụng tràn qua r',
		d2: 'd2: ba dấu',
		pass1: 'lượt tiền tố thứ nhất',
		pass2: 'lượt tiền tố thứ hai = các giá trị được cộng',
		D: 'D: bốn dấu ở bốn góc',
		grid: 'tổng tiền tố 2D của D = lưới',
		plus: 'góc +x',
		minus: 'góc −x',
		rect: 'hình chữ nhật được cộng +{x}',
	},
} as const;

const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k]));
const fill = (from: number, to: number, mark: Mark, into: Marks = {}): Marks => {
	for (let i = from; i <= to; i++) into[i] = mark;
	return into;
};

/** Runs the visualizer's model (code panel not needed) and returns every state. */
export function run(n: number, updates: Update[], start: number[] = Array(n).fill(0)): DiffState[] {
	const input = { n, start, fromArray: start.some((v) => v !== 0), updates };
	return collect(differenceArray(input, '')).map((s) => s.state);
}

/** diff after the constructor and every update (the state after each "mark-r" step). */
export function diffAfterUpdates(n: number, updates: Update[], start?: number[]): number[][] {
	const states = run(n, updates, start);
	const init = states.filter((s) => s.phase === 'init' || s.phase === 'start').at(-1)!;
	return [init.diff, ...states.filter((s) => s.phase === 'mark-r').map((s) => s.diff)];
}

/** The rebuilt array (last state of the model). */
export function rebuilt(n: number, updates: Update[], start?: number[]): number[] {
	return run(n, updates, start).at(-1)!.built as number[];
}

// ---------------------------------------------------------------- motivating problem (CF 816B sample)

export const SAMPLE = {
	k: 2,
	recipes: [
		[91, 94],
		[92, 97],
		[97, 99],
	] as [number, number][],
	questions: [
		[92, 94],
		[93, 97],
		[95, 96],
		[90, 100],
	] as [number, number][],
	lo: 90,
	hi: 100,
};

/** cover[t] for t = lo..hi of the sample, computed as a difference array over the shifted temperatures. */
export function coverSample(lang: Lang, s = SAMPLE) {
	const t = T[lang];
	const n = s.hi - s.lo + 1;
	const cover = rebuilt(
		n,
		s.recipes.map(([l, r]) => ({ l: l - s.lo, r: r - s.lo, x: 1 })),
	);
	const admissible = cover.flatMap((c, i) => (c >= s.k ? [s.lo + i] : []));
	const answers = s.questions.map(([a, b]) => admissible.filter((x) => a <= x && x <= b).length);
	const marks: Marks = {};
	cover.forEach((c, i) => (marks[i] = c >= s.k ? 'done' : 'muted'));
	return {
		strip: { values: cover, indexBase: s.lo, marks, title: fmt(t.cover, { lo: s.lo, hi: s.hi, k: s.k }) },
		legend: [
			{ mark: 'done' as Mark, label: fmt(t.admissible, { k: s.k }) },
			{ mark: 'muted' as Mark, label: t.notAdmissible },
		],
		cover,
		admissible,
		answers,
	};
}

// ---------------------------------------------------------------- overview

/** The whole mechanism on a symbolic update "add x to a[l..r]": two marks in diff, x on a[l..r] after the prefix pass. */
export function overview(lang: Lang, n = 8, l = 2, r = 5) {
	const t = T[lang];
	const [, diff] = diffAfterUpdates(n, [{ l, r, x: 1 }]);
	const a = rebuilt(n, [{ l, r, x: 1 }]);
	const sym = (v: number) => (v === 1 ? '+x' : v === -1 ? '−x' : '0');
	return {
		diff: {
			values: diff.map(sym),
			marks: { [l]: 'active', [r + 1]: 'bad', ...(r + 1 === n ? {} : { [n]: 'muted' }) } as Marks,
			pointers: [
				{ at: l, label: `l = ${l}` },
				{ at: r + 1, label: `r + 1 = ${r + 1}` },
			],
			title: t.diff,
		},
		a: {
			values: a.map((v) => (v === 1 ? 'x' : '0')),
			marks: fill(l, r, 'done'),
			bracket: [l, r] as [number, number],
			bracketLabel: `a[${l}..${r}] += x`,
			title: t.a,
		},
		legend: [
			{ mark: 'active' as Mark, label: t.start },
			{ mark: 'bad' as Mark, label: t.stop },
			{ mark: 'done' as Mark, label: t.range },
			{ mark: 'muted' as Mark, label: t.spare },
		],
		diffValues: diff,
		aValues: a,
	};
}

// ---------------------------------------------------------------- worked example

export const EXAMPLE: { n: number; updates: Update[] } = {
	n: 6,
	updates: [
		{ l: 1, r: 3, x: 2 },
		{ l: 0, r: 2, x: 1 },
		{ l: 3, r: 5, x: 4 },
	],
};

/** One strip per update: diff after it, the two written cells marked. */
export function updateSteps(lang: Lang, ex = EXAMPLE) {
	const t = T[lang];
	const diffs = diffAfterUpdates(ex.n, ex.updates).slice(1);
	return ex.updates.map((u, k) => {
		const marks: Marks = { [ex.n]: 'muted' };
		marks[u.l] = 'active';
		marks[u.r + 1] = 'active';
		return { values: diffs[k], marks, title: fmt(t.after, { k: k + 1, x: u.x, l: u.l, r: u.r }) };
	});
}

export function updateLegend(lang: Lang) {
	return [
		{ mark: 'active' as Mark, label: T[lang].changed },
		{ mark: 'muted' as Mark, label: T[lang].spare },
	];
}

/** Rows of the rebuild table: i, diff[i], a[i-1] + diff[i] = a[i]. */
export function rebuildRows(ex = EXAMPLE) {
	const states = run(ex.n, ex.updates).filter((s) => s.phase === 'build');
	return states.map((s) => {
		const d = s.diff[s.i];
		const before = s.running - d;
		return { i: s.i, d, before, after: s.running, text: `${before} ${d < 0 ? '−' : '+'} ${Math.abs(d)} = ${s.running}` };
	});
}

/** The rebuild at index i: diff (read so far, current), a (written so far, current, unknown). */
export function rebuildStep(ex = EXAMPLE, i = 3) {
	const s = run(ex.n, ex.updates).find((st) => st.phase === 'build' && st.i === i)!;
	const dMarks = fill(i + 1, ex.n, 'muted', fill(0, i - 1, 'visited'));
	dMarks[i] = 'active';
	const aMarks = fill(i + 1, ex.n - 1, 'muted', fill(0, i - 1, 'done'));
	aMarks[i] = 'active';
	const prev = s.running - s.diff[i];
	return {
		diff: { values: s.diff, marks: dMarks, title: 'diff' },
		a: {
			values: s.built.map((v) => (v === null ? '?' : v)),
			marks: aMarks,
			pointers: [{ at: i, label: `${prev} + ${s.diff[i]} = ${s.running}` }],
			title: 'a',
		},
		prev,
		d: s.diff[i],
		value: s.running,
	};
}

/** Brute-force check: one row per update, the column sums, and the work of both methods. */
export function bruteCheck(lang: Lang, ex = EXAMPLE) {
	const t = T[lang];
	const rows = ex.updates.map((u) => bruteForce(Array(ex.n).fill(0), [u]));
	const marks: CellMarks = {};
	ex.updates.forEach((u, k) => {
		for (let i = u.l; i <= u.r; i++) marks[`${k},${i}`] = 'range';
	});
	const final = bruteForce(Array(ex.n).fill(0), ex.updates);
	const lens = ex.updates.map((u) => u.r - u.l + 1);
	return {
		matrix: {
			rows,
			rowHeaders: ex.updates.map((u) => `+${u.x} [${u.l},${u.r}]`),
			colHeaders: Array.from({ length: ex.n }, (_, i) => i),
			marks,
			title: t.effect,
		},
		sums: { values: final, marks: fill(0, ex.n - 1, 'done'), title: t.sums },
		final,
		lens,
		bruteCells: lens.reduce((s, x) => s + x, 0),
		marksWritten: 2 * ex.updates.length,
	};
}

// ---------------------------------------------------------------- counterexample: drop the stop mark

/** n = 4, add 1 to a[1..2]: with only diff[l] += x the effect leaks to the end of the array. */
export function noStopMark(lang: Lang, n = 4, l = 1, r = 2) {
	const t = T[lang];
	const wrongDiff = Array(n + 1).fill(0);
	wrongDiff[l] += 1;
	const wrong: number[] = [];
	let run_ = 0;
	for (let i = 0; i < n; i++) wrong.push((run_ += wrongDiff[i]));
	const right = rebuilt(n, [{ l, r, x: 1 }]);
	const wMarks = fill(l, r, 'done');
	for (let i = r + 1; i < n; i++) wMarks[i] = 'bad';
	return {
		wrong: { values: wrong, marks: wMarks, title: t.wrong },
		right: { values: right, marks: fill(l, r, 'done'), title: t.right },
		legend: [
			{ mark: 'done' as Mark, label: t.range },
			{ mark: 'bad' as Mark, label: t.leak },
		],
		wrongValues: wrong,
		rightValues: right,
	};
}

/** "max with x on a range" has no inverse: [0, 0, 0], max 5 on [0, 1], then max 3 on [1, 2]. */
export function maxCounter() {
	const a = [0, 0, 0];
	const apply = (l: number, r: number, x: number) => {
		for (let i = l; i <= r; i++) a[i] = Math.max(a[i], x);
	};
	apply(0, 1, 5);
	apply(1, 2, 3);
	return a;
}

// ---------------------------------------------------------------- guided exercise, self-check, variants

export const EXERCISE = {
	n: 6,
	updates: [
		{ l: 2, r: 2, x: 5 },
		{ l: 0, r: 5, x: -3 },
	] as Update[],
	start: [3, 2, 4, 5, 1, 0],
};

export function exerciseAnswers(e = EXERCISE) {
	const diffs = diffAfterUpdates(e.n, e.updates);
	return {
		afterFirst: diffs[1],
		afterSecond: diffs[2],
		final: rebuilt(e.n, e.updates),
		startDiff: diffAfterUpdates(e.n, [], e.start)[0],
	};
}

/** Self-check 1: n = 5, add 3 to [2, 4] and -1 to [0, 1]. */
export function selfCheck() {
	const updates: Update[] = [
		{ l: 2, r: 4, x: 3 },
		{ l: 0, r: 1, x: -1 },
	];
	return { diff: diffAfterUpdates(5, updates).at(-1)!, final: rebuilt(5, updates) };
}

/** Variant: start from a non-zero array (the constructor). */
export function fromArray(a = [3, 2, 4, 5, 1]) {
	return diffAfterUpdates(a.length, [], a)[0];
}

/** Adding 1, 2, ..., len to a[l..r]: three marks in d2 (size n + 2), then two prefix passes. */
export function arithmetic(lang: Lang, n = 7, l = 2, r = 5) {
	const t = T[lang];
	const len = r - l + 1;
	const d2 = Array(n + 2).fill(0);
	d2[l] += 1;
	d2[r + 1] -= len + 1;
	d2[r + 2] += len;
	const prefix = (v: number[]) => {
		let s = 0;
		return v.map((x) => (s += x));
	};
	const pass1 = prefix(d2).slice(0, n);
	const pass2 = prefix(pass1);
	const expected = Array.from({ length: n }, (_, i) => (i >= l && i <= r ? i - l + 1 : 0));
	return {
		d2: { values: d2, marks: { [l]: 'active', [r + 1]: 'bad', [r + 2]: 'active' } as Marks, title: t.d2 },
		pass1: { values: pass1, title: t.pass1 },
		pass2: { values: pass2, marks: fill(l, r, 'done'), title: t.pass2 },
		d2Values: d2,
		pass1Values: pass1,
		pass2Values: pass2,
		expected,
	};
}

/** 2D: add x to rows r1..r2, columns c1..c2 of an n × m grid via four corner marks, then a 2D prefix sum. */
export function grid2D(lang: Lang, n = 3, m = 4, r1 = 0, c1 = 1, r2 = 1, c2 = 2, x = 5, fourthCorner = true) {
	const t = T[lang];
	const D = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
	D[r1][c1] += x;
	D[r1][c2 + 1] -= x;
	D[r2 + 1][c1] -= x;
	if (fourthCorner) D[r2 + 1][c2 + 1] += x;
	const G = Array.from({ length: n }, () => Array<number>(m).fill(0));
	for (let i = 0; i < n; i++)
		for (let j = 0; j < m; j++) G[i][j] = D[i][j] + (i ? G[i - 1][j] : 0) + (j ? G[i][j - 1] : 0) - (i && j ? G[i - 1][j - 1] : 0);
	const idx = (k: number) => Array.from({ length: k }, (_, i) => i);
	const gMarks: CellMarks = {};
	for (let i = r1; i <= r2; i++) for (let j = c1; j <= c2; j++) gMarks[`${i},${j}`] = 'done';
	return {
		D: {
			rows: D,
			rowHeaders: idx(n + 1),
			colHeaders: idx(m + 1),
			marks: { [`${r1},${c1}`]: 'active', [`${r1},${c2 + 1}`]: 'bad', [`${r2 + 1},${c1}`]: 'bad', [`${r2 + 1},${c2 + 1}`]: 'active' } as CellMarks,
			title: t.D,
		},
		grid: { rows: G, rowHeaders: idx(n), colHeaders: idx(m), marks: gMarks, title: t.grid },
		legend: [
			{ mark: 'active' as Mark, label: t.plus },
			{ mark: 'bad' as Mark, label: t.minus },
			{ mark: 'done' as Mark, label: fmt(t.rect, { x }) },
		],
		Dvalues: D,
		Gvalues: G,
	};
}
