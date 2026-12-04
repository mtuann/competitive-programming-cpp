/**
 * Going Deeper on the Monotonic Stack / Queue page:
 *   - sliding-window aggregation (SWAG): a queue as two stacks, the front stack storing suffix folds in queue
 *     order, the back stack one running fold. `swagRun` replays templates/data-structures/swag.cpp on a list of
 *     operations; `swagStrips` turns a state into two ArrayStrip figures.
 *   - monotone-queue DP: ABC334 F sample 1, dp[i] = D[i] + home(i) + min over j in [i − K, i − 1] of g[j].
 * Every number the page prints is asserted in swag.test.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export interface SwagState<T> {
	/** Front stack bottom → top: [value, suffix fold]; the top (last) is the front of the queue. */
	front: [T, T][];
	/** Back stack bottom → top, in queue order. */
	back: T[];
	backFold: T;
	fold: T;
	moved: number;
}

export type SwagOp<T> = { push: T } | 'pop';

export function swagRun<T>(ops: SwagOp<T>[], e: T, op: (x: T, y: T) => T): SwagState<T>[] {
	const front: [T, T][] = [];
	let back: T[] = [];
	let backFold = e;
	let moved = 0;
	const out: SwagState<T>[] = [];
	for (const o of ops) {
		if (o === 'pop') {
			if (front.length === 0) {
				for (let i = back.length - 1; i >= 0; i--) {
					const suffix = front.length === 0 ? back[i] : op(back[i], front[front.length - 1][1]);
					front.push([back[i], suffix]);
					moved += 1;
				}
				back = [];
				backFold = e;
			}
			front.pop();
		} else {
			back.push(o.push);
			backFold = op(backFold, o.push);
		}
		const fold = front.length === 0 ? backFold : op(front[front.length - 1][1], backFold);
		out.push({ front: front.map(([v, s]) => [v, s] as [T, T]), back: [...back], backFold, fold, moved });
	}
	return out;
}

/** The letters example: push a, b, c; pop; push d (concatenation shows every order mistake). */
export const LETTER_OPS: SwagOp<string>[] = [{ push: 'a' }, { push: 'b' }, { push: 'c' }, 'pop', { push: 'd' }];
export const letterStates = () => swagRun(LETTER_OPS, '', (x, y) => x + y);

/** The official sample of Library Checker queue_operate_all_composite: (a, b) is x -> a x + b. */
export const MOD = 998244353n;
export type Affine = [bigint, bigint];
export const composeAffine = (f: Affine, g: Affine): Affine => [(f[0] * g[0]) % MOD, (g[0] * f[1] + g[1]) % MOD];
export const applyAffine = (f: Affine, x: bigint) => (f[0] * x + f[1]) % MOD;
export function affineSample() {
	const states = swagRun<Affine>([{ push: [4n, 5n] }, { push: [2n, 1n] }, 'pop'], [1n, 0n], composeAffine);
	return {
		folds: states.map((s) => s.fold),
		answers: [applyAffine(states[0].fold, 3n), applyAffine(states[1].fold, 2n), applyAffine(states[2].fold, 3n)],
		afterPop: states[2],
	};
}

const SW_T = {
	en: { front: 'front stack (top = queue front), suffix folds below', back: 'back stack, running fold', empty: 'empty' },
	vi: { front: 'ngăn xếp trước (đỉnh = đầu hàng đợi), giá trị gộp hậu tố bên dưới', back: 'ngăn xếp sau, giá trị gộp dồn', empty: 'rỗng' },
} as const;

/**
 * Two ArrayStrip prop sets for a state of the letters example. The front stack is drawn top first (queue
 * order, left to right), so the strips read as the queue itself; the top's suffix fold is marked.
 */
