/** Kit props for one state of the 2D Fenwick model: the grid and the bit table side by side. */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import type { F2State, Rect } from './fenwick2d';

export const VIEW_TEXT = {
	en: {
		grid: 'grid a (1 = tree)',
		bit: 'bit',
		legend: [
			{ mark: 'active' as Mark, label: 'bit cell being read or written, and the block of a it covers' },
			{ mark: 'visited' as Mark, label: 'bit cells already used by this sum / add' },
			{ mark: 'range' as Mark, label: 'the question rectangle' },
			{ mark: 'candidate' as Mark, label: 'the toggled cell' },
		],
	},
	vi: {
		grid: 'lưới a (1 = có cây)',
		bit: 'bit',
		legend: [
			{ mark: 'active' as Mark, label: 'ô bit đang đọc hoặc ghi, và khối của a mà nó phủ' },
			{ mark: 'visited' as Mark, label: 'các ô bit lần sum / add này đã dùng' },
			{ mark: 'range' as Mark, label: 'hình chữ nhật cần truy vấn' },
			{ mark: 'candidate' as Mark, label: 'ô vừa đổi trạng thái' },
		],
	},
};

const inside = (r: Rect | undefined, i: number, j: number) => !!r && r.r1 <= i && i <= r.r2 && r.c1 <= j && j <= r.c2;
const heads = (n: number) => Array.from({ length: n }, (_, k) => k + 1);

export interface MatrixProps {
	rows: (string | number)[][];
	rowHeaders: number[];
	colHeaders: number[];
	marks: Record<string, Mark | undefined>;
	title: string;
	cellWidth: number;
	cellHeight: number;
}

/** Props of the two Matrix drawings for a state (cells keyed "r,c" with 0-based r, c). */
export function viewProps(s: F2State, lang: Lang): { grid: MatrixProps; bit: MatrixProps } {
	const t = VIEW_TEXT[lang];
	const gm: Record<string, Mark | undefined> = {};
	const bm: Record<string, Mark | undefined> = {};
	for (let i = 1; i <= s.n; i++)
		for (let j = 1; j <= s.n; j++) {
			const key = `${i - 1},${j - 1}`;
			if (inside(s.block, i, j)) gm[key] = 'active';
			else if (s.changed && s.changed[0] === i && s.changed[1] === j) gm[key] = 'candidate';
			else if (inside(s.rect, i, j)) gm[key] = 'range';
			if (s.active && s.active[0] === i && s.active[1] === j) bm[key] = 'active';
			else if (s.used.some(([a, b]) => a === i && b === j)) bm[key] = 'visited';
		}
	const size = { cellWidth: 34, cellHeight: 30 };
	return {
		grid: { rows: s.a.slice(1).map((r) => r.slice(1)), rowHeaders: heads(s.n), colHeaders: heads(s.n), marks: gm, title: t.grid, ...size },
		bit: { rows: s.bit.slice(1).map((r) => r.slice(1)), rowHeaders: heads(s.n), colHeaders: heads(s.n), marks: bm, title: t.bit, ...size },
	};
}

/** Legend rows for the marks a list of states uses. */
export function legendFor(states: F2State[], lang: Lang) {
	const used = new Set<Mark>();
	for (const s of states) {
		const v = viewProps(s, lang);
		for (const m of [...Object.values(v.grid.marks), ...Object.values(v.bit.marks)]) if (m) used.add(m);
	}
	return VIEW_TEXT[lang].legend.filter((it) => used.has(it.mark));
}
