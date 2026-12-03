/**
 * Static figures and computed numbers of the Berlekamp-Massey / Kitamasa page (EN and VI share them).
 * Every number the page prints is computed here and asserted in bmk.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';
import { BM_EXAMPLE, bal, berlekampMassey, bmSteps, md, recText } from './bm';
import { KIT_EXAMPLE, dpTerms, kitamasaSteps, kitamasaTrace, mulMod, sup } from './kitamasa';

const T = {
	en: {
		ovGiven: 'given prefix a(0..7)',
		ovSkipped: 'never computed',
		ovAnswer: 'a(12) = 41, read off directly',
		ovP: 'x¹² mod f: the weights p',
		ovCaption: 'Berlekamp–Massey reads the 8 given terms and finds a(i) = a(i−1) + a(i−3); Kitamasa reduces x¹² modulo f(x) = x³ − x² − 1 to 19 + 13x + 28x² and gets a(12) = 19·0 + 13·1 + 28·1 = 41 without the terms in between.',
		redCaption: 'Squaring r = x³ ≡ x² + 1: the raw product x⁴ + 2x² + 1 has degree 4 ≥ 3; fold x⁴ = x³ + x, then x³ = x² + 1. Result: x⁶ ≡ 3x² + x + 2.',
		raw: 'raw (x²+1)²',
		fold4: 'fold x⁴',
		fold3: 'fold x³',
		cBad: 'term being folded',
		cGot: 'where it lands',
	},
	vi: {
		ovGiven: 'đoạn đầu đã cho a(0..7)',
		ovSkipped: 'không bao giờ phải tính',
		ovAnswer: 'a(12) = 41, đọc ra trực tiếp',
		ovP: 'x¹² mod f: các trọng số p',
		ovCaption: 'Berlekamp–Massey đọc 8 số hạng đã cho và tìm ra a(i) = a(i−1) + a(i−3); Kitamasa rút gọn x¹² theo modulo f(x) = x³ − x² − 1 thành 19 + 13x + 28x² và được a(12) = 19·0 + 13·1 + 28·1 = 41 mà không cần các số hạng ở giữa.',
		redCaption: 'Bình phương r = x³ ≡ x² + 1: tích thô x⁴ + 2x² + 1 có bậc 4 ≥ 3; gập x⁴ = x³ + x, rồi x³ = x² + 1. Kết quả: x⁶ ≡ 3x² + x + 2.',
		raw: '(x²+1)² thô',
		fold4: 'gập x⁴',
		fold3: 'gập x³',
		cBad: 'số hạng đang được gập',
		cGot: 'nơi nó cộng vào',
	},
} satisfies Record<Lang, Record<string, string>>;

/** Overview: the terms a(0..12) (given, skipped, answer) and the weights p of x^12 under a(0..2). */
export function overview(lang: Lang) {
	const t = T[lang];
	const terms = dpTerms(KIT_EXAMPLE.a, KIT_EXAMPLE.c, 12).map(Number);
	const p = kitamasaTrace(KIT_EXAMPLE.c, 12).r.map(Number);
	const row0: (number | string | null)[] = terms.map((v, i) => (i < 8 || i === 12 ? v : null));
	const row1: (number | string | null)[] = Array.from({ length: 13 }, (_, i) => (i < 3 ? p[i] : ''));
	const marks: Record<string, Mark> = {};
	for (let i = 0; i < 8; i++) marks[`0,${i}`] = 'visited';
	for (let i = 8; i < 12; i++) marks[`0,${i}`] = 'muted';
	for (let i = 0; i < 3; i++) marks[`1,${i}`] = 'candidate';
	const state: DpTableState = {
		cells: [row0, row1],
		rowHeaders: ['a', 'p'],
		colHeaders: Array.from({ length: 13 }, (_, i) => i),
		corner: 'i',
		path: [[0, 12]],
		marks,
	};
	return {
		state,
		terms,
		p,
		legend: [
			{ mark: 'visited' as Mark, label: t.ovGiven },
			{ mark: 'muted' as Mark, label: t.ovSkipped },
			{ mark: 'candidate' as Mark, label: t.ovP },
			{ mark: 'done' as Mark, label: t.ovAnswer },
		],
		caption: t.ovCaption,
	};
}

