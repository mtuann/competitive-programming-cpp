/**
 * Figures and computed numbers of the Burnside / Pólya page (EN and VI import the same functions).
 * Every number the page prints is computed here and asserted in burnside.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, burnsideSteps, cyclesOf, gcd, necklaceBrute, rotation, rotationRows, type NecklaceInput } from './burnside';

export const steps = (input: NecklaceInput = EXAMPLE) => collect(burnsideSteps(input));

/** Step indices of the worked example: the end of rotations 0..3 (the 'fix' steps) and the last step. */
export function stepIndex(input: NecklaceInput = EXAMPLE) {
	const st = steps(input);
	const fixAt = (r: number) => st.findIndex((s) => s.msg === 'fix' && s.vars?.r === r);
	return { fix0: fixAt(0), fix1: fixAt(1), fix2: fixAt(2), fix3: fixAt(3), last: st.length - 1, count: st.length };
}

/** The calculation table of the worked example (and of any input). */
export const calcRows = (input: NecklaceInput = EXAMPLE) => rotationRows(input);

/* ------------------------------------------------------------------ overview: orbits x rotations, n = 4, m = 2 */

/** All binary strings of length n, grouped into rotation orbits (each orbit sorted, orbits by representative). */
export function orbits(n: number, m = 2): string[][] {
	const all: string[] = [];
	for (let x = 0; x < m ** n; x++) all.push(x.toString(m).padStart(n, '0'));
	const seen = new Set<string>();
	const out: string[][] = [];
	for (const s of all) {
		if (seen.has(s)) continue;
		const orb = new Set<string>();
		for (let r = 0; r < n; r++) orb.add(s.slice(r) + s.slice(0, r));
		orb.forEach((t) => seen.add(t));
		out.push([...orb].sort());
	}
	return out;
}

/** fixed[r][o] = members of orbit o unchanged by rotation r. */
export function fixedTable(n: number, m = 2) {
	const orbs = orbits(n, m);
	const rot = (s: string, r: number) => s.slice(n - r) + s.slice(0, n - r);
	const fixed = Array.from({ length: n }, (_, r) => orbs.map((o) => o.filter((s) => rot(s, r) === s).length));
	return { orbs, fixed, rowSums: fixed.map((row) => row.reduce((a, b) => a + b, 0)), colSums: orbs.map((_, j) => fixed.reduce((a, row) => a + row[j], 0)) };
}

const OV_T = {
	en: { corner: 'r \\ orbit', size: 'orbit size', sum: 'Σ', cap: (o: number, tot: number, n: number) => `The 16 binary strings of length 4 fall into ${o} necklaces (orbits). Cell = how many strings of that orbit rotation r leaves unchanged. Every column sums to ${n} = |G|; the row sums are fix(r), and their total ${tot} = ${n} · ${o}.` },
	vi: { corner: 'r \\ quỹ đạo', size: 'cỡ quỹ đạo', sum: 'Σ', cap: (o: number, tot: number, n: number) => `16 xâu nhị phân độ dài 4 chia thành ${o} vòng cổ (quỹ đạo). Ô = số xâu của quỹ đạo đó không đổi qua phép quay r. Mọi cột có tổng ${n} = |G|; tổng hàng là fix(r), và tổng cộng ${tot} = ${n} · ${o}.` },
};

export function overview(lang: Lang, n = 4): { state: DpTableState; caption: string } {
	const t = OV_T[lang];
	const { orbs, fixed, rowSums, colSums } = fixedTable(n);
	const total = rowSums.reduce((a, b) => a + b, 0);
	const cells: (string | number | null)[][] = [
		...fixed.map((row, r) => [...row, rowSums[r]]),
		[...colSums, total],
		[...orbs.map((o) => o.length), orbs.length],
	];
	const marks: Record<string, Mark> = {};
	for (let j = 0; j < orbs.length; j++) marks[`${n},${j}`] = 'done';
	for (let r = 0; r < n; r++) marks[`${r},${orbs.length}`] = 'visited';
	marks[`${n},${orbs.length}`] = 'active';
	return {
		state: {
			cells,
			corner: t.corner,
			rowHeaders: [...Array.from({ length: n }, (_, r) => `r=${r}`), t.sum, t.size],
			colHeaders: [...orbs.map((o) => o[0]), t.sum],
			marks,
		},
		caption: t.cap(orbs.length, total, n),
	};
}

