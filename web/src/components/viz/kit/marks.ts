/**
 * The only visual states a visualizer may use. Each maps to fill/stroke/text colors in theme.css,
 * so every visualizer reads the same way: amber = "happening now", blue = "already touched",
 * green = "final / accepted", purple = "candidate / in the queue", red = "rejected / conflict",
 * faded = "out of play", light blue band = "the range being talked about".
 */
export type Mark = 'active' | 'visited' | 'done' | 'candidate' | 'bad' | 'muted' | 'range';

export const MARKS: Mark[] = ['active', 'visited', 'done', 'candidate', 'bad', 'muted', 'range'];

/** Legend labels for marks, per locale. Visualizers may override any label. */
export const markLabels: Record<'en' | 'vi', Record<Mark, string>> = {
	en: {
		active: 'current',
		visited: 'visited',
		done: 'final',
		candidate: 'waiting',
		bad: 'rejected',
		muted: 'out of play',
		range: 'range in focus',
	},
	vi: {
		active: 'đang xét',
		visited: 'đã đi qua',
		done: 'đã chốt',
		candidate: 'đang chờ',
		bad: 'bị loại',
		muted: 'không còn xét',
		range: 'đoạn đang xét',
	},
};

/**
 * Stroke/fill colour per mark for SVG `<marker>` arrow heads, which cannot inherit `--cp-mark-color`
 * from the path that uses them. `none` = an unmarked edge.
 */
export const markStroke: Record<Mark | 'none', string> = {
	none: 'var(--cp-viz-edge)',
	active: 'var(--cp-viz-active)',
	visited: 'var(--cp-viz-visited)',
	done: 'var(--cp-mark-done)',
	candidate: 'var(--cp-mark-candidate)',
	bad: 'var(--cp-mark-bad)',
	muted: 'var(--cp-viz-edge)',
	range: 'var(--sl-color-accent)',
};

/** Non-overlapping stacking levels for inclusive ranges, in input order (level 0 = closest to the cells). */
export function rangeLevels(ranges: { from: number; to: number }[]): number[] {
	const placed: { from: number; to: number; level: number }[] = [];
	return ranges.map((r) => {
		let level = 0;
		while (placed.some((p) => p.level === level && !(r.to < p.from || p.to < r.from))) level += 1;
		placed.push({ ...r, level });
		return level;
	});
}
