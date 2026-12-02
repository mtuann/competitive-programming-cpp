/**
 * Static figures of the sorting page (EN and VI), computed from the same model as the visualizer,
 * so every bar, verdict and number in a figure is computed, never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { bruteForce, compare, EXAMPLE, greedyCount, PRESETS, toMovies, type Movie, type SortKey } from './sorting';

type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		inputOrder: 'input order',
		sortedEnd: 'sorted by end time',
		examining: 'examining',
		final: 'final: answer',
		overview: 'CSES sample, sorted by end, after the scan',
		active: 'being examined',
		taken: 'taken',
		rejected: 'rejected (overlaps)',
		waiting: 'not examined yet',
		counterTitle: 'earliest start first: [0,10) blocks the rest',
		rulePick: 'the rule takes it, and it blocks the rest',
		optimum: 'an optimal choice',
		gapsTitle: 'sorted; gap to the left neighbour below',
		smallest: 'smallest gap: an adjacent pair',
	},
	vi: {
		inputOrder: 'thứ tự input',
		sortedEnd: 'sắp theo thời điểm kết thúc',
		examining: 'đang xét',
		final: 'kết thúc: đáp án',
		overview: 'mẫu CSES, sắp theo kết thúc, sau lượt quét',
		active: 'đang xét',
		taken: 'được chọn',
		rejected: 'bị loại (giao nhau)',
		waiting: 'chưa xét',
		counterTitle: 'bắt đầu sớm nhất: [0,10) chặn phần còn lại',
		rulePick: 'quy tắc chọn nó, và nó chặn phần còn lại',
		optimum: 'một cách chọn tối ưu',
		gapsTitle: 'đã sắp; dưới ô: hiệu với ô bên trái',
		smallest: 'khoảng cách nhỏ nhất: một cặp kề nhau',
	},
} as const;

/** One row of the scan: the movie, the test start >= last_end, and the state after it. */
export interface ScanRow {
	k: number;
	movie: Movie;
	lastBefore: number;
	taken: boolean;
	answer: number;
	lastAfter: number;
}

/** The sort-by-end scan (test >=, last_end starts at 0, which acts as -infinity because every start is >= 0). */
export function scan(pairs: [number, number][] = EXAMPLE, key: SortKey = 'end', strict = false): ScanRow[] {
	const movies = toMovies(pairs).sort(compare(key));
	let last = 0;
	let answer = 0;
	return movies.map((movie, i) => {
		const lastBefore = last;
		const taken = strict ? movie.a > last : movie.a >= last;
		if (taken) {
			answer++;
			last = movie.b;
		}
		return { k: i + 1, movie, lastBefore, taken, answer, lastAfter: last };
	});
}

/** Gantt chart of movies as a Matrix: one row per movie, column t = time slot [t, t+1). */
function gantt(movies: Movie[], markOf: (row: number) => Mark | undefined, title?: string) {
	const lo = Math.min(...movies.map((m) => m.a));
	const hi = Math.max(...movies.map((m) => m.b));
	const times = Array.from({ length: hi - lo }, (_, i) => lo + i);
	const marks: CellMarks = {};
	movies.forEach((m, r) => {
		for (let t = m.a; t < m.b; t++) marks[`${r},${t - lo}`] = markOf(r);
	});
	return {
		rows: movies.map((m) => times.map((t) => (t >= m.a && t < m.b ? m.name : ''))),
		rowHeaders: movies.map((m) => `${m.name} [${m.a},${m.b})`),
		colHeaders: times,
		marks,
		cellWidth: 26,
		cellHeight: 26,
		title,
	};
}

const verdictMark = (row: ScanRow): Mark => (row.taken ? 'done' : 'bad');

/** Legend of the scan figures. */
export function scanLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'active' as Mark, label: t.active },
		{ mark: 'done' as Mark, label: t.taken },
		{ mark: 'bad' as Mark, label: t.rejected },
		{ mark: 'candidate' as Mark, label: t.waiting },
	];
}

/** Overview: the CSES sample in end order after the scan (taken / rejected), the whole mechanism at once. */
export function overview(lang: Lang) {
	const rows = scan(PRESETS.tie);
	return {
		gantt: gantt(
			rows.map((r) => r.movie),
			(r) => verdictMark(rows[r]),
			T[lang].overview,
		),
		legend: scanLegend(lang).slice(1, 3),
		answer: rows.at(-1)!.answer,
	};
}

/** The worked example in input order (nothing examined). */
export function workedInput(lang: Lang) {
	return gantt(toMovies(EXAMPLE), () => 'candidate', T[lang].inputOrder);
}