/** The folding of one squaring: x^3 -> x^6 in the worked example. */
export function reduction(lang: Lang) {
	const t = T[lang];
	const c = KIT_EXAMPLE.c.map((x) => md(BigInt(x)));
	const r3 = kitamasaTrace(KIT_EXAMPLE.c, 3).r;
	const { raw, folds, res } = mulMod(r3, r3, c);
	const pad = (v: bigint[]) => Array.from({ length: 5 }, (_, i) => (i < v.length ? bal(v[i]) : ''));
	const state: DpTableState = {
		cells: [pad(raw), pad(folds[0]), pad(folds[1])],
		rowHeaders: [t.raw, t.fold4, t.fold3],
		colHeaders: ['1', 'x', 'x²', 'x³', 'x⁴'],
		corner: '',
		marks: {
			'0,4': 'bad',
			'1,3': 'active',
			'1,1': 'active',
			'1,0': 'visited',
			'2,2': 'done',
			'2,1': 'done',
			'2,0': 'done',
		} as Record<string, Mark>,
	};
	return {
		state,
		raw: raw.map(bal),
		after4: folds[0].map(bal),
		result: res.map(bal),
		legend: [
			{ mark: 'bad' as Mark, label: t.cBad },
			{ mark: 'active' as Mark, label: t.cGot },
		],
		caption: t.redCaption,
	};
}

export const bmExampleSteps = () => collect(bmSteps(BM_EXAMPLE));
export const kitExampleSteps = () => collect(kitamasaSteps(KIT_EXAMPLE));

/** Step indices of the worked examples used by the page's figures. */
export function stepIndex() {
	const bm = bmExampleSteps();
	const kit = kitExampleSteps();
	const at = (steps: { msg: string; vars?: Record<string, string | number> }[], msg: string, i?: number) =>
		steps.findIndex((s) => s.msg === msg && (i === undefined || s.vars?.i === i || s.vars?.e === i));
	return {
		bmGrow1: at(bm, 'grow', 1),
		bmFix2: at(bm, 'fix', 2),
		bmFix3: at(bm, 'fix', 3),
		bmGrow4: at(bm, 'grow', 4),
		bmDone: bm.length - 1,
		bmTotal: bm.length,
		kitX3: at(kit, 'times', 3),
		kitX6: at(kit, 'square', 6),
		kitX12: at(kit, 'square', 12),
		kitDone: kit.length - 1,
		kitTotal: kit.length,
	};
}

/** The guesses of the BM worked example, one per term. */
export function bmGuesses() {
	return berlekampMassey(BM_EXAMPLE).iters.map((t) => ({ i: t.i, kind: t.kind, d: bal(t.d), L: t.L, rec: recText(t.c) }));
}

/** How Far It Scales: multiply-adds at k = 10^18 (60 bits, 30 of them set on average). */
export function scaleNumbers() {
	const bits = 60;
	const rows = [6, 100, 1000, 10000, 100000].map((d) => {
		const kitamasa = bits * 2 * d * d; // one squaring per bit: d^2 products + about d^2 for the fold
		const matrix = (bits + bits / 2) * d ** 3; // squarings + the multiplications on set bits
		const kitMem = 3 * 2 * d * 4; // prod (2d ints) + r + copies
		const matMem = 3 * d * d * 8; // three d x d long long matrices
		return { d, kitamasa, matrix, kitMem, matMem, kitFits: kitamasa <= 3e8, matFits: matrix <= 3e8 };
	});
	const N = 10000;
	return {
		rows,
		bm: { N, ops: N * N, mem: 3 * (N + 1) * 4 },
		brute: { N, ops: N ** 4 },
	};
}

export const fmt = (x: number) => {
	if (x < 1e5) return String(x);
	const e = Math.floor(Math.log10(x));
	const m = x / 10 ** e;
	return `${Number.isInteger(m) ? m : m.toFixed(1)}·10${sup(e)}`;
};

export { BM_EXAMPLE, KIT_EXAMPLE };
