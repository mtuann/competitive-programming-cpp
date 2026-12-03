/**
 * Figures of the De Bruijn Sequence page (EN and VI import the same functions). Step figures are frames of the
 * template's run for n = 3; figures.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE_N, dbSteps, preferGreedy, windows } from './debruijn';

export const run = (n: number = EXAMPLE_N) => collect(dbSteps(n));

/** Step indices of the worked example (n = 3). */
export function frames(n: number = EXAMPLE_N) {
	const st = run(n);
	const early = st.map((s, i) => (s.msg === 'popEarly' ? i : -1)).filter((i) => i >= 0);
	const pushes = st.map((s, i) => (s.msg === 'push' ? i : -1)).filter((i) => i >= 0);
	return {
		/** the last push before the first early pop: the first walk is stuck */
		firstStuck: early[0] - 1,
		firstEarly: early[0],
		/** the last push before the second early pop: the detour is stuck */
		detourStuck: early[1] - 1,
		lastPush: pushes[pushes.length - 1],
		earlyCount: early.length,
		count: st.length,
		last: st.length - 1,
	};
}

const T = {
	en: {
		windows: (s: string, n: number) => `${s}: the ${n}-bit windows below each starting position`,
		greedy: (s: string) => `Prefer 0, start 000: stuck at ${s}`,
		cyc: (s: string) => `Only the 8 cycle bits ${s}`,
	},
	vi: {
		windows: (s: string, n: number) => `${s}: dưới mỗi vị trí bắt đầu là cửa sổ ${n} bit`,
		greedy: (s: string) => `Ưu tiên 0, từ 000: bế tắc tại ${s}`,
		cyc: (s: string) => `Chỉ 8 bit chu trình ${s}`,
	},
};

/** An ArrayStrip of the bits of s with the n-bit window that starts at each position written below it. */
export function windowStrip(s: string, n: number, lang: Lang, kind: 'windows' | 'greedy' | 'cyc' = 'windows') {
	const w = windows(s, n);
	const seen = new Map<string, number>();
	for (const x of w) seen.set(x, (seen.get(x) ?? 0) + 1);
	const marks: Record<number, Mark> = {};
	w.forEach((x, i) => (marks[i] = seen.get(x)! > 1 ? 'bad' : 'done'));
	return {
		values: s.split(''),
		subs: s.split('').map((_, i) => w[i] ?? ''),
		marks,
		indexBase: 0,
		cellWidth: 40,
		title: kind === 'windows' ? T[lang].windows(s, n) : kind === 'greedy' ? T[lang].greedy(s) : T[lang].cyc(s),
	};
}

/** The 2^n words of length n that do not occur in s. */
export function missingWords(s: string, n: number): string[] {
	const have = new Set(windows(s, n));
	const out: string[] = [];
	for (let x = 0; x < 1 << n; x += 1) {
		const w = x.toString(2).padStart(n, '0');
		if (!have.has(w)) out.push(w);
	}
	return out;
}

export const greedyZero = (n = 3) => preferGreedy(n, 0);
export const greedyOne = (n = 3) => preferGreedy(n, 1);
