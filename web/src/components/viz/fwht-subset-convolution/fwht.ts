/**
 * Model and visualizer steps of the FWHT / XOR Convolution / Subset Convolution page (dp-table engine).
 * xorConvolutionSteps runs xor_convolution of templates/dp/fwht-xor-convolution.cpp line by line, in exact
 * integers (the template's values are the same numbers modulo 998244353; a negative x is stored as x + MOD).
 * Rows of the table: a, â (transformed in place), b, b̂, the pointwise product, the inverse butterflies, c.
 * Columns: the masks, written in binary.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/dp/fwht-xor-convolution.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

/** The code panel: fwht_xor and xor_convolution (everything between the transform comment and main). */
export const FWHT_CODE = extractBlock(template, '// Walsh-Hadamard transform', '// OR transform');

/** The worked example of the page (also the template's demo). */
export const FWHT_EXAMPLE = { a: [1, 2, 3, 4], b: [4, 3, 2, 1] };

export const bin = (x: number, w: number) => x.toString(2).padStart(w, '0');
export const log2 = (n: number) => Math.round(Math.log2(n));

/* ------------------------------------------------------------------ models */

/** The Walsh-Hadamard transform with the template's loops (no division). Returns the array after every bit. */
export function fwhtLayers(a: number[]): number[][] {
	const f = a.slice();
	const out = [f.slice()];
	for (let len = 1; len < f.length; len <<= 1) {
		for (let start = 0; start < f.length; start += 2 * len)
			for (let j = start; j < start + len; j++) {
				const x = f[j];
				const y = f[j + len];
				f[j] = x + y;
				f[j + len] = x - y;
			}
		out.push(f.slice());
	}
	return out;
}
export const fwht = (a: number[]) => fwhtLayers(a).at(-1)!;

/** The definition: â[u] = Σ_s (-1)^popcount(u & s) a[s]. */
export const popcount = (x: number) => {
	let c = 0;
	for (; x; x &= x - 1) c++;
	return c;
};
export const sign = (u: number, s: number) => (popcount(u & s) % 2 ? -1 : 1);
export const hadamardRow = (u: number, n: number) => Array.from({ length: n }, (_, s) => sign(u, s));
export const fwhtByDefinition = (a: number[]) => a.map((_, u) => a.reduce((acc, v, s) => acc + sign(u, s) * v, 0));

export function xorBrute(a: number[], b: number[]): number[] {
	const c = Array(a.length).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i ^ j] += a[i] * b[j];
	return c;
}
export function orBrute(a: number[], b: number[]): number[] {
	const c = Array(a.length).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i | j] += a[i] * b[j];
	return c;
}
export function andBrute(a: number[], b: number[]): number[] {
	const c = Array(a.length).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) c[i & j] += a[i] * b[j];
	return c;
}
export function subsetBrute(a: number[], b: number[]): number[] {
	const c = Array(a.length).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) if ((i & j) === 0) c[i | j] += a[i] * b[j];
	return c;
}

/** xor_convolution in exact integers: transforms, product, inverse butterflies (= n·c) and c. */
export function xorConvolution(a: number[], b: number[]) {
	const A = fwht(a);
	const B = fwht(b);
	const P = A.map((x, i) => x * B[i] + 0);
	const NC = fwht(P);
	const c = NC.map((x) => x / a.length + 0);
	return { A, B, P, NC, c };
}

/* ------------------------------------------------------------------ zeta / ranked zeta (subset convolution) */

export function zeta(a: number[]): number[] {
	const f = a.slice();
	for (let len = 1; len < f.length; len <<= 1)
		for (let start = 0; start < f.length; start += 2 * len) for (let j = start; j < start + len; j++) f[j + len] += f[j];
	return f;
}
export function mobius(a: number[]): number[] {
	const f = a.slice();
	for (let len = 1; len < f.length; len <<= 1)
		for (let start = 0; start < f.length; start += 2 * len) for (let j = start; j < start + len; j++) f[j + len] -= f[j];
	return f;
}

