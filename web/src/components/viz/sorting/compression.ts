/**
 * Figures of the Coordinate Compression section of the sorting page (EN and VI). Every rank, block and
 * visible poster is computed here (sort + unique + lower_bound, as in templates/foundations/coordinate-compression.cpp),
 * never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

const T = {
	en: {
		ranks: 'values; their rank below',
		sorted: 'sorted distinct values xs; index = rank',
		cells: 'cells 1..10 (top row = what is visible)',
		gapTitle: 'endpoints only: 1 4 6 10',
		fixTitle: 'with r + 1: blocks [1,5) [5,6) [6,11)',
		visible: 'visible',
		lost: '✗ wrong: cell 5 really shows P1',
		gapCaption:
			'Top row, read from the compressed ranks: cell 5 claims P2, but the real top poster there is P1, so only 2 posters look visible (the truth is 3).',
		fixCaption: 'With r + 1 added, block [5, 6) keeps cell 5 on its own: it shows P1, and all 3 posters are visible.',
		poster: 'poster',
		seen: 'seen',
		top: 'on top',
	},
	vi: {
		ranks: 'các giá trị; bên dưới là hạng',
		sorted: 'giá trị phân biệt đã sắp xs; chỉ số = hạng',
		cells: 'ô 1..10 (hàng trên cùng = phần nhìn thấy)',
		gapTitle: 'chỉ giữ đầu mút: 1 4 6 10',
		fixTitle: 'thêm r + 1: các khối [1,5) [5,6) [6,11)',
		visible: 'nhìn thấy',
		lost: '✗ sai: ô 5 thật ra lộ P1',
		gapCaption:
			'Hàng trên cùng, đọc từ hạng đã nén: ô 5 báo P2, nhưng tờ trên cùng thật sự ở đó là P1, nên chỉ có 2 tờ trông như còn lộ (thực tế là 3).',
		fixCaption: 'Khi thêm r + 1, khối [5, 6) giữ riêng ô 5: ô này lộ P1, và cả 3 tờ đều còn lộ.',
		poster: 'áp phích',
		seen: 'thấy',
		top: 'trên cùng',
	},
} as const;

export const VALUES = [100, 5, 1_000_000_000, 5, 42];

/** sort + unique: the sorted distinct values. */
export function distinct(a: number[]): number[] {
	const s = [...a].sort((x, y) => x - y);
	return s.filter((v, i) => i === 0 || v !== s[i - 1]);
}

/** lower_bound: the first index k with xs[k] >= x. */
export function lowerBound(xs: number[], x: number): number {
	let lo = 0;
	let hi = xs.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (xs[mid] < x) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

export function compress(a: number[]) {
	const xs = distinct(a);
	return { xs, ranks: a.map((v) => lowerBound(xs, v)) };
}

const fmt = (v: number) => (v >= 1_000_000_000 ? '1e9' : String(v));

/** The page example: values with their ranks, and the sorted distinct list (the way back). */
export function rankFigure(lang: Lang, a = VALUES) {
	const { xs, ranks } = compress(a);
	return {
		values: { values: a.map(fmt), subs: ranks.map((r) => `→ ${r}`), indexBase: null, title: T[lang].ranks },
		sorted: { values: xs.map(fmt), indexBase: 0, title: T[lang].sorted },
		xs,
		ranks,
	};
}

/** Posters painted in input order on integer cells (closed intervals), later posters on top. */
export const POSTERS: [number, number][] = [
	[1, 10],
	[1, 4],
	[6, 10],
];

/** Which poster each cell 1..maxCell shows (-1 = none), painting cell by cell. */
export function paintCells(posters = POSTERS, maxCell = 10): number[] {
	const cell = Array<number>(maxCell + 1).fill(-1);
	posters.forEach(([l, r], i) => {
		for (let x = l; x <= r; x++) cell[x] = i;
	});
	return cell.slice(1);
}

/**
 * Painting on compressed coordinates. `withGap = false` keeps only the endpoints l, r and treats rank k as
 * one point (the bug); `true` keeps l and r + 1 and treats rank k as the block [xs[k], xs[k + 1]).
 */
export function paintCompressed(posters = POSTERS, withGap: boolean) {
	const xs = distinct(posters.flatMap(([l, r]) => (withGap ? [l, r + 1] : [l, r])));
	const slots = withGap ? xs.length - 1 : xs.length;
	const shown = Array<number>(slots).fill(-1);
	posters.forEach(([l, r], i) => {
		const from = lowerBound(xs, l);
		const to = withGap ? lowerBound(xs, r + 1) - 1 : lowerBound(xs, r);
		for (let k = from; k <= to; k++) shown[k] = i;
	});
	const visible = new Set(shown.filter((p) => p >= 0)).size;
	// Read back the way the compressed array suggests: rank k stands for the cells up to the next kept value.
	const blocks = shown.map((_, k) => [xs[k], k + 1 < xs.length ? xs[k + 1] : xs[k] + 1] as [number, number]);
	return { xs, shown, visible, blocks };
}

/**
 * The gap figure: one row per poster over cells 1..10, plus a top row with what is visible. Both
 * versions are drawn with the same cells; `withGap` picks how the compressed answer reads them. A wrong top cell is
 * marked by text (`P2 ✗`) as well as by color, and each figure carries a caption that states the result.
 */
export function gapFigure(lang: Lang, withGap: boolean) {
	const t = T[lang];
	const cells = Array.from({ length: 10 }, (_, i) => i + 1);
	const truth = paintCells();
	const comp = paintCompressed(POSTERS, withGap);
	// What the compressed picture says each real cell shows.
	const claimed = cells.map((x) => {
		const k = comp.blocks.findIndex(([a, b]) => x >= a && x < b);
		return k >= 0 ? comp.shown[k] : -1;
	});
	const name = (p: number) => (p >= 0 ? `P${p + 1}` : '');
	const marks: Record<string, Mark | undefined> = {};
	POSTERS.forEach(([l, r], i) => {
		for (let x = l; x <= r; x++) marks[`${i + 1},${x - 1}`] = 'muted';
	});
	cells.forEach((x, c) => {
		marks[`0,${c}`] = claimed[c] === truth[c] ? 'done' : 'bad';
	});
	return {
		rows: [cells.map((_, c) => (claimed[c] === truth[c] ? name(claimed[c]) : `${name(claimed[c])} ✗`)), ...POSTERS.map(([l, r], i) => cells.map((x) => (x >= l && x <= r ? `P${i + 1}` : '')))],
		rowHeaders: [t.top, ...POSTERS.map(([l, r], i) => `P${i + 1} [${l},${r}]`)],
		colHeaders: cells,
		marks,
		cellWidth: 40,
		cellHeight: 28,
		title: withGap ? t.fixTitle : t.gapTitle,
		caption: withGap ? t.fixCaption : t.gapCaption,
		visible: comp.visible,
		trueVisible: new Set(truth.filter((p) => p >= 0)).size,
	};
}

export function gapLegend(lang: Lang) {
	return [
		{ mark: 'done' as Mark, label: T[lang].visible },
		{ mark: 'bad' as Mark, label: T[lang].lost },
	];
}