export function swagStrips(lang: Lang, k: number) {
	const s = letterStates()[k];
	const T = SW_T[lang];
	const top = [...s.front].reverse();
	const frontMarks: Record<number, Mark | undefined> = top.length ? { 0: 'active' } : {};
	const backMarks: Record<number, Mark | undefined> = {};
	s.back.forEach((_, i) => (backMarks[i] = 'candidate'));
	return {
		front: { values: top.map(([v]) => v), subs: top.map(([, f]) => f), marks: frontMarks, indexBase: null, title: T.front, empty: T.empty, cellWidth: 46 },
		back: { values: s.back, subs: s.back.map((_, i) => s.back.slice(0, i + 1).join('')), marks: backMarks, indexBase: null, title: `${T.back}: "${s.backFold}"`, empty: T.empty, cellWidth: 46 },
		fold: s.fold,
	};
}

/* ------------------------------------------------------------------ ABC334 F sample 1 */

export const XMAS = { k: 2, s: [1, 1] as [number, number], p: [[3, 1], [1, 2], [3, 2]] as [number, number][] };

export function xmasDp(inst = XMAS) {
	const n = inst.p.length;
	const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
	const home = [0, ...inst.p.map((q) => dist(inst.s, q))];
	const D = [0, 0];
	for (let i = 2; i <= n; i++) D.push(D[i - 1] + dist(inst.p[i - 2], inst.p[i - 1]));
	const dp = [0];
	const g: number[] = [];
	const windows: { i: number; lo: number; argmin: number }[] = [];
	for (let i = 1; i <= n; i++) {
		g[i - 1] = dp[i - 1] + home[i] - D[i];
		const lo = Math.max(0, i - inst.k);
		let argmin = lo;
		for (let j = lo; j <= i - 1; j++) if (g[j] < g[argmin]) argmin = j;
		windows.push({ i, lo, argmin });
		dp.push(D[i] + home[i] + g[argmin]);
	}
	return { home, D, g, dp, windows };
}

/** Brute force: every split into consecutive trips of at most K children. */
export function xmasBrute(inst = XMAS) {
	const n = inst.p.length;
	const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
	let best = Infinity;
	for (let mask = 0; mask < 1 << (n - 1); mask++) {
		let total = 0, cur = inst.s, carried = 0, ok = true;
		for (let i = 0; i < n; i++) {
			total += dist(cur, inst.p[i]);
			cur = inst.p[i];
			if (++carried > inst.k) ok = false;
			if (i === n - 1 || (mask >> i) & 1) {
				total += dist(cur, inst.s);
				cur = inst.s;
				carried = 0;
			}
		}
		if (ok) best = Math.min(best, total);
	}
	return best;
}

const DP_T = {
	en: { title: 'g[j] = dp[j] + home(j + 1) − D[j + 1]; window for i = 3', win: 'j ∈ [1, 2]', out: 'expired (j < i − K)', min: 'window minimum' },
	vi: { title: 'g[j] = dp[j] + home(j + 1) − D[j + 1]; cửa sổ của i = 3', win: 'j ∈ [1, 2]', out: 'đã hết hạn (j < i − K)', min: 'nhỏ nhất của cửa sổ' },
} as const;

/** ArrayStrip props: g[0..2] rounded to 3 decimals, the window of i = 3 boxed, g[0] expired, its minimum marked. */
export function xmasStrip(lang: Lang) {
	const { g, windows } = xmasDp();
	const w = windows[2];
	const T = DP_T[lang];
	const fmt = (x: number) => (lang === 'vi' ? x.toFixed(3).replace('.', ',') : x.toFixed(3));
	return {
		values: g.map(fmt),
		indexBase: 0,
		marks: { 0: 'muted', [w.argmin]: 'done' } as Record<number, Mark | undefined>,
		box: { from: w.lo, to: w.i - 1, label: T.win, mark: 'range' as Mark },
		title: T.title,
		cellWidth: 64,
	};
}

export const xmasLegend = (lang: Lang) => [
	{ mark: 'muted' as Mark, label: DP_T[lang].out },
	{ mark: 'done' as Mark, label: DP_T[lang].min },
];
