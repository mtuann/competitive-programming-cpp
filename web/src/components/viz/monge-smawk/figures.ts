/**
 * Static figures and printed numbers of the Monge / SMAWK page (EN and VI import the same functions).
 * Step figures are steps of smawkSteps / dncSteps (the template's lines) picked by message and variables;
 * the overview (the motivating problem's band matrix), the 2 x 2 test and the counterexample are hand-built
 * dp-table states computed from the model. figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';
import { bandMatrix, COUNTER, dncMinima, dncSteps, EXAMPLE, SAMPLE, scanMinima, smawkSteps } from './monge';

export const smawkFigSteps = (): Step<DpTableState>[] => collect(smawkSteps(EXAMPLE));
export const dncFigSteps = (): Step<DpTableState>[] => collect(dncSteps(EXAMPLE));

/** Indices of the step figures. */
export function stepIndex(S: Step<DpTableState>[] = smawkFigSteps(), D: Step<DpTableState>[] = dncFigSteps()) {
	const find = (T: Step<DpTableState>[], pred: (s: Step<DpTableState>) => boolean) => T.findIndex(pred);
	const findLast = (T: Step<DpTableState>[], pred: (s: Step<DpTableState>) => boolean) => T.map((s, i) => (pred(s) ? i : -1)).filter((i) => i >= 0).at(-1) ?? -1;
	return {
		/** D&C: middle row 2 found (minimum column 3). */
		dncFirst: find(D, (s) => s.msg === 'dfound' && s.vars?.mid === 2),
		/** D&C: row 3 found inside columns 3..7. */
		dncRow3: find(D, (s) => s.msg === 'dfound' && s.vars?.mid === 3),
		/** SMAWK level 0: column 1 pops column 0 in row 0. */
		pop0: find(S, (s) => s.msg === 'pop' && s.vars?.depth === 0 && s.vars?.top === 0),
		/** SMAWK level 0: column 6 discarded. */
		discard6: find(S, (s) => s.msg === 'discard' && s.vars?.depth === 0 && s.vars?.c === 6),
		/** SMAWK level 0: column 7 pops 4 (after 5); the step that pushes 7. */
		push7: find(S, (s) => s.msg === 'push' && s.vars?.depth === 0 && String(s.vars?.stack).endsWith('7')),
		/** Back at level 0: odd rows 1 and 3 know their minima. */
		receive0: findLast(S, (s) => s.msg === 'receive' && s.vars?.depth === 0),
		/** The final state. */
		end: S.length - 1,
	};
}

/** Overview: the band matrix of the Library Checker sample, row minima in green = the answer c. */
export function overview(lang: Lang): { state: DpTableState; caption: string } {
	const M = bandMatrix(SAMPLE.a, SAMPLE.b);
	const muted: Cell[] = [];
	const path: Cell[] = [];
	M.forEach((row, k) => {
		let best = -1;
		row.forEach((v, j) => {
			if (v === null) muted.push([k, j]);
			else if (best < 0 || v < (row[best] as number)) best = j;
		});
		path.push([k, best]);
	});
	const caption = {
		en: `Row k, column j holds b[j] + a[k − j] (∞ outside 0 ≤ k − j < 4). c[k] is the minimum of row k (green): c = [${SAMPLE.c.join(', ')}]. The green cells never move left as k grows: that staircase is what SMAWK exploits.`,
		vi: `Hàng k, cột j chứa b[j] + a[k − j] (∞ ngoài 0 ≤ k − j < 4). c[k] là giá trị nhỏ nhất của hàng k (xanh lá): c = [${SAMPLE.c.join(', ')}]. Các ô xanh không bao giờ lùi sang trái khi k tăng: chính "bậc thang" đó là thứ SMAWK khai thác.`,
	}[lang];
	return {
		state: {
			cells: M.map((row) => row.map((v) => (v === null ? '∞' : v))),
			rowHeaders: M.map((_, k) => k),
			colHeaders: SAMPLE.b.map((_, j) => j),
			corner: 'k \\ j',
			title: `a = [${SAMPLE.a.join(', ')}], b = [${SAMPLE.b.join(', ')}]`,
			muted,
			path,
		},
		caption,
	};
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'row minimum = c[k]' },
				{ mark: 'muted', label: 'outside the band: ∞' },
			]
		: [
				{ mark: 'done', label: 'cực tiểu hàng = c[k]' },
				{ mark: 'muted', label: 'ngoài dải: ∞' },
			];
}