/**
 * subset_convolution of templates/dp/subset-convolution.cpp in exact integers, with every table kept.
 * `h[r]` is the full rank product Σ_i â_i b̂_{r-i}; `hTemplate[r]` is what the template stores
 * (0 where r < popcount(m): those cells are never read back).
 */
export function subsetConvolution(a: number[], b: number[]) {
	const n = a.length;
	const k = log2(n);
	const layer = (v: number[], r: number) => v.map((x, m) => (popcount(m) === r ? x : 0));
	const fa = Array.from({ length: k + 1 }, (_, r) => zeta(layer(a, r)));
	const fb = Array.from({ length: k + 1 }, (_, r) => zeta(layer(b, r)));
	const h = Array.from({ length: k + 1 }, (_, r) =>
		Array.from({ length: n }, (_, m) => {
			let s = 0;
			for (let i = 0; i <= r; i++) s += fa[i][m] * fb[r - i][m];
			return s;
		}),
	);
	const hTemplate = h.map((row, r) => row.map((x, m) => (r >= popcount(m) ? x : 0)));
	const back = hTemplate.map(mobius);
	const c = Array.from({ length: n }, (_, m) => back[popcount(m)][m]);
	return { k, fa, fb, h, hTemplate, back, c };
}

/* ------------------------------------------------------------------ visualizer steps */

export const ROW = { a: 0, A: 1, b: 2, B: 3, P: 4, inv: 5, c: 6 } as const;

export const messages: Messages = {
	en: {
		init: 'a and b are functions on the {n} masks of a {bits}-bit cube. Goal: c[k] = Σ a[i]·b[j] over all pairs with i xor j = k ({n2} pairs by brute force).',
		startA: 'fwht_xor(a, false): copy a into row â and transform it in place, one bit at a time (len = 1, 2, 4, …).',
		startB: 'fwht_xor(b, false): the same butterflies on b.',
		startInv: 'fwht_xor(a, true): the inverse is the same butterflies again, run on the product …',
		bfly: 'bit {bit} (len = {len}): masks {jb} and {kb} differ only in bit {bit}. x = {x}, y = {y}: the lower cell gets x + y = {s}, the upper one x − y = {d}.',
		layer: 'bit {bit} done: every value now mixes the {block} masks that differ only in bits 0..{bit}, with sign −1 when the shared bits hold an odd number of 1s.',
		product: 'Pointwise product, one multiplication per mask: â·b̂ = {p}. In this basis xor convolution is a plain product.',
		scale: '… followed by the division by n = {n} (the template multiplies by 1/{n} modulo the prime): c = {c}.',
		done: 'c = {c}: the same as the brute force over all {n2} pairs ({ops} butterflies in three transforms instead of {n2} products).',
	},
	vi: {
		init: 'a và b là hai hàm trên {n} mặt nạ của khối lập phương {bits} bit. Mục tiêu: c[k] = Σ a[i]·b[j] trên mọi cặp có i xor j = k (vét cạn: {n2} cặp).',
		startA: 'fwht_xor(a, false): chép a vào hàng â rồi biến đổi tại chỗ, lần lượt từng bit (len = 1, 2, 4, …).',
		startB: 'fwht_xor(b, false): cùng các phép bướm đó trên b.',
		startInv: 'fwht_xor(a, true): phép biến đổi ngược vẫn là các phép bướm ấy, chạy trên tích …',
		bfly: 'bit {bit} (len = {len}): hai mặt nạ {jb} và {kb} chỉ khác nhau ở bit {bit}. x = {x}, y = {y}: ô dưới nhận x + y = {s}, ô trên nhận x − y = {d}.',
		layer: 'Xong bit {bit}: mỗi giá trị giờ trộn {block} mặt nạ chỉ khác nhau ở các bit 0..{bit}, mang dấu −1 khi phần bit chung có lẻ số bit 1.',
		product: 'Nhân từng điểm, mỗi mặt nạ một phép nhân: â·b̂ = {p}. Trong cơ sở này tích chập xor chỉ là phép nhân thông thường.',
		scale: '… rồi chia cho n = {n} (template nhân với 1/{n} theo modulo số nguyên tố): c = {c}.',
		done: 'c = {c}: trùng với vét cạn trên cả {n2} cặp ({ops} phép bướm trong ba lần biến đổi thay cho {n2} phép nhân).',
	},
};

