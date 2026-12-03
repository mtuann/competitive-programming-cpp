/**
 * Static figures and computed numbers of the FFT / NTT page (EN and VI share them).
 * The worked example is the visualizer's: (1 + 2x + 3x²)(4 + 5x) by the NTT loops of templates/math/ntt.cpp
 * with the small prime MOD = 97 = 3·2⁵ + 1 and primitive root 5, so every number fits in a cell.
 * Every number the page prints is computed here and asserted in figures.test.ts.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE_A, EXAMPLE_B, MOD, ROOT, bitReverse, bruteConvolution, log2, modPow } from './fft';

export const N = 4;
const padTo = (v: number[], n: number) => [...v, ...Array(n - v.length).fill(0)];
export const A0 = padTo(EXAMPLE_A, N);
export const B0 = padTo(EXAMPLE_B, N);

/** The template's ntt() on a copy, recording the array after the bit reversal and after each stage. */
export function nttTrace(input: number[], invert = false, mod = MOD, root = ROOT) {
	const n = input.length;
	const bits = log2(n);
	const a = [...input];
	for (let i = 0; i < n; i++) {
		const j = bitReverse(i, bits);
		if (i < j) [a[i], a[j]] = [a[j], a[i]];
	}
	const cols: number[][] = [[...a]];
	const wlens: number[] = [];
	for (let len = 2; len <= n; len <<= 1) {
		let wlen = modPow(root, (mod - 1) / len, mod);
		if (invert) wlen = modPow(wlen, mod - 2, mod);
		wlens.push(wlen);
		for (let i = 0; i < n; i += len) {
			let w = 1;
			for (let j = 0; j < len / 2; j++) {
				const u = a[i + j];
				const v = (a[i + j + len / 2] * w) % mod;
				a[i + j] = (u + v) % mod;
				a[i + j + len / 2] = (u - v + mod) % mod;
				w = (w * wlen) % mod;
			}
		}
		cols.push([...a]);
	}
	const invN = modPow(n, mod - 2, mod);
	const out = invert ? a.map((x) => (x * invN) % mod) : [...a];
	return { bitrev: cols[0], stages: cols.slice(1), wlens, raw: a, out, invN };
}

/** All numbers of the worked example. */
export function example() {
	const fa = nttTrace(A0);
	const fb = nttTrace(B0);
	const C = fa.out.map((x, i) => (x * fb.out[i]) % MOD);
	const inv = nttTrace(C, true);
	return {
		a: A0,
		b: B0,
		bitrevA: fa.bitrev,
		stagesA: fa.stages,
		A: fa.out,
		B: fb.out,
		C,
		rawInv: inv.raw,
		c: inv.out,
		w4: modPow(ROOT, (MOD - 1) / 4),
		w2: modPow(ROOT, (MOD - 1) / 2),
		w4inv: modPow(modPow(ROOT, (MOD - 1) / 4), MOD - 2),
		invN: inv.invN,
		brute: bruteConvolution(EXAMPLE_A, EXAMPLE_B),
		/** Â[k] = A(w4^k): the transform is evaluation at the powers of w4. */
		evalA: [0, 1, 2, 3].map((k) => A0.reduce((s, x, j) => (s + x * modPow(modPow(ROOT, (MOD - 1) / 4), j * k)) % MOD, 0)),
	};
}

const T = {
	en: {
		a: 'a (coefficients)', b: 'b (coefficients)', A: 'â = NTT(a)', B: 'b̂ = NTT(b)', C: 'ĉ = â · b̂', c: 'c = NTT⁻¹(ĉ)',
		bitrev: 'a, bit-reversed', len2: 'after len = 2', len4: 'after len = 4 (= â)', raw: 'NTT⁻¹ before · n⁻¹',
		linear: 'linear c (length 5)', cyclic: 'cyclic, N = 4',
		k: 'k', i: 'index',
		ovCap: 'Two arrays of coefficients go to values at the 4 powers of the root w₄ = 22 (mod 97), are multiplied cell by cell (row ĉ: the only place where a and b meet), and come back as the coefficients of the product.',
	},
	vi: {
		a: 'a (hệ số)', b: 'b (hệ số)', A: 'â = NTT(a)', B: 'b̂ = NTT(b)', C: 'ĉ = â · b̂', c: 'c = NTT⁻¹(ĉ)',
		bitrev: 'a, đảo bit', len2: 'sau len = 2', len4: 'sau len = 4 (= â)', raw: 'NTT⁻¹ trước khi · n⁻¹',
		linear: 'c tuyến tính (độ dài 5)', cyclic: 'vòng, N = 4',
		k: 'k', i: 'chỉ số',
		ovCap: 'Hai mảng hệ số được chuyển thành giá trị tại 4 lũy thừa của căn w₄ = 22 (mod 97), nhân từng ô (hàng ĉ: nơi duy nhất a và b gặp nhau), rồi chuyển ngược về hệ số của tích.',
	},
} satisfies Record<Lang, Record<string, string>>;

type Cells = (number | string | null)[][];
const marksRow = (r: number, cols: number[], m: Mark) => Object.fromEntries(cols.map((c) => [`${r},${c}`, m])) as Record<string, Mark>;
const cols4 = ['0', '1', '2', '3'];

