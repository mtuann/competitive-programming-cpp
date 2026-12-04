/**
 * Models, visualizer steps and static figures of the Quantum Algorithms page (dp-table engine).
 * - groverSteps runs grover_state of templates/advanced/grover-simulator.cpp one HALF-ITERATION per step
 *   (oracle, then diffusion): row r of the table holds the 2^n amplitudes after that half-iteration, plus the
 *   probability of measuring a marked state.
 * - djTable draws the Deutsch-Jozsa circuit of templates/advanced/deutsch-jozsa-simulator.cpp on one truth table.
 * Pure TypeScript; quantum-algorithms.test.ts checks the models against the closed forms and asserts every number
 * the page prints.
 */
import { collect, type Lang, type Messages, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/advanced/grover-simulator.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const GROVER_CODE = extractBlock(template, 'vector<double> grover_state(');

/* ------------------------------------------------------------------ plain models */

/** H on every qubit (the Walsh-Hadamard butterfly of hadamard_all). */
export function hadamardAll(v: number[]): number[] {
	const a = v.slice();
	const r = Math.SQRT1_2;
	for (let len = 1; len < a.length; len <<= 1)
		for (let i = 0; i < a.length; i += 2 * len)
			for (let j = i; j < i + len; j++) {
				const x = a[j];
				const y = a[j + len];
				a[j] = (x + y) * r;
				a[j + len] = (x - y) * r;
			}
	return a;
}

/** Deutsch-Jozsa: H^n |0>, phase oracle, H^n; returns the state after each layer. */
export function deutschJozsa(f: number[]) {
	const start = f.map((_, x) => (x === 0 ? 1 : 0));
	const h1 = hadamardAll(start);
	const ph = h1.map((a, x) => (f[x] ? -a : a));
	const out = hadamardAll(ph);
	return { h1, ph, out, probZero: out[0] * out[0] };
}

/** One Grover iteration: flip the marked signs, then a -> 2 * mean - a. Returns [after oracle, after diffusion]. */
export function groverIteration(a: number[], marked: boolean[]): [number[], number[]] {
	const o = a.map((v, x) => (marked[x] ? -v : v));
	const mean = o.reduce((s, v) => s + v, 0) / o.length;
	return [o, o.map((v) => 2 * mean - v)];
}

export function groverState(marked: boolean[], k: number): number[] {
	let a = marked.map(() => 1 / Math.sqrt(marked.length));
	for (let i = 0; i < k; i++) a = groverIteration(a, marked)[1];
	return a;
}

export const successProbability = (a: number[], marked: boolean[]) => a.reduce((s, v, x) => s + (marked[x] ? v * v : 0), 0);
export const groverTheta = (N: number, M: number) => Math.asin(Math.sqrt(M / N));
export const closedForm = (N: number, M: number, k: number) => Math.sin((2 * k + 1) * groverTheta(N, M)) ** 2;
export function optimalIterations(N: number, M: number): number {
	if (M === 0) return 0;
	if (2 * M === N) return 1;
	return Math.floor(Math.PI / (4 * groverTheta(N, M)));
}

/** The order of a modulo N (gcd(a, N) = 1), by brute force: the classical stand-in for Shor's quantum part. */
export function order(a: number, N: number): number {
	let x = a % N;
	let r = 1;
	while (x !== 1) (x = (x * a) % N), r++;
	return r;
}
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export function powMod(a: number, e: number, N: number): number {
	let r = 1 % N;
	let b = a % N;
	for (; e > 0; e >>= 1, b = (b * b) % N) if (e & 1) r = (r * b) % N;
	return r;
}
/** Shor's classical post-processing: from the order r of a, the factors gcd(a^(r/2) -+ 1, N), or null when r is odd or a^(r/2) = -1. */
export function shorSplit(a: number, N: number): [number, number] | null {
	const g = gcd(a, N);
	if (g !== 1) return [g, N / g];
	const r = order(a, N);
	if (r % 2 === 1) return null;
	const h = powMod(a, r / 2, N);
	if (h === N - 1) return null;
	return [gcd(h - 1, N), gcd(h + 1, N)];
}

/* ------------------------------------------------------------------ visualizer: Grover */

export const messages: Messages = {
	en: {
		init: 'N = {N} states, marked {marked}. H on every qubit gives the uniform superposition: every amplitude is 1/√{N} = {amp}. Measuring now finds a marked state with probability {p} = M/N.',
		oracle: 'Iteration {it}, oracle: ONE query flips the sign of every marked amplitude ({flipped}). Probabilities do not change yet: P = {p}.',
		diffuse: 'Iteration {it}, diffusion: the mean of the row above is {mean}; every amplitude a becomes 2·mean − a. The marked amplitudes grow, the others shrink: P = {p}.',
		done: 'After k = {k} iteration(s): P = {p}, equal to sin²((2k + 1)θ) with θ = asin(√(M/N)) = {deg}°. The best k is floor(π / (4θ)) = {kopt}; more iterations overshoot.',
	},
	vi: {
		init: 'N = {N} trạng thái, đánh dấu {marked}. Cổng H trên mọi qubit tạo chồng chập đều: mọi biên độ bằng 1/√{N} = {amp}. Đo ngay lúc này ra trạng thái được đánh dấu với xác suất {p} = M/N.',
		oracle: 'Vòng lặp {it}, oracle: MỘT truy vấn đổi dấu mọi biên độ được đánh dấu ({flipped}). Xác suất chưa đổi: P = {p}.',
		diffuse: 'Vòng lặp {it}, khuếch tán: trung bình của hàng trên là {mean}; mỗi biên độ a thành 2·trung bình − a. Biên độ được đánh dấu tăng, các biên độ khác giảm: P = {p}.',
		done: 'Sau k = {k} vòng lặp: P = {p}, đúng bằng sin²((2k + 1)θ) với θ = asin(√(M/N)) = {deg}°. Số vòng tốt nhất là floor(π / (4θ)) = {kopt}; lặp thêm thì vượt quá đích.',
	},
};

export const HEAD = {
	en: { start: 'start', oracle: 'oracle', diffuse: 'diffusion', corner: 'step \\ |x⟩', p: 'P(marked)', f: 'f(x)', h1: 'H, then oracle', out: 'H again' },
	vi: { start: 'ban đầu', oracle: 'oracle', diffuse: 'khuếch tán', corner: 'bước \\ |x⟩', p: 'P(đánh dấu)', f: 'f(x)', h1: 'H rồi oracle', out: 'H lần nữa' },
} satisfies Record<Lang, Record<string, string>>;

export const fmt = (v: number) => {
	const s = v.toFixed(4);
	return s === '-0.0000' ? '0.0000' : s;
};
export const ket = (x: number, n: number) => `|${x.toString(2).padStart(n, '0')}⟩`;

/** The page's example: n = 3, marked {5}, three iterations (one past the best k = 2). */
export const GROVER_EXAMPLE = { n: 3, marked: [5], k: 3 };

export function* groverSteps(n: number, markedList: number[], k: number, lang: Lang = 'en', code = GROVER_CODE): Generator<Step<DpTableState>> {
	const H = HEAD[lang];
	const line = lineFinder(code);
	const N = 2 ** n;
	const marked = Array.from({ length: N }, (_, x) => markedList.includes(x));
	const M = marked.filter(Boolean).length;
	const colHeaders = [...Array.from({ length: N }, (_, x) => ket(x, n)), H.p];
	const rows: (string | number)[][] = [];
	const rowHeaders: string[] = [];
	const push = (a: number[], head: string) => {
		rows.push([...a.map(fmt), successProbability(a, marked).toFixed(4)]);
		rowHeaders.push(head);
	};
	const state = (marks: Record<string, Mark>): DpTableState => {
		for (let r = 0; r < rows.length; r++) for (let x = 0; x < N; x++) if (marked[x] && !marks[`${r},${x}`]) marks[`${r},${x}`] = 'candidate';
		return { cells: rows.map((r) => r.slice()), rowHeaders: rowHeaders.slice(), colHeaders, corner: H.corner, marks, arrows: [] };
	};
	let a = marked.map(() => 1 / Math.sqrt(N));
	push(a, H.start);
	const mk = markedList.map((x) => ket(x, n)).join(', ') || '∅';
	yield {
		state: state({}),
		line: line('vector<double> amp(N, 1.0 / sqrt((double)N));'),
		msg: 'init',
		vars: { it: 0, P: fmt(successProbability(a, marked)) },
		args: { N, marked: mk, amp: fmt(a[0]), p: fmt(M / N) },
	};
	for (let it = 1; it <= k; it++) {
		const [o, d] = groverIteration(a, marked);
		push(o, `${H.oracle} ${it}`);
		const r = rows.length - 1;
		const marks: Record<string, Mark> = {};
		for (let x = 0; x < N; x++) if (marked[x]) marks[`${r},${x}`] = 'bad';
		yield {
			state: state(marks),
			line: line('if (marked[x]) amp[x] = -amp[x];  // oracle'),
			msg: 'oracle',
			vars: { it, P: fmt(successProbability(o, marked)) },
			args: { it, flipped: M ? `${M}` : '0', p: fmt(successProbability(o, marked)) },
		};
		const mean = o.reduce((s, v) => s + v, 0) / N;
		push(d, `${H.diffuse} ${it}`);
		const marks2: Record<string, Mark> = {};
		for (let x = 0; x < N; x++) marks2[`${r + 1},${x}`] = 'active';
		yield {
			state: state(marks2),
			line: line('amp[y] = twice_mean - amp[y];'),
			msg: 'diffuse',
			vars: { it, mean: fmt(mean), P: fmt(successProbability(d, marked)) },
			args: { it, mean: fmt(mean), p: fmt(successProbability(d, marked)) },
		};
		a = d;
	}
	// final step: the row with the highest P in green
	const ps = rows.map((r) => Number(r[N]));
	const best = ps.indexOf(Math.max(...ps));
	const marks: Record<string, Mark> = { [`${best},${N}`]: 'done' };
	yield {
		state: state(marks),
		line: line('return amp;'),
		msg: 'done',
		vars: { it: k, P: fmt(successProbability(a, marked)) },
		args: { k, p: fmt(successProbability(a, marked)), deg: ((groverTheta(N, M) * 180) / Math.PI).toFixed(2), kopt: optimalIterations(N, M) },
	};
}

/* ------------------------------------------------------------------ static figures */

const T = {
	en: {
		ov: 'Grover on N = 8 states with |101⟩ (= 5) marked, three iterations. Each iteration is one oracle query (red: signs flipped) and one diffusion (every amplitude a becomes 2·mean − a). The probability of measuring the marked state goes 0.125 → 0.781 → 0.945 → 0.330: the best is k = 2 = floor(π/(4θ)), and a third iteration overshoots.',
		djConst: 'Deutsch–Jozsa on the constant f = 0 (n = 3): after the oracle all 8 amplitudes are still +0.3536, and the second H layer sends everything back to |000⟩: probability 1.',
		djBal: 'Deutsch–Jozsa on the balanced f = 0 0 0 0 1 1 1 1 (n = 3): half the signs flip, the second H layer cancels the amplitude of |000⟩ exactly, and all of it lands on |100⟩ (f(x) = x · 100, as Bernstein–Vazirani predicts).',
		marked: 'a marked state',
		flipped: 'sign flipped by the oracle',
		diffused: 'reflected about the mean: 2·mean − a',
		best: 'highest success probability',
		djFlip: 'sign (−1)^f(x) = −1',
		djOut: 'measured with probability 1',
	},
	vi: {
		ov: 'Grover trên N = 8 trạng thái, đánh dấu |101⟩ (= 5), ba vòng lặp. Mỗi vòng là một truy vấn oracle (đỏ: đổi dấu) và một bước khuếch tán (mỗi biên độ a thành 2·trung bình − a). Xác suất đo được trạng thái đánh dấu đi từ 0.125 → 0.781 → 0.945 → 0.330: tốt nhất là k = 2 = floor(π/(4θ)), vòng thứ ba thì vượt quá đích.',
		djConst: 'Deutsch–Jozsa với hàm hằng f = 0 (n = 3): sau oracle cả 8 biên độ vẫn là +0.3536, lớp H thứ hai đưa toàn bộ về |000⟩: xác suất 1.',
		djBal: 'Deutsch–Jozsa với hàm cân bằng f = 0 0 0 0 1 1 1 1 (n = 3): một nửa số dấu bị đổi, lớp H thứ hai triệt tiêu đúng biên độ của |000⟩, và toàn bộ dồn vào |100⟩ (f(x) = x · 100, đúng như Bernstein–Vazirani dự đoán).',
		marked: 'trạng thái được đánh dấu',
		flipped: 'bị oracle đổi dấu',
		diffused: 'phản xạ qua trung bình: 2·trung bình − a',
		best: 'xác suất thành công cao nhất',
		djFlip: 'dấu (−1)^f(x) = −1',
		djOut: 'đo được với xác suất 1',
	},
} satisfies Record<Lang, Record<string, string>>;

export const groverFigureSteps = (lang: Lang = 'en') => collect(groverSteps(GROVER_EXAMPLE.n, GROVER_EXAMPLE.marked, GROVER_EXAMPLE.k, lang));

export function groverLegend(lang: Lang, withBest = false) {
	const t = T[lang];
	return [
		{ mark: 'candidate' as Mark, label: t.marked },
		{ mark: 'bad' as Mark, label: t.flipped },
		{ mark: 'active' as Mark, label: t.diffused },
		...(withBest ? [{ mark: 'done' as Mark, label: t.best }] : []),
	];
}

/** Overview: the finished run of the example, every oracle row red on the marked column, best P in green. */
export function overview(lang: Lang) {
	const S = groverFigureSteps(lang);
	const last = S[S.length - 1].state;
	const N = 2 ** GROVER_EXAMPLE.n;
	const marks: Record<string, Mark> = {};
	last.cells.forEach((_, r) => {
		for (const x of GROVER_EXAMPLE.marked) marks[`${r},${x}`] = r % 2 === 1 ? 'bad' : 'candidate';
	});
	const ps = last.cells.map((r) => Number(r[N]));
	marks[`${ps.indexOf(Math.max(...ps))},${N}`] = 'done';
	return {
		state: { ...last, marks } as DpTableState,
		legend: [
			{ mark: 'candidate' as Mark, label: T[lang].marked },
			{ mark: 'bad' as Mark, label: T[lang].flipped },
			{ mark: 'done' as Mark, label: T[lang].best },
		],
		caption: T[lang].ov,
	};
}

/** Deutsch-Jozsa on one truth table: rows f(x), after H + oracle, after H again. */
export function djTable(f: number[], lang: Lang) {
	const H = HEAD[lang];
	const n = Math.log2(f.length);
	const { ph, out } = deutschJozsa(f);
	const marks: Record<string, Mark> = {};
	f.forEach((v, x) => {
		if (v) marks[`1,${x}`] = 'bad';
		if (Math.abs(out[x]) > 0.999) marks[`2,${x}`] = 'done';
	});
	const state: DpTableState = {
		cells: [f.map(String), ph.map(fmt), out.map(fmt)],
		rowHeaders: [H.f, H.h1, H.out],
		colHeaders: f.map((_, x) => ket(x, n)),
		corner: H.corner,
		marks,
		arrows: [],
	};
	return state;
}

export const DJ_CONSTANT = [0, 0, 0, 0, 0, 0, 0, 0];
export const DJ_BALANCED = [0, 0, 0, 0, 1, 1, 1, 1];

export function djFigures(lang: Lang) {
	const t = T[lang];
	const legend = [
		{ mark: 'bad' as Mark, label: t.djFlip },
		{ mark: 'done' as Mark, label: t.djOut },
	];
	return {
		constant: { state: djTable(DJ_CONSTANT, lang), caption: t.djConst, legend },
		balanced: { state: djTable(DJ_BALANCED, lang), caption: t.djBal, legend },
	};
}
