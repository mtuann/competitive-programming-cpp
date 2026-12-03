/**
 * Model and visualizer steps of the Linear Recurrence page (dp-table engine): mat_pow exactly as in
 * templates/math/matrix-exponentiation.cpp, on the 2 x 2 companion matrix of f(i) = c1·f(i-1) + c2·f(i-2).
 * The table has one band of two rows per loop iteration (the two rows of each 2 x 2 matrix):
 * e and its last bit, then result R after the `if`, then base B after the squaring.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/matrix-exponentiation.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState, type Cell } from '../engines/dp-table/dp-table';

export const POW_CODE = extractBlock(template, 'Matrix mat_pow(Matrix base, long long e)');
export const MOD = 1000000007n;

export type Mat = bigint[][];
export interface Rec {
	c1: number;
	c2: number;
	f0: number;
	f1: number;
	n: number;
}
/** Worked example (the template's demo): Fibonacci, F(10) = 55 from T^9 · (F1, F0). */
export const EXAMPLE: Rec = { c1: 1, c2: 1, f0: 0, f1: 1, n: 10 };

export const identity = (k: number): Mat => Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1n : 0n)));

/** operator* of the template (mod MOD). */
export function mul(A: Mat, B: Mat): Mat {
	const k = A.length;
	const C = Array.from({ length: k }, () => Array<bigint>(k).fill(0n));
	for (let i = 0; i < k; i++) for (let t = 0; t < k; t++) for (let j = 0; j < k; j++) C[i][j] = (C[i][j] + A[i][t] * B[t][j]) % MOD;
	return C;
}
export const mulVec = (A: Mat, v: bigint[]) => A.map((row) => row.reduce((s, x, j) => (s + x * v[j]) % MOD, 0n));

/** mat_pow, recording every iteration: e and bit before the shift, R after the if, B after the squaring. */
export function matPowTrace(T: Mat, e: number) {
	let result = identity(T.length);
	let base = T;
	const iters: { e: number; bit: number; R: Mat; B: Mat; eAfter: number }[] = [];
	let products = 0;
	while (e > 0) {
		const bit = e & 1;
		if (bit) {
			result = mul(result, base);
			products++;
		}
		base = mul(base, base);
		products++;
		iters.push({ e, bit, R: result, B: base, eAfter: e >> 1 });
		e >>= 1;
	}
	return { result, iters, products };
}

/** Plain repeated multiplication T^e (for the tests). */
export function powSlow(T: Mat, e: number): Mat {
	let R = identity(T.length);
	for (let i = 0; i < e; i++) R = mul(R, T);
	return R;
}

export const companion = (c1: number, c2: number): Mat => [
	[BigInt(c1), BigInt(c2)],
	[1n, 0n],
];

/** Direct DP f(0..n) mod MOD. */
export function dpTerms(r: Rec): bigint[] {
	const f = [BigInt(r.f0), BigInt(r.f1)];
	for (let i = 2; i <= r.n; i++) f.push((BigInt(r.c1) * f[i - 1] + BigInt(r.c2) * f[i - 2]) % MOD);
	return f;
}

export const messages: Messages = {
	en: {
		init: 'Start: result = I (identity), base = T = [[{c1}, {c2}], [1, 0]], e = {e}. We want S({n}) = T{eS} · S(1).',
		mul: 'e = {e} is odd (last bit 1): result = result · base. base is T{pS} here, so result becomes T{qS}.',
		skip: 'e = {e} is even (last bit 0): result stays T{qS}; base = T{pS} is not used.',
		square: 'base = base · base = T{p2S}, then e >>= 1 gives e = {e2}.',
		waste: 'base = base · base = T{p2S}; e >>= 1 gives 0 and the loop ends. This last squaring is never used.',
		vec: 'mat_pow returns T{e0S}. multiply_vec(T{e0S}, S(1)) with S(1) = ({f1}, {f0}) gives S({n}) = ({fn}, {fn1}): f({n}) = {fn}.',
	},
	vi: {
		init: 'Bắt đầu: result = I (ma trận đơn vị), base = T = [[{c1}, {c2}], [1, 0]], e = {e}. Ta cần S({n}) = T{eS} · S(1).',
		mul: 'e = {e} lẻ (bit cuối là 1): result = result · base. Lúc này base là T{pS}, nên result trở thành T{qS}.',
		skip: 'e = {e} chẵn (bit cuối là 0): result giữ nguyên T{qS}; base = T{pS} không được dùng.',
		square: 'base = base · base = T{p2S}, rồi e >>= 1 cho e = {e2}.',
		waste: 'base = base · base = T{p2S}; e >>= 1 cho 0 và vòng lặp dừng. Lần bình phương cuối này không được dùng.',
		vec: 'mat_pow trả về T{e0S}. multiply_vec(T{e0S}, S(1)) với S(1) = ({f1}, {f0}) cho S({n}) = ({fn}, {fn1}): f({n}) = {fn}.',
	},
};

