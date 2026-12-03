/**
 * Static figures and printed numbers of the FWHT / XOR Convolution / Subset Convolution page
 * (EN and VI import the same functions). The step figures are steps of xorConvolutionSteps (fwht.ts),
 * which runs xor_convolution of templates/dp/fwht-xor-convolution.cpp; the other figures are built here
 * from the models in fwht.ts. fwht.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import {
	FWHT_EXAMPLE,
	ROW,
	bin,
	mobius,
	orBrute,
	popcount,
	rowHeaders,
	sign,
	subsetConvolution,
	xorBrute,
	xorConvolution,
	xorConvolutionSteps,
	zeta,
} from './fwht';

const T = {
	en: {
		ovIn: 'input arrays',
		ovHat: 'transformed (Walsh–Hadamard)',
		ovProd: 'pointwise product',
		ovOut: 'answer c',
		ovCaption:
			'xor convolution of a = 1 2 3 4 and b = 4 3 2 1 in three transforms: â = Ha, b̂ = Hb, multiply mask by mask, transform back (H(â·b̂) = 4c) and divide by n = 4. The brute force multiplies all 16 pairs.',
		hCaption: 'The 4 × 4 Walsh–Hadamard matrix: H[u][s] = (−1)^popcount(u & s). Row u is the character χ_u; â[u] is the dot product of row u with a.',
		hMinus: '−1: u and s share an odd number of 1 bits',
		hPlus: '+1',
		cxCaption:
			'Zeta (subset sums) instead of the Walsh–Hadamard transform: the same three-step recipe computes the OR convolution 4 17 20 59, not the xor convolution 20 22 28 30.',
		cxWrong: 'OR convolution, not xor',
		cxRight: 'the xor convolution (brute force)',
		s1Caption:
			'Subset convolution of the same a and b. Each array is split into rank layers (popcount 0, 1, 2) and every layer gets a zeta transform. Gray cells are 0 because a rank-r layer has no submask of a mask with fewer than r bits.',
		s1Zero: 'always 0 (rank above popcount)',
		s2Caption:
			'Rank products ĥ_r = Σ â_i · b̂_(r−i), mask by mask, then Möbius on each layer. c[m] is read on the layer r = popcount(m) (green): 4 11 14 30. Gray cells are skipped by the template or never read.',
		s2Skip: 'skipped or never read (r ≠ popcount)',
		s2Read: 'c[m]: layer r = popcount(m)',
	},
	vi: {
		ovIn: 'hai mảng đầu vào',
		ovHat: 'đã biến đổi (Walsh–Hadamard)',
		ovProd: 'tích từng điểm',
		ovOut: 'đáp án c',
		ovCaption:
			'Tích chập xor của a = 1 2 3 4 và b = 4 3 2 1 bằng ba lần biến đổi: â = Ha, b̂ = Hb, nhân theo từng mặt nạ, biến đổi ngược (H(â·b̂) = 4c) rồi chia cho n = 4. Vét cạn phải nhân cả 16 cặp.',
		hCaption: 'Ma trận Walsh–Hadamard 4 × 4: H[u][s] = (−1)^popcount(u & s). Hàng u là đặc trưng χ_u; â[u] là tích vô hướng của hàng u với a.',
		hMinus: '−1: u và s có lẻ số bit 1 chung',
		hPlus: '+1',
		cxCaption:
			'Dùng zeta (tổng trên tập con) thay cho biến đổi Walsh–Hadamard: cùng công thức ba bước đó lại cho tích chập OR 4 17 20 59, không phải tích chập xor 20 22 28 30.',
		cxWrong: 'tích chập OR, không phải xor',
		cxRight: 'tích chập xor (vét cạn)',
		s1Caption:
			'Tích chập tập con của cùng a và b. Mỗi mảng được tách thành các tầng hạng (popcount 0, 1, 2) và mỗi tầng được biến đổi zeta. Ô xám luôn bằng 0 vì tầng hạng r không có mặt nạ con nào trong một mặt nạ có ít hơn r bit.',
		s1Zero: 'luôn bằng 0 (hạng lớn hơn popcount)',
		s2Caption:
			'Tích theo hạng ĥ_r = Σ â_i · b̂_(r−i) trên từng mặt nạ, rồi Möbius trên từng tầng. c[m] được đọc ở tầng r = popcount(m) (màu xanh lá): 4 11 14 30. Ô xám là ô template bỏ qua hoặc không bao giờ được đọc.',
		s2Skip: 'bỏ qua hoặc không được đọc (r ≠ popcount)',
		s2Read: 'c[m]: tầng r = popcount(m)',
	},
} satisfies Record<Lang, Record<string, string>>;

const { a: EA, b: EB } = FWHT_EXAMPLE;
const N = EA.length;
const BITS = 2;
const cols = Array.from({ length: N }, (_, i) => bin(i, BITS));

/* ------------------------------------------------------------------ worked example steps */

