/**
 * Static figures and printed numbers of the LCS / edit distance page (EN and VI import the same functions).
 * Step figures are steps of editSteps (the template's edit_table + edit_script lines) picked by cell;
 * the overview is the step that computes the last cell; the LCS and Hirschberg figures are dp-table states
 * built from the model. alignment.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { DpArrow, DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, LCS_EXAMPLE, editSteps, headers, hirschbergSplit, lcsTable, lcsWalk } from './alignment';

export const steps = (lang: Lang): Step<DpTableState>[] => collect(editSteps(EXAMPLE.a, EXAMPLE.b, lang));

/** Indices of the step figures in steps(lang). */
export function stepIndex(S: Step<DpTableState>[]) {
	const cell = (i: number, j: number) => S.findIndex((s) => (s.msg === 'match' || s.msg === 'diff') && s.vars?.i === i && s.vars?.j === j);
	return {
		base: 0,
		c11: cell(1, 1),
		c22: cell(2, 2),
		c34: cell(3, 4),
		c45: cell(4, 5),
		answer: S.findIndex((s) => s.msg === 'answer'),
		end: S.length - 1,
	};
}

/** Legend of the last step figure (the walk back). */
export function walkLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'path back, free moves' },
				{ mark: 'bad', label: 'a paid operation' },
			]
		: [
				{ mark: 'done', label: 'đường đi ngược, bước không tốn phí' },
				{ mark: 'bad', label: 'một phép tốn chi phí' },
			];
}

export function overviewCaption(lang: Lang): string {
	return {
		en: 'dp[4][5] (LOVE → MOVIE) reads three neighbours, one per last move: the diagonal (keep or replace the last letters), the cell above (delete the last letter of a), the cell to the left (insert the last letter of b). E = E, so the diagonal costs 0: min(2, 4, 3) = 2.',
		vi: 'dp[4][5] (LOVE → MOVIE) đọc ba ô kề, mỗi ô ứng với một bước cuối: đường chéo (giữ hoặc thay hai chữ cuối), ô phía trên (xóa chữ cuối của a), ô bên trái (chèn chữ cuối của b). E = E nên đường chéo tốn 0: min(2, 4, 3) = 2.',
	}[lang];
}

/** LCS table of Variants with the walk back: matched letters green with their letter, other moves blue. */
export function lcsFigure(lang: Lang): { state: DpTableState; caption: string; lcs: string } {
	const { a, b } = LCS_EXAMPLE;
	const dp = lcsTable(a, b);
	const { s, path, matches } = lcsWalk(a, b, dp);
	const arrows: DpArrow[] = [];
	for (let t = 0; t + 1 < path.length; t++) {
		const [i, j] = path[t];
		const diag = path[t + 1][0] === i - 1 && path[t + 1][1] === j - 1;
		arrows.push({ from: path[t], to: path[t + 1], mark: diag ? 'done' : 'visited', label: diag ? a[i - 1] : undefined });
	}
	const marks: Record<string, Mark> = {};
	for (const c of path) marks[`${c[0]},${c[1]}`] = 'visited';
	for (const c of matches) marks[`${c[0]},${c[1]}`] = 'done';
	const caption = {
		en: `LCS of ${a} and ${b}: dp[${a.length}][${b.length}] = ${dp[a.length][b.length]}. The walk back moves diagonally on a match (green, the letter joins the LCS) and otherwise towards the larger neighbour (up on a tie). Read backwards: ${s}.`,
		vi: `LCS của ${a} và ${b}: dp[${a.length}][${b.length}] = ${dp[a.length][b.length]}. Đường đi ngược đi chéo khi hai chữ khớp (xanh lá, chữ đó thuộc LCS), nếu không thì đi về ô lớn hơn (bằng nhau thì đi lên). Đọc ngược lại: ${s}.`,
	}[lang];
	return {
		state: { cells: dp, rowHeaders: headers(a), colHeaders: headers(b), corner: 'a \\ b', arrows, marks },
		caption,
		lcs: s,
	};
}

/** Hirschberg's first split on XMJYAUZ / MZJAWXU: rows F, B (aligned by the split k) and F + B. */
export const HIRSCHBERG = { a: 'XMJYAUZ', b: 'MZJAWXU' };
export function hirschbergFigure(lang: Lang): { state: DpTableState; caption: string; k: number; mid: number; best: number } {
	const { a, b } = HIRSCHBERG;
	const { mid, F, B, sums, k } = hirschbergSplit(a, b);
	const m = b.length;
	const Brow = F.map((_, t) => B[m - t]);
	const best = sums[k];
	const top = a.slice(0, mid);
	const bottom = a.slice(mid);
	const rowHeaders = { en: [`F: ${top}`, `B: ${bottom}`, 'F + B'], vi: [`F: ${top}`, `B: ${bottom}`, 'F + B'] }[lang];
	const caption = {
		en: `Split a = ${a} after ${mid} letters. Column k: F = LCS(${top}, first k letters of ${b}), B = LCS(${bottom}, the other ${m} − k letters). The largest F + B = ${best} is at k = ${k}: the LCS pairs ${top} with ${b.slice(0, k)} and ${bottom} with ${b.slice(k)}, and each half is solved the same way.`,
		vi: `Chia a = ${a} sau ${mid} chữ. Cột k: F = LCS(${top}, k chữ đầu của ${b}), B = LCS(${bottom}, ${m} − k chữ còn lại). F + B lớn nhất = ${best} tại k = ${k}: LCS ghép ${top} với ${b.slice(0, k)} và ${bottom} với ${b.slice(k)}, rồi mỗi nửa được giải theo cùng cách.`,
	}[lang];
	return {
		state: {
			cells: [F, Brow, sums],
			rowHeaders,
			colHeaders: F.map((_, t) => `k=${t}`),
			corner: '',
			path: [[2, k]],
			marks: { [`0,${k}`]: 'visited', [`1,${k}`]: 'visited' },
		},
		caption,
		k,
		mid,
		best,
	};
}
