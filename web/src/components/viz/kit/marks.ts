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
