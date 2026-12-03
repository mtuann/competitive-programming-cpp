/**
 * Figures and printed numbers of the Prefix Constraints page (EN and VI import the same functions). Step
 * figures are steps of the Potions demo on the worked example; the counterexample, the caps (VODIVIDE) and
 * the threshold scan (Lemonade Line) are frames computed here. prefix.test.ts asserts every printed number.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, keepNonnegPrefix, potionSteps, skipIfBreaks } from './potions';

/** Step indices of the worked example (found by message, never hard-coded). */
export function workedSteps() {
	const s = collect(potionSteps(EXAMPLE, 'en'));
	const find = (msg: string) => {
		const k = s.findIndex((x) => x.msg === msg);
		if (k < 0) throw new Error(`no step ${msg}`);
		return k;
	};
	return { total: s.length, broke: find('broke'), dropOld: find('dropOld'), dropSelf: find('dropSelf'), done: s.length - 1 };
}

const T = {
	en: { naive: 'skip a potion if it would break the prefix', heap: 'take, then give back the smallest', a: 'potions', h: 'health', taken: 'drunk', skipped: 'skipped / given back', b: 'b of the coins, sorted by a', cap: 'cap floor(p/2)', cnt: 'Vinh among the first p', vinh: "Vinh's coin", son: "Son's coin", w: 'tolerances, largest first', line: 'line size on arrival', joins: 'joins', leaves: 'walks away' },
	vi: { naive: 'bỏ qua bình nào làm vỡ tiền tố', heap: 'uống, rồi trả lại bình nhỏ nhất', a: 'bình thuốc', h: 'máu', taken: 'đã uống', skipped: 'bỏ qua / trả lại', b: 'b của các đồng xu, sắp theo a', cap: 'giới hạn floor(p/2)', cnt: 'số đồng của Vinh trong p đồng đầu', vinh: 'đồng xu của Vinh', son: 'đồng xu của Sơn', w: 'sức chờ, lớn trước', line: 'độ dài hàng khi đến', joins: 'xếp hàng', leaves: 'bỏ đi' },
} as const;

/** Counterexample: 2 -2 -1 -1. The naive rule drinks 2 potions, the heap repair 3. */
export const TRAP = [2, -2, -1, -1];
export function trapFrame(lang: Lang, which: 'naive' | 'heap'): ApFrame {
	const t = T[lang];
	const kept = which === 'naive' ? skipIfBreaks(TRAP) : keepNonnegPrefix(TRAP)[TRAP.length - 1].kept;
	let h = 0;
	const health = TRAP.map((x, i) => (kept[i] ? (h += x) : h));
	return {
		rows: [
			{ title: `${t.a}: ${which === 'naive' ? t.naive : t.heap}`, values: [...TRAP], marks: Object.fromEntries(kept.map((k, i) => [i, (k ? 'done' : 'bad') as Mark])) },
			{ title: t.h, values: health },
		],
		stats: [{ label: t.taken, value: kept.filter(Boolean).length, mark: which === 'naive' ? 'bad' : 'done' }],
		legend: [
			{ mark: 'done', label: t.taken },
			{ mark: 'bad', label: t.skipped },
		],
	};
}

/** Caps (VODIVIDE model): coins sorted by a, choose Vinh's coins with at most floor(p / 2) among the first p, minimum total b. */
export const CAPS_B = [1, 9, 8, 2, 7, 3];
export function chooseUnderCaps(cost: number[], cap: (p: number) => number): boolean[] {
	const chosen = cost.map(() => false);
	const heap: number[] = [];
	cost.forEach((c, i) => {
		chosen[i] = true;
		heap.push(i);
		heap.sort((x, y) => cost[y] - cost[x] || y - x);
		while (heap.length > Math.max(cap(i + 1), 0)) chosen[heap.shift()!] = false;
	});
	return chosen;
}
export function capsNumbers() {
	const vinh = chooseUnderCaps(CAPS_B, (p) => Math.floor(p / 2));
	const total = CAPS_B.reduce((s, x) => s + x, 0);
	const vinhSum = CAPS_B.reduce((s, x, i) => s + (vinh[i] ? x : 0), 0);
	return { vinh, total, vinhSum, son: total - vinhSum };
}
export function capsFrame(lang: Lang): ApFrame {
	const t = T[lang];
	const { vinh } = capsNumbers();
	let c = 0;
	const counts = vinh.map((v) => (c += v ? 1 : 0));
	return {
		rows: [
			{ title: t.b, values: [...CAPS_B], marks: Object.fromEntries(vinh.map((v, i) => [i, (v ? 'candidate' : 'done') as Mark])), indexBase: 1 },
			{ title: t.cnt, values: counts, indexBase: 1, marks: Object.fromEntries(counts.map((x, i) => [i, (x === Math.floor((i + 1) / 2) ? 'range' : undefined) as Mark | undefined])) },
			{ title: t.cap, values: CAPS_B.map((_, i) => Math.floor((i + 1) / 2)), indexBase: 1 },
		],
		legend: [
			{ mark: 'candidate', label: t.vinh },
			{ mark: 'done', label: t.son },
			{ mark: 'range', label: lang === 'en' ? 'cap reached' : 'chạm giới hạn' },
		],
	};
}

/** Lemonade Line sample 7 1 400 2 2, sorted from the most patient cow. */
export const LEMONADE = [7, 1, 400, 2, 2];
export function lemonade(w: number[]) {
	const s = [...w].sort((x, y) => y - x);
	let joined = 0;
	const sizes: number[] = [];
	const joins = s.map((x) => {
		sizes.push(joined);
		return x >= joined ? (joined++, true) : false;
	});
	return { sorted: s, sizes, joins, answer: joined };
}
export function lemonadeFrame(lang: Lang): ApFrame {
	const t = T[lang];
	const r = lemonade(LEMONADE);
	return {
		rows: [
			{ title: t.w, values: r.sorted, marks: Object.fromEntries(r.joins.map((j, i) => [i, (j ? 'done' : 'bad') as Mark])) },
			{ title: t.line, values: r.sizes },
		],
		legend: [
			{ mark: 'done', label: t.joins },
			{ mark: 'bad', label: t.leaves },
		],
	};
}

/** Every arrival order (brute force of the tests). */
export function lemonadeBrute(w: number[]): number {
	let best = w.length;
	const perm = (rest: number[], line: number) => {
		if (!rest.length) return void (best = Math.min(best, line));
		rest.forEach((x, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], line <= x ? line + 1 : line));
	};
	perm(w, 0);
	return best;
}

/** Prefix Sum Addicts: the decision of the page (differences non-decreasing and s_first <= len * next). */
export function prefixSumAddicts(n: number, s: number[]): boolean {
	const k = s.length;
	for (let i = 2; i < k; i++) if (s[i] - s[i - 1] < s[i - 1] - s[i - 2]) return false;
	return k < 2 || s[0] <= (s[1] - s[0]) * (n - k + 1);
}

/** How Far It Scales (Potions): subsets 2^n * n, the O(n^2) DP of the easy version, the heap n log2 n. */
export function scaleRows() {
	return [20, 2000, 200000].map((n) => ({ n, subsets: n <= 20 ? 2 ** n * n : Infinity, dp: n * n, heap: Math.round(n * Math.log2(n)) }));
}

/** Memory at the real limits (n = 2e5), bytes. */
export function memoryAtLimits() {
	const n = 200000;
	return { solutionHeap: 8 * n, templateHeap: 16 * n, flags: n, maxHealth: n * 1e9 };
}

export { EXAMPLE };
