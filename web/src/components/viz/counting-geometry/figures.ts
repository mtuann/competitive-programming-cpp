/**
 * Figures for the Counting Geometry page (EN and VI import the same functions). Step indices are found from the
 * demo's run, never typed by hand; figures.test.ts asserts every number the page prints.
 */
import { collect } from '../kit/types';
import type { Pt } from '../engines/geometry/types';
import { EXAMPLE, lineDir, rightTriangles } from './directions';

export const stepsOf = (p: Pt[] = EXAMPLE) => collect(rightTriangles(p, 'en'));

export function workedSteps() {
	const s = stepsOf();
	const anchor = (a: string) => s.findIndex((x) => x.msg === 'anchor' && x.args?.a === a);
	const match = (a: string) => s.findIndex((x) => x.msg === 'match' && x.args?.a === a);
	return { anchorA: anchor('A'), matchA: match('A'), anchorB: anchor('B'), matchB: match('B'), matchC: match('C'), total: s.length };
}

/** The counterexample keys: without the gcd, (2, 0) and (1, 0) are different keys for one line. */
export const UNREDUCED = { raw: [2, 0] as Pt, reduced: lineDir(2, 0) };

/** Per-anchor right-angle counts of the worked example, in input order A..E. */
export function perAnchor(p: Pt[] = EXAMPLE) {
	const s = stepsOf(p);
	const out = p.map(() => 0);
	for (const x of s) if (x.msg === 'match') out[(x.args!.a as string).charCodeAt(0) - 65] += x.args!.prod as number;
	return out;
}
