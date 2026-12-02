/** Shared input handling for interval demos: "a b, a b, ..." with 1..10 intervals, endpoints 0..30. */
import { parseNumbers, randInt, type ParseResult } from '../../../kit/stepper/demo';

export type Interval = [number, number];
export const MAX_INTERVALS = 10;
export const MAX_COORD = 30;

export const formatIntervals = (v: Interval[]) => v.map(([a, b]) => `${a} ${b}`).join(', ');

export function parseIntervals(raw: string, closed = false): ParseResult<Interval[]> {
	const nums = parseNumbers(raw);
	if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length === 0) return { ok: false, error: 'empty' };
	if (nums.length % 2) return { ok: false, error: 'odd' };
	if (nums.length / 2 > MAX_INTERVALS) return { ok: false, error: 'count' };
	if (nums.some((v) => v < 0 || v > MAX_COORD)) return { ok: false, error: 'range' };
	const out: Interval[] = [];
	for (let i = 0; i < nums.length; i += 2) {
		const [a, b] = [nums[i], nums[i + 1]];
		if (closed ? a > b : a >= b) return { ok: false, error: closed ? 'orderClosed' : 'order' };
		out.push([a, b]);
	}
	return { ok: true, value: out };
}

export function randomIntervals(rnd: () => number, n = randInt(rnd, 5, 8), maxLen = 7, maxStart = 16): Interval[] {
	return Array.from({ length: n }, () => {
		const a = randInt(rnd, 0, maxStart);
		return [a, Math.min(MAX_COORD, a + randInt(rnd, 1, maxLen))] as Interval;
	});
}

/** Item ids A, B, C, ... in input order. */
export const nameOf = (i: number) => String.fromCharCode(65 + i);
