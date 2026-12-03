/**
 * Figures of the Degree Sequences page (EN and VI import the same functions). Step figures are frames of the
 * Havel-Hakimi run on the worked example; figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, erdosGallaiRows, hhSteps } from './havel-hakimi';

export { EXAMPLE };

export const run = (d: number[] = EXAMPLE, rule: 'largest' | 'smallest' = 'largest') => collect(hhSteps([...d], rule));

/** Step indices of the worked example: the first pick, the end of every round, the last join. */
export function frames(d: number[] = EXAMPLE) {
	const st = run(d);
	const picks = st.map((s, i) => (s.msg === 'pick' ? i : -1)).filter((i) => i >= 0);
	return {
		firstPick: picks[0],
		/** last join of round r (1-based) = the step before pick r + 1 */
		roundEnd: (r: number) => (r < picks.length ? picks[r] - 1 : st.length - 2),
		rounds: picks.length,
		count: st.length,
		last: st.length - 1,
	};
}

/** Edges of the final graph as "u-v" strings. */
export function finalEdges(d: number[] = EXAMPLE, rule: 'largest' | 'smallest' = 'largest') {
	const st = run(d, rule);
	const s = st[st.length - 1].state;
	return { edges: s.edges.map(([a, b]) => `${a + 1}-${b + 1}`), ok: s.ok, rem: s.rem };
}

/* ------------------------------------------------------------------ Erdos-Gallai tables */

const EG_T = {
	en: { k: 'k', left: 'd₁ + … + d_k', right: 'k(k−1) + Σ min(d_i, k)', cap: (s: string) => `Erdős–Gallai for ${s} (sorted, largest first); red = the inequality fails` },
	vi: { k: 'k', left: 'd₁ + … + d_k', right: 'k(k−1) + Σ min(d_i, k)', cap: (s: string) => `Erdős–Gallai cho ${s} (đã sắp xếp, lớn nhất trước); đỏ = bất đẳng thức sai` },
};
export function egMatrix(d: number[], lang: Lang) {
	const eg = erdosGallaiRows(d);
	const marks: Record<string, Mark> = {};
	eg.rows.forEach((r, i) => {
		if (!r.ok) (marks[`0,${i}`] = 'bad'), (marks[`1,${i}`] = 'bad');
	});
	return {
		rows: [eg.rows.map((r) => r.left), eg.rows.map((r) => r.right)],
		rowHeaders: [EG_T[lang].left, EG_T[lang].right],
		colHeaders: eg.rows.map((r) => `k=${r.k}`),
		marks,
		caption: EG_T[lang].cap(eg.sorted.join(' ')),
	};
}

/* ------------------------------------------------------------------ the exchange step */

/**
 * A realisation where v = 1 is joined to w = 3 but not to u = 2, although d(u) >= d(w); x = 4 is a neighbour of u
 * that is not a neighbour of w. Swapping v-w, u-x for v-u, w-x keeps every degree.
 */
export const SWAP = {
	before: [
		[1, 3],
		[2, 4],
		[2, 5],
		[3, 5],
	] as [number, number][],
	after: [
		[1, 2],
		[3, 4],
		[2, 5],
		[3, 5],
	] as [number, number][],
	removed: ['1-3', '2-4'],
	added: ['1-2', '3-4'],
};
const SWAP_POS = [
	{ x: 0.1, y: 0.5 },
	{ x: 0.45, y: 0.1 },
	{ x: 0.45, y: 0.9 },
	{ x: 0.9, y: 0.1 },
	{ x: 0.9, y: 0.9 },
];
const SWAP_SUB = ['v', 'u', 'w', 'x', ''];
export function degreesOf(n: number, edges: [number, number][]) {
	const d = Array(n).fill(0);
	for (const [a, b] of edges) (d[a - 1]++, d[b - 1]++);
	return d;
}
const SW_T = {
	en: { before: 'before: v–w and u–x (red) are edges, v–u is not', after: 'after: v–u and w–x (green), same degrees' },
	vi: { before: 'trước: v–w và u–x (đỏ) là cạnh, v–u thì không', after: 'sau: v–u và w–x (xanh lá), bậc giữ nguyên' },
};
export function swapGraph(which: 'before' | 'after', lang: Lang) {
	const list = SWAP[which];
	const special = which === 'before' ? SWAP.removed : SWAP.added;
	const mark: Mark = which === 'before' ? 'bad' : 'done';
	const d = degreesOf(5, list);
	return {
		title: SW_T[lang][which],
		nodes: SWAP_POS.map((p, i) => ({ id: i + 1, label: i + 1, ...p, sub: `${SWAP_SUB[i]}${SWAP_SUB[i] ? ' ' : ''}d=${d[i]}` })),
		edges: list.map(([a, b]) => ({ from: a, to: b, mark: special.includes(`${a}-${b}`) ? mark : undefined })),
		width: 360,
		height: 200,
		radius: 18,
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Bytes at n vertices and S = d_1 + ... + d_n (m = S / 2 edges): the priority queue holds at most n pairs (8 bytes),
 * edges m pairs (8 bytes), d n + 1 ints, taken at most n pairs.
 */
export function memoryBytes(n = 100000, S = 200000) {
	const m = S / 2;
	return { pq: n * 8, edges: m * 8, d: (n + 1) * 4, taken: n * 8, total: n * 8 + m * 8 + (n + 1) * 4 + n * 8 };
}
