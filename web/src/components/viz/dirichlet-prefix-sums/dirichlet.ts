/**
 * Model and visualizer steps of the Dirichlet Prefix Sums page (dp-table engine): the quotient-block
 * loop of divisor_sum_prefix exactly as in templates/math/dirichlet-convolution-sigma-sum.cpp.
 * One table row per block [l, r] of equal floor(n / d); the columns are l, r, q, the block sum of d,
 * the block contribution q * sum and the running answer. Small n only, so every number is exact
 * (the template reduces modulo mod; for the n used here the values are the same).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/dirichlet-convolution-sigma-sum.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const SIGMA_CODE = extractBlock(template, 'long long divisor_sum_prefix(');
/** Worked example: n = 20 (8 blocks, answer 339). */
export const EXAMPLE_N = 20;
export const N_MIN = 1;
export const N_MAX = 10000;
/** Stop drawing after this many blocks (a huge n would make an unreadable table). */
export const ROW_CAP = 24;

export interface Block {
	l: number;
	r: number;
	q: number;
	/** l + (l + 1) + ... + r */
	sum: number;
	/** q * sum: what the block adds */
	add: number;
	/** the answer after this block */
	total: number;
}

/** The maximal blocks of equal floor(n / d), in increasing d, with their contributions. */
export function blocks(n: number): Block[] {
	const out: Block[] = [];
	let total = 0;
	for (let l = 1; l <= n; ) {
		const q = Math.floor(n / l);
		const r = Math.floor(n / q);
		const sum = ((l + r) * (r - l + 1)) / 2;
		const add = q * sum;
		total += add;
		out.push({ l, r, q, sum, add, total });
		l = r + 1;
	}
	return out;
}

/** sum_{k <= n} sigma(k), computed the slow way (a divisor sieve) for tests and figures. */
export function sigmaPrefixBrute(n: number): number {
	let total = 0;
	for (let d = 1; d <= n; d++) total += d * Math.floor(n / d);
	return total;
}

/** floor(n / d) for d = 1..n. */
export const floors = (n: number): number[] => Array.from({ length: n }, (_, i) => Math.floor(n / (i + 1)));

/** The distinct values of floor(n / d), ascending. */
export function quotientValues(n: number): number[] {
	const set = new Set<number>();
	for (const b of blocks(n)) set.add(b.q);
	return [...set].sort((a, b) => a - b);
}

export const COLS = ['l', 'r', 'q', 'Σd', 'q·Σd', 'answer'];

export const messages: Messages = {
	en: {
		start: 'n = {n}: the answer is sum over d of d · floor(n / d). The loop walks the blocks of equal floor(n / d) from d = 1.',
		block: 'Block {i}: q = floor({n} / {l}) = {q}, and the last d with the same quotient is r = floor({n} / {q}) = {r}.',
		sum: 'The block holds the divisors {l}..{r}: their sum is {sum} (an arithmetic progression, one formula).',
		add: 'The block adds q · Σd = {q} · {sum} = {add}; the answer is now {total}. Jump to d = {next}.',
		done: 'd passed n: the answer is sum over k ≤ {n} of sigma(k) = {total}, after {rows} blocks instead of {n} single steps.',
		cap: 'Stopped after {rows} blocks to keep the table readable; the loop would go on to d = {n}.',
	},
	vi: {
		start: 'n = {n}: đáp số là tổng theo d của d · floor(n / d). Vòng lặp duyệt các khối có cùng floor(n / d), bắt đầu từ d = 1.',
		block: 'Khối {i}: q = floor({n} / {l}) = {q}, và giá trị d cuối cùng còn giữ thương đó là r = floor({n} / {q}) = {r}.',
		sum: 'Khối này chứa các ước {l}..{r}: tổng của chúng là {sum} (một cấp số cộng, chỉ cần một công thức).',
		add: 'Khối đóng góp q · Σd = {q} · {sum} = {add}; đáp số hiện là {total}. Nhảy tới d = {next}.',
		done: 'd đã vượt n: đáp số là tổng theo k ≤ {n} của sigma(k) = {total}, chỉ sau {rows} khối thay vì {n} bước lẻ.',
		cap: 'Dừng sau {rows} khối để bảng còn dễ đọc; vòng lặp vẫn chạy tiếp tới d = {n}.',
	},
};

