/**
 * Figures of the Hungarian / Assignment page (EN and VI import the same functions). Frames are steps of the engine run
 * on the CSES sample; figures.test.ts asserts every number the page prints. Rows are 1..n, columns 1′..m′.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { PairStep } from '../engines/pairing/types';
import { EXAMPLE, hungarianDef, type HungarianResult, type MatInput } from './hungarian';

export { EXAMPLE, hungarianDef };

export const hungarianRun = (x: MatInput = EXAMPLE): PairStep[] => collect(hungarianDef.run(x), 5000);
export function hungarianAnswer(x: MatInput = EXAMPLE): HungarianResult {
	const st = hungarianRun(x);
	return st[st.length - 1].state.result as unknown as HungarianResult;
}

/** Step indices of the worked example, in page order. */
export function hungarianFrames() {
	const st = hungarianRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	return {
		/** row 1: the first shift (delta 8), column 2′ tight */
		firstShift: idx('shift')[0],
		/** row 2 placed: 2 – 1′ */
		secondFlip: idx('flip')[1],
		/** row 3: column 1′ is taken by row 2 */
		busy: idx('busy')[0],
		/** row 3: the third shift (delta 1), column 3′ becomes tight */
		thirdShift: idx('shift')[4],
		/** row 3 placed */
		thirdFlip: idx('flip')[2],
		/** row 4: delta 0, column 4′ was already tight */
		zeroShift: idx('shift')[6],
		/** row 4: the path 4 – 2′ = 1 – 4′ is flipped */
		lastFlip: idx('flip')[3],
		last: st.length - 1,
		count: st.length,
	};
}

/** Running time / memory numbers of "How Far It Scales" (template on an n x m matrix). */
export function scale(n: number, m: number) {
	const ops = n * n * m;
	// a: (n+1) vectors of (m+1) long long; u (n+1), v (m+1), minv (m+1) long long; p, way int; used char
	const bytes = (n + 1) * ((m + 1) * 8 + 24) + (n + 1) * 8 + (m + 1) * 8 * 2 + (m + 1) * 4 * 2 + (m + 1);
	return { ops, bytes };
}

/* ------------------------------------------------------------------ the greedy counterexample */

const T = {
	en: { greedy: 'row by row, cheapest free column: 1 + 1000', opt: 'optimum: 2 + 1' },
	vi: { greedy: 'từng hàng, cột trống rẻ nhất: 1 + 1000', opt: 'tối ưu: 2 + 1' },
};
/** [[1, 2], [1, 1000]]: greedy takes 1 – 1′ and is left with 2 – 2′ (1000). */
export const TRAP = [
	[1, 2],
	[1, 1000],
];
export function greedyAssign(a: number[][]) {
	const n = a.length;
	const used = Array(a[0].length).fill(false);
	const pick: number[] = [];
	let cost = 0;
	for (let i = 0; i < n; i += 1) {
		let best = -1;
		for (let j = 0; j < a[i].length; j += 1) if (!used[j] && (best < 0 || a[i][j] < a[i][best])) best = j;
		used[best] = true;
		pick.push(best + 1);
		cost += a[i][best];
	}
	return { pick, cost };
}
function trapFigure(pick: number[], title: string) {
	const nodes = [
		{ id: 'L1', label: '1', x: 0.1, y: 0 },
		{ id: 'L2', label: '2', x: 0.1, y: 1 },
		{ id: 'R1', label: '1′', x: 0.9, y: 0 },
		{ id: 'R2', label: '2′', x: 0.9, y: 1 },
	];
	const edges = [];
	for (let i = 1; i <= 2; i += 1)
		for (let j = 1; j <= 2; j += 1)
			edges.push({ from: `L${i}`, to: `R${j}`, label: String(TRAP[i - 1][j - 1]), mark: (pick[i - 1] === j ? (TRAP[i - 1][j - 1] >= 1000 ? 'bad' : 'done') : 'muted') as Mark });
	return { nodes, edges, title, width: 260, height: 120, radius: 15 };
}
export const greedyFigure = (lang: Lang) => trapFigure(greedyAssign(TRAP).pick, T[lang].greedy);
export const optimumFigure = (lang: Lang) => trapFigure([2, 1], T[lang].opt);
export const trapLegend = (lang: Lang) => [
	{ mark: 'done' as Mark, label: lang === 'en' ? 'chosen cell' : 'ô được chọn' },
	{ mark: 'bad' as Mark, label: lang === 'en' ? 'forced expensive cell' : 'ô đắt bị ép chọn' },
	{ mark: 'muted' as Mark, label: lang === 'en' ? 'not chosen' : 'không chọn' },
];
