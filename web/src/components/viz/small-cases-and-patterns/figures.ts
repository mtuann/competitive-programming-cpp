/**
 * Static figures of the Small Cases And Patterns page (EN and VI), computed from knights.ts and
 * differences.ts. The difference-table step figures are steps of the visualizer itself, picked by message.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import { EXAMPLE, differenceTable, guessSteps } from './differences';
import { attackCounts, attackFormula, brutePairs, totalPairs, wrongAttacks } from './knights';

type Marks = Record<string, Mark | undefined>;
const ks = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const T = {
	en: {
		ovTitle: 'Two Knights, k = 1..8: brute force, then differences',
		ovRows: ['answer f(k)', 'all pairs', 'attacking a(k)', 'Δa', 'Δ²a', '4(k−1)(k−2)'],
		ovCaption: 'The brute force fills the first row. All pairs minus the answer gives a(k); its second differences are constant (8), so a(k) looks like a quadratic, 4(k−1)(k−2), the last row. The proof that it is exactly that comes later.',
		constant: 'constant row: the degree',
		guess: 'the guessed formula',
		data: 'printed by the brute force',
		boardTitle: (k: number) => `${k} × ${k}: how many cells a knight on each cell attacks`,
		boardCaption: (sum: number) => `The numbers add up to ${sum}; each attacking pair is counted once from each end, so there are ${sum / 2} attacking pairs.`,
		knight: 'a knight',
		attacked: 'the cells it attacks',
		tableTitle: 'the brute force table',
		tableRows: ['all pairs C(k², 2)', 'answer f(k)', 'a(k) = all − f(k)'],
		tableCaption: 'f(k) grows like k⁴ and is hard to read; the attacking pairs a(k) are small and easy to read.',
		split: 'the sequence to study',
		checkTitle: 'the guess against the brute force on new k',
		checkRows: ['brute a(k)', '4(k−1)(k−2)', 'brute f(k)', 'C(k², 2) − 4(k−1)(k−2)'],
		checkCaption: 'k = 9..12 were not used to make the guess, and all four agree. Still a conjecture: the proof is next.',
		agree: 'agrees with the brute force',
		boxTitle: 'one 2 × 3 box on a 4 × 4 board',
		boxCaption: (n: number, a: number) => `A 2 × 3 box holds exactly two attacking pairs, its two "diagonals" A–A and B–B. A 4 × 4 board has ${n / 2} boxes of 2 × 3 and ${n / 2} of 3 × 2: 2 · ${n} = ${a} attacking pairs.`,
		box: 'the box',
		pairA: 'pair A',
		pairB: 'pair B',
		wrongTitle: '4 × 4, brute force with |dr| + |dc| = 3',
		wrongCaption: (w: number, r: number) => `(0, 0) and (0, 3) are 3 apart in one row, not a knight move, but |dr| + |dc| = 3 counts them: ${w} "attacking" pairs instead of ${r}.`,
		notMove: 'counted, but not a knight move',
	},
	vi: {
		ovTitle: 'Two Knights, k = 1..8: vét cạn, rồi lấy hiệu',
		ovRows: ['đáp án f(k)', 'mọi cặp', 'cặp tấn công a(k)', 'Δa', 'Δ²a', '4(k−1)(k−2)'],
		ovCaption: 'Vét cạn điền hàng đầu. Lấy tổng số cặp trừ đáp án được a(k); hiệu bậc hai của nó là hằng (8), nên a(k) trông như một tam thức bậc hai, 4(k−1)(k−2), hàng cuối. Chứng minh nó đúng là như vậy nằm ở phần sau.',
		constant: 'hàng hằng: cho biết bậc',
		guess: 'công thức phỏng đoán',
		data: 'do chương trình vét cạn in ra',
		boardTitle: (k: number) => `${k} × ${k}: số ô bị con mã ở mỗi ô tấn công`,
		boardCaption: (sum: number) => `Tổng các số là ${sum}; mỗi cặp tấn công được đếm một lần từ mỗi đầu, nên có ${sum / 2} cặp tấn công.`,
		knight: 'một con mã',
		attacked: 'các ô nó tấn công',
		tableTitle: 'bảng kết quả vét cạn',
		tableRows: ['mọi cặp C(k², 2)', 'đáp án f(k)', 'a(k) = mọi cặp − f(k)'],
		tableCaption: 'f(k) tăng như k⁴ và khó nhìn ra quy luật; số cặp tấn công a(k) nhỏ và dễ đọc.',
		split: 'dãy cần nghiên cứu',
		checkTitle: 'phỏng đoán so với vét cạn ở các k mới',
		checkRows: ['a(k) vét cạn', '4(k−1)(k−2)', 'f(k) vét cạn', 'C(k², 2) − 4(k−1)(k−2)'],
		checkCaption: 'k = 9..12 không được dùng để đoán, và cả bốn giá trị đều khớp. Vẫn chỉ là giả thuyết: chứng minh ở bước sau.',
		agree: 'khớp với vét cạn',
		boxTitle: 'một hình chữ nhật 2 × 3 trên bàn 4 × 4',
		boxCaption: (n: number, a: number) => `Một hình 2 × 3 chứa đúng hai cặp tấn công, hai "đường chéo" A–A và B–B. Bàn 4 × 4 có ${n / 2} hình 2 × 3 và ${n / 2} hình 3 × 2: 2 · ${n} = ${a} cặp tấn công.`,
		box: 'hình chữ nhật đang xét',
		pairA: 'cặp A',
		pairB: 'cặp B',
		wrongTitle: '4 × 4, vét cạn với |dr| + |dc| = 3',
		wrongCaption: (w: number, r: number) => `(0, 0) và (0, 3) cách nhau 3 ô trên một hàng, không phải nước đi của mã, nhưng |dr| + |dc| = 3 vẫn đếm: ${w} cặp "tấn công" thay vì ${r}.`,
		notMove: 'bị đếm nhưng không phải nước mã',
	},
} as const;

/** Overview: the brute force row, the split into all pairs minus attacking pairs, its differences and the guess. */
export function overview(lang: Lang) {
	const t = T[lang];
	const k = ks(1, 8);
	const f = k.map((x) => brutePairs(x)[0]);
	const a = k.map((x) => brutePairs(x)[1]);
	const rows = differenceTable(a);
	const pad = (r: number[]) => [...r, ...Array(8 - r.length).fill('')];
	const marks: Marks = {};
	for (let i = 0; i < 8; i++) marks[`0,${i}`] = 'visited';
	for (let i = 0; i < 6; i++) marks[`4,${i}`] = 'done';
	for (let i = 0; i < 8; i++) marks[`5,${i}`] = 'candidate';
	return {
		matrix: {
			rows: [f, k.map(totalPairs), a, pad(rows[1]), pad(rows[2]), k.map(attackFormula)],
			rowHeaders: [...t.ovRows],
			colHeaders: k.map((x) => `k=${x}`),
			marks,
			title: t.ovTitle,
			caption: t.ovCaption,
			minScale: 0.6,
		},
		legend: [
			{ mark: 'visited' as Mark, label: t.data },
			{ mark: 'done' as Mark, label: t.constant },
			{ mark: 'candidate' as Mark, label: t.guess },
		],
		f,
		a,
		second: rows[2],
	};
}

