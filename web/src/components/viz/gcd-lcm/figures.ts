/**
 * Static figures and computed tables of the GCD / LCM page (EN and VI share them).
 * Every number the page prints is computed here and asserted in gcd-lcm.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, extGcd, extRows, euclidSteps, worstPair } from './ext-gcd';

const T = {
	en: { chain: 'Euclid on (99, 78): each value is the remainder of the two before it', gcd: 'last non-zero value = gcd', stop: 'remainder 0: stop', val: 'value in the chain' },
	vi: { chain: 'Euclid trên (99, 78): mỗi giá trị là số dư của hai giá trị đứng trước', gcd: 'giá trị khác 0 cuối cùng = ƯCLN', stop: 'số dư 0: dừng', val: 'giá trị trong dãy' },
} satisfies Record<Lang, Record<string, string>>;

/** The remainder chain r0 = a, r1 = b, r(k+1) = r(k-1) mod r(k), ending at 0. */
export function remainderChain(a = EXAMPLE.a, b = EXAMPLE.b) {
	const out = [a, b];
	while (out.at(-1) !== 0) out.push(out.at(-2)! % out.at(-1)!);
	return out;
}

/** Overview: 99, 78, 21, 15, 6, 3, 0 with one "mod" arc per step. */
export function overview(lang: Lang): ApFrame {
	const t = T[lang];
	const chain = remainderChain();
	const n = chain.length;
	const marks: Record<number, Mark | undefined> = {};
	for (let k = 0; k < n; k++) marks[k] = 'visited';
	marks[n - 2] = 'done';
	marks[n - 1] = 'muted';
	const arcs = [];
	for (let k = 2; k < n; k++) arcs.push({ from: k - 2, to: k, label: "mod", mark: 'visited' as Mark });
	return {
		rows: [{ title: t.chain, values: chain, marks, arcs, indexBase: 0 }],
		legend: [
			{ mark: 'visited', label: t.val },
			{ mark: 'done', label: t.gcd },
			{ mark: 'muted', label: t.stop },
		],
	};
}

export const exampleSteps = () => collect(extGcd(EXAMPLE.a, EXAMPLE.b));

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const find = (pred: (s: (typeof steps)[number]) => boolean) => steps.findIndex(pred);
	return {
		firstCall: find((s) => s.msg === 'call'),
		lastCall: steps.map((s) => s.msg).lastIndexOf('call'),
		base: find((s) => s.msg === 'base'),
		firstBack: find((s) => s.msg === 'back'),
		midBack: find((s) => s.msg === 'back' && s.vars?.a === 78),
		done: find((s) => s.msg === 'done'),
		total: steps.length,
	};
}

/** Calculation table: one row per call with q, r, x, y and the Bézout check a·x + b·y. */
export function calcRows(a = EXAMPLE.a, b = EXAMPLE.b) {
	const { rows } = extRows(a, b);
	return rows.map((r) => ({ ...r, rem: r.b === 0 ? null : r.a % r.b, check: r.a * r.x + r.b * r.y }));
}

/** Lamé: worst number of mod steps for 0 < b < a ≤ N, the Fibonacci pair that reaches it, and the bound. */
export function lameRows() {
	const phi = (1 + Math.sqrt(5)) / 2;
	return [100n, 10n ** 6n, 10n ** 9n, 10n ** 18n].map((N) => {
		const w = worstPair(N);
		const label = N === 100n ? '100' : `10${String(String(N).length - 1).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
		const aText = String(w.a).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
		return { N, label, a: w.a, aText, b: w.b, steps: w.steps, bound: Math.floor(Math.log(Number(N)) / Math.log(phi)) + 1 };
	});
}

/** Brute check of Lamé for small N: the max steps over all 0 < b < a ≤ N equals worstPair(N).steps. */
export function bruteWorst(N: number) {
	let best = 0;
	for (let a = 1; a <= N; a++) for (let b = 1; b < a; b++) best = Math.max(best, euclidSteps(BigInt(a), BigInt(b)));
	return best;
}

const g2 = (a: number, b: number): number => (b === 0 ? Math.abs(a) : g2(b, a % b));
export const gcdAll = (xs: number[]) => xs.reduce((g, x) => g2(g, x), 0);
export const lcmAll = (xs: number[]) => xs.reduce((l, x) => (l / g2(l, x)) * x, 1);

/** Counterexample: gcd · lcm = product holds for two numbers, fails for three. */
export function counterexample() {
	const xs = [2, 4, 6];
	return { xs, gcd: gcdAll(xs), lcm: lcmAll(xs), product: xs.reduce((p, x) => p * x, 1) };
}
