/**
 * Model and visualizer steps of the Continued Fractions And The Stern-Brocot Tree page (dp-table engine).
 * best_bounds runs exactly as in templates/math/stern-brocot.cpp, for small inputs: one table row per
 * run (R = lo += k * hi, L = hi += k * lo), with the two limits on k (crossing the target, leaving the box)
 * and a star on the limit that decides. Numbers are plain JS numbers: the visualizer keeps N <= 1000 and
 * x, y <= 10^6, so every product stays far below 2^53.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/stern-brocot.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const WALK_CODE = extractBlock(template, 'pair<Frac, Frac> best_bounds(');
/** Worked example: 415/93 = [4; 2, 6, 7] with numerators and denominators at most 50. */
export const EXAMPLE = { n: 50, x: 415, y: 93 };
export const MAX_N = 1000;
export const MAX_XY = 1_000_000;

export interface Frac {
	p: number;
	q: number;
}
export const fr = (p: number, q: number): Frac => ({ p, q });
export const show = (f: Frac) => `${f.p}/${f.q}`;
export const cmp = (a: Frac, b: Frac) => Math.sign(a.p * b.q - b.p * a.q);
const step = (a: Frac, k: number, b: Frac): Frac => ({ p: a.p + k * b.p, q: a.q + k * b.q });
export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Euclid's quotients and the rows (p, q, a, p mod q) of the division chain. */
export function euclid(p: number, q: number) {
	const rows: { p: number; q: number; a: number; r: number }[] = [];
	while (q !== 0) {
		rows.push({ p, q, a: Math.floor(p / q), r: p % q });
		[p, q] = [q, p % q];
	}
	return rows;
}
export const continuedFraction = (p: number, q: number) => euclid(p, q).map((r) => r.a);

/** Convergents p_i / q_i from p_{-2}/q_{-2} = 0/1 and p_{-1}/q_{-1} = 1/0. */
export function convergents(a: number[]): Frac[] {
	const out: Frac[] = [];
	let [prev2, prev1] = [fr(0, 1), fr(1, 0)];
	for (const ai of a) {
		const cur = step(prev2, ai, prev1);
		out.push(cur);
		[prev2, prev1] = [prev1, cur];
	}
	return out;
}

/** Run-length path from the root 1/1 (the last quotient shortened by one, empty runs dropped). */
export function sbEncode(p: number, q: number): { c: 'L' | 'R'; n: number }[] {
	const a = continuedFraction(p, q);
	a[a.length - 1] -= 1;
	return a.flatMap((n, i) => (n > 0 ? [{ c: (i % 2 === 0 ? 'R' : 'L') as 'L' | 'R', n }] : []));
}

export interface Run {
	dir: 'R' | 'L';
	/** limit from the target (crossing) and from the box (numerator / denominator bounds) */
	cross: number;
	box: number;
	k: number;
	lo: Frac;
	hi: Frac;
}
export interface Walk {
	runs: Run[];
	lo: Frac;
	hi: Frac;
	/** 'lo' or 'hi' when the walk met the target exactly, 'stop' when both runs of a round were empty */
	end: 'lo' | 'hi' | 'stop';
}

/** best_bounds(x, y, n, n) of the template, recording every run. */
export function walk(n: number, x: number, y: number, maxP = n, maxQ = n): Walk {
	const target = fr(x, y);
	let lo = fr(0, 1);
	let hi = fr(1, 0);
	const fits = (f: Frac, d: Frac) => {
		let k = Number.MAX_SAFE_INTEGER;
		if (d.p > 0) k = Math.min(k, Math.floor((maxP - f.p) / d.p));
		if (d.q > 0) k = Math.min(k, Math.floor((maxQ - f.q) / d.q));
		return Math.max(k, 0);
	};
	const runs: Run[] = [];
	for (;;) {
		let cross = Math.floor((x * lo.q - lo.p * y) / (hi.p * y - x * hi.q));
		let box = fits(lo, hi);
		const k1 = Math.min(cross, box);
		lo = step(lo, k1, hi);
		runs.push({ dir: 'R', cross, box, k: k1, lo, hi });
		if (cmp(lo, target) === 0) return { runs, lo, hi: lo, end: 'lo' };
		cross = Math.floor((hi.p * y - x * hi.q) / (x * lo.q - lo.p * y));
		box = fits(hi, lo);
		const k2 = Math.min(cross, box);
		hi = step(hi, k2, lo);
		runs.push({ dir: 'L', cross, box, k: k2, lo, hi });
		if (cmp(hi, target) === 0) return { runs, lo: hi, hi, end: 'hi' };
		if (k1 === 0 && k2 === 0) return { runs, lo, hi, end: 'stop' };
	}
}

/** Brute force: every reduced p/q with 0 <= p <= maxP, 1 <= q <= maxQ (fallbacks 0/1 and 1/0). */
export function bruteBounds(x: number, y: number, maxP: number, maxQ: number): [Frac, Frac] {
	let lo = fr(0, 1);
	let hi = fr(1, 0);
	for (let q = 1; q <= maxQ; q++)
		for (let p = 0; p <= maxP; p++) {
			if (gcd(p, q) !== 1) continue;
			const f = fr(p, q);
			if (cmp(f, fr(x, y)) <= 0 && cmp(f, lo) > 0) lo = f;
			if (cmp(f, fr(x, y)) >= 0 && cmp(f, hi) < 0) hi = f;
		}
	return [lo, hi];
}

