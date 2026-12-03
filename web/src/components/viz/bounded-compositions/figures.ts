/**
 * Static figures and computed numbers of the Bounded Compositions page (EN and VI share them).
 * Every number the page prints is computed here and asserted in compositions.test.ts.
 */
import { collect, type Lang } from '../kit/types';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';
import { EXAMPLE, binom, boundedSteps, brute, legendItems, pieTerms, table, type BoundedInput } from './compositions';

export const exampleSteps = () => collect(boundedSteps(EXAMPLE));

/** Legend restricted to the marks drawn in the given states. */
export function legendOf(states: DpTableState[], lang: Lang) {
	const used = new Set<string>();
	for (const s of states) for (const m of Object.values(cellMarks(s))) used.add(m);
	return legendItems[lang].filter((it) => used.has(it.mark)).map((it) => ({ ...it }));
}
export const legendAt = (at: number, lang: Lang) => legendOf([exampleSteps().at(at)!.state], lang);

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const find = (i: number, s: number) => steps.findIndex((st) => st.state.active?.[0] === i && st.state.active?.[1] === s);
	return { start: 0, row1: find(1, 4), mid: find(2, 5), cap: find(2, 7), last: find(3, 7), done: steps.length - 1, count: steps.length };
}

/**
 * Overview: every positive solution of x1 + x2 + x3 = 7 as a cell (x1 = row, x2 = column, value = x3).
 * Stars and bars counts the 15 cells; the 3 red ones put a die above 4.
 */
export function overview(lang: Lang, S = 7, cap = 4) {
	const top = S - 2;
	const cells: (number | null)[][] = [];
	const marks: Record<string, Mark> = {};
	let all = 0;
	let bad = 0;
	for (let x1 = 1; x1 <= top; x1++) {
		const row: (number | null)[] = [];
		for (let x2 = 1; x2 <= top; x2++) {
			const x3 = S - x1 - x2;
			const k = `${x1 - 1},${x2 - 1}`;
			if (x3 < 1) {
				row.push(null);
				marks[k] = 'muted';
				continue;
			}
			row.push(x3);
			all++;
			const over = x1 > cap || x2 > cap || x3 > cap;
			if (over) bad++;
			marks[k] = over ? 'bad' : 'done';
		}
		cells.push(row);
	}
	const state: DpTableState = {
		cells,
		rowHeaders: Array.from({ length: top }, (_, i) => i + 1),
		colHeaders: Array.from({ length: top }, (_, i) => i + 1),
		corner: 'x₁ \\ x₂',
		marks,
	};
	const caption =
		lang === 'en'
			? `x₁ + x₂ + x₃ = ${S} with every xᵢ ≥ 1: row x₁, column x₂, the cell shows x₃. Stars and bars counts all ${all} filled cells, C(6, 2) = ${binom(6, 2)}. The ${bad} red cells put one die above ${cap}; removing them leaves ${all - bad} rolls of three ${cap}-sided dice.`
			: `x₁ + x₂ + x₃ = ${S} với mọi xᵢ ≥ 1: hàng x₁, cột x₂, ô ghi x₃. Chia kẹo đếm cả ${all} ô có số, C(6, 2) = ${binom(6, 2)}. ${bad} ô đỏ có một xúc xắc lớn hơn ${cap}; bỏ chúng đi còn ${all - bad} cách gieo ba xúc xắc ${cap} mặt.`;
	return { state, caption, all, bad, valid: all - bad };
}

/** PIE table rows for the page (t, C(n, t), remaining sum, C(rest + n - 1, n - 1), signed term). */
export const pieRows = (input: BoundedInput = EXAMPLE) => pieTerms(input);

/** The motivating problem's three samples and the page's other examples. */
export function pageNumbers() {
	const dice = (n: number, k: number, target: number) => pieTerms({ n, lo: 1, hi: k, S: target }).total;
	const d = table(EXAMPLE);
	return {
		sample1: dice(1, 6, 3),
		sample2: dice(2, 6, 7),
		example: dice(3, 4, 7),
		lastRow: d[3],
		row2: d[2],
		positive10: binom(9, 2),
		capped7: pieTerms({ n: 3, lo: 0, hi: 3, S: 7 }).total,
		capped10: pieTerms({ n: 3, lo: 0, hi: 4, S: 10 }).total,
		bruteExample: brute(EXAMPLE),
		// compositions of 4 into parts 1..2 (any number of parts) = Fibonacci 5
		anyParts4: anyParts(4, 1, 2),
		// strings of length 6 over {0, 1} with no run of 1s longer than 2
		noRun: noLongRun(6, 2),
		// non-adjacent choice: 2 of 5 houses -> C(4, 2)
		nonAdjacent: binom(5 - 2 + 1, 2),
		devu: [devu([1, 3], 3), devu([2, 2], 4), devu([1, 3, 2], 5)],
		// generating function check: coefficient of x^7 in (x + x^2 + x^3 + x^4)^3
		gf: gfCoefficient(3, 1, 4, 7),
	};
}

/** Ordered compositions of S into parts in [lo, hi] with any number of parts. */
export function anyParts(S: number, lo: number, hi: number): number {
	const f = Array<number>(S + 1).fill(0);
	f[0] = 1;
	for (let s = 1; s <= S; s++) for (let v = lo; v <= hi && v <= s; v++) f[s] += f[s - v];
	return f[S];
}

/** Binary strings of length len without a run of more than k ones (brute force). */
export function noLongRun(len: number, k: number): number {
	let c = 0;
	for (let m = 0; m < 1 << len; m++) {
		let run = 0;
		let ok = true;
		for (let i = 0; i < len && ok; i++) {
			run = m >> i & 1 ? run + 1 : 0;
			if (run > k) ok = false;
		}
		if (ok) c++;
	}
	return c;
}

/** Devu and Flowers by enumeration: x_i in [0, f_i], sum s. */
export function devu(f: number[], s: number): number {
	const rec = (i: number, left: number): number => (i === f.length ? (left === 0 ? 1 : 0) : Array.from({ length: Math.min(f[i], left) + 1 }, (_, v) => rec(i + 1, left - v)).reduce((a, b) => a + b, 0));
	return rec(0, s);
}

/** Coefficient of x^S in (x^lo + ... + x^hi)^n by polynomial multiplication. */
export function gfCoefficient(n: number, lo: number, hi: number, S: number): number {
	let poly = [1];
	for (let i = 0; i < n; i++) {
		const next = Array<number>(poly.length + hi).fill(0);
		poly.forEach((c, e) => {
			for (let v = lo; v <= hi; v++) next[e + v] += c;
		});
		poly = next;
	}
	return poly[S] ?? 0;
}
