/**
 * Static figures and computed numbers of the Pollard-Rho page (EN and VI share them).
 * Every number the page prints is computed here and asserted in pollard-rho.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, rhoShape, rhoSteps, rhoTrace, sequence, splitTree } from './pollard-rho';

const { n: N, x0: X0, c: C } = EXAMPLE;
const P = 59;
const Q = 61;
const LEN = 13;

/** Overview: x_i mod 3599, mod 59 and mod 61 for i = 0..12. Mod 59 the walk enters a 3-cycle at i = 6. */
export function overview(lang: Lang): DpTableState {
	const xs = sequence(X0, C, N, LEN);
	const a = xs.map((v) => v % P);
	const b = xs.map((v) => v % Q);
	const shape = rhoShape(X0, C, P);
	const marks: Record<string, Mark> = {};
	a.forEach((_, i) => (marks[`1,${i}`] = i < shape.mu ? 'visited' : 'candidate'));
	for (const i of [6, 12]) marks[`1,${i}`] = 'done';
	for (const i of [6, 12]) marks[`0,${i}`] = 'active';
	return {
		cells: [xs, a, b],
		rowHeaders: [`xᵢ mod ${N}`, `xᵢ mod ${P}`, `xᵢ mod ${Q}`],
		colHeaders: xs.map((_, i) => String(i)),
		corner: 'i',
		marks,
		title: lang === 'en' ? `x → x² + 1 from x₀ = 2, seen modulo ${N} = ${P} · ${Q} and modulo each prime` : `x → x² + 1 từ x₀ = 2, nhìn theo modulo ${N} = ${P} · ${Q} và theo từng số nguyên tố`,
	};
}

export const exampleSteps = () => collect(rhoSteps(N, X0, C));
/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const gcd1 = s.map((x, i) => (x.msg === 'gcd1' ? i : -1)).filter((i) => i >= 0);
	return {
		round1: gcd1[0],
		round2: gcd1[1],
		hit: s.findIndex((x) => x.msg === 'stepHit'),
		found: s.findIndex((x) => x.msg === 'found'),
		total: s.length,
	};
}

/** Counterexample: rho_attempt on the prime 59 (no primality gate). Every attempt ends with gcd = n. */
export function counterexample(lang: Lang): DpTableState {
	const t = rhoTrace(P, X0, C);
	const cells = t.rows.map((r) => [r.replay ? '·' : r.r, r.x, r.y, r.diff, r.replay ? '·' : r.q, r.g ?? null]);
	const marks: Record<string, Mark> = {};
	t.rows.forEach((r, i) => {
		if (r.q === 0 && !r.replay) marks[`${i},4`] = 'bad';
		if (r.g === P) marks[`${i},5`] = 'bad';
	});
	return {
		cells,
		rowHeaders: t.rows.map((r) => `x${r.yi}`),
		colHeaders: ['r', 'x', 'y', '|x − y|', 'q', 'gcd'],
		corner: `n = ${P}`,
		marks,
		title: lang === 'en' ? `rho_attempt(${P}, 2, 1): n is prime, the only divisor found is n` : `rho_attempt(${P}, 2, 1): n nguyên tố, ước duy nhất tìm được là n`,
	};
}

/** The split tree of factorize(SPLIT_N) with deterministic attempts (x0 = 2, c = 1, 2, ...). */
export const SPLIT_N = 4n * 3599n * 8051n;
export function splitNodes(lang: Lang) {
	const t = splitTree(SPLIT_N);
	return t.map((s) => ({
		id: s.id,
		parent: s.parentId,
		label: s.n.toString(),
		sub: s.prime ? (lang === 'en' ? 'prime' : 'nguyên tố') : s.how === 'even' ? (lang === 'en' ? 'even: 2' : 'chẵn: 2') : `rho, ${s.how}`,
		mark: (s.prime ? 'done' : 'visited') as Mark,
	}));
}

/** Numbers of the page. */
export function numbers() {
	const t = rhoTrace(N, X0, C);
	const shape59 = rhoShape(X0, C, P);
	const shape61 = rhoShape(X0, C, Q);
	const shapeN = rhoShape(X0, C, N);
	const shape8051 = { p83: rhoShape(2, 1, 83), p97: rhoShape(2, 1, 97) };
	return {
		seq: sequence(X0, C, N, LEN),
		result: t.result,
		rows: t.rows.length,
		hitRow: t.rows.find((r) => r.y % P === r.x % P)!,
		lastQ: t.rows[t.rows.length - 1].q,
		shape59,
		shape61,
		shapeN,
		shape8051,
		counterRows: rhoTrace(P, X0, C).rows.length,
		/** the 1517 run: q becomes 0 mod n, the replay finds 37 */
		replay1517: rhoTrace(1517, 2, 1),
	};
}
