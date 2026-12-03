/**
 * Figures of the Stable Marriage page (EN and VI import the same functions). Frames are steps of the engine run on
 * the UVa 1175 sample (girls propose); figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { PairStep } from '../engines/pairing/types';
import { blockingPairs, EXAMPLE, gsDef, type GsResult, type PrefInput } from './gale-shapley';

export { blockingPairs, EXAMPLE, gsDef };

export const gsRun = (x: PrefInput = EXAMPLE): PairStep[] => collect(gsDef.run(x), 5000);
export function gsAnswer(x: PrefInput = EXAMPLE): GsResult {
	const st = gsRun(x);
	return st[st.length - 1].state.result as unknown as GsResult;
}

export function gsFrames() {
	const st = gsRun();
	const idx = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	return {
		/** girl 1 proposes to boy 1, who is free */
		firstTake: idx('take')[0],
		/** girl 4 proposes to boy 3, who drops girl 3 */
		firstSwap: idx('swap')[0],
		/** girl 3 proposes to boy 5, who drops girl 2 */
		secondSwap: idx('swap')[1],
		/** girl 2 takes boy 2 */
		afterChain: idx('take')[3],
		last: st.length - 1,
		count: st.length,
	};
}

/** Every stable matching (mp[p] = accepter, index 0 unused), by brute force; n <= 7. */
export function allStable(x: PrefInput): number[][] {
	const n = x.n;
	const out: number[][] = [];
	const used = Array(n + 1).fill(false);
	const mp = Array(n + 1).fill(0);
	const go = (p: number) => {
		if (p > n) {
			if (blockingPairs(x, mp).length === 0) out.push([...mp]);
			return;
		}
		for (let a = 1; a <= n; a += 1)
			if (!used[a]) {
				used[a] = true;
				mp[p] = a;
				go(p + 1);
				used[a] = false;
			}
	};
	go(1);
	return out;
}

/** The matching with the smallest total rank (both sides, rank 1 = first choice), by brute force. */
export function minRankSum(x: PrefInput): { mp: number[]; sum: number } {
	const n = x.n;
	let best = { mp: [] as number[], sum: Infinity };
	const used = Array(n + 1).fill(false);
	const mp = Array(n + 1).fill(0);
	const cost = (p: number, a: number) => x.prop[p - 1].indexOf(a) + 1 + x.acc[a - 1].indexOf(p) + 1;
	const go = (p: number, s: number) => {
		if (p > n) {
			if (s < best.sum) best = { mp: [...mp], sum: s };
			return;
		}
		for (let a = 1; a <= n; a += 1)
			if (!used[a]) {
				used[a] = true;
				mp[p] = a;
				go(p + 1, s + cost(p, a));
				used[a] = false;
			}
	};
	go(1, 0);
	return best;
}

/** "First come, first served": proposers in order 1..n, an accepter keeps the first proposal for good. */
export function firstCome(x: PrefInput): number[] {
	const n = x.n;
	const mp = Array(n + 1).fill(0);
	const taken = Array(n + 1).fill(false);
	for (let p = 1; p <= n; p += 1)
		for (const a of x.prop[p - 1])
			if (!taken[a]) {
				taken[a] = true;
				mp[p] = a;
				break;
			}
	return mp;
}

/** Scale numbers of "How Far It Scales" for n per side. */
export function scale(n: number) {
	return { proposals: n * n - n + 1, rankBytes: (n + 1) * ((n + 1) * 4 + 24), numbers: 2 * n * n };
}

/* ------------------------------------------------------------------ static figures */

const T = {
	en: { unstable: 'smallest total rank: 4 – 3′ blocks', stable: 'Gale–Shapley: stable', first: 'first come, first served: three blocking pairs' },
	vi: { unstable: 'tổng hạng nhỏ nhất: 4 – 3′ là cặp chặn', stable: 'Gale–Shapley: ổn định', first: 'ai đến trước được trước: ba cặp chặn' },
};

function matchingFigure(x: PrefInput, mp: number[], title: string) {
	const n = x.n;
	const y = (k: number) => (n === 1 ? 0.5 : k / (n - 1));
	const nodes = [
		...Array.from({ length: n }, (_, k) => ({ id: `L${k + 1}`, label: `${k + 1}`, x: 0.1, y: y(k) })),
		...Array.from({ length: n }, (_, k) => ({ id: `R${k + 1}`, label: `${k + 1}′`, x: 0.9, y: y(k) })),
	];
	const edges: { from: string; to: string; mark?: Mark; dashed?: boolean }[] = [];
	for (let p = 1; p <= n; p += 1) edges.push({ from: `L${p}`, to: `R${mp[p]}`, mark: 'done' });
	for (const [p, a] of blockingPairs(x, mp)) edges.push({ from: `L${p}`, to: `R${a}`, mark: 'bad', dashed: true });
	return { nodes, edges, title, width: 260, height: 52 * (n - 1) + 40, radius: 15 };
}

export const unstableFigure = (lang: Lang) => matchingFigure(EXAMPLE, minRankSum(EXAMPLE).mp, T[lang].unstable);
export const stableFigure = (lang: Lang) => matchingFigure(EXAMPLE, gsAnswer().match_p, T[lang].stable);
export const firstComeFigure = (lang: Lang) => matchingFigure(EXAMPLE, firstCome(EXAMPLE), T[lang].first);
export const pairLegend = (lang: Lang) => [
	{ mark: 'done' as Mark, label: lang === 'en' ? 'matched pair' : 'cặp đã ghép' },
	{ mark: 'bad' as Mark, label: lang === 'en' ? 'blocking pair' : 'cặp chặn' },
];