/** Overview: coefficients -> values -> pointwise product -> coefficients. */
export function overview(lang: Lang): { state: DpTableState; caption: string } {
	const t = T[lang];
	const e = example();
	const cells: Cells = [e.a, e.b, e.A, e.B, e.C, e.c];
	return {
		state: {
			cells,
			rowHeaders: [t.a, t.b, t.A, t.B, t.C, t.c],
			colHeaders: cols4,
			corner: t.k,
			marks: { ...marksRow(0, [3], 'muted'), ...marksRow(1, [2, 3], 'muted'), ...marksRow(2, [0, 1, 2, 3], 'visited'), ...marksRow(3, [0, 1, 2, 3], 'visited'), ...marksRow(4, [0, 1, 2, 3], 'active'), ...marksRow(5, [0, 1, 2, 3], 'done') },
		},
		caption: t.ovCap,
	};
}

/** The step figures of the worked example (state after each key step). */
export function steps(lang: Lang): Record<'pad' | 'bitrev' | 'len2' | 'len4' | 'mul' | 'inv', DpTableState> {
	const t = T[lang];
	const e = example();
	return {
		pad: { cells: [e.a, e.b], rowHeaders: [t.a, t.b], colHeaders: cols4, corner: t.i, marks: { ...marksRow(0, [3], 'muted'), ...marksRow(1, [2, 3], 'muted') } },
		bitrev: { cells: [e.a, e.bitrevA], rowHeaders: [t.a, t.bitrev], colHeaders: cols4, corner: t.i, marks: { ...marksRow(1, [1, 2], 'active'), ...marksRow(0, [1, 2], 'visited') } },
		len2: {
			cells: [e.bitrevA, e.stagesA[0]],
			rowHeaders: [t.bitrev, t.len2],
			colHeaders: cols4,
			corner: t.i,
			marks: { ...marksRow(0, [0, 1], 'visited'), ...marksRow(1, [0, 1], 'active'), ...marksRow(0, [2, 3], 'candidate'), ...marksRow(1, [2, 3], 'candidate') },
		},
		len4: { cells: [e.stagesA[0], e.stagesA[1]], rowHeaders: [t.len2, t.len4], colHeaders: cols4, corner: t.i, marks: { ...marksRow(0, [1, 3], 'visited'), ...marksRow(1, [1, 3], 'active'), ...marksRow(1, [0, 2], 'done') } },
		mul: { cells: [e.A, e.B, e.C], rowHeaders: [t.A, t.B, t.C], colHeaders: cols4, corner: t.k, marks: { ...marksRow(0, [0, 1, 2, 3], 'visited'), ...marksRow(1, [0, 1, 2, 3], 'visited'), ...marksRow(2, [0, 1, 2, 3], 'active') } },
		inv: { cells: [e.C, e.rawInv, e.c], rowHeaders: [t.C, t.raw, t.c], colHeaders: cols4, corner: t.i, marks: { ...marksRow(1, [0, 1, 2, 3], 'visited'), ...marksRow(2, [0, 1, 2, 3], 'done') } },
	};
}

/** Linear vs cyclic: [1,1,1]·[1,1,1] = [1,2,3,2,1]; with N = 4 the x⁴ term wraps onto x⁰. */
export function cyclicWrap(a = [1, 1, 1], b = [1, 1, 1], n = 4) {
	const linear = bruteConvolution(a, b);
	const cyclic = Array(n).fill(0);
	linear.forEach((x, k) => (cyclic[k % n] += x));
	return { linear, cyclic };
}
export function counterexample(lang: Lang): DpTableState {
	const t = T[lang];
	const { linear, cyclic } = cyclicWrap();
	return {
		cells: [linear, [...cyclic, null]],
		rowHeaders: [t.linear, t.cyclic],
		colHeaders: ['0', '1', '2', '3', '4'],
		corner: t.k,
		marks: { '0,4': 'visited', '0,0': 'visited', '1,0': 'bad', '1,4': 'muted' },
	};
}

/** Clifford-Clifford with letter values a = 1, b = 2, c = 3, ? = 0 (exact integers, no modulus): S_i = 0 iff match. */
export const WILD_T = 'abcab?ab';
export const WILD_P = 'a?b';
export function wildcardSums(t = WILD_T, p = WILD_P) {
	const v = (ch: string) => (ch === '?' ? 0 : ch.charCodeAt(0) - 96);
	const out: number[] = [];
	for (let i = 0; i + p.length <= t.length; i++) {
		let s = 0;
		for (let j = 0; j < p.length; j++) {
			const x = v(p[j]);
			const y = v(t[i + j]);
			s += x * y * (x - y) * (x - y);
		}
		out.push(s);
	}
	return out;
}
export function wildcardFigure(lang: Lang): DpTableState {
	const s = wildcardSums();
	const text = WILD_T.split('');
	return {
		cells: [text, [...s, null, null]],
		rowHeaders: [lang === 'en' ? 'text t' : 'văn bản t', 'S_i'],
		colHeaders: text.map((_, i) => String(i)),
		corner: 'i',
		marks: Object.fromEntries(s.flatMap((x, i) => (x === 0 ? [[`1,${i}`, 'done' as Mark]] : [[`1,${i}`, 'bad' as Mark]])).concat([['1,6', 'muted'], ['1,7', 'muted']])) as Record<string, Mark>,
	};
}

/** Numbers of How Far It Scales (motivating problem: N, M <= 524288). */
export function scale() {
	const N = 524288;
	const len = 2 * N - 1;
	let n = 1;
	while (n < len) n <<= 1;
	const lg = log2(n);
	return {
		N,
		len,
		n,
		lg,
		brute: N * N, // 2.75e11 multiplications
		butterflies: (n / 2) * lg, // per transform
		transforms: 3,
		mulsTotal: 3 * (n / 2) * lg + n,
		bytesNtt: 2 * n * 4, // two int arrays
		bytesFft: 2 * n * 16 + (n / 2) * 16, // fa, fb and the n / 2 roots (complex<double>, 16 bytes)
		maxPow2: 23,
	};
}