/** Step 1: attack counts per cell on a k x k board, with one knight and its targets. */
export function boardFigure(lang: Lang, k = 4) {
	const t = T[lang];
	const counts = attackCounts(k);
	const sum = counts.flat().reduce((s, x) => s + x, 0);
	const marks: Marks = { '0,0': 'active', '1,2': 'candidate', '2,1': 'candidate' };
	return {
		matrix: { rows: counts, rowHeaders: ks(0, k - 1), colHeaders: ks(0, k - 1), marks, title: t.boardTitle(k), caption: t.boardCaption(sum) },
		legend: [
			{ mark: 'active' as Mark, label: t.knight },
			{ mark: 'candidate' as Mark, label: t.attacked },
		],
		sum,
	};
}

/** Step 2: the brute force table k = 1..8 and the split f(k) = C(k², 2) − a(k). */
export function tableFigure(lang: Lang) {
	const t = T[lang];
	const k = ks(1, 8);
	const marks: Marks = {};
	for (let i = 0; i < 8; i++) marks[`2,${i}`] = 'range';
	return {
		matrix: {
			rows: [k.map(totalPairs), k.map((x) => brutePairs(x)[0]), k.map((x) => brutePairs(x)[1])],
			rowHeaders: [...t.tableRows],
			colHeaders: k.map((x) => `k=${x}`),
			marks,
			title: t.tableTitle,
			caption: t.tableCaption,
			minScale: 0.6,
		},
		legend: [{ mark: 'range' as Mark, label: t.split }],
	};
}

