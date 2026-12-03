/**
 * Figures of the Matching page (EN and VI import the same functions). Frames are steps of the engine runs on the
 * worked example; figures.test.ts asserts every number the page prints. Left vertices are 1..nl, right 1′..nr′.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { PairStep } from '../engines/pairing/types';
import type { BipInput } from '../engines/pairing/bipartite';
import { EXAMPLE, kuhnDef, type KuhnResult } from './kuhn';
import { HK_EXAMPLE, hkDef, type HkResult } from './hopcroft-karp';

export { EXAMPLE, HK_EXAMPLE, hkDef, kuhnDef };

export const kuhnRun = (g: BipInput = EXAMPLE): PairStep[] => collect(kuhnDef.run(g), 2000);
export const hkRun = (g: BipInput = HK_EXAMPLE): PairStep[] => collect(hkDef.run(g), 2000);
export function kuhnAnswer(g: BipInput = EXAMPLE): KuhnResult {
	const st = kuhnRun(g);
	return st[st.length - 1].state.result as unknown as KuhnResult;
}
export function hkAnswer(g: BipInput = HK_EXAMPLE): HkResult {
	const st = hkRun(g);
	return st[st.length - 1].state.result as unknown as HkResult;
}

/** Step indices of the worked example, in page order. */
export function kuhnFrames() {
	const st = kuhnRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	return {
		/** search 2: 4′ is taken by 1, try_kuhn(1) fails */
		innerFail: idx('fail')[0],
		/** search 2 ends: 2 – 3′ */
		secondTake: idx('take')[1],
		/** search 3: the augmenting path 3 – 3′ = 2 – 2′ is flipped */
		reroute: idx('reroute')[0],
		/** search 4 fails */
		lost: idx('lost')[0],
		/** maximum matching */
		size: idx('size')[0],
		/** König's cover */
		last: st.length - 1,
		count: st.length,
	};
}
export function hkFrames() {
	const st = hkRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	return { bfs1: idx('bfs')[0], bfs2: idx('bfs')[1], take2: idx('take').at(-1)!, last: st.length - 1, count: st.length };
}

/* ------------------------------------------------------------------ static two-column figures */

const T = {
	en: { before: 'before: M (green) and an augmenting path P', after: 'after: M ⊕ P has one more edge', greedy: 'first come, first served', opt: 'maximum matching' },
	vi: { before: 'trước: M (xanh lá) và một đường tăng P', after: 'sau: M ⊕ P có thêm một cạnh', greedy: 'ai đến trước được trước', opt: 'cặp ghép cực đại' },
};

interface FigEdge {
	u: number;
	v: number;
	mark?: Mark;
	dashed?: boolean;
}
function twoColumns(nl: number, nr: number, edges: FigEdge[], title: string, lm: Record<number, Mark> = {}, rm: Record<number, Mark> = {}) {
	const rows = Math.max(nl, nr);
	const y = (k: number) => (rows === 1 ? 0.5 : k / (rows - 1));
	const nodes = [
		...Array.from({ length: nl }, (_, k) => ({ id: `L${k + 1}`, label: `${k + 1}`, x: 0.1, y: y(k), mark: lm[k + 1] })),
		...Array.from({ length: nr }, (_, k) => ({ id: `R${k + 1}`, label: `${k + 1}′`, x: 0.9, y: y(k), mark: rm[k + 1] })),
	];
	return { nodes, edges: edges.map((e) => ({ from: `L${e.u}`, to: `R${e.v}`, mark: e.mark, dashed: e.dashed })), title, width: 260, height: 52 * (rows - 1) + 40, radius: 15 };
}

/** The overview: M = {1 – 4′, 2 – 3′} and P = 3 – 3′ = 2 – 2′ (search 3 of the worked example), then M ⊕ P. */
export const OVERVIEW = { before: [[1, 4], [2, 3]], path: [[3, 3], [2, 3], [2, 2]] };
export function overviewBefore(lang: Lang) {
	const inM = new Set(OVERVIEW.before.map(([u, v]) => `${u}-${v}`));
	const onP = new Set(OVERVIEW.path.map(([u, v]) => `${u}-${v}`));
	const edges = EXAMPLE.edges.map((e) => {
		const k = `${e.u}-${e.v}`;
		return { u: e.u, v: e.v, mark: (onP.has(k) ? 'active' : inM.has(k) ? 'done' : 'muted') as Mark, dashed: onP.has(k) && !inM.has(k) };
	});
	return twoColumns(4, 4, edges, T[lang].before, { 3: 'candidate' }, { 2: 'candidate' });
}
/** M ⊕ P as "u-v" keys. */
export function overviewAfterSet(): string[] {
	const a = new Set(OVERVIEW.before.map(([u, v]) => `${u}-${v}`));
	for (const [u, v] of OVERVIEW.path) {
		const k = `${u}-${v}`;
		if (a.has(k)) a.delete(k);
		else a.add(k);
	}
	return [...a].sort();
}
export function overviewAfter(lang: Lang) {
	const after = new Set(overviewAfterSet());
	const edges = EXAMPLE.edges.map((e) => ({ u: e.u, v: e.v, mark: (after.has(`${e.u}-${e.v}`) ? 'done' : 'muted') as Mark }));
	return twoColumns(4, 4, edges, T[lang].after);
}
export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'matched edge (in M)' },
				{ mark: 'active', label: 'on P: dashed = not in M, solid = in M' },
				{ mark: 'candidate', label: 'free end of P' },
				{ mark: 'muted', label: 'other edge' },
			]
		: [
				{ mark: 'done', label: 'cạnh ghép (thuộc M)' },
				{ mark: 'active', label: 'trên P: nét đứt = không thuộc M, nét liền = thuộc M' },
				{ mark: 'candidate', label: 'đầu mút trống của P' },
				{ mark: 'muted', label: 'cạnh khác' },
			];
}