export const rowHeaders = ['a', 'â', 'b', 'b̂', 'â·b̂', 'H(â·b̂)', 'c'];

export function* xorConvolutionSteps(a: number[], b: number[], code = FWHT_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const Ln = {
		startA: line('fwht_xor(a, false);'),
		startB: line('fwht_xor(b, false);'),
		bfly: line('a[j] = x + y;'),
		product: line('a[i] *= b[i];'),
		startInv: line('fwht_xor(a, true);'),
		scale: line('for (Mint& x : a) x *= inv_n;'),
		done: line('return a;'),
	};
	const n = a.length;
	const bits = log2(n);
	const cells = emptyTable(7, n);
	for (let i = 0; i < n; i++) {
		cells[ROW.a][i] = a[i];
		cells[ROW.b][i] = b[i];
	}
	const colHeaders = Array.from({ length: n }, (_, i) => bin(i, Math.max(bits, 1)));
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders, corner: 'mask', ...extra });
	const fmt = (v: number[]) => v.join(' ');
	yield { state: st({}), msg: 'init', args: { n, bits, n2: n * n } };

	function* transform(row: number, from: number, startMsg: string, startLine: number): Generator<Step<DpTableState>> {
		for (let i = 0; i < n; i++) cells[row][i] = cells[from][i];
		yield { state: st({ focusRow: row, marks: Object.fromEntries(Array.from({ length: n }, (_, i) => [`${from},${i}`, 'visited' as Mark])) }), line: startLine, msg: startMsg };
		for (let len = 1, bit = 0; len < n; len <<= 1, bit++) {
			for (let start = 0; start < n; start += 2 * len)
				for (let j = start; j < start + len; j++) {
					const x = cells[row][j] as number;
					const y = cells[row][j + len] as number;
					cells[row][j] = x + y;
					cells[row][j + len] = x - y;
					yield {
						state: st({ focusRow: row, marks: { [`${row},${j}`]: 'active', [`${row},${j + len}`]: 'active' } }),
						line: Ln.bfly,
						msg: 'bfly',
						vars: { len, start, j, x, y },
						args: { bit, len, jb: bin(j, bits), kb: bin(j + len, bits), x, y, s: x + y, d: x - y },
					};
				}
			const done: Record<string, Mark> = {};
			for (let i = 0; i < n; i++) done[`${row},${i}`] = 'visited';
			yield { state: st({ focusRow: row, marks: done }), line: Ln.bfly, msg: 'layer', vars: { len }, args: { bit, block: 2 * len } };
		}
	}

	yield* transform(ROW.A, ROW.a, 'startA', Ln.startA);
	yield* transform(ROW.B, ROW.b, 'startB', Ln.startB);
	const P: number[] = [];
	for (let i = 0; i < n; i++) {
		P.push((cells[ROW.A][i] as number) * (cells[ROW.B][i] as number) + 0);
		cells[ROW.P][i] = P[i];
	}
	const pm: Record<string, Mark> = {};
	for (let i = 0; i < n; i++) {
		pm[`${ROW.A},${i}`] = 'visited';
		pm[`${ROW.B},${i}`] = 'visited';
		pm[`${ROW.P},${i}`] = 'active';
	}
	yield { state: st({ marks: pm }), line: Ln.product, msg: 'product', args: { p: fmt(P) } };
	yield* transform(ROW.inv, ROW.P, 'startInv', Ln.startInv);
	const c = (cells[ROW.inv] as number[]).map((x) => x / n + 0);
	for (let i = 0; i < n; i++) cells[ROW.c][i] = c[i];
	const path = Array.from({ length: n }, (_, i) => [ROW.c, i] as const);
	yield { state: st({ path, focusRow: ROW.inv }), line: Ln.scale, msg: 'scale', args: { n, c: fmt(c) } };
	yield { state: st({ path }), line: Ln.done, msg: 'done', args: { c: fmt(c), n2: n * n, ops: 3 * bits * (n / 2) } };
}
