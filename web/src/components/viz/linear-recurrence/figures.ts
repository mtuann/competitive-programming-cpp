/**
 * Static figures and computed numbers of the Linear Recurrence page (EN and VI share them).
 * Every number the page prints is computed here and asserted in matpow.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, companion, matPowSteps, matPowTrace, MOD, mul, type Mat } from './matpow';

const T = {
	en: {
		title: 'One step of Throwing Dice: S(6) = T · S(5)',
		row0: 'row 0: the recurrence (all six coefficients are 1)',
		shift: 'the 1s below the diagonal: shift the window down',
		state: 'S(5) = (f(5), …, f(0))',
		next: 'S(6): the new f(6) on top',
	},
	vi: {
		title: 'Một bước của Throwing Dice: S(6) = T · S(5)',
		row0: 'hàng 0: công thức truy hồi (cả sáu hệ số bằng 1)',
		shift: 'các số 1 dưới đường chéo: dịch cửa sổ xuống',
		state: 'S(5) = (f(5), …, f(0))',
		next: 'S(6): f(6) mới ở trên cùng',
	},
} satisfies Record<Lang, Record<string, string>>;

/** Throwing Dice: f(0..n) by the plain DP. */
export function diceTerms(n = 8): number[] {
	const f = [1];
	for (let s = 1; s <= n; s++) {
		let v = 0;
		for (let d = 1; d <= 6 && d <= s; d++) v += f[s - d];
		f.push(v);
	}
	return f;
}

export function diceCompanion(): number[][] {
	return Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (i === 0 ? 1 : j === i - 1 ? 1 : 0)));
}

/** Overview: the 6 x 6 companion matrix of Throwing Dice, then S(5) and S(6) as two extra columns. */
export function overview(lang: Lang) {
	const t = T[lang];
	const f = diceTerms(6);
	const Tm = diceCompanion();
	const S5 = [5, 4, 3, 2, 1, 0].map((i) => f[i]);
	const S6 = Tm.map((row) => row.reduce((s, x, j) => s + x * S5[j], 0));
	const rows = Tm.map((row, i) => [...row, S5[i], S6[i]]);
	const marks: Record<string, Mark | undefined> = {};
	for (let j = 0; j < 6; j++) marks[`0,${j}`] = 'active';
	for (let i = 1; i < 6; i++) marks[`${i},${i - 1}`] = 'visited';
	for (let i = 0; i < 6; i++) {
		marks[`${i},6`] = 'candidate';
		marks[`${i},7`] = 'done';
	}
	return {
		matrix: {
			rows,
			colHeaders: ['0', '1', '2', '3', '4', '5', 'S(5)', 'S(6)'],
			rowHeaders: ['0', '1', '2', '3', '4', '5'],
			marks,
			separatorBefore: 6,
			cellWidth: 34,
			caption: t.title,
		},
		legend: [
			{ mark: 'active' as Mark, label: t.row0 },
			{ mark: 'visited' as Mark, label: t.shift },
			{ mark: 'candidate' as Mark, label: t.state },
			{ mark: 'done' as Mark, label: t.next },
		],
		S5,
		S6,
	};
}

export const exampleSteps = () => collect(matPowSteps(EXAMPLE));

export function stepIndex() {
	const steps = exampleSteps();
	const all = (m: string) => steps.map((s, i) => (s.msg === m ? i : -1)).filter((i) => i >= 0);
	return {
		init: 0,
		firstMul: all('mul')[0],
		firstSquare: all('square')[0],
		skip: all('skip')[0],
		lastMul: all('mul').at(-1)!,
		waste: all('waste')[0],
		vec: steps.length - 1,
		total: steps.length,
	};
}

