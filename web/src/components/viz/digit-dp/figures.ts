/**
 * Figures of the Digit DP page, generated from the model (EN and VI import the same functions).
 * Every number the page prints is asserted in figures.test.ts.
 */
import template from '../../../../../templates/dp/digit-dp-skeleton.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { digitDp, extractCode, type DigitDpState, type Rule } from './digit-dp';

export const WORKED_BOUND = '325';

/** The steps of the visualizer on the worked example (the template's own code panel). */
export function exampleSteps(bound = WORKED_BOUND, rule: Rule = 'adj'): Step<DigitDpState>[] {
	return collect(digitDp(bound, rule, extractCode(template, rule)));
}

/** Index of the first step whose message is `msg` (and that passes `when`). */
function find(steps: Step<DigitDpState>[], msg: string, when: (s: Step<DigitDpState>) => boolean = () => true): number {
	const k = steps.findIndex((s) => s.msg === msg && when(s));
	if (k < 0) throw new Error(`no step ${msg}`);
	return k;
}

/** The step indices shown as figures in Worked Example, Step By Step. */
export function stepIndex(steps: Step<DigitDpState>[]) {
	return {
		root: find(steps, 'enterTight'),
		firstLeaf: find(steps, 'leaf'),
		reuse: find(steps, 'hitsPrune'),
		tightLeaf: find(steps, 'leafSkip', (s) => s.state.tight === 1),
		last: steps.length - 1,
	};
}

/* ---------- counting by brute force (for the overview and the tests) ---------- */

export const validAdj = (x: number) => {
	const s = String(x);
	for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) return false;
	return true;
};
export function bruteCount(lo: number, hi: number, ok: (x: number) => boolean = () => true): number {
	let c = 0;
	for (let x = lo; x <= hi; x++) if (ok(x)) c++;
	return c;
}

/* ---------- overview: the tight path and the free branches hanging off it ---------- */

export interface OvNode {
	id: string;
	parent: string | null;
	label: string;
	sub?: string;
	mark?: Mark;
	edgeMark?: Mark;
	width?: number;
}

/**
 * The tight path of the bound x (every number counts, rule "all"): at position i the bound digit d_i keeps
 * the prefix tight; digits 0..d_i - 1 leave the bound behind, and each such branch is a free state with
 * 10^(len-1-i) completions. The branch counts plus the final tight leaf add up to x + 1.
 */
export function overview(x = '347', lang: Lang = 'en') {
	const d = x.split('').map(Number);
	const n = d.length;
	const nodes: OvNode[] = [{ id: 't0', parent: null, label: lang === 'en' ? 'start' : 'bắt đầu', sub: 'tight', mark: 'active', width: 70 }];
	const branches: { pos: number; digits: string; each: number; total: number }[] = [];
	for (let i = 0; i < n; i++) {
		const each = 10 ** (n - 1 - i);
		if (d[i] > 0) {
			const digits = d[i] === 1 ? '0' : `0–${d[i] - 1}`;
			const total = d[i] * each;
			branches.push({ pos: i, digits, each, total });
			nodes.push({ id: `f${i}`, parent: `t${i}`, label: `${x.slice(0, i)}[${digits}]`, sub: `${d[i]}×${each}=${total}`, mark: 'done', edgeMark: 'done', width: 92 });
		}
		nodes.push({ id: `t${i + 1}`, parent: `t${i}`, label: x.slice(0, i + 1), sub: i + 1 === n ? '1' : 'tight', mark: i + 1 === n ? 'done' : 'active', edgeMark: 'active', width: 70 });
	}
	const total = branches.reduce((s, b) => s + b.total, 0) + 1;
	return { nodes, branches, total };
}

/* ---------- counterexample: dropping `started` ---------- */

/** Count [0, x] with the rule applied to the zero-padded string (no `started`): wrong for short numbers. */
export function countPadded(x: number): number {
	const len = String(x).length;
	let c = 0;
	for (let v = 0; v <= x; v++) {
		const s = String(v).padStart(len, '0');
		let ok = true;
		for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) ok = false;
		if (ok) c++;
	}
	return c;
}

/** ArrayStrip props for the padded form of `v` inside a bound of `len` digits; the fake equal pair is red. */
export function paddedStrip(v: number, len: number) {
	const s = String(v).padStart(len, '0');
	const marks: Record<number, Mark> = {};
	for (let i = 0; i < s.length; i++) if (i < len - String(v).length) marks[i] = 'muted';
	for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) (marks[i] = 'bad'), (marks[i - 1] = 'bad');
	return { values: s.split('').map(Number), marks };
}

/* ---------- How Far It Scales ---------- */

/** Memo of the template: memo[20][2][11] long long + seen[20][2][11] bool. */
export const memoBytes = 20 * 2 * 11 * 8 + 20 * 2 * 11;
/** States with tight = 0 that can occur at one position: not started (1) + started with prev 0..9 (10). */
export const freeStatesPerPos = 11;
/** Upper bound on loop iterations for a 19-digit bound: (free states + 1 tight) per position, 10 digits each. */
export const workPerBound = 19 * (freeStatesPerPos + 1) * 10;

/** Brute force over [0, 10^18], 19 digit checks per number, at 10^8 checks per second, in years. */
export const bruteYears = Math.round((19 * 1e18) / 1e8 / (365.25 * 86400));
/** AtCoder DP S (K < 10^10000, D < 100): states and memo bytes of a (pos, sum mod D) table. */
export const digitSum = { states: 10000 * 100, work: 10000 * 100 * 10, bytes: 10000 * 100 * 8 };
/** Number of divisors of 2520 = lcm(1..9) (CF 55D). */
export const divisors2520 = Array.from({ length: 2520 }, (_, i) => i + 1).filter((d) => 2520 % d === 0).length;
/** CF 55D state (pos, value mod 2520, lcm index): count and bytes of a long long memo for 19 positions. */
export const beautiful = { states: 19 * 2520 * divisors2520, bytes: 19 * 2520 * divisors2520 * 8 };
/** CF 1073E state (pos, mask of used digits, started) storing (count, sum): bytes for 19 positions. */
export const segmentSumBytes = 19 * 1024 * 2 * 16;

/* ---------- Going Deeper examples ---------- */

/** The k-th (1-based) integer >= 0 with no two equal adjacent digits, by brute force. */
export function kthValid(k: number): number {
	for (let x = 0, c = 0; ; x++) if (validAdj(x) && ++c === k) return x;
}
/** Free completions of `rem` digits after a real digit (no equal neighbours): 9^rem. */
export const freeAfterDigit = (rem: number) => 9 ** rem;

const choose = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
/** Binary digit DP: numbers in [0, X] with exactly k one bits, walking the tight path (terms listed). */
export function popcountWalk(X: number, k: number) {
	const bits = X.toString(2);
	const terms: number[] = [];
	let used = 0;
	for (let i = 0; i < bits.length; i++) {
		if (bits[i] === '1') {
			terms.push(choose(bits.length - 1 - i, k - used)); // put 0 here, the rest is free
			used++;
		}
	}
	const self = used === k ? 1 : 0;
	return { bits, terms, total: terms.reduce((s, t) => s + t, 0) + self };
}
export const distinctDigits = (x: number) => new Set(String(x)).size;