export const messages: Messages = {
	en: {
		start: 'Start from the bounds lo = 0/1 and hi = 1/0 (zero and infinity). Target {t}; numerators and denominators at most {n}.',
		runR: 'Run right: lo + k·hi ≤ {t} allows k ≤ {cross}, the box allows k ≤ {box}. Take k = {k}: lo = {lo}.',
		runL: 'Run left: hi + k·lo ≥ {t} allows k ≤ {cross}, the box allows k ≤ {box}. Take k = {k}: hi = {hi}.',
		hitLo: 'lo = {lo} equals the target: it is in the box, so both answers are {lo}.',
		hitHi: 'hi = {hi} equals the target: it is in the box, so both answers are {hi}.',
		stop: 'Both runs of this round were empty: the mediant {m} leaves the box, so no fraction of the box lies strictly between lo and hi. Answer: {lo} and {hi}.',
	},
	vi: {
		start: 'Bắt đầu từ hai biên lo = 0/1 và hi = 1/0 (không và vô cùng). Đích {t}; tử và mẫu không quá {n}.',
		runR: 'Chạy sang phải: lo + k·hi ≤ {t} cho k ≤ {cross}, hộp cho k ≤ {box}. Lấy k = {k}: lo = {lo}.',
		runL: 'Chạy sang trái: hi + k·lo ≥ {t} cho k ≤ {cross}, hộp cho k ≤ {box}. Lấy k = {k}: hi = {hi}.',
		hitLo: 'lo = {lo} bằng đích: nó nằm trong hộp, nên cả hai đáp án là {lo}.',
		hitHi: 'hi = {hi} bằng đích: nó nằm trong hộp, nên cả hai đáp án là {hi}.',
		stop: 'Cả hai lượt chạy của vòng này đều rỗng: phân số trung gian {m} ra khỏi hộp, nên không phân số nào của hộp nằm hẳn giữa lo và hi. Đáp án: {lo} và {hi}.',
	},
};

/** Column headers of the walk table (language-neutral). */
export const WALK_COLS = ['run', 'k ≤ (x/y)', 'k ≤ (N)', 'lo', 'hi'];

export function* walkSteps(n: number, x: number, y: number, code = WALK_CODE): Generator<Step<DpTableState>> {
	const L = lineTable(code, {
		start: 'Frac target = {x, y}, lo = {0, 1}, hi = {1, 0};',
		runR: 'lo = step(lo, k1, hi);',
		runL: 'hi = step(hi, k2, lo);',
		hitLo: 'if (cmp(lo, target) == 0) return {lo, lo};',
		hitHi: 'if (cmp(hi, target) == 0) return {hi, hi};',
		stop: 'if (k1 == 0 && k2 == 0) return {lo, hi};',
	});
	const w = walk(n, x, y);
	const t = `${x}/${y}`;
	// the star marks the limit that decides k (the smaller one; on a tie, the crossing limit)
	const row = (r: Run): (string | number)[] => [
		`${r.dir} ×${r.k}`,
		r.cross <= r.box ? `${r.cross}*` : String(r.cross),
		r.cross <= r.box ? String(r.box) : `${r.box}*`,
		show(r.lo),
		show(r.hi),
	];
	const cells: (string | number | null)[][] = [['', '', '', '0/1', '1/0']];
	const headers: string[] = ['start'];
	const state = (extra: Partial<DpTableState> = {}): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: [...headers],
		colHeaders: WALK_COLS,
		corner: `N = ${n}`,
		...extra,
	});
	yield { state: state({ focusRow: 0 }), line: L.start, msg: 'start', vars: { t, n } };
	for (const [i, r] of w.runs.entries()) {
		cells.push(row(r));
		headers.push(String(i + 1));
		const at = cells.length - 1;
		yield {
			state: state({ focusRow: at, active: [at, r.dir === 'R' ? 3 : 4] }),
			line: r.dir === 'R' ? L.runR : L.runL,
			msg: r.dir === 'R' ? 'runR' : 'runL',
			vars: { k: r.k, cross: r.cross, box: r.box, lo: show(r.lo), hi: show(r.hi) },
			args: { t },
		};
	}
	const last = cells.length - 1;
	const m = show({ p: w.lo.p + w.hi.p, q: w.lo.q + w.hi.q });
	if (w.end === 'stop') {
		yield {
			state: state({ path: [[last, 3], [last, 4]] }),
			line: L.stop,
			msg: 'stop',
			vars: { lo: show(w.lo), hi: show(w.hi), m },
		};
	} else {
		const col = w.end === 'lo' ? 3 : 4;
		yield { state: state({ path: [[last, col]] }), line: w.end === 'lo' ? L.hitLo : L.hitHi, msg: w.end === 'lo' ? 'hitLo' : 'hitHi', vars: { lo: show(w.lo), hi: show(w.hi) } };
	}
}
