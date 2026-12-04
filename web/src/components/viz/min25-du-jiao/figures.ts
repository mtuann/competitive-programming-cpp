/**
 * Static figures and computed numbers of the Min_25 / Du Jiao page (EN and VI share them).
 * Every number the page prints is computed here and asserted in min25-du-jiao.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, blocks, duCalls, duSteps, prefix, quotients } from './du-jiao';
import { lucyRounds, lucySteps, primePi } from './lucy';

const { n: N, K } = EXAMPLE;

/** Overview: Q_30, the values Phi(x), which come from the sieve (x <= K) and which from the recursion,
 *  and the states that Phi(30) reads (one arrow per block, labeled with the block length). */
export function overview(lang: Lang): DpTableState {
	const qs = quotients(N);
	const col = new Map(qs.map((x, i) => [x, i]));
	const marks: Record<string, Mark> = {};
	qs.forEach((x, i) => {
		if (x > K) marks[`0,${i}`] = 'done';
	});
	return {
		cells: [qs.map((x) => prefix('phi', x))],
		rowHeaders: ['Φ(x)'],
		colHeaders: qs.map(String),
		corner: 'x',
		marks,
		arrows: blocks(N).map((b) => ({ from: [0, col.get(b.q)!] as [number, number], to: [0, col.get(N)!] as [number, number], label: `×${b.r - b.l + 1}`, mark: 'visited' as Mark })),
		title:
			lang === 'en'
				? `Q₃₀ = {⌊30/i⌋}: Φ(30) = 465 − Σ (block length) · Φ(⌊30/d⌋); green = recursion (x > K = ${K}), plain = sieve`
				: `Q₃₀ = {⌊30/i⌋}: Φ(30) = 465 − Σ (độ dài khối) · Φ(⌊30/d⌋); xanh lá = đệ quy (x > K = ${K}), không tô = sàng`,
	};
}

export const exampleSteps = () => collect(duSteps(N, K, 'phi'));
/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const doneOf = (x: number) => s.findIndex((t) => t.msg === 'done' && t.vars?.x === x);
	const blockOf = (x: number, l: number) => s.findIndex((t) => t.msg.startsWith('block') && t.vars?.x === x && t.vars?.l === l);
	return {
		start: 0,
		done15: doneOf(15),
		block10: blockOf(10, 4),
		done10: doneOf(10),
		block30: blockOf(30, 11),
		answer: s.length - 1,
		total: s.length,
	};
}

/** Lucy table for n = 30, all rounds (the Going Deeper figure) and its steps. */
export const lucyExampleSteps = () => collect(lucySteps(N));
export function lucyFinal(lang: Lang): DpTableState {
	const { qs, primes, rows } = lucyRounds(N);
	const marks: Record<string, Mark> = {};
	primes.forEach((p, k) => qs.forEach((v, i) => v >= p * p && (marks[`${k + 1},${i}`] = 'visited')));
	marks[`${rows.length - 1},${qs.length - 1}`] = 'done';
	return {
		cells: rows,
		rowHeaders: ['start', ...primes.map((p) => `p = ${p}`)],
		colHeaders: qs.map(String),
		corner: 'v',
		marks,
		title: lang === 'en' ? 'Lucy_Hedgehog on n = 30: g(v) after each round (blue = changed in that round)' : 'Lucy_Hedgehog với n = 30: g(v) sau mỗi vòng (xanh dương = thay đổi trong vòng đó)',
	};
}

/** Counterexample: the memo key n / x is unique only on Q_n. For n = 30, x = 8 is not in Q_30 and
 *  shares the key 30 / 8 = 3 with x = 10. */
export function counterexample(lang: Lang): DpTableState {
	const xs = [6, 7, 8, 10, 15, 30];
	const inQ = new Set(quotients(N));
	const marks: Record<string, Mark> = {};
	xs.forEach((x, i) => {
		if (x === 8) {
			marks[`0,${i}`] = 'bad';
			marks[`1,${i}`] = 'bad';
			marks[`2,${i}`] = 'bad';
		}
		if (x === 10) marks[`1,${i}`] = 'visited';
	});
	return {
		cells: [xs.map((x) => (inQ.has(x) ? (lang === 'en' ? 'yes' : 'có') : lang === 'en' ? 'no' : 'không')), xs.map((x) => Math.floor(N / x)), xs.map((x) => prefix('phi', x))],
		rowHeaders: [lang === 'en' ? 'x in Q₃₀?' : 'x thuộc Q₃₀?', 'n / x', 'Φ(x)'],
		colHeaders: xs.map(String),
		corner: 'x',
		marks,
		title: lang === 'en' ? 'The memo key n / x: x = 8 is not in Q₃₀ and collides with x = 10' : 'Khóa bảng nhớ n / x: x = 8 không thuộc Q₃₀ và trùng khóa với x = 10',
	};
}

