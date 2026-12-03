/**
 * Static figures and printed numbers of the Gaussian Elimination page (EN and VI import the same functions).
 * Step figures are states of gauss() on the worked example (EXAMPLE_ROWS mod 7), picked by message;
 * figures.test.ts asserts every number the page prints.
 */
import { collect, format, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { EXAMPLE_MOD, EXAMPLE_ROWS, gauss, gaussCellMarks, gaussRowMarks, messages, varNames, type GaussState } from './gaussian';

/** The code panel is not needed for figures: line numbers are not shown. */
export const steps = (): Step<GaussState>[] => collect(gauss(EXAMPLE_ROWS, EXAMPLE_MOD, ''));

export interface MatrixFigure {
	rows: number[][];
	rowHeaders: string[];
	colHeaders: string[];
	separatorBefore: number;
	marks: Record<string, Mark | undefined>;
	rowMarks: Record<number, Mark | undefined>;
	caption: string;
}

function figureOf(s: Step<GaussState>, lang: Lang, caption?: string): MatrixFigure {
	const a = s.state.a;
	const m = a[0].length - 1;
	return {
		rows: a,
		rowHeaders: a.map((_, i) => `R${i + 1}`),
		colHeaders: [...varNames(m), 'b'],
		separatorBefore: m,
		marks: gaussCellMarks(s.state),
		rowMarks: gaussRowMarks(s.state),
		caption: caption ?? format(messages[lang][s.msg], { ...(s.vars ?? {}), ...(s.args ?? {}) }),
	};
}

/** The six step figures, in page order. */
export function stepFigures(lang: Lang): MatrixFigure[] {
	const S = steps();
	const at = (msg: string, k = 0) => S.filter((s) => s.msg === msg)[k];
	return [at('swap'), at('normalize', 0), at('eliminate', 0), at('eliminate', 1), at('noPivot'), at('many')].map((s) => figureOf(s, lang));
}

/** Overview: the augmented matrix before and after elimination. */
export function overview(lang: Lang): { before: MatrixFigure; after: MatrixFigure } {
	const S = steps();
	const first = S[0];
	const last = S[S.length - 1];
	const before = figureOf(first, lang, lang === 'en' ? 'Before: [A | b] as read (mod 7).' : 'Trước: [A | b] như khi đọc vào (mod 7).');
	const after = figureOf(
		last,
		lang,
		lang === 'en'
			? 'After: pivots 1 in columns x and y (green), z has no pivot (free), R3 became 0 = 0. Read x = 3 − z, y = 4 − 2z; with z = 0: (3, 4, 0).'
			: 'Sau: phần tử trụ 1 ở cột x và y (xanh lá), z không có phần tử trụ (tự do), R3 thành 0 = 0. Đọc ra x = 3 − z, y = 4 − 2z; với z = 0: (3, 4, 0).',
	);
	after.marks = { ...after.marks, '0,2': 'candidate', '1,2': 'candidate', '2,0': 'muted', '2,1': 'muted', '2,2': 'muted', '2,3': 'muted' };
	return { before, after };
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'row or cell changing now' },
				{ mark: 'visited', label: 'pivot row used to eliminate' },
				{ mark: 'done', label: 'settled pivot / answer' },
				{ mark: 'bad', label: 'zero: no pivot here' },
			]
		: [
				{ mark: 'active', label: 'hàng hoặc ô đang thay đổi' },
				{ mark: 'visited', label: 'hàng trụ dùng để khử' },
				{ mark: 'done', label: 'phần tử trụ đã chốt / nghiệm' },
				{ mark: 'bad', label: 'số 0: không có trụ ở đây' },
			];
}

export function overviewLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'done', label: 'pivot (1) / value of a pivot variable' },
				{ mark: 'candidate', label: 'column of the free variable z' },
				{ mark: 'muted', label: 'zero row: 0 = 0, no contradiction' },
			]
		: [
				{ mark: 'done', label: 'phần tử trụ (1) / giá trị của biến trụ' },
				{ mark: 'candidate', label: 'cột của biến tự do z' },
				{ mark: 'muted', label: 'hàng 0: 0 = 0, không mâu thuẫn' },
			];
}

/** Multiply-mods of Gauss-Jordan on a full-rank n x m system whose pivots fall on the first columns (every factor nonzero). */
export function mulModCount(n: number, m: number): number {
	let total = 0;
	const r = Math.min(n, m);
	for (let col = 0; col < r; col++) total += (m + 1 - col) /* normalise */ + (n - 1) * (m + 1 - col) /* eliminate */;
	return total;
}
