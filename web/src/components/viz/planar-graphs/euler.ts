/**
 * Grid figures of the Planar Graphs And Euler's Formula page (EN and VI import the same functions): the sample of
 * APIO 2017 Land of the Rainbow Gold (rows 1..6, columns 1..4, 1-based as in the statement), the river cells,
 * and the land regions of a query rectangle, with the counts V, E, F of Euler's formula.
 * euler.test.ts asserts every number the page prints and checks the formula against a flood fill.
 */
import type { Lang } from '../kit/types';
import type { Mark } from '../kit/marks';

export interface Rect {
	ar: number;
	ac: number;
	br: number;
	bc: number;
}

export interface RiverGrid {
	rows: number;
	cols: number;
	/** river[r][c] for 1 <= r <= rows, 1 <= c <= cols (index 0 unused). */
	river: boolean[][];
}

/** The cells a serpent turns into river: the start and every cell after a move. */
export function riverGrid(rows: number, cols: number, sr: number, sc: number, moves: string): RiverGrid {
	const river = Array.from({ length: rows + 2 }, () => Array<boolean>(cols + 2).fill(false));
	let r = sr;
	let c = sc;
	river[r][c] = true;
	for (const ch of moves) {
		r += Number(ch === 'S') - Number(ch === 'N');
		c += Number(ch === 'E') - Number(ch === 'W');
		river[r][c] = true;
	}
	return { rows, cols, river };
}

export const SAMPLE = riverGrid(6, 4, 3, 3, 'NWESSWEWS');
/** Query 4 of the sample (answer 3) and the whole grid (one region around a hole). */
export const QUERY: Rect = { ar: 1, ac: 2, br: 5, bc: 3 };
export const WHOLE: Rect = { ar: 1, ac: 1, br: 6, bc: 4 };

const inside = (q: Rect, r: number, c: number) => q.ar <= r && r <= q.br && q.ac <= c && c <= q.bc;

/** Euler's formula on the land graph of a rectangle: vertices, edges, 2 x 2 land blocks, the river hole. */
export function eulerCount(g: RiverGrid, q: Rect) {
	const land = (r: number, c: number) => inside(q, r, c) && !g.river[r][c];
	let V = 0;
	let E = 0;
	let blocks = 0;
	let r0 = Infinity;
	let r1 = -Infinity;
	let c0 = Infinity;
	let c1 = -Infinity;
	for (let r = 1; r <= g.rows; r += 1)
		for (let c = 1; c <= g.cols; c += 1) {
			if (g.river[r][c]) {
				r0 = Math.min(r0, r);
				r1 = Math.max(r1, r);
				c0 = Math.min(c0, c);
				c1 = Math.max(c1, c);
			}
			if (!land(r, c)) continue;
			V += 1;
			if (land(r, c + 1)) E += 1;
			if (land(r + 1, c)) E += 1;
			if (land(r, c + 1) && land(r + 1, c) && land(r + 1, c + 1)) blocks += 1;
		}
	const hole = q.ar < r0 && r1 < q.br && q.ac < c0 && c1 < q.bc ? 1 : 0;
	return { V, E, blocks, hole, regions: V - E + blocks + hole };
}

/** Region number (1, 2, ... in row-major order of first cell) of every land cell of the rectangle; 0 elsewhere. */
export function floodRegions(g: RiverGrid, q: Rect) {
	const id = Array.from({ length: g.rows + 2 }, () => Array<number>(g.cols + 2).fill(0));
	let k = 0;
	for (let r = q.ar; r <= q.br; r += 1)
		for (let c = q.ac; c <= q.bc; c += 1) {
			if (g.river[r][c] || id[r][c]) continue;
			k += 1;
			const st: [number, number][] = [[r, c]];
			id[r][c] = k;
			while (st.length) {
				const [x, y] = st.pop()!;
				for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
					const nx = x + dx;
					const ny = y + dy;
					if (!inside(q, nx, ny) || g.river[nx][ny] || id[nx][ny]) continue;
					id[nx][ny] = k;
					st.push([nx, ny]);
				}
			}
		}
	return { id, count: k };
}

const T = {
	en: {
		caption: (q: Rect, n: number) => `Rectangle (${q.ar}, ${q.ac})–(${q.br}, ${q.bc}): ${n} land region${n === 1 ? '' : 's'}; ≈ = river, ~ = river outside the rectangle`,
		region: 'land cell, labeled by its region',
		river: 'river cell',
		out: 'outside the rectangle',
	},
	vi: {
		caption: (q: Rect, n: number) => `Hình chữ nhật (${q.ar}, ${q.ac})–(${q.br}, ${q.bc}): ${n} vùng đất; ≈ = sông, ~ = sông ngoài hình chữ nhật`,
		region: 'ô đất, ghi số vùng của nó',
		river: 'ô sông',
		out: 'ngoài hình chữ nhật',
	},
};

/** The sample grid as a Matrix: river '≈' ('~' outside the rectangle, so it is not told apart by opacity only), land cells of the rectangle labeled R1, R2, ...; rows and columns 1-based. */
export function rainbowMatrix(lang: Lang, q: Rect) {
	const g = SAMPLE;
	const { id, count } = floodRegions(g, q);
	const marks: Record<string, Mark> = {};
	const rows: string[][] = [];
	for (let r = 1; r <= g.rows; r += 1) {
		const row: string[] = [];
		for (let c = 1; c <= g.cols; c += 1) {
			const key = `${r - 1},${c - 1}`;
			if (!inside(q, r, c)) {
				row.push(g.river[r][c] ? '~' : '');
				marks[key] = 'muted';
			} else if (g.river[r][c]) {
				row.push('≈');
				marks[key] = 'bad';
			} else {
				row.push(`R${id[r][c]}`);
				marks[key] = 'done';
			}
		}
		rows.push(row);
	}
	const t = T[lang];
	return {
		rows,
		rowHeaders: Array.from({ length: g.rows }, (_, i) => i + 1),
		colHeaders: Array.from({ length: g.cols }, (_, i) => i + 1),
		marks,
		caption: t.caption(q, count),
	};
}

export function rainbowLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'done' as Mark, label: t.region },
		{ mark: 'bad' as Mark, label: t.river },
		{ mark: 'muted' as Mark, label: t.out },
	];
}