export const exampleSteps = () => collect(xorConvolutionSteps(EA, EB));

/** Indices of the step figures. */
export function stepIndex(S = exampleSteps()) {
	const layer = (msg: string, after: number) => S.findIndex((s, i) => i > after && s.msg === msg);
	const startA = S.findIndex((s) => s.msg === 'startA');
	const startB = S.findIndex((s) => s.msg === 'startB');
	const startInv = S.findIndex((s) => s.msg === 'startInv');
	return {
		firstBfly: layer('bfly', startA),
		aBit0: layer('layer', startA),
		aDone: S.findIndex((s, i) => i > startA && i < startB && s.msg === 'layer' && s.args?.bit === 1),
		product: S.findIndex((s) => s.msg === 'product'),
		invDone: S.findIndex((s, i) => i > startInv && s.msg === 'layer' && s.args?.bit === 1),
		scale: S.findIndex((s) => s.msg === 'scale'),
		total: S.length,
	};
}

/* ------------------------------------------------------------------ overview */

export function overview(lang: Lang) {
	const t = T[lang];
	const S = exampleSteps();
	const last = S[S.length - 1].state;
	const marks: Record<string, Mark> = {};
	for (let i = 0; i < N; i++) {
		marks[`${ROW.a},${i}`] = 'visited';
		marks[`${ROW.b},${i}`] = 'visited';
		marks[`${ROW.A},${i}`] = 'candidate';
		marks[`${ROW.B},${i}`] = 'candidate';
		marks[`${ROW.P},${i}`] = 'active';
		marks[`${ROW.c},${i}`] = 'done';
	}
	const state: DpTableState = { ...last, path: [], marks };
	return {
		state,
		legend: [
			{ mark: 'visited' as Mark, label: t.ovIn },
			{ mark: 'candidate' as Mark, label: t.ovHat },
			{ mark: 'active' as Mark, label: t.ovProd },
			{ mark: 'done' as Mark, label: t.ovOut },
		],
		caption: t.ovCaption,
		...xorConvolution(EA, EB),
	};
}

/* ------------------------------------------------------------------ Hadamard matrix (Why It Works) */

export function hadamard(lang: Lang) {
	const t = T[lang];
	const cells = Array.from({ length: N }, (_, u) => Array.from({ length: N }, (_, s) => (sign(u, s) > 0 ? '+1' : '−1')));
	const marks: Record<string, Mark> = {};
	for (let u = 0; u < N; u++) for (let s = 0; s < N; s++) if (sign(u, s) < 0) marks[`${u},${s}`] = 'bad';
	const state: DpTableState = { cells, rowHeaders: cols.map((c) => `u=${c}`), colHeaders: cols, corner: 'u \\ s', marks };
	return { state, legend: [{ mark: 'bad' as Mark, label: t.hMinus }], caption: t.hCaption };
}

/* ------------------------------------------------------------------ counterexample: zeta instead of WHT */

export function counterexample(lang: Lang) {
	const t = T[lang];
	const za = zeta(EA);
	const zb = zeta(EB);
	const prod = za.map((x, i) => x * zb[i]);
	const orc = mobius(prod);
	const xc = xorBrute(EA, EB);
	const cells = [EA, EB, za, zb, prod, orc, xc];
	const marks: Record<string, Mark> = {};
	for (let i = 0; i < N; i++) {
		marks[`5,${i}`] = 'bad';
		marks[`6,${i}`] = 'done';
	}
	const state: DpTableState = {
		cells,
		rowHeaders: ['a', 'b', 'ζa', 'ζb', 'ζa·ζb', 'μ(ζa·ζb)', 'xor'],
		colHeaders: cols,
		corner: 'mask',
		marks,
	};
	return {
		state,
		legend: [
			{ mark: 'bad' as Mark, label: t.cxWrong },
			{ mark: 'done' as Mark, label: t.cxRight },
		],
		caption: t.cxCaption,
		za,
		zb,
		prod,
		orc,
		xc,
		orBrute: orBrute(EA, EB),
	};
}

