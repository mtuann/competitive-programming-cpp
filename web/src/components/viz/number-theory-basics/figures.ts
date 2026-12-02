/**
 * Static figures and computed tables of the number-theory-basics page (EN and VI share them).
 * Every number the page prints is computed here and asserted in ntb.test.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';
import { buildSpf, divisorsBrute, EXAMPLE_N, factorizeSpf, factorText, gcdLcmByExponents, sieveWork, tauOf, tauPerOccurrence } from './ntb';
import { sieveDemo } from './sieve';

const T = {
	en: { spf: 'spf[x] for x = 2..16', prime: 'prime', comp: 'composite: spf[x] is its smallest prime', chain: 'x = 12 and the values after each division', cur: 'the query', yes: 'yes', no: 'no', risky: 'risky' },
	vi: { spf: 'spf[x] với x = 2..16', prime: 'số nguyên tố', comp: 'hợp số: spf[x] là ước nguyên tố nhỏ nhất', chain: 'x = 12 và các giá trị sau mỗi lần chia', cur: 'truy vấn', yes: 'có', no: 'không', risky: 'mạo hiểm' },
} satisfies Record<Lang, Record<string, string>>;

/** Overview: the finished table, and one query answered by jumping 12 → 6 → 3 → 1 through spf. */
export function overview(lang: Lang): ApFrame {
	const t = T[lang];
	const n = EXAMPLE_N;
	const spf = buildSpf(n);
	const chain = [12];
	while (chain.at(-1)! > 1) chain.push(chain.at(-1)! / spf[chain.at(-1)!]);
	const marks: Record<number, Mark | undefined> = {};
	for (let x = 2; x <= n; x++) marks[x - 2] = spf[x] === x ? 'done' : undefined;
	for (const c of chain) if (c >= 2) marks[c - 2] = c === 12 ? 'active' : 'visited';
	const arcs = [];
	for (let k = 0; k + 1 < chain.length; k++) if (chain[k + 1] >= 2) arcs.push({ from: chain[k] - 2, to: chain[k + 1] - 2, label: `÷${spf[chain[k]]}`, mark: 'visited' as Mark });
	return {
		rows: [{ title: t.spf, values: spf.slice(2), marks, indexBase: 2, arcs, pointers: [{ at: 10, label: 'x', mark: 'active' }] }],
		legend: [
			{ mark: 'done', label: t.prime },
			{ mark: 'active', label: t.cur },
			{ mark: 'visited', label: t.chain },
		],
	};
}

/** The divisions of the overview: 12 → 6 → 3 → 1. */
export const overviewChain = () => {
	const spf = buildSpf(EXAMPLE_N);
	const out = [12];
	while (out.at(-1)! > 1) out.push(out.at(-1)! / spf[out.at(-1)!]);
	return out;
};

/** Indices of the worked-example step figures in the visualizer's steps (same for both languages). */
export function stepIndex() {
	const steps = stepsOf(sieveDemo, sieveDemo.example, 'en');
	const find = (pred: (s: (typeof steps)[number]) => boolean) => steps.findIndex(pred);
	return {
		afterTwo: find((s) => s.msg === 'set' && s.vars?.i === 2 && s.vars?.j === 16),
		keep12: find((s) => s.msg === 'keep' && s.vars?.j === 12),
		built: find((s) => s.msg === 'built'),
		peel12: find((s) => s.msg === 'peel' && s.args?.x === 12),
		answer12: find((s) => s.msg === 'answer' && s.args?.x === 12),
		total: steps.length,
	};
}

/** The calculation table of the worked example and the CSES sample. */
export function calcRows(xs = [12, 16, 13, 17, 18]) {
	const spf = buildSpf(18);
	return xs.map((x) => {
		const f = factorizeSpf(x, spf);
		const chain = [x];
		while (chain.at(-1)! > 1) chain.push(chain.at(-1)! / spf[chain.at(-1)!]);
		return {
			x,
			chain: chain.join(' → '),
			factors: factorText(f),
			formula: f.map(([, e]) => `(${e}+1)`).join('·'),
			tau: tauOf(f),
			divisors: divisorsBrute(x).join(', '),
		};
	});
}

/** spf of the worked example, 0..16 (asserted against the C++ test). */
export const exampleSpf = () => buildSpf(EXAMPLE_N);

/** Counterexample: count one factor (1 + 1) per prime occurrence instead of per distinct prime. */
export function counterexample() {
	const spf = buildSpf(100);
	return [12, 8, 36].map((x) => ({ x, wrong: tauPerOccurrence(x, spf), right: tauOf(factorizeSpf(x, spf)), factors: factorText(factorizeSpf(x, spf)) }));
}

/** a·10^k written with Unicode superscripts, rounded to one significant digit (two when < 2). */
export function sci(v: number): string {
	if (v < 1000) return String(Math.round(v));
	const k = Math.floor(Math.log10(v));
	const m = v / 10 ** k;
	const sup = (s: string) => s.replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	const r = Math.round(m * 10) / 10;
	if (r >= 10) return `10${sup(String(k + 1))}`;
	const mm = r === 1 ? '' : `${r}·`;
	return `${mm}10${sup(String(k))}`;
}

/** How Far It Scales: q = 1e5 queries of x ≤ X. Work in simple operations (divisions / table writes). */
export function limitsRows(lang: Lang) {
	const t = T[lang];
	const q = 1e5;
	const verdict = (ops: number) => (ops <= 2e8 ? t.yes : ops <= 1e9 ? t.risky : t.no);
	return [1e4, 1e5, 1e6, 1e7].map((X) => {
		const { marks } = sieveWork(X);
		const brute = q * X;
		const trial = q * Math.sqrt(X);
		const sieve = X + marks + q * Math.log2(X);
		return {
			X: sci(X),
			brute: sci(brute),
			bruteOk: verdict(brute),
			trial: sci(trial),
			trialOk: verdict(trial),
			sieve: sci(sieve),
			sieveOk: verdict(sieve),
			memoryMB: Math.round((4 * (X + 1)) / 1e6 * 100) / 100,
		};
	});
}

/** Marking steps of build_spf and of the divisor-count sieve (harmonic sum) for X = 1e6. */
export const work1e6 = () => sieveWork(1e6);

/** 360 and 840 through prime exponents. */
export const gcdLcmExample = () => gcdLcmByExponents(360, 840);
