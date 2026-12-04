/**
 * Figures and printed numbers of the Streaming Sketches page (EN and VI import the same functions). Step indices are
 * searched in the demos' runs, never typed by hand; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import { BM_SAMPLE, CM_EXAMPLE, cmRun, cmSteps, exactCounts, MG_EXAMPLE, mgRun, mgSteps } from './streaming';

const indexOf = (msgs: string[], key: string, nth = 0) => msgs.map((m, i) => (m === key ? i : -1)).filter((i) => i >= 0)[nth] ?? -1;

/** Step indices of the Misra-Gries running example (K = 2) and of Boyer-Moore on the P2397 sample. */
export function mgWorkedSteps() {
	const m = collect(mgSteps(MG_EXAMPLE, 'en')).map((s) => s.msg);
	const b = collect(mgSteps(BM_SAMPLE, 'en')).map((s) => s.msg);
	return { full: indexOf(m, 'full'), cutAll: indexOf(m, 'cutAll'), cut: indexOf(m, 'cut'), done: m.length - 1, bmCut: indexOf(b, 'cutAll'), bmDone: b.length - 1 };
}

/** The numbers of the running example: n, K, d, the final counters and the true counts of 1 and 2. */
export function mgNumbers() {
	const r = mgRun(MG_EXAMPLE.stream, MG_EXAMPLE.K);
	const f = exactCounts(MG_EXAMPLE.stream);
	return { n: MG_EXAMPLE.stream.length, K: MG_EXAMPLE.K, d: r.rounds, counters: r.counters, f1: f.get(1)!, f2: f.get(2)!, bm: mgRun(BM_SAMPLE.stream, 1).counters };
}

/** Step indices of the Count-Min example. */
export function cmWorkedSteps() {
	const m = collect(cmSteps(CM_EXAMPLE, 'en')).map((s) => s.msg);
	return { firstAdd: indexOf(m, 'add'), lastAdd: m.lastIndexOf('add'), over: indexOf(m, 'over'), done: m.length - 1 };
}

export function cmNumbers() {
	const r = cmRun(CM_EXAMPLE);
	const f = exactCounts(CM_EXAMPLE.stream);
	const over = [...f.keys()].filter((x) => r.estimate(x) > f.get(x)!).sort((a, b) => a - b);
	return { n: CM_EXAMPLE.stream.length, table: r.table, over, est20: r.estimate(20), bound: +((Math.E * CM_EXAMPLE.stream.length) / CM_EXAMPLE.width).toFixed(2) };
}

/** Sketch sizes: Count-Min width ceil(e / eps), depth ceil(ln(1 / delta)). */
export const cmSize = (eps: number, delta: number) => ({ width: Math.ceil(Math.E / eps), depth: Math.ceil(Math.log(1 / delta)) });

/** Bloom filter: the false-positive estimate (1 - e^(-h n / m))^h and the best h = (m / n) ln 2. */
export const bloomRate = (bitsPerItem: number, h: number) => Math.pow(1 - Math.exp(-h / bitsPerItem), h);
export const bloomBestH = (bitsPerItem: number) => bitsPerItem * Math.LN2;

/**
 * Exact distribution of Algorithm R's final sample: every random choice is enumerated (item i > k draws j in
 * [0, i)), and each sample is weighted by the number of choice sequences that produce it. Returns sorted subsets
 * (as strings) -> count, and the total number of sequences n! / k!.
 */
export function reservoirExact(n: number, k: number) {
	const out = new Map<string, number>();
	const rec = (i: number, sample: number[]) => {
		if (i === n) {
			const key = [...sample].sort((a, b) => a - b).join(',');
			out.set(key, (out.get(key) ?? 0) + 1);
			return;
		}
		if (i < k) return rec(i + 1, [...sample, i]);
		for (let j = 0; j <= i; j++) {
			const next = [...sample];
			if (j < k) next[j] = i;
			rec(i + 1, next);
		}
	};
	rec(0, []);
	let total = 0;
	for (const c of out.values()) total += c;
	return { out, total };
}