/** Counterexample: the chain of kit edge case 7 (1-2 1-1 2-3 2-2 3-4 3-3 4-4). */
export const CHAIN: BipInput = {
	nl: 4,
	nr: 4,
	edges: [
		[1, 2],
		[1, 1],
		[2, 3],
		[2, 2],
		[3, 4],
		[3, 3],
		[4, 4],
	].map(([u, v]) => ({ u, v })),
};
/** First come, first served: each left vertex takes its first free right vertex, never re-routes. */
export function greedyMatching(g: BipInput = CHAIN): { pairs: [number, number][]; failed: number[] } {
	const takenR = new Set<number>();
	const pairs: [number, number][] = [];
	const failed: number[] = [];
	for (let u = 1; u <= g.nl; u += 1) {
		const v = g.edges.find((e) => e.u === u && !takenR.has(e.v))?.v;
		if (v === undefined) failed.push(u);
		else takenR.add(v), pairs.push([u, v]);
	}
	return { pairs, failed };
}
export function greedyFigure(lang: Lang) {
	const { pairs, failed } = greedyMatching();
	const inG = new Set(pairs.map(([u, v]) => `${u}-${v}`));
	const edges = CHAIN.edges.map((e) => ({ u: e.u, v: e.v, mark: (inG.has(`${e.u}-${e.v}`) ? 'done' : 'muted') as Mark }));
	return twoColumns(4, 4, edges, `${T[lang].greedy}: ${pairs.length}`, Object.fromEntries(failed.map((u) => [u, 'bad' as Mark])));
}
export function chainOptimumFigure(lang: Lang) {
	const r = kuhnAnswer(CHAIN);
	const edges = CHAIN.edges.map((e) => ({ u: e.u, v: e.v, mark: (r.match_l[e.u] === e.v ? 'done' : 'muted') as Mark }));
	return twoColumns(4, 4, edges, `${T[lang].opt}: ${r.size}`);
}
export function greedyLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'matched edge' },
				{ mark: 'bad', label: 'left unmatched by the greedy' },
				{ mark: 'muted', label: 'unused edge' },
			]
		: [
				{ mark: 'done', label: 'cạnh ghép' },
				{ mark: 'bad', label: 'bị tham lam bỏ lại' },
				{ mark: 'muted', label: 'cạnh không dùng' },
			];
}

/* ------------------------------------------------------------------ How Far It Scales */

/**
 * Bounds (steps) and bytes: int = 4 bytes, vector header = 24 bytes. Kuhn: nl searches, each reads every right vertex
 * and every edge at most once: nl * (nr + m). Hopcroft-Karp: about m * sqrt(nl + nr).
 */
export function scale() {
	const kuhn = (nl: number, nr: number, m: number) => nl * (nr + m);
	const hk = (nl: number, nr: number, m: number) => Math.round(m * Math.sqrt(nl + nr));
	const bytes = (nl: number, nr: number, m: number) => m * 4 + (nl + 1) * 24 + (nl + 1) * 4 + 2 * (nr + 1) * 4;
	const cses = { nl: 500, nr: 500, m: 1000 };
	const lc = { nl: 100000, nr: 100000, m: 200000 };
	return {
		cses: { ...cses, kuhn: kuhn(cses.nl, cses.nr, cses.m), hk: hk(cses.nl, cses.nr, cses.m), bytes: bytes(cses.nl, cses.nr, cses.m) },
		lc: { ...lc, kuhn: kuhn(lc.nl, lc.nr, lc.m), hk: hk(lc.nl, lc.nr, lc.m), bytes: bytes(lc.nl, lc.nr, lc.m) },
		/** brute force over subsets of the k = 14 edges of a small test, and the girls' bitmask DP at m = 20 */
		subsets14: 2 ** 14,
		dp20: 20 * 2 ** 20,
		/** rows of the limits table: n per side, m = 2n edges */
		table: [7, 500, 5000, 100000].map((n) => ({ n, kuhn: kuhn(n, n, 2 * n), hk: hk(n, n, 2 * n) })),
	};
}