export const overviewLegend = (lang: Lang) =>
	lang === 'en'
		? [
				{ mark: 'visited' as Mark, label: 'row sum = fix(r)' },
				{ mark: 'done' as Mark, label: 'column sum = |G| for every orbit' },
				{ mark: 'active' as Mark, label: 'total = |G| × number of orbits' },
			]
		: [
				{ mark: 'visited' as Mark, label: 'tổng hàng = fix(r)' },
				{ mark: 'done' as Mark, label: 'tổng cột = |G| với mọi quỹ đạo' },
				{ mark: 'active' as Mark, label: 'tổng cộng = |G| × số quỹ đạo' },
			];

/* ------------------------------------------------------------------ numbers of the page */

const phi = (d: number) => {
	let r = 0;
	for (let i = 1; i <= d; i++) if (gcd(i, d) === 1) r++;
	return r;
};
const mobius = (d: number) => {
	let r = 1;
	for (let p = 2; p * p <= d; p++)
		if (d % p === 0) {
			d /= p;
			if (d % p === 0) return 0;
			r = -r;
		}
	return d > 1 ? -r : r;
};
const binom = (n: number, k: number) => {
	if (k < 0 || k > n) return 0;
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return Math.round(r);
};
const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);

/** Divisor (phi) form of the worked example: rows d, phi(d), m^(n/d). */
export function divisorRows(input: NecklaceInput = EXAMPLE) {
	return divisors(input.n).map((d) => ({ d, phi: phi(d), pow: input.m ** (input.n / d), term: phi(d) * input.m ** (input.n / d) }));
}

export function bracelets(n: number, m: number) {
	const rot = rotationRows({ n, m }).at(-1)!.sum;
	const refl = n % 2 ? n * m ** ((n + 1) / 2) : (n / 2) * (m ** (n / 2 + 1) + m ** (n / 2));
	return { rot, refl, answer: (rot + refl) / (2 * n) };
}

/** Grids up to rotation (Counting Grids): cycle counts and the answer, exact for small n. */
export function grids(n: number) {
	const cells = n * n;
	const c0 = cells;
	const c180 = Math.ceil(cells / 2);
	const c90 = Math.ceil(cells / 4);
	return { c0, c90, c180, answer: (2 ** c0 + 2 ** c180 + 2 * 2 ** c90) / 4 };
}

/** Pólya with weights: binary necklaces of length n with exactly k black beads. */
export function weighted(n: number, k: number) {
	let s = 0;
	for (const d of divisors(n)) if (k % d === 0) s += phi(d) * binom(n / d, k / d);
	return s / n;
}

/** Aperiodic necklaces (Lyndon words): (1/n) sum_{d|n} mu(d) m^(n/d). */
export function lyndon(n: number, m: number) {
	let s = 0;
	for (const d of divisors(n)) s += mobius(d) * m ** (n / d);
	return s / n;
}

/** Necklaces with no two neighbouring beads of the same colour: fix(r) = (m-1)^c + (-1)^c (m-1). */
export function properNecklaces(n: number, m: number) {
	let s = 0;
	for (let r = 0; r < n; r++) {
		const c = gcd(n, r);
		s += (m - 1) ** c + (c % 2 ? -1 : 1) * (m - 1);
	}
	return s / n;
}

/** The non-group "average": identity and rotation by 1 only, n = 4, m = 2. */
export function notAGroup() {
	const g = [rotation(4, 0), rotation(4, 1)];
	const avg = g.reduce((a, p) => a + 2 ** cyclesOf(p).length, 0) / g.length;
	return { avg, truth: necklaceBrute({ n: 4, m: 2 }) };
}

/** The numbers of How Far It Scales and Common Mistakes. */
export function scaleNumbers() {
	// CSES limits: n = 1e6 rotations, each a fast power with exponent gcd(n, r) <= n < 2^20 -> about 20 squarings
	const n = 1_000_000;
	return { rotations: n, mulsPerPow: 2 * Math.ceil(Math.log2(n)), divisors1e6: divisors(n).length, naive44: 2 ** 4 / 4 };
}