/** Numbers of the page. */
export function numbers() {
	const run = duCalls(N, K, 'phi');
	const runMu = duCalls(N, K, 'mu');
	const lucy = lucyRounds(N);
	return {
		Q30: quotients(N),
		K,
		phi30: run.value,
		mu30: runMu.value,
		calls: run.calls.map((c) => ({ x: c.x, H: c.H, value: c.value, blocks: c.terms.length })),
		terms30: run.calls.find((c) => c.x === 30)!.terms,
		terms10: run.calls.find((c) => c.x === 10)!.terms,
		blockCount: run.calls.reduce((s, c) => s + c.terms.length, 0),
		lucyRows: lucy.rows,
		lucyPrimes: lucy.primes,
		lucyUpdates: lucy.updates,
	};
}

/** phi(x, a) = #{1 <= m <= x : no prime factor of m is among the first a primes}, by the definition. */
export function legendrePhi(x: number, a: number): number {
	const ps = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29].slice(0, a);
	let c = 0;
	for (let m = 1; m <= x; m++) if (ps.every((p) => m % p !== 0)) c++;
	return c;
}

/** Meissel-Lehmer worked example: n = 100, a = pi(cbrt 100) = 2, b = pi(sqrt 100) = 4.
 *  The phi recursion phi(x, a) = phi(x, a - 1) - phi(x / p_a, a - 1) unrolled to a = 0, and the P2 terms. */
export function meisselExample() {
	const n = 100;
	const a = 2;
	const b = 4;
	const ps = [2, 3, 5, 7];
	const phi = legendrePhi(n, a);
	const p2 = ps.slice(a, b).map((p, k) => {
		const i = a + 1 + k;
		const q = Math.floor(n / p);
		return { i, p, q, piq: primePi(q), term: primePi(q) - (i - 1) };
	});
	const P2 = p2.reduce((s, t) => s + t.term, 0);
	return { n, a, b, phi, p2, P2, pi: phi + a - 1 - P2, legendre: legendrePhi(n, b), legendrePi: legendrePhi(n, b) + b - 1 };
}

/** Figure: the phi recursion tree for phi(100, 2), as a table with rows a = 0, 1, 2 and the columns x that occur.
 *  Every arrow is labeled + or − (the sign of the term), so the figure does not rely on color. */
export function meisselPhiTree(lang: Lang): DpTableState {
	const xs = [100, 50, 33, 16];
	const col = new Map(xs.map((x, i) => [x, i]));
	const cells: (number | null)[][] = [xs.map((x) => legendrePhi(x, 0)), xs.map((x) => (x === 100 || x === 33 ? legendrePhi(x, 1) : null)), xs.map((x) => (x === 100 ? legendrePhi(x, 2) : null))];
	const arrow = (fa: number, fx: number, ta: number, tx: number, label: string) => ({ from: [fa, col.get(fx)!] as [number, number], to: [ta, col.get(tx)!] as [number, number], label, mark: (label === '+' ? 'visited' : 'candidate') as Mark });
	return {
		cells,
		rowHeaders: ['a = 0', 'a = 1 (p = 2)', 'a = 2 (p = 3)'],
		colHeaders: xs.map(String),
		corner: 'x',
		marks: { '2,0': 'done' },
		arrows: [arrow(0, 100, 1, 100, '+'), arrow(0, 50, 1, 100, '−'), arrow(0, 33, 1, 33, '+'), arrow(0, 16, 1, 33, '−'), arrow(1, 100, 2, 100, '+'), arrow(1, 33, 2, 100, '−')],
		title:
			lang === 'en'
				? 'φ(100, 2) = φ(100, 1) − φ(33, 1) = (100 − 50) − (33 − 16) = 33: each arrow is labeled with the sign of its term'
				: 'φ(100, 2) = φ(100, 1) − φ(33, 1) = (100 − 50) − (33 − 16) = 33: mỗi mũi tên ghi dấu của số hạng',
	};
}