/** Steps 3 and 4: indices of the visualizer's steps on the worked example, found by message. */
export function stepIndex() {
	const steps = collect(guessSteps(EXAMPLE));
	const idx = (msg: string, nth = 0) => {
		let seen = 0;
		for (let i = 0; i < steps.length; i++) if (steps[i].msg === msg && seen++ === nth) return i;
		throw new Error(`no step ${msg} #${nth}`);
	};
	return { total: steps.length, row1: idx('notConst', 1), constant: idx('constant') };
}
export const exampleSteps = () => collect(guessSteps(EXAMPLE));

/** Step 5: the guess on k = 9..12 against the brute force. */
export function checkFigure(lang: Lang) {
	const t = T[lang];
	const k = ks(9, 12);
	const rows = [k.map((x) => brutePairs(x)[1]), k.map(attackFormula), k.map((x) => brutePairs(x)[0]), k.map((x) => totalPairs(x) - attackFormula(x))];
	const marks: Marks = {};
	for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) if (rows[r - (r % 2)][i] === rows[r - (r % 2) + 1][i]) marks[`${r},${i}`] = 'done';
	return {
		matrix: { rows, rowHeaders: [...t.checkRows], colHeaders: k.map((x) => `k=${x}`), marks, title: t.checkTitle, caption: t.checkCaption },
		legend: [{ mark: 'done' as Mark, label: t.agree }],
		rows,
	};
}

/** Step 6 (the proof): a 2 x 3 box on a 4 x 4 board with its two attacking pairs. */
export function boxFigure(lang: Lang) {
	const t = T[lang];
	const k = 4;
	const rows: string[][] = Array.from({ length: k }, () => Array(k).fill(''));
	const marks: Marks = {};
	for (let r = 1; r <= 2; r++) for (let c = 0; c <= 2; c++) marks[`${r},${c}`] = 'range';
	rows[1][0] = rows[2][2] = 'A';
	rows[1][2] = rows[2][0] = 'B';
	marks['1,0'] = marks['2,2'] = 'active';
	marks['1,2'] = marks['2,0'] = 'candidate';
	const nBoxes = 2 * (k - 1) * (k - 2);
	return {
		matrix: { rows, rowHeaders: ks(0, k - 1), colHeaders: ks(0, k - 1), marks, title: t.boxTitle, caption: t.boxCaption(nBoxes, 2 * nBoxes) },
		legend: [
			{ mark: 'range' as Mark, label: t.box },
			{ mark: 'active' as Mark, label: t.pairA },
			{ mark: 'candidate' as Mark, label: t.pairB },
		],
		nBoxes,
	};
}

/** Wrong Reasoning 3: the |dr| + |dc| = 3 brute force counts a pair in one row. */
export function wrongBruteFigure(lang: Lang) {
	const t = T[lang];
	const k = 4;
	const rows: string[][] = Array.from({ length: k }, () => Array(k).fill(''));
	rows[0][0] = rows[0][3] = '?';
	const wrong = brutePairs(k, wrongAttacks)[1];
	const right = brutePairs(k)[1];
	return {
		matrix: { rows, rowHeaders: ks(0, k - 1), colHeaders: ks(0, k - 1), marks: { '0,0': 'bad', '0,3': 'bad' } as Marks, title: t.wrongTitle, caption: t.wrongCaption(wrong, right) },
		legend: [{ mark: 'bad' as Mark, label: t.notMove }],
		wrong,
		right,
	};
}

/** Legends of the two difference-table step figures (row 1 checked and rejected; row 2 constant). */
export function stepLegend(lang: Lang, which: 'row1' | 'constant') {
	const L = {
		en: { range: 'row being checked', visited: 'its first entry', bad: 'an entry that breaks "constant"', done: 'constant row: the guessed degree' },
		vi: { range: 'hàng đang kiểm tra', visited: 'phần tử đầu của hàng', bad: 'phần tử phá vỡ tính hằng', done: 'hàng hằng: bậc phỏng đoán' },
	}[lang];
	return which === 'row1'
		? [
				{ mark: 'range' as Mark, label: L.range },
				{ mark: 'visited' as Mark, label: L.visited },
				{ mark: 'bad' as Mark, label: L.bad },
			]
		: [{ mark: 'done' as Mark, label: L.done }];
}
