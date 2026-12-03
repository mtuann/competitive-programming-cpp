/**
 * Randomized quicksort demo for the array-pointers engine: runs quicksort_count() of
 * templates/advanced/quicksort-comparisons.cpp step by step on distinct values. The C++ template draws
 * the pivot position from mt19937_64; the demo draws it from the kit's seeded PRNG so a share link replays
 * the same run. The recursion is simulated with an explicit stack in the same order as the C++ calls
 * (left part first). Exact distribution helpers for the page's numbers live here too.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/quicksort-comparisons.cpp?raw';
import { extractBlock, lineOf, parseIntList, randInt, seeded, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const QS_CODE = extractBlock(template, 'long long quicksort_count(');

export interface QsInput {
	a: number[];
	seed: number;
}

/** A run of the template: the pivot values in order, every compared pair (smaller value first), the count. */
export function trace({ a: a0, seed }: QsInput) {
	const a = [...a0];
	const rnd = seeded(seed);
	const pivots: number[] = [];
	const pairs: [number, number][] = [];
	let comparisons = 0;
	const rec = (lo: number, hi: number) => {
		if (hi - lo <= 1) return;
		const p = lo + Math.floor(rnd() * (hi - lo));
		[a[p], a[hi - 1]] = [a[hi - 1], a[p]];
		const pivot = a[hi - 1];
		pivots.push(pivot);
		let m = lo;
		for (let i = lo; i < hi - 1; i++) {
			comparisons++;
			pairs.push([Math.min(a[i], pivot), Math.max(a[i], pivot)]);
			if (a[i] < pivot) {
				[a[i], a[m]] = [a[m], a[i]];
				m++;
			}
		}
		[a[m], a[hi - 1]] = [a[hi - 1], a[m]];
		rec(lo, m);
		rec(m + 1, hi);
	};
	rec(0, a.length);
	return { sorted: a, pivots, pairs, comparisons };
}

const text = {
	en: { a: 'array a, range [lo, hi)', less: '< pivot', more: '> pivot', pivot: 'pivot', final: 'in its final place', out: 'outside the range', cmp: 'comparisons', range: 'range', pairs: 'pairs compared so far', none: 'none yet' },
	vi: { a: 'mảng a, đoạn [lo, hi)', less: '< chốt', more: '> chốt', pivot: 'chốt', final: 'đã ở đúng chỗ', out: 'ngoài đoạn', cmp: 'số phép so sánh', range: 'đoạn', pairs: 'các cặp đã so sánh', none: 'chưa có' },
} satisfies Record<Lang, Record<string, string>>;