/* ------------------------------------------------------------------ subset convolution figures */

export function subsetFigures(lang: Lang) {
	const t = T[lang];
	const sc = subsetConvolution(EA, EB);
	const sub = (r: number) => '₀₁₂₃'[r];
	// figure 1: zeta of the rank layers of a and b
	const m1: Record<string, Mark> = {};
	for (let r = 0; r <= sc.k; r++)
		for (let m = 0; m < N; m++)
			if (r > popcount(m)) {
				m1[`${r},${m}`] = 'muted';
				m1[`${r + sc.k + 1},${m}`] = 'muted';
			}
	const layers: DpTableState = {
		cells: [...sc.fa, ...sc.fb],
		rowHeaders: [...sc.fa.map((_, r) => `â${sub(r)}`), ...sc.fb.map((_, r) => `b̂${sub(r)}`)],
		colHeaders: cols,
		corner: 'mask',
		marks: m1,
	};
	// figure 2: rank products (as stored by the template), Moebius, the diagonal
	const m2: Record<string, Mark> = {};
	for (let r = 0; r <= sc.k; r++)
		for (let m = 0; m < N; m++) {
			if (r < popcount(m)) m2[`${r},${m}`] = 'muted';
			m2[`${r + sc.k + 1},${m}`] = r === popcount(m) ? 'done' : 'muted';
		}
	const products: DpTableState = {
		cells: [...sc.hTemplate.map((row, r) => row.map((x, m) => (r < popcount(m) ? '·' : x))), ...sc.back.map((row, r) => row.map((x, m) => (r === popcount(m) ? x : '·'))), sc.c],
		rowHeaders: [...sc.h.map((_, r) => `ĥ${sub(r)}`), ...sc.back.map((_, r) => `μĥ${sub(r)}`), 'c'],
		colHeaders: cols,
		corner: 'mask',
		marks: m2,
		path: sc.c.map((_, m) => [2 * (sc.k + 1), m] as const),
	};
	return {
		...sc,
		layers,
		products,
		l1: { legend: [{ mark: 'muted' as Mark, label: t.s1Zero }], caption: t.s1Caption },
		l2: {
			legend: [
				{ mark: 'muted' as Mark, label: t.s2Skip },
				{ mark: 'done' as Mark, label: t.s2Read },
			],
			caption: t.s2Caption,
		},
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/** Operation counts and memory at the real limits (N = bits). */
export function scaleNumbers() {
	const rows = [10, 16, 20, 24].map((B) => {
		const n = 2 ** B;
		const brutePairs = n * n; // xor: every pair
		const bfly = 3 * B * (n / 2); // three transforms, n/2 butterflies per bit
		const subsetBrute = 3 ** B; // every (S, T ⊆ S)
		// ranked zeta: 2 arrays x (B+1) layers x B bits x n/2 additions, Moebius (B+1) layers, rank product as in the template
		let prod = 0;
		for (let p = 0; p <= B; p++) {
			const masks = binom(B, p);
			let perMask = 0;
			for (let r = p; r <= B; r++) perMask += Math.max(0, 2 * p - r + 1);
			prod += masks * perMask;
		}
		const ranked = 3 * (B + 1) * B * (n / 2) + prod;
		return {
			B,
			n,
			brutePairs,
			bfly,
			subsetBrute,
			ranked,
			rankedProducts: prod,
			xorMem: 2 * n * 4,
			subsetMem: 2 * (B + 1) * n * 4,
		};
	});
	return rows;
}

function binom(n: number, k: number) {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
}

export const fmt = (x: number) => {
	if (x < 1e5) return String(x);
	const e = Math.floor(Math.log10(x));
	const m = x / 10 ** e;
	const sup = (k: number) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	return `${m.toFixed(1).replace(/\.0$/, '')}·10${sup(e)}`;
};

export { rowHeaders, FWHT_EXAMPLE };