/** The bands of the worked example: e, bit, the power held by result and by base after each iteration. */
export function exampleBands() {
	const e0 = EXAMPLE.n - 1;
	const { iters } = matPowTrace(companion(1, 1), e0);
	let q = 0;
	let p = 1;
	return iters.map((it) => {
		if (it.bit) q += p;
		p *= 2;
		return { e: it.e, bit: it.bit, rPow: q, bPow: p, R: it.R.map((r) => r.map(Number)), B: it.B.map((r) => r.map(Number)) };
	});
}

const bitLength = (x: bigint) => x.toString(2).length;
const popcount = (x: bigint) => [...x.toString(2)].filter((c) => c === '1').length;

/** Matrix products done by mat_pow for exponent e: one squaring per bit, one product per set bit. */
export const productsFor = (e: bigint) => bitLength(e) + popcount(e);

/** How Far It Scales: Throwing Dice at n = 1e18 and dense k x k at the same n. */
export function scaleNumbers() {
	const e = 10n ** 18n - 5n; // Throwing Dice: T^(n - 5)
	const products = productsFor(e);
	const ks = [2, 6, 50, 100, 200];
	const rows = ks.map((k) => {
		const ops = products * k ** 3; // multiply-add-mod steps in operator*
		const matBytes = k * k * 8 + k * 24; // vector<vector<long long>>: data + one vector header per row
		return { k, ops, opsText: sci(ops), matBytes, fits: ops <= 2e8 };
	});
	return { e, bits: bitLength(e), ones: popcount(e), products, rows, bruteOps: 6e18 };
}

function sci(x: number): string {
	if (x < 1e5) return String(x);
	const exp = Math.floor(Math.log10(x));
	const m = x / 10 ** exp;
	return `${m.toFixed(1)}·10^${exp}`;
}

/** Fibonacci check: T^16 for the worked example (the wasted last squaring). */
export function fibPow(e: number): Mat {
	let R: Mat = [
		[1n, 0n],
		[0n, 1n],
	];
	for (let i = 0; i < e; i++) R = mul(R, companion(1, 1));
	return R;
}

export { MOD };

/** Non-homogeneous variant: f(i) = f(i-1) + f(i-2) + 1, f(0) = f(1) = 1, by DP and by the 3 x 3 matrix on (f(i), f(i-1), 1). */
export function nonHomogeneous(n = 7) {
	const dp = [1, 1];
	for (let i = 2; i <= n; i++) dp.push(dp[i - 1] + dp[i - 2] + 1);
	const T: Mat = [
		[1n, 1n, 1n],
		[1n, 0n, 0n],
		[0n, 0n, 1n],
	];
	const byMatrix = [1, 1];
	for (let i = 2; i <= n; i++) {
		let P: Mat = [
			[1n, 0n, 0n],
			[0n, 1n, 0n],
			[0n, 0n, 1n],
		];
		for (let s = 0; s < i - 1; s++) P = mul(P, T);
		const S = P.map((row) => row[0] * 1n + row[1] * 1n + row[2] * 1n); // S(1) = (f1, f0, 1) = (1, 1, 1)
		byMatrix.push(Number(S[0]));
	}
	return { dp, byMatrix };
}

/** Walks of length k in a small directed graph: (A^k)[u][v]. Graph: 1 -> 2, 2 -> 3, 3 -> 1, 1 -> 3. */
export function walkCount(k = 3) {
	const A: Mat = [
		[0n, 1n, 1n],
		[0n, 0n, 1n],
		[1n, 0n, 0n],
	];
	let P: Mat = [
		[1n, 0n, 0n],
		[0n, 1n, 0n],
		[0n, 0n, 1n],
	];
	for (let s = 0; s < k; s++) P = mul(P, A);
	// brute force: enumerate all walks of length k from vertex 0
	let brute = 0;
	const go = (u: number, left: number) => {
		if (left === 0) {
			if (u === 0) brute++;
			return;
		}
		for (let v = 0; v < 3; v++) if (A[u][v]) go(v, left - 1);
	};
	go(0, k);
	return { closed: Number(P[0][0]), brute };
}
