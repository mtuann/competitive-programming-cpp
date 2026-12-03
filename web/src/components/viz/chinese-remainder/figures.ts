/**
 * Static figures and computed numbers of the Chinese Remainder page (EN and VI share them).
 * Every number the page prints is computed here and asserted in crt.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { worstPair } from '../gcd-lcm/ext-gcd';
import { BAD, EXAMPLE, crtSteps, crtSystem, merge, normMod, type Eq } from './crt';

const T = {
	en: {
		walk: 'x = 2 + 6k: every number of the first class',
		rem: 'x mod 10: does it land in the second class (remainder 4)?',
		hit: 'common solution x = 14',
		period: 'repeats after m/g = 5 steps',
		walkL: 'tried, wrong remainder',
	},
	vi: {
		walk: 'x = 2 + 6k: mọi số của lớp thứ nhất',
		rem: 'x mod 10: có rơi vào lớp thứ hai (số dư 4) không?',
		hit: 'nghiệm chung x = 14',
		period: 'lặp lại sau m/g = 5 bước',
		walkL: 'đã thử, sai số dư',
	},
} satisfies Record<Lang, Record<string, string>>;

/** The walk of the overview: x = a1 + m1·k for k = 0..len-1, and x mod m2. */
export function walk(a1 = 2, m1 = 6, m2 = 10, len = 6) {
	return Array.from({ length: len }, (_, k) => ({ k, x: a1 + m1 * k, r: (a1 + m1 * k) % m2 }));
}

/** Overview: walking the class 2 (mod 6) and testing mod 10; the hit is k = 2, x = 14; the remainders repeat with period 5. */
export function overview(lang: Lang): ApFrame {
	const t = T[lang];
	const w = walk();
	const hit = w.findIndex((s) => s.r === 4);
	const m1: Record<number, Mark | undefined> = {};
	const m2: Record<number, Mark | undefined> = {};
	for (const s of w) {
		m1[s.k] = s.k === hit ? 'done' : 'visited';
		m2[s.k] = s.k === hit ? 'done' : s.k >= 5 ? 'muted' : 'visited';
	}
	return {
		rows: [
			{ title: t.walk, values: w.map((s) => s.x), marks: m1, indexBase: 0 },
			{ title: t.rem, values: w.map((s) => s.r), marks: m2, indexBase: null, brackets: [{ from: 0, to: 4, label: t.period, mark: 'range' }] },
		],
		legend: [
			{ mark: 'visited', label: t.walkL },
			{ mark: 'done', label: t.hit },
			{ mark: 'muted', label: lang === 'en' ? 'repeat: nothing new' : 'lặp lại: không có gì mới' },
		],
	};
}

export const exampleSteps = () => collect(crtSteps(EXAMPLE));
export const badSteps = () => collect(crtSteps(BAD));

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const nth = (msg: string, k: number) => steps.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return {
		firstMerged: nth('merged', 0),
		gcd2: nth('gcd', 1),
		check2: nth('check', 1),
		solve2: nth('solve', 1),
		merged2: nth('merged', 1),
		done: steps.length - 1,
		total: steps.length,
	};
}

/** Calculation table of the worked example: one row per merge. */
export function calcRows(eqs: Eq[] = EXAMPLE) {
	return crtSystem(eqs).merges.map((m) => ({ ...m, check: eqs.map(([a, mm]) => normMod(m.a - a, mm) === 0) }));
}

/** The motivating problem's sample, through merge_congruence. */
export function kattisSample() {
	const cases: [number, number, number, number][] = [
		[10000, 23000, 9000, 23000],
		[10000, 23000, 10000, 23000],
		[1234, 2000, 746, 2002],
	];
	return cases.map(([a, n, b, m]) => merge(a, n, b, m));
}

/** How Far It Scales: brute walk vs merge, and the bit sizes. */
export function scaleNumbers() {
	const LL_MAX = 2n ** 63n - 1n;
	const kattisWorstEuclid = worstPair(10n ** 9n).steps; // ext_gcd depth for moduli up to 1e9
	const llWorstEuclid = worstPair(LL_MAX).steps;
	return {
		LL_MAX,
		llMaxText: '9 223 372 036 854 775 807',
		sqrtLL: Math.floor(Math.sqrt(Number(LL_MAX))), // 3037000499
		kattisLcm: 10n ** 18n, // n, m <= 1e9 -> lcm <= 1e18
		bruteKattis: 1000 * 1e9, // T · min(n, m) for the walk
		mergeKattis: 1000 * (kattisWorstEuclid + 1), // T · (ext_gcd calls)
		kattisWorstEuclid,
		llWorstEuclid,
		frameBytes: 64,
	};
}

/** Counterexample numbers: x ≡ 1 (mod 4), x ≡ 2 (mod 6). */
export function counterexample() {
	const m = merge(BAD[0][0], BAD[0][1], BAD[1][0], BAD[1][1]);
	// residues of the first class modulo 6 never hit 2: they cycle through {1, 5, 3}
	const seen = [...new Set(Array.from({ length: 6 }, (_, k) => (1 + 4 * k) % 6))];
	return { g: m.g, diff: m.diff, ok: m.ok, seen };
}

/** Garner / mixed radix for pairwise coprime moduli: x = d0 + d1·m0 + d2·m0·m1 + ... */
export function mixedRadix(eqs: Eq[] = [[2, 3], [3, 5], [2, 7]]) {
	const digits: number[] = [];
	for (let i = 0; i < eqs.length; i++) {
		const [a, m] = eqs[i];
		// value of the prefix x_i = d0 + d1·m0 + ... modulo m, and the product m0·...·m(i-1) modulo m
		let val = 0;
		let prod = 1;
		for (let j = 0; j < i; j++) {
			val = (val + digits[j] * prod) % m;
			prod = (prod * eqs[j][1]) % m;
		}
		let d = 0;
		while ((val + d * prod) % m !== normMod(a, m)) d++;
		digits.push(d);
	}
	let x = 0;
	let w = 1;
	for (let i = 0; i < eqs.length; i++) {
		x += digits[i] * w;
		w *= eqs[i][1];
	}
	return { digits, x };
}

/** Number of solutions of x ≡ a (mod M) in [L, R]. */
export function countInRange(a: number, M: number, L: number, R: number) {
	const fl = (x: number, y: number) => Math.floor(x / y);
	return fl(R - a, M) - fl(L - 1 - a, M);
}
