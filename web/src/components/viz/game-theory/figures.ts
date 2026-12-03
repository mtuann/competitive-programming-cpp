/**
 * Static figures and printed numbers of the Game Theory page (EN and VI), computed from grundy.ts. The vitest file
 * game-theory.test.ts asserts every number the prose prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { BitsState } from '../engines/bits/bits';
import { bruteWins, EXAMPLE, grundyTable, grundyValues } from './grundy';

const T = {
	en: { heap: 'heap', xor: 'xor', move: '3 → 1', sg: 'grundy', or: 'OR rule says', truth: 'true' },
	vi: { heap: 'đống', xor: 'xor', move: '3 → 1', sg: 'grundy', or: 'luật OR nói', truth: 'đúng' },
} as const;

/** F1: Nim with heaps 3, 4, 5. The xor is 2 (bit 1); the heap 3 has that bit, 3 ^ 2 = 1, so taking 2 from it
 * leaves 1, 4, 5 with xor 0. */
export function nimOverview(lang: Lang): BitsState {
	const t = T[lang];
	const heaps = [3, 4, 5];
	const X = heaps.reduce((a, b) => a ^ b, 0);
	const top = 31 - Math.clz32(X);
	return {
		width: 3,
		weights: false,
		colMarks: { [top]: 'range' },
		rows: [
			...heaps.map((h) => ({ label: `${t.heap} ${h}`, value: h, mark: (h >> top) & 1 && h === 3 ? ('active' as Mark) : undefined })),
			{ label: `${t.xor}`, value: X, result: true },
			{ label: `${t.heap} ${t.move}`, value: 3 ^ X, setMark: 'done' },
			{ label: `${t.xor}`, value: (3 ^ X) ^ 4 ^ 5, result: true },
		],
	};
}

export function nimNumbers() {
	const heaps = [3, 4, 5];
	const X = heaps.reduce((a, b) => a ^ b, 0);
	return { X, to: 3 ^ X, after: (3 ^ X) ^ 4 ^ 5, brute: bruteWins([...Array(5).keys()].map((i) => i + 1), heaps) };
}

/** Every step of the worked example (S = {2, 5}, heaps 2 4 7). */
export function workedSteps(lang: Lang): Step<DpTableState>[] {
	return collect(grundyTable(EXAMPLE.moves, EXAMPLE.heaps, lang));
}

export function stepIndex() {
	const s = workedSteps('en');
	const at = (x: number) => s.findIndex((st) => st.vars?.x === x);
	return { total: s.length, x1: at(1), x2: at(2), x5: at(5), x7: at(7), xor: s.findIndex((st) => st.msg === 'gt.xor'), move: s.findIndex((st) => st.msg === 'gt.move') };
}

/** The Grundy values of S = {2, 5} for x = 0..12 (the sample needs 12). */
export function sampleTable() {
	const sg = grundyValues([2, 5], 12);
	const val = (hs: number[]) => hs.reduce((a, h) => a ^ sg[h], 0);
	return { sg, p: sg.map((g, x) => (g === 0 ? x : -1)).filter((x) => x >= 0), pos: [val([5, 12]), val([2, 4, 7]), val([2, 3, 7, 12])] };
}

/** F4: S = {2, 5}, heaps 2 and 3. Each heap alone is a win (value 1), but the sum has xor 0: a loss. */
export function orCounterexample(lang: Lang): BitsState {
	const t = T[lang];
	const sg = grundyValues([2, 5], 3);
	return {
		width: 2,
		weights: false,
		rows: [
			{ label: `${t.sg}[2]`, value: sg[2] },
			{ label: `${t.sg}[3]`, value: sg[3] },
			{ label: 'xor', value: sg[2] ^ sg[3], result: true, mark: 'bad' },
		],
	};
}

export function orNumbers() {
	const sg = grundyValues([2, 5], 3);
	return { g2: sg[2], g3: sg[3], x: sg[2] ^ sg[3], w2: bruteWins([2, 5], [2]), w3: bruteWins([2, 5], [3]), w23: bruteWins([2, 5], [2, 3]) };
}

/** How Far It Scales (Kattis limits: heaps up to 10^4, |S| <= 100, 100 positions of 100 heaps). */
export function scaling() {
	const M = 10000, k = 100;
	return {
		ops: M * k,
		tableBytes: (M + 1) * 4,
		seenBytes: (k + 1) * 4,
		xorOps: 100 * 100,
		bruteDigits: Math.floor(100 * Math.log10(M + 1)),
		rows: [1e4, 1e5, 1e6, 1e7].map((m) => ({ M: m, ops: m * k, bytes: (m + 1) * 4 })),
	};
}