/**
 * The worked example sorted by end time after `k` movies were examined; row `k` (0-based) is being examined.
 * k = 0 shows the sorted order before the scan; k = n shows the final state.
 */
export function workedStep(lang: Lang, k: number) {
	const rows = scan();
	const n = rows.length;
	const t = T[lang];
	const title =
		k === 0 ? t.sortedEnd : k >= n ? `${t.final} ${rows[n - 1].answer}` : `${t.examining} ${rows[k].movie.name} (${k + 1}/${n})`;
	return gantt(
		rows.map((r) => r.movie),
		(r) => (k === 0 ? 'candidate' : r < k ? verdictMark(rows[r]) : r === k ? 'active' : 'candidate'),
		title,
	);
}

/** Rows of the counterexample table: what each wrong rule takes, against the brute-force optimum. */
export function counterRows() {
	const cases = [
		{ rule: 'start' as const, key: 'start' as SortKey, strict: false, pairs: PRESETS.start },
		{ rule: 'length' as const, key: 'length' as SortKey, strict: false, pairs: PRESETS.length },
		{ rule: 'tie' as const, key: 'end' as SortKey, strict: true, pairs: PRESETS.tie },
	];
	return cases.map(({ rule, key, strict, pairs }) => {
		const rows = scan(pairs, key, strict);
		return {
			rule,
			pairs,
			picked: rows.filter((r) => r.taken).map((r) => r.movie),
			count: greedyCount(pairs, key, strict ? '>' : '>='),
			best: bruteForce(toMovies(pairs)).best,
		};
	});
}

/** Counterexample figure: earliest start first takes [0,10); the optimum is the two short movies. */
export function counterFigure(lang: Lang) {
	const movies = toMovies(PRESETS.start);
	const picked = new Set(scan(PRESETS.start, 'start').filter((r) => r.taken).map((r) => r.movie.name));
	const optimal = new Set(bruteForce(movies).set.map((i) => movies[i].name));
	return {
		gantt: gantt(
			movies,
			(r) => (picked.has(movies[r].name) && !optimal.has(movies[r].name) ? 'bad' : optimal.has(movies[r].name) ? 'done' : undefined),
			T[lang].counterTitle,
		),
		legend: [
			{ mark: 'bad' as Mark, label: T[lang].rulePick },
			{ mark: 'done' as Mark, label: T[lang].optimum },
		],
	};
}

/** Sorted values with the gap to the left neighbour; the smallest gap is marked. */
export function gaps(lang: Lang, a = [9, 2, 14, 5, 11, 4]) {
	const s = [...a].sort((x, y) => x - y);
	const d = s.map((v, i) => (i === 0 ? undefined : v - s[i - 1]));
	const best = Math.min(...(d.slice(1) as number[]));
	const at = d.indexOf(best);
	return {
		strip: { values: s, subs: d.map((g) => (g === undefined ? '' : `+${g}`)), marks: { [at - 1]: 'done', [at]: 'done' } as Record<number, Mark>, title: T[lang].gapsTitle },
		legend: [{ mark: 'done' as Mark, label: T[lang].smallest }],
		sorted: s,
		best,
		pair: [s[at - 1], s[at]],
	};
}

/** Ferris Wheel greedy: lightest with heaviest. Returns the decisions and the number of gondolas. */
export function ferris(x: number, weights: number[]) {
	const w = [...weights].sort((p, q) => p - q);
	let i = 0;
	let j = w.length - 1;
	const steps: { light: number; heavy: number; sum: number; pair: boolean }[] = [];
	while (i <= j) {
		const pair = i < j && w[i] + w[j] <= x;
		steps.push({ light: w[i], heavy: w[j], sum: i < j ? w[i] + w[j] : w[j], pair });
		if (pair || i === j) i++;
		j--;
	}
	return { sorted: w, steps, gondolas: steps.length };
}

/** Tasks and Deadlines: order by duration, reward = sum of (deadline - finish). */
export function tasks(list: [number, number][] = [[6, 10], [8, 15], [5, 12]]) {
	const order = [...list].sort((p, q) => p[0] - q[0]);
	let f = 0;
	const finish = order.map(([d]) => (f += d));
	return { order, finish, reward: order.reduce((s, [, t], i) => s + t - finish[i], 0) };
}

/** Wrong bookkeeping: compare with the largest end among all examined movies (taken or not). */
export function maxExaminedTrap(pairs: [number, number][] = EXAMPLE) {
	const movies = toMovies(pairs).sort(compare('end'));
	let reach = 0;
	let answer = 0;
	const taken: string[] = [];
	for (const m of movies) {
		if (m.a >= reach) {
			answer++;
			taken.push(m.name);
		}
		reach = Math.max(reach, m.b);
	}
	return { answer, taken };
}