export function* quicksortSteps({ a: a0, seed }: QsInput, lang: Lang, code = QS_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const a = [...a0];
	const n = a.length;
	const rnd = seeded(seed);
	const L = {
		pick: lineOf(code, 'int p = lo +'),
		cmp: lineOf(code, 'if (a[i] < pivot)'),
		place: lineOf(code, 'swap(a[m], a[hi - 1]);'),
		ret: lineOf(code, 'return (hi - lo - 1) +'),
	};
	const finalPos = new Set<number>();
	const pairs: string[] = [];
	let comparisons = 0;

	const frame = (lo: number, hi: number, s: { pivotAt?: number; m?: number; i?: number; done?: boolean }): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let x = 0; x < n; x++) if (!s.done && (x < lo || x >= hi)) marks[x] = 'muted';
		if (s.m !== undefined && s.i !== undefined) {
			for (let x = lo; x < s.m; x++) marks[x] = 'visited';
			for (let x = s.m; x < s.i; x++) marks[x] = 'candidate';
		}
		for (const x of finalPos) marks[x] = 'done';
		if (s.pivotAt !== undefined) marks[s.pivotAt] = 'active';
		const pointers: { at: number; label: string; mark?: Mark }[] = [];
		if (!s.done && s.m !== undefined && s.m < n) pointers.push({ at: s.m, label: 'm' });
		if (!s.done && s.i !== undefined && s.i < hi - 1) pointers.push({ at: s.i, label: 'i', mark: 'active' });
		return {
			rows: [
				{
					title: t.a,
					values: [...a],
					marks,
					pointers,
					brackets: !s.done && hi - lo >= 1 ? [{ from: lo, to: hi - 1, label: `[${lo}, ${hi})` }] : [],
				},
			],
			stats: [
				{ label: t.range, value: s.done ? '–' : `[${lo}, ${hi})` },
				{ label: t.cmp, value: comparisons },
			],
			panels: [{ title: t.pairs, items: pairs.map((p) => ({ text: p })), empty: t.none }],
			legend: [
				{ mark: 'active', label: t.pivot },
				{ mark: 'visited', label: t.less },
				{ mark: 'candidate', label: t.more },
				{ mark: 'done', label: t.final },
				{ mark: 'muted', label: t.out },
			],
		};
	};

	yield { state: frame(0, n, {}), line: 1, msg: 'init', vars: { n }, args: { n } };
	const stack: [number, number][] = [[0, n]];
	while (stack.length) {
		const [lo, hi] = stack.pop()!;
		if (hi - lo <= 0) continue;
		if (hi - lo === 1) {
			finalPos.add(lo);
			continue;
		}
		const p = lo + Math.floor(rnd() * (hi - lo));
		const pv = a[p];
		[a[p], a[hi - 1]] = [a[hi - 1], a[p]];
		yield {
			state: frame(lo, hi, { pivotAt: hi - 1, m: lo, i: lo }),
			line: L.pick,
			msg: 'pick',
			vars: { lo, hi, pivot: pv },
			args: { lo, hi, pivot: pv, size: hi - lo, cost: hi - lo - 1 },
		};
		let m = lo;
		for (let i = lo; i < hi - 1; i++) {
			comparisons++;
			const v = a[i];
			pairs.push(`${Math.min(v, pv)}–${Math.max(v, pv)}`);
			if (v < pv) {
				[a[i], a[m]] = [a[m], a[i]];
				m++;
			}
			yield {
				state: frame(lo, hi, { pivotAt: hi - 1, m, i: i + 1 }),
				line: L.cmp,
				msg: v < pv ? 'less' : 'more',
				vars: { i, m, pivot: pv, comparisons },
				args: { v, pivot: pv },
			};
		}
		[a[m], a[hi - 1]] = [a[hi - 1], a[m]];
		finalPos.add(m);
		yield {
			state: frame(lo, hi, { m, i: hi }),
			line: L.place,
			msg: 'place',
			vars: { m, pivot: pv, comparisons },
			args: { pivot: pv, m, lo, hi, m1: m + 1 },
		};
		stack.push([m + 1, hi], [lo, m]);
	}
	const exp = expected(n);
	yield {
		state: frame(0, n, { done: true }),
		line: L.ret,
		msg: 'done',
		vars: { comparisons },
		args: { comparisons, n, expected: fmt(exp, 2) },
	};
}

export const qsMessages: Messages = {
	en: {
		init: 'Sort n = {n} distinct values. Every comparison is between the pivot of a range and another value of that range; count them.',
		pick: 'Range [{lo}, {hi}) has {size} values. Pick a random pivot: {pivot}, moved to the end. It will be compared with the other {cost} values of the range, and never again after that.',
		less: '{v} < {pivot}: one comparison; {v} joins the "smaller" block at the front (m moves right).',
		more: '{v} > {pivot}: one comparison; {v} stays in the "larger" block.',
		place: 'Pivot {pivot} goes to its final place {m}. Values on different sides of it are never compared with each other: recurse on [{lo}, {m}) and [{m1}, {hi}).',
		done: 'Sorted with {comparisons} comparisons. Over the random pivot choices, the expected number for n = {n} is 2(n+1)H_n − 4n = {expected}.',
	},
	vi: {
		init: 'Sắp xếp n = {n} giá trị phân biệt. Mỗi phép so sánh là giữa chốt của một đoạn và một giá trị khác trong đoạn đó; hãy đếm chúng.',
		pick: 'Đoạn [{lo}, {hi}) có {size} giá trị. Chọn chốt ngẫu nhiên: {pivot}, đưa về cuối đoạn. Nó sẽ được so sánh với {cost} giá trị còn lại của đoạn, và sau đó không bao giờ được so sánh nữa.',
		less: '{v} < {pivot}: một phép so sánh; {v} vào khối "nhỏ hơn" ở đầu đoạn (m sang phải).',
		more: '{v} > {pivot}: một phép so sánh; {v} ở lại khối "lớn hơn".',
		place: 'Chốt {pivot} về đúng chỗ {m}. Hai giá trị nằm ở hai phía của nó không bao giờ được so sánh với nhau: đệ quy trên [{lo}, {m}) và [{m1}, {hi}).',
		done: 'Đã sắp xếp với {comparisons} phép so sánh. Lấy trung bình trên các cách chọn chốt ngẫu nhiên, kỳ vọng với n = {n} là 2(n+1)H_n − 4n = {expected}.',
	},
};