export const COLS = ['e', 'bit', 'R·0', 'R·1', 'B·0', 'B·1'];

/** 9 -> '⁹', 16 -> '¹⁶' (powers of T in the messages). */
export const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);

export function* matPowSteps(r: Rec, code = POW_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		init: line('Matrix result(base.n, true);'),
		mul: line('if (e & 1) result = result * base;'),
		square: line('base = base * base;'),
		shift: line('e >>= 1;'),
		ret: line('return result;'),
	};
	const T = companion(r.c1, r.c2);
	const e0 = r.n - 1;
	const { result, iters } = matPowTrace(T, e0);
	const bands = iters.length + 1;
	const cells = emptyTable(2 * bands, 6);
	const rowHeaders: string[] = [];
	for (let b = 0; b < bands; b++) rowHeaders.push(b === 0 ? 'init' : `#${b}`, '');
	const put = (band: number, col: number, M: Mat) => {
		for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) cells[2 * band + i][col + j] = Number(M[i][j]);
	};
	const block = (band: number, col: number): Cell[] => [
		[2 * band, col],
		[2 * band, col + 1],
		[2 * band + 1, col],
		[2 * band + 1, col + 1],
	];
	const marksOf = (cs: Cell[], mark: 'active' | 'muted' | 'done' | 'visited') => Object.fromEntries(cs.map((c) => [`${c[0]},${c[1]}`, mark]));
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders: COLS, corner: 'it', ...extra });
	const R0 = 2;
	const B0 = 4;

	cells[0][0] = e0;
	put(0, R0, identity(2));
	put(0, B0, T);
	yield {
		state: st({ marks: { ...marksOf(block(0, R0), 'active'), ...marksOf(block(0, B0), 'active') } }),
		line: L.init,
		msg: 'init',
		vars: { e: e0 },
		args: { c1: r.c1, c2: r.c2, n: r.n, eS: sup(e0) },
	};
	let q = 0; // result = T^q
	let p = 1; // base = T^p before the squaring
	for (let b = 1; b <= iters.length; b++) {
		const it = iters[b - 1];
		const top = 2 * b;
		cells[top][0] = it.e;
		cells[top][1] = it.bit;
		put(b, R0, it.R);
		if (it.bit) q += p;
		const readsR = [
			{ at: [top - 2, R0] as Cell, label: 'R' },
			{ at: [top - 2, B0] as Cell, label: 'B' },
		];
		yield {
			state: st({
				active: [top, R0],
				marks: {
					...marksOf(block(b - 1, R0).slice(1), 'visited'),
					...(it.bit ? marksOf(block(b - 1, B0).slice(1), 'visited') : {}),
					...marksOf(block(b, R0).slice(1), it.bit ? 'active' : 'muted'),
				},
				reads: it.bit ? readsR : [readsR[0]],
				focusRow: null,
			}),
			line: L.mul,
			msg: it.bit ? 'mul' : 'skip',
			vars: { e: it.e, bit: it.bit },
			args: { pS: sup(p), qS: sup(q) },
		};
		put(b, B0, it.B);
		const last = b === iters.length;
		p *= 2;
		yield {
			state: st({
				active: [top, B0],
				marks: { ...marksOf(block(b - 1, B0).slice(1), 'visited'), ...marksOf(block(b, B0).slice(1), last ? 'muted' : 'active') },
				reads: [{ at: [top - 2, B0] as Cell, label: 'B' }],
			}),
			line: last ? L.shift : L.square,
			msg: last ? 'waste' : 'square',
			vars: { e: it.eAfter },
			args: { p2S: sup(p), e2: it.eAfter },
		};
	}
	const S = mulVec(result, [BigInt(r.f1), BigInt(r.f0)]);
	const lastBand = iters.length;
	yield {
		state: st({ path: block(lastBand, R0), muted: lastBand > 0 ? block(lastBand, B0) : [] }),
		line: L.ret,
		msg: 'vec',
		vars: { e: 0 },
		args: { e0S: sup(e0), f0: r.f0, f1: r.f1, n: r.n, fn: Number(S[0]), fn1: Number(S[1]) },
	};
}
