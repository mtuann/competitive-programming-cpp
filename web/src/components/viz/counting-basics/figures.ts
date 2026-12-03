/**
 * Static figures and computed numbers of the Counting Basics page (EN and VI share them).
 * Every number the page prints is computed here and asserted in comb.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { BAD, EXAMPLE, binomExact, combLegend, combSteps, tables } from './comb';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';

/** All placements of `bars` bars among `bars + stars` slots, in lexicographic order of the bar positions. */
export function barPlacements(stars: number, bars: number): number[][] {
	const out: number[][] = [];
	const total = stars + bars;
	const rec = (start: number, chosen: number[]) => {
		if (chosen.length === bars) return void out.push([...chosen]);
		for (let p = start; p < total; p++) rec(p + 1, [...chosen, p]);
	};
	rec(0, []);
	return out;
}

/** Bar positions -> the solution (x_1, ..., x_n): stars between consecutive bars. */
export function toSolution(barsAt: number[], total: number): number[] {
	const cuts = [-1, ...barsAt, total];
	return cuts.slice(1).map((c, i) => c - cuts[i] - 1);
}

/** Overview: the 6 distributions of m = 2 apples to n = 3 children as rows of stars and bars. */
export function overview(lang: Lang, m = 2, n = 3): ApFrame {
	const rows = barPlacements(m, n - 1).map((bars, r) => {
		const total = m + n - 1;
		const marks: Record<number, Mark | undefined> = {};
		const values = Array.from({ length: total }, (_, i) => (bars.includes(i) ? '|' : '★'));
		values.forEach((v, i) => (marks[i] = v === '|' ? 'candidate' : 'visited'));
		return { title: `(${toSolution(bars, total).join(', ')})`, values, marks, indexBase: r === 0 ? 1 : null };
	});
	return {
		rows,
		legend:
			lang === 'en'
				? [
						{ mark: 'visited', label: 'star = one apple' },
						{ mark: 'candidate', label: 'bar = border between two children' },
					]
				: [
						{ mark: 'visited', label: 'sao = một quả táo' },
						{ mark: 'candidate', label: 'vạch = ranh giới giữa hai em bé' },
					],
	};
}

export const exampleSteps = () => collect(combSteps(EXAMPLE));
export const badSteps = () => collect(combSteps(BAD));

/** Indices of the worked-example step figures. */
export function stepIndex() {
	const steps = exampleSteps();
	const first = (msg: string) => steps.findIndex((s) => s.msg === msg);
	const last = (msg: string) => steps.map((s) => s.msg).lastIndexOf(msg);
	return { factDone: last('fact'), fermat: first('fermat'), backDone: last('back'), query: steps.length - 1, total: steps.length };
}

/** The worked example's numbers (modulo 11). */
export function exampleNumbers() {
	const { maxN, mod, n, k } = EXAMPLE;
	const { fact, inv } = tables(maxN, mod);
	const exact = Number(binomExact(n, k));
	return { maxN, mod, n, k, fact, inv, exact, value: exact % mod, check: (fact[maxN] * inv[maxN]) % mod };
}

/** The counterexample (modulo 5, query C(6, 1)). */
export function badNumbers() {
	const { maxN, mod, n, k } = BAD;
	const { fact } = tables(maxN, mod);
	return { maxN, mod, n, k, fact, exact: Number(binomExact(n, k)), want: Number(binomExact(n, k)) % mod };
}

/** Stars and bars: nonnegative solutions of x_1 + ... + x_n = m, and the positive version. */
export const starsBars = (n: number, m: number) => binomExact(m + n - 1, n - 1);
export const starsBarsPositive = (n: number, m: number) => (m < n ? 0n : binomExact(m - 1, n - 1));

/** Every limit the page derives (How Far It Scales and the Pascal / overflow boundaries). */
export function scaleNumbers() {
	const maxIndex = 1_000_000 + 1_000_000 - 1;
	const LL = (1n << 63n) - 1n;
	const ULL = (1n << 64n) - 1n;
	const fitsAll = (lim: bigint) => {
		let n = 0;
		for (;;) {
			const next = n + 1;
			if (binomExact(next, Math.floor(next / 2)) > lim) return n;
			n = next;
		}
	};
	// first n where res * (n - k + i) (before / i) leaves signed 64 bits for some k although C(n, k) fits
	let ovN = -1;
	let ovK = -1;
	for (let n = 0; n <= 66 && ovN < 0; n++)
		for (let k = 0; k <= n && ovN < 0; k++) {
			let r = 1n;
			for (let i = 1; i <= k; i++) {
				if (r * BigInt(n - k + i) > LL) {
					ovN = n;
					ovK = k;
					break;
				}
				r = (r * BigInt(n - k + i)) / BigInt(i);
			}
		}
	const pascalBytes = (N: number, bytes: number) => ((N + 1) * (N + 2) / 2) * bytes;
	return {
		maxIndex,
		tableBytes: 2 * 8 * (maxIndex + 1),
		tableBytes1e6: 2 * 8 * (1_000_000 + 1),
		bruteOps: 1_000_000 * 1_000_000,
		fitsSigned: fitsAll(LL),
		fitsUnsigned: fitsAll(ULL),
		c6633: binomExact(66, 33).toString(),
		c6733: binomExact(67, 33).toString(),
		c6834: binomExact(68, 34).toString(),
		ovN,
		ovK,
		pascal5000Jagged: pascalBytes(5000, 4),
		pascal5000Square: 5001 * 5001 * 8,
		pascalMaxSquareLL: Math.floor(Math.sqrt((256 * 2 ** 20) / 8)) - 1,
		sample: Number(starsBars(3, 2)),
		positive3_10: Number(starsBarsPositive(3, 10)),
	};
}

/** The page legend restricted to the marks drawn in the given steps (one step for a figure, all for the player). */
export function legendOf(stepsIn: { state: DpTableState }[], lang: Lang) {
	const used = new Set<string>();
	for (const s of stepsIn) for (const m of Object.values(cellMarks(s.state))) used.add(m);
	return combLegend[lang].filter((it) => used.has(it.mark)).map((it) => ({ ...it }));
}
export const legendAt = (stepsIn: { state: DpTableState }[], at: number, lang: Lang) => legendOf([stepsIn.at(at)!], lang);