export function* sigmaSteps(n: number, code = SIGMA_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('long long answer = 0;'),
		q: line('long long q = n / l;'),
		r: line('long long r = n / q;'),
		sum: line('long long block ='),
		add: line('answer = static_cast<long long>('),
		next: line('l = r + 1;'),
		ret: line('return answer;'),
	};
	const all = blocks(n);
	const shown = all.slice(0, ROW_CAP);
	const cells: (string | number | null)[][] = [];
	const rowHeaders: string[] = [];
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: cells.map((row) => [...row]),
		rowHeaders: [...rowHeaders],
		colHeaders: [...COLS],
		corner: `n = ${n}`,
		...extra,
	});

	yield { state: st({}), line: L.start, msg: 'start', vars: { n, answer: 0 } };
	for (let i = 0; i < shown.length; i++) {
		const b = shown[i];
		cells.push([b.l, b.r, b.q, null, null, null]);
		rowHeaders.push(`#${i + 1}`);
		const ri = cells.length - 1;
		yield {
			state: st({ active: [ri, 2], marks: { [`${ri},0`]: 'range', [`${ri},1`]: 'range' } }),
			line: L.r,
			msg: 'block',
			vars: { l: b.l, r: b.r, q: b.q },
			args: { i: i + 1, n },
		};
		cells[ri][3] = b.sum;
		yield {
			state: st({ active: [ri, 3], marks: { [`${ri},0`]: 'range', [`${ri},1`]: 'range' } }),
			line: L.sum,
			msg: 'sum',
			vars: { l: b.l, r: b.r, sum: b.sum },
		};
		cells[ri][4] = b.add;
		cells[ri][5] = b.total;
		yield {
			state: st({ active: [ri, 5], reads: [{ at: [ri, 2], label: 'q' }, { at: [ri, 3], label: 'Σd' }] }),
			line: L.add,
			msg: 'add',
			vars: { q: b.q, sum: b.sum, add: b.add, total: b.total },
			args: { next: b.r + 1 },
		};
	}
	const last = shown.length - 1;
	if (shown.length < all.length) {
		yield { state: st({}), line: L.next, msg: 'cap', vars: { rows: shown.length }, args: { n } };
		return;
	}
	yield {
		state: st({ path: last >= 0 ? [[last, 5]] : [] }),
		line: L.ret,
		msg: 'done',
		vars: { n, total: all.length ? all[all.length - 1].total : 0 },
		args: { rows: all.length },
	};
}

/** Visualizer input: one integer n in [N_MIN, N_MAX]. */
export function parseInput(s: string): number | null {
	const t = s.trim();
	if (!/^\d+$/.test(t)) return null;
	const n = Number(t);
	if (!Number.isInteger(n) || n < N_MIN || n > N_MAX) return null;
	return n;
}

/* ---------------------------------------------------------------------------------------------- */
/* GCD convolution: the zeta transform over multiples, the pointwise product and the Mobius step.  */
/* The numbers are the Library Checker sample (N = 6, a = 1..6, b = 6..1).                          */

export const GCD_A = [1, 2, 3, 4, 5, 6];
export const GCD_B = [6, 5, 4, 3, 2, 1];

/** A[d] = sum over the multiples of d of a[m] (1-based input, 1-based output). */
export function multipleZeta(a: number[]): number[] {
	const n = a.length;
	return Array.from({ length: n }, (_, i) => {
		let s = 0;
		for (let m = i + 1; m <= n; m += i + 1) s += a[m - 1];
		return s;
	});
}

/** The inverse transform, by the same divisor structure (exact small numbers, no modulus). */
export function multipleMobius(f: number[]): number[] {
	const n = f.length;
	const out = [...f];
	for (let d = n; d >= 1; d--) for (let m = 2 * d; m <= n; m += d) out[d - 1] -= out[m - 1];
	return out;
}

/** c[k] = sum over pairs with gcd(i, j) = k of a[i] b[j], by the three-step route. */
export function gcdConvolution(a: number[], b: number[]) {
	const A = multipleZeta(a);
	const B = multipleZeta(b);
	const C = A.map((v, i) => v * B[i]);
	return { A, B, C, c: multipleMobius(C) };
}

/** The same by the definition, for tests. */
export function gcdConvolutionBrute(a: number[], b: number[]): number[] {
	const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
	const out = Array(a.length).fill(0);
	for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) out[gcd(i, j) - 1] += a[i - 1] * b[j - 1];
	return out;
}