/** Worked example of the page: a = 4 1 5 3 2 with a seed whose first pivot is 3 (checked in the test). */
export const EXAMPLE: QsInput = { a: [4, 1, 5, 3, 2], seed: 1 };

const errors: Messages = {
	en: { ...apErrors.en, distinct: 'The values must be different from each other.', seed: 'The seed must be a whole number from 1 to 999.' },
	vi: { ...apErrors.vi, distinct: 'Các giá trị phải khác nhau đôi một.', seed: 'Seed phải là số nguyên từ 1 đến 999.' },
};

export const quicksortDemo: EngineDemo<QsInput, ApFrame> = {
	id: 'quicksort',
	code: QS_CODE,
	messages: qsMessages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'Distinct values', vi: 'Các giá trị phân biệt' }, hint: { en: '2–10 integers in 0..99', vi: '2–10 số nguyên trong 0..99' } },
		{ key: 'seed', label: { en: 'Pivot seed', vi: 'Seed của chốt' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 5, 8);
		const pool = Array.from({ length: n }, (_, i) => i + 1);
		for (let i = n - 1; i > 0; i--) {
			const j = randInt(rnd, 0, i);
			[pool[i], pool[j]] = [pool[j], pool[i]];
		}
		return { a: pool, seed: randInt(rnd, 1, 999) };
	},
	format: (x) => ({ a: x.a.join(' '), seed: String(x.seed) }),
	parse: (raw) => {
		const a = parseIntList(raw.a ?? '', { min: 0, max: 99, minCount: 2, maxCount: 10 });
		if (!a.ok) return a;
		if (new Set(a.value).size !== a.value.length) return { ok: false, error: 'distinct' };
		const seed = Number((raw.seed ?? '').trim());
		if (!Number.isInteger(seed) || seed < 1 || seed > 999) return { ok: false, error: 'seed' };
		return { ok: true, value: { a: a.value, seed } };
	},
	run: (x, lang) => quicksortSteps(x, lang),
};

// ---- exact numbers (fractions as [numerator, denominator]) -------------------------------------------

export type Frac = [number, number];
const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
export const norm = ([p, q]: Frac): Frac => {
	const g = gcd(p, q) || 1;
	return [p / g, q / g];
};
export const addF = (x: Frac, y: Frac): Frac => norm([x[0] * y[1] + y[0] * x[1], x[1] * y[1]]);
export const mulF = (x: Frac, y: Frac): Frac => norm([x[0] * y[0], x[1] * y[1]]);
export const fracText = ([p, q]: Frac) => (q === 1 ? String(p) : `${p}/${q}`);
export const fmt = (x: number, d: number) => x.toFixed(d);

export function harmonic(n: number, power = 1) {
	let h = 0;
	for (let i = n; i >= 1; i--) h += 1 / i ** power;
	return h;
}
/** E[C_n] = 2(n+1)H_n - 4n. */
export const expected = (n: number) => 2 * (n + 1) * harmonic(n) - 4 * n;
/** Var[C_n] = 7n^2 - 4(n+1)^2 H_n^(2) - 2(n+1)H_n + 13n (Knuth). */
export const variance = (n: number) => 7 * n * n - 4 * (n + 1) ** 2 * harmonic(n, 2) - 2 * (n + 1) * harmonic(n) + 13 * n;

/** Exact distribution of C_n as a map count -> fraction (C_n = n - 1 + C_L + C_{n-1-L}, L uniform). */
export function exactDist(n: number): Map<number, Frac> {
	const memo: Map<number, Frac>[] = [];
	const go = (k: number): Map<number, Frac> => {
		if (memo[k]) return memo[k];
		const d = new Map<number, Frac>();
		if (k <= 1) d.set(0, [1, 1]);
		else
			for (let L = 0; L < k; L++)
				for (const [x, px] of go(L))
					for (const [y, py] of go(k - 1 - L)) {
						const c = k - 1 + x + y;
						d.set(c, addF(d.get(c) ?? [0, 1], mulF(mulF(px, py), [1, k])));
					}
		memo[k] = d;
		return d;
	};
	return go(n);
}

/** P(pair of ranks i < j is compared) = 2 / (j - i + 1). */
export const pairProb = (i: number, j: number): Frac => norm([2, j - i + 1]);

/** Inversion Probability: P(x_a > x_b) as a fraction, x_a uniform in 1..ra, x_b in 1..rb. */
export function pGreater(ra: number, rb: number): Frac {
	const m = Math.min(ra - 1, rb);
	return norm([m * ra - (m * (m + 1)) / 2, ra * rb]);
}
