/**
 * Static figures and computed numbers of the Primitive Root page (EN and VI share them).
 * Every number the page prints is computed here and asserted in primitive-root.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, order, powMod, prSteps, search } from './primitive-root';

/** Powers g^1..g^(p-1) mod p. */
export const powers = (g: number, p: number) => Array.from({ length: p - 1 }, (_, k) => powMod(g, k + 1, p));

/** Overview: powers of 2 and of 3 modulo 11. 2 visits every nonzero residue; 3 returns to 1 after 5 steps. */
export function overview(lang: Lang): DpTableState {
	const p = 11;
	const a = powers(2, p);
	const b = powers(3, p);
	const marks: Record<string, Mark> = {};
	a.forEach((_, k) => (marks[`0,${k}`] = 'done'));
	b.forEach((v, k) => (marks[`1,${k}`] = k < 5 ? 'visited' : 'muted'));
	marks['1,4'] = 'bad';
	return {
		cells: [a, b],
		rowHeaders: ['2^k mod 11', '3^k mod 11'],
		colHeaders: a.map((_, k) => String(k + 1)),
		corner: 'k',
		marks,
		title: lang === 'en' ? 'Powers modulo 11' : 'Lũy thừa theo modulo 11',
	};
}

export const exampleSteps = () => collect(prSteps(EXAMPLE));
/** Indices of the worked-example step figures. */
export function stepIndex() {
	const s = exampleSteps();
	const at = (msg: string, g: number) => s.findIndex((x) => x.msg === msg && x.vars?.g === g);
	return { factor: 0, reject2: at('reject', 2), reject3: at('reject', 3), pass3: at('pow', 3), reject5: at('reject', 5), found: s.length - 1, total: s.length };
}

/** The calculation table of the worked example (p = 41). */
export function calcRows(p = EXAMPLE) {
	return Array.from({ length: 5 }, (_, i) => {
		const g = i + 2;
		return { g, e20: powMod(g, 20, p), e8: powMod(g, 8, p), ord: order(g, p) };
	});
}

/** Counterexample: testing only q = 2 accepts 3 modulo 41, whose order is 8. */
export function counterexample(lang: Lang): DpTableState {
	const p = 41;
	const pw = Array.from({ length: 8 }, (_, k) => powMod(3, k + 1, p));
	const marks: Record<string, Mark> = { '0,3': 'visited', '0,7': 'bad' };
	return {
		cells: [pw],
		rowHeaders: ['3^k mod 41'],
		colHeaders: pw.map((_, k) => String(k + 1)),
		corner: 'k',
		marks,
		title: lang === 'en' ? '3 returns to 1 after 8 steps' : '3 quay về 1 sau 8 bước',
	};
}

/** Numbers of the page. */
export function numbers() {
	const r = search(EXAMPLE);
	return {
		factors41: r.factors,
		root41: r.root,
		trials41: r.trials.length,
		/** number of primitive roots modulo 41 = phi(40) */
		count41: powers(1, 41).filter((_, i) => order(i + 1, 41) === 40).length,
		roots11: [2, 6, 7, 8],
		order3mod41: order(3, 41),
		smallRoots: [2, 3, 5, 7, 11, 13, 17, 19].map((p) => search(p).root),
	};
}
