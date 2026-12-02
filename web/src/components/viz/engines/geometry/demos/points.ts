/** Shared input handling for geometry demos: "x y, x y, ..." with integer coordinates in -9..9. */
import { parseNumbers, randInt, type ParseResult } from '../../../kit/stepper/demo';
import type { Pt } from '../types';

export const COORD = 9;
export const fmtPts = (ps: Pt[]) => ps.map(([x, y]) => `${x} ${y}`).join(', ');
export const fmtPt = (p: Pt) => `(${p[0]}, ${p[1]})`;

export function parsePoints(raw: string, minCount: number, maxCount: number): ParseResult<Pt[]> {
	const nums = parseNumbers(raw);
	if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length === 0) return { ok: false, error: 'empty' };
	if (nums.length % 2) return { ok: false, error: 'odd' };
	if (nums.length / 2 < minCount || nums.length / 2 > maxCount) return { ok: false, error: 'count' };
	if (nums.some((v) => Math.abs(v) > COORD)) return { ok: false, error: 'range' };
	const out: Pt[] = [];
	for (let i = 0; i < nums.length; i += 2) out.push([nums[i], nums[i + 1]]);
	return { ok: true, value: out };
}

export const randPt = (rnd: () => number, r = 7): Pt => [randInt(rnd, -r, r), randInt(rnd, -r, r)];

/** A random simple polygon: points sorted by angle around their centroid (star-shaped), retried until simple. */
export function randomStarPolygon(rnd: () => number, n: number, isSimple: (p: Pt[]) => boolean): Pt[] {
	for (let tries = 0; tries < 200; tries++) {
		const pts: Pt[] = [];
		for (let i = 0; i < n; i++) {
			const ang = (2 * Math.PI * (i + 0.15 + 0.7 * rnd())) / n;
			const rad = 3 + 5 * rnd();
			pts.push([Math.round(rad * Math.cos(ang)) + 0, Math.round(rad * Math.sin(ang)) + 0]);
		}
		if (isSimple(pts)) return pts;
	}
	return [
		[0, 0],
		[4, 0],
		[4, 4],
		[0, 4],
	];
}