/** The 2 x 2 test on the worked example: rows 1, 2 and columns 2, 3. */
export const TEST = { i: 1, j: 2 };
export function mongeTest(lang: Lang): { state: DpTableState; caption: string } {
	const { i, j } = TEST;
	const A = EXAMPLE;
	const main = A[i][j] + A[i + 1][j + 1];
	const anti = A[i][j + 1] + A[i + 1][j];
	const caption = {
		en: `The 2 × 2 test on rows ${i}, ${i + 1} and columns ${j}, ${j + 1}: blue diagonal ${A[i][j]} + ${A[i + 1][j + 1]} = ${main} ≤ purple anti-diagonal ${A[i][j + 1]} + ${A[i + 1][j]} = ${anti}. It holds for every pair of adjacent rows and columns, so the matrix is Monge.`,
		vi: `Phép thử 2 × 2 trên hàng ${i}, ${i + 1} và cột ${j}, ${j + 1}: đường chéo xanh dương ${A[i][j]} + ${A[i + 1][j + 1]} = ${main} ≤ đường chéo phụ tím ${A[i][j + 1]} + ${A[i + 1][j]} = ${anti}. Điều này đúng với mọi cặp hàng kề và cột kề, nên ma trận là Monge.`,
	}[lang];
	return {
		state: {
			cells: A.map((r) => [...r]),
			rowHeaders: [...A.keys()],
			colHeaders: [...A[0].keys()],
			corner: 'i \\ j',
			marks: { [`${i},${j}`]: 'visited', [`${i + 1},${j + 1}`]: 'visited', [`${i},${j + 1}`]: 'candidate', [`${i + 1},${j}`]: 'candidate' },
		},
		caption,
	};
}

export function mongeTestLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'visited', label: 'main diagonal (the smaller sum)' },
				{ mark: 'candidate', label: 'anti-diagonal' },
			]
		: [
				{ mark: 'visited', label: 'đường chéo chính (tổng nhỏ hơn)' },
				{ mark: 'candidate', label: 'đường chéo phụ' },
			];
}

/** Counterexample: a matrix that is not Monge; divide and conquer answers row 0 with column 0. */
export function counter(lang: Lang): { state: DpTableState; caption: string } {
	const A = COUNTER;
	const truth = scanMinima(A);
	const got = dncMinima(A).pos;
	const caption = {
		en: `Not Monge: rows 0, 1 and columns 0, 2 give ${A[0][0]} + ${A[1][2]} = ${A[0][0] + A[1][2]} > ${A[0][2]} + ${A[1][0]} = ${A[0][2] + A[1][0]}. The true minima are in columns [${truth.join(', ')}] (green); divide and conquer finds column ${got[1]} for the middle row 1, then searches row 0 only in columns 0..${got[1]} and returns ${A[0][got[0]]} (red) instead of ${A[0][truth[0]]}.`,
		vi: `Không phải Monge: hàng 0, 1 và cột 0, 2 cho ${A[0][0]} + ${A[1][2]} = ${A[0][0] + A[1][2]} > ${A[0][2]} + ${A[1][0]} = ${A[0][2] + A[1][0]}. Cực tiểu thật ở các cột [${truth.join(', ')}] (xanh lá); chia để trị tìm được cột ${got[1]} cho hàng giữa 1, rồi chỉ tìm hàng 0 trong cột 0..${got[1]} và trả về ${A[0][got[0]]} (đỏ) thay vì ${A[0][truth[0]]}.`,
	}[lang];
	const marks: Record<string, Mark> = {};
	truth.forEach((c, r) => (marks[`${r},${c}`] = 'done'));
	got.forEach((c, r) => {
		if (c !== truth[r]) marks[`${r},${c}`] = 'bad';
	});
	return {
		state: { cells: A.map((r) => [...r]), rowHeaders: [0, 1, 2], colHeaders: [0, 1, 2], corner: 'i \\ j', marks },
		caption,
	};
}

export function counterLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'true row minimum' },
				{ mark: 'bad', label: 'what divide and conquer returns' },
			]
		: [
				{ mark: 'done', label: 'cực tiểu hàng thật' },
				{ mark: 'bad', label: 'kết quả của chia để trị' },
			];
}

/** "Fits in 1 second?" table: H = n + m - 1 rows, W = m columns at n = m. */
export function scaleRows(): { n: number; brute: number; dnc: number; smawk: number }[] {
	return [10, 1000, 100000, 524288].map((n) => {
		const H = 2 * n - 1;
		const W = n;
		return { n, brute: n * n, dnc: Math.round(W * Math.ceil(Math.log2(H + 1)) + H), smawk: 2 * (H + W) };
	});
}
