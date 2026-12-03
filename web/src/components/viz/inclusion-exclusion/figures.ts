/**
 * Static figures and computed numbers of the Inclusion-Exclusion page (EN and VI share them).
 * Every number the page prints is computed here and asserted in pie.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, pieLegendOf, pieRows, pieSteps, type PieInput } from './pie';
import type { Step } from '../kit/types';
import type { BitsState } from '../engines/bits/bits';

const binom = (n: number, k: number) => {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return k < 0 || k > n ? 0 : r;
};

/** For x in 1..n: how many of the sets "multiples of a[i]" contain x. */
export function coverCounts(n: number, a: number[]) {
	return Array.from({ length: n }, (_, i) => a.filter((v) => (i + 1) % v === 0).length);
}

/** Net coefficient after the singles, after the pairs, after the triples, ... (for an element in c sets). */
export function netAfter(c: number, t: number) {
	let s = 0;
	for (let j = 1; j <= t; j++) s += (j % 2 ? 1 : -1) * binom(c, j);
	return s;
}

const T = {
	en: { x: 'x', single: '+ singles: times counted', pair: '− pairs: after the correction', net: 'net count', over: 'counted twice', ok: 'counted once', none: 'in no set' },
	vi: { x: 'x', single: '+ tập đơn: số lần được đếm', pair: '− cặp: sau khi trừ', net: 'số lần sau cùng', over: 'bị đếm hai lần', ok: 'được đếm một lần', none: 'không thuộc tập nào' },
} satisfies Record<Lang, Record<string, string>>;

/** Overview: x = 1..15 with a = 2, 3, 5. Singles count 6, 10, 12, 15 twice; the pairs remove the extra count. */
export function overview(lang: Lang, n = 15, a = [2, 3, 5]): ApFrame {
	const t = T[lang];
	const c = coverCounts(n, a);
	const m1: Record<number, Mark | undefined> = {};
	const m2: Record<number, Mark | undefined> = {};
	const m3: Record<number, Mark | undefined> = {};
	c.forEach((v, i) => {
		m1[i] = v >= 2 ? 'bad' : v === 1 ? 'visited' : 'muted';
		m2[i] = v >= 2 ? 'done' : v === 1 ? 'visited' : 'muted';
		m3[i] = v >= 1 ? 'done' : 'muted';
	});
	return {
		rows: [
			{ title: t.x, values: c.map((_, i) => i + 1), indexBase: null },
			{ title: t.single, values: c.map((v) => netAfter(v, 1)), marks: m1, indexBase: null },
			{ title: t.pair, values: c.map((v) => netAfter(v, 2)), marks: m2, indexBase: null },
			{ title: t.net, values: c.map((v) => netAfter(v, a.length)), marks: m3, indexBase: null },
		],
		legend: [
			{ mark: 'bad', label: t.over },
			{ mark: 'done', label: t.ok },
			{ mark: 'muted', label: t.none },
		],
	};
}

export const exampleSteps = () => collect(pieSteps(EXAMPLE));
export const capSteps = () => collect(pieSteps(CAP));
/** A capped run: n = 20, a = 2, 3, 7: 2·7 = 14 fits, 3·7 = 21 and 2·3·7 = 42 pass n. */
export const CAP: PieInput = { n: 20, a: [2, 3, 7] };

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const byMask = (m: number) => steps.findIndex((s) => s.vars?.mask === m);
	return { m1: byMask(1), m3: byMask(3), m7: byMask(7), done: steps.length - 1, total: steps.length };
}

/** The calculation table of the worked example. */
export const calcRows = (input: PieInput = EXAMPLE) => pieRows(input);

/** Numbers for How Far It Scales and the overflow discussion. */
export function scaleNumbers() {
	const k = 20;
	const masks = 2 ** k - 1;
	// the 20 smallest primes, n = 10^18: answer and the largest running total (BigInt, exact)
	const pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71].map(BigInt);
	const n = 10n ** 18n;
	const prod: bigint[] = new Array(1 << k);
	prod[0] = 1n;
	let total = 0n;
	let maxPartial = 0n;
	for (let mask = 1; mask < 1 << k; mask++) {
		const low = 31 - Math.clz32(mask & -mask);
		prod[mask] = prod[mask ^ (1 << low)] * pr[low];
		const c = n / prod[mask];
		let bits = 0;
		for (let x = mask; x; x &= x - 1) bits++;
		total += bits % 2 ? c : -c;
		if (total > maxPartial) maxPartial = total;
	}
	let primorial = 1n;
	let count = 0;
	for (const p of pr) {
		if (primorial * p > n) break;
		primorial *= p;
		count++;
	}
	// partial sums above n: a = 1, 1, 4
	const r = pieRows({ n: 100, a: [1, 1, 4] });
	return {
		masks,
		ops: masks * k,
		answer20: total.toString(),
		maxPartial20: maxPartial.toString(),
		primesBelowN: count,
		partialRatio: Math.max(...r.map((x) => x.total)) / 100,
	};
}

/** The formulas of Going Deeper, evaluated on the page's examples (and checked against brute force in the test). */
export function deeperExamples() {
	const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
	const surj = (n: number, m: number) => {
		let s = 0;
		for (let j = 0; j <= m; j++) s += (j % 2 ? -1 : 1) * binom(m, j) * (m - j) ** n;
		return s;
	};
	const derange = (n: number) => {
		let s = 0;
		for (let j = 0; j <= n; j++) s += (j % 2 ? -1 : 1) * binom(n, j) * fact(n - j);
		return s;
	};
	const bounded = (n: number, m: number, K: number) => {
		let s = 0;
		for (let j = 0; j <= n && m - j * (K + 1) >= 0; j++) s += (j % 2 ? -1 : 1) * binom(n, j) * binom(m - j * (K + 1) + n - 1, n - 1);
		return s;
	};
	// exactly t of the sets: E_t = sum_{j >= t} (-1)^(j - t) C(j, t) S_j, with S_j = sum over j-subsets of |intersection|
	const exactly = (n: number, a: number[], t: number) => {
		const k = a.length;
		const S = Array<number>(k + 1).fill(0);
		for (let mask = 0; mask < 1 << k; mask++) {
			let l = 1;
			let bits = 0;
			for (let i = 0; i < k; i++)
				if ((mask >> i) & 1) {
					bits++;
					const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
					l = (l / g(l, a[i])) * a[i];
				}
			S[bits] += Math.floor(n / l);
		}
		let e = 0;
		for (let j = t; j <= k; j++) e += ((j - t) % 2 ? -1 : 1) * binom(j, t) * S[j];
		return e;
	};
	// subsets of the 20 smallest primes with product <= 10^18 (what a pruned DFS visits)
	const pr = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71].map(BigInt);
	let dfs = 0;
	const go = (i: number, prod: bigint) => {
		for (let j = i; j < pr.length; j++)
			if (prod * pr[j] <= 10n ** 18n) {
				dfs++;
				go(j + 1, prod * pr[j]);
			}
	};
	go(0, 1n);
	return { surj43: surj(4, 3), surj32: surj(3, 2), d4: derange(4), bounded: bounded(3, 10, 4), exactly1: exactly(20, [2, 3, 5], 1), exactly2: exactly(20, [2, 3, 5], 2), dfs };
}

/** The PIE legend for the marks drawn in step `at` of these steps. */
export const pieLegendAt = (stepsIn: Step<BitsState>[], at: number, lang: Lang) => pieLegendOf([stepsIn.at(at)!], lang);
