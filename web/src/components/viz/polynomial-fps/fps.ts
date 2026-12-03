/**
 * Model of the Polynomial / FPS page: modular series arithmetic modulo 998244353 (the template's prime),
 * the Newton inverse of templates/math/fps-inv-newton.cpp traced step by step for the dp-table engine,
 * and small references (schoolbook inverse, Bostan-Mori rounds) that the figures and tests use.
 * Values are shown as signed residues in (-MOD/2, MOD/2], so 998244352 reads as -1.
 */
import template from '../../../../../templates/math/fps-inv-newton.cpp?raw';
import type { Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

export const MOD = 998244353;
const BMOD = BigInt(MOD);

export const norm = (x: number): number => ((x % MOD) + MOD) % MOD;
export const mul = (a: number, b: number): number => Number((BigInt(norm(a)) * BigInt(norm(b))) % BMOD);
export function pow(a: number, e: number): number {
	let r = 1;
	let b = norm(a);
	for (let k = e; k > 0; k = Math.floor(k / 2)) {
		if (k % 2 === 1) r = mul(r, b);
		b = mul(b, b);
	}
	return r;
}
export const inv = (a: number): number => pow(a, MOD - 2);
/** Signed residue in (-MOD/2, MOD/2]. */
export const signed = (x: number): number => {
	const v = norm(x);
	return v > MOD / 2 ? v - MOD : v;
};

/** Schoolbook product truncated to n coefficients (residues). */
export function mulTrunc(a: number[], b: number[], n: number): number[] {
	const c = Array<number>(n).fill(0);
	for (let i = 0; i < a.length && i < n; i++)
		for (let j = 0; j < b.length && i + j < n; j++) c[i + j] = norm(c[i + j] + mul(a[i], b[j]));
	return c;
}

/** Coefficient recurrence b_i = -b_0 (a_1 b_(i-1) + ... + a_i b_0): the O(n^2) reference. */
export function naiveInverse(a: number[], n: number): number[] {
	const b = Array<number>(n).fill(0);
	const b0 = inv(a[0]);
	b[0] = b0;
	for (let i = 1; i < n; i++) {
		let s = 0;
		for (let j = 1; j <= i && j < a.length; j++) s = norm(s + mul(a[j], b[i - j]));
		b[i] = mul(norm(-s), b0);
	}
	return b;
}

/** The code panel: fps_inv as it is in the template. */
export const CODE = extractBlock(template, 'static vector<int> fps_inv');

/** Worked example: A = 1 - x - x^2 with n = 8; its inverse is the Fibonacci series. */
export const EXAMPLE = { a: [1, -1, -1], n: 8 };

/** One doubling step m -> 2m of fps_inv (all arrays are residues, length 2m). */
export interface Doubling {
	m: number;
	f: number[]; // A mod x^(2m)
	ab: number[]; // A B mod x^(2m)
	e: number[]; // 2 - A B
	bOld: number[]; // B, correct modulo x^m
	bNew: number[]; // B (2 - A B) mod x^(2m)
}

/** The template's loop, recording every intermediate array. `bugAt` = m simulates the bug "A mod x^m" in the step m -> 2m. */
export function newtonTrace(a: number[], n: number, bugAt = 0): { b0: number; steps: Doubling[]; result: number[] } {
	const A = a.map(norm);
	let b = [inv(A[0])];
	const b0 = b[0];
	const steps: Doubling[] = [];
	for (let m = 1; m < n; m *= 2) {
		const take = Math.min(A.length, m === bugAt ? m : 2 * m);
		const f = [...A.slice(0, take), ...Array<number>(2 * m - take).fill(0)];
		const ab = mulTrunc(f, b, 2 * m);
		const e = ab.map((x) => norm(-x));
		e[0] = norm(e[0] + 2);
		const bNew = mulTrunc(b, e, 2 * m);
		steps.push({ m, f, ab, e, bOld: [...b], bNew });
		b = bNew;
	}
	return { b0, steps, result: [...b, ...Array<number>(Math.max(0, n - b.length)).fill(0)].slice(0, n) };
}

/** Smallest power of two >= n: the width the template's loop reaches. */
export const width = (n: number): number => {
	let w = 1;
	while (w < n) w *= 2;
	return w;
};

export const messages: Messages = {
	en: {
		init: 'Start: b₀ = 1 / a₀ = {b0}. B is correct modulo x¹ (green).',
		take: 'Step m = {m} → {m2}: take A modulo x{m2s}, the first {m2} coefficients of A (highlighted).',
		ab: 'A·B modulo x{m2s}: the first {m} coefficients are 1, 0, … because B is correct modulo x{ms}; the red part is the error E, which starts at x{ms}.',
		two: '2 − A·B = 1 − E: negate every coefficient and add 2 to the constant term.',
		newb: 'B ← B·(2 − A·B) modulo x{m2s}: the first {m} coefficients do not change and {m} new ones are correct (green). The error is now −E², which starts at x{m2s}.',
		done: 'm = {m} ≥ n = {n}: cut B to n coefficients. B is the inverse of A modulo x{ns}.',
	},
	vi: {
		init: 'Bắt đầu: b₀ = 1 / a₀ = {b0}. B đúng modulo x¹ (màu xanh lá).',
		take: 'Bước m = {m} → {m2}: lấy A modulo x{m2s}, tức {m2} hệ số đầu của A (được tô).',
		ab: 'A·B modulo x{m2s}: {m} hệ số đầu là 1, 0, … vì B đúng modulo x{ms}; phần màu đỏ là sai số E, bắt đầu từ x{ms}.',
		two: '2 − A·B = 1 − E: đổi dấu mọi hệ số rồi cộng 2 vào hệ số tự do.',
		newb: 'B ← B·(2 − A·B) modulo x{m2s}: {m} hệ số đầu không đổi và thêm {m} hệ số mới đúng (xanh lá). Sai số giờ là −E², bắt đầu từ x{m2s}.',
		done: 'm = {m} ≥ n = {n}: cắt B còn n hệ số. B là nghịch đảo của A modulo x{ns}.',
	},
};

const ROWS = {
	en: ['A', 'B', 'A·B', '2 − A·B', 'B new'],
	vi: ['A', 'B', 'A·B', '2 − A·B', 'B mới'],
};

type Cells = (number | string | null)[][];
const show = (v: number[], w: number): (number | null)[] => Array.from({ length: w }, (_, i) => (i < v.length ? signed(v[i]) : null));
const rowMarks = (r: number, from: number, to: number, m: Mark): Record<string, Mark> => {
	const out: Record<string, Mark> = {};
	for (let c = from; c < to; c++) out[`${r},${c}`] = m;
	return out;
};

/** Steps of fps_inv for the dp-table engine (5 rows: A, B, A·B, 2 − A·B, B new; columns x^0..x^(w-1)). */
export function* inverseSteps(a: number[], n: number, lang: 'en' | 'vi' = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const w = width(n);
	const { b0, steps, result } = newtonTrace(a, n);
	const A = a.map(norm);
	const base = { rowHeaders: ROWS[lang], colHeaders: Array.from({ length: w }, (_, i) => (i === 0 ? '1' : i === 1 ? 'x' : `x${superscript(i)}`)), corner: '' };
	const aRow = show(A.slice(0, w).concat(Array(Math.max(0, w - A.length)).fill(0)), w);
	const cut = rowMarks(1, n, w, 'muted');
	let cells: Cells = [aRow, show([b0], w), Array(w).fill(null), Array(w).fill(null), Array(w).fill(null)];
	yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { '1,0': 'done' } }, line: line('vector<int> b = {mod_pow'), msg: 'init', vars: { m: 1 }, args: { b0: signed(b0) } };
	for (const d of steps) {
		const m = d.m;
		const m2 = 2 * m;
		const vars = { m, '2m': m2 };
		const args = { m, m2, ms: superscript(m), m2s: superscript(m2) };
		const known = rowMarks(1, 0, m, 'done');
		cells = [aRow, show(d.bOld, w), Array(w).fill(null), Array(w).fill(null), Array(w).fill(null)];
		yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { ...rowMarks(0, 0, m2, 'range'), ...known } }, line: line('vector<int> f('), msg: 'take', vars, args };
		cells[2] = show(d.ab, w);
		yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { ...rowMarks(0, 0, m2, 'range'), ...known, ...rowMarks(2, 0, m, 'visited'), ...rowMarks(2, m, m2, 'bad') } }, line: line('convolution(f, b)'), msg: 'ab', vars, args };
		cells[3] = show(d.e, w);
		yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { ...known, ...rowMarks(3, 0, m2, 'active') } }, line: line('e[0] = (e[0] + 2)'), msg: 'two', vars, args };
		cells[4] = show(d.bNew, w);
		yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { ...known, ...rowMarks(4, 0, m, 'visited'), ...rowMarks(4, m, m2, 'done') } }, line: line('b = convolution(b, e)'), msg: 'newb', vars, args };
	}
	const last = steps.length ? steps[steps.length - 1].m * 2 : 1;
	cells = [aRow, show(result, w), Array(w).fill(null), Array(w).fill(null), Array(w).fill(null)];
	yield { state: { ...base, cells: cells.map((r) => [...r]), marks: { ...rowMarks(1, 0, n, 'done'), ...cut } }, line: line('b.resize(n)'), msg: 'done', vars: { m: last, n }, args: { m: last, n, ns: superscript(n) } };
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const superscript = (k: number): string =>
	String(k)
		.split('')
		.map((d) => SUP[Number(d)])
		.join('');

/** Bostan-Mori rounds for [x^k] P / Q: the (k, P, Q) before each round, then the final P[0] / Q[0]. */
export function bostanMoriRounds(p: number[], q: number[], k: number): { rounds: { k: number; p: number[]; q: number[] }[]; answer: number } {
	let P = p.map(norm);
	let Q = q.map(norm);
	const rounds = [{ k, p: [...P], q: [...Q] }];
	let kk = k;
	while (kk > 0) {
		const Qm = Q.map((x, i) => (i % 2 ? norm(-x) : x));
		const U = mulTrunc(P, Qm, P.length + Q.length - 1);
		const V = mulTrunc(Q, Qm, 2 * Q.length - 1);
		P = U.filter((_, i) => i % 2 === kk % 2);
		Q = V.filter((_, i) => i % 2 === 0);
		kk = Math.floor(kk / 2);
		rounds.push({ k: kk, p: [...P], q: [...Q] });
	}
	return { rounds, answer: P.length ? mul(P[0], inv(Q[0])) : 0 };
}
