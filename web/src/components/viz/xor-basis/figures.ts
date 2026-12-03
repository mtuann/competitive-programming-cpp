/**
 * Static figures and printed numbers of the XOR Basis page (EN and VI import the same functions).
 * Step figures are steps of xorBasisSteps (the template's insert / max_xor lines) on the worked example
 * 8, 2, 14, 12; the overview, the counterexample and the prefix-basis figure are bits states computed from the
 * model. figures.test.ts asserts every number the page prints.
 */
import { collect, format, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { BitRow, BitsState } from '../engines/bits/bits';
import { buildBasis, EXAMPLE, greedyMax, messages, prefixBasis, prefixMax, takeAll, xorBasisSteps } from './xorbasis';

export const steps = (): Step<BitsState>[] => collect(xorBasisSteps(EXAMPLE));

/** Indices of the step figures: 8 stored, 14 reduced by 8, 6 stored, the 12 chain ends at 0, take 6, skip 2. */
export function stepIndex(S: Step<BitsState>[] = steps()) {
	const all = (m: string) => S.map((s, i) => (s.msg === m ? i : -1)).filter((i) => i >= 0);
	const xors = all('xor');
	const stores = all('store');
	return {
		store8: stores[0],
		xor14: xors[0],
		store6: stores[2],
		dep12: all('dep')[0],
		take6: all('take')[1],
		skip2: all('skip')[0],
		end: S.length - 1,
	};
}

export const caption = (S: Step<BitsState>[], k: number, lang: Lang) => format(messages[lang][S[k].msg], { ...(S[k].vars ?? {}), ...(S[k].args ?? {}) });

const W = 4;
const pivotRow = (label: string, v: number, b: number, extra: Partial<BitRow> = {}): BitRow => ({ label, value: v, bitMarks: { [b]: 'active' }, ...extra });

/** Overview: the four inputs above, the basis they leave below (pivot bits amber), and the greedy maximum. */
export function overview(lang: Lang): { state: BitsState; caption: string } {
	const { basis } = buildBasis(EXAMPLE, W);
	const rows: BitRow[] = EXAMPLE.map((v, i) => ({ label: `a${i + 1}`, value: v }));
	let first = true;
	for (let b = W - 1; b >= 0; b--) {
		if (!basis[b]) continue;
		rows.push(pivotRow(`basis[${b}]`, basis[b], b, { result: first, setMark: 'done' }));
		first = false;
	}
	const best = greedyMax(basis);
	rows.push({ label: 'max', value: best, result: true, mark: 'done' });
	const caption = {
		en: `Inputs 8, 2, 14, 12 (top) and their XOR basis (bottom): one vector per leading bit, ${basis[3]}, ${basis[2]}, ${basis[1]}. The same 8 values (0, 2, 4, …, 14) are subset XORs of both lists; 12 added nothing. Greedy from the top gives the maximum ${best}.`,
		vi: `Bốn số 8, 2, 14, 12 (trên) và cơ sở XOR của chúng (dưới): mỗi bit dẫn đầu một vector, ${basis[3]}, ${basis[2]}, ${basis[1]}. Hai danh sách có cùng 8 giá trị XOR tập con (0, 2, 4, …, 14); số 12 không thêm gì. Tham lam từ bit cao cho giá trị lớn nhất ${best}.`,
	}[lang];
	return { state: { width: W, rows, weights: true }, caption };
}

/** Counterexample: XOR of every basis vector (12) against the greedy maximum (14). */
export function counterexample(lang: Lang): { state: BitsState; caption: string } {
	const { basis } = buildBasis(EXAMPLE, W);
	const all = takeAll(basis);
	const best = greedyMax(basis);
	const rows: BitRow[] = [
		pivotRow('basis[3]', basis[3], 3),
		pivotRow('basis[2]', basis[2], 2),
		pivotRow('basis[1]', basis[1], 1),
		{ label: lang === 'en' ? 'take all' : 'lấy hết', value: all, result: true, mark: 'bad', setMark: 'bad' },
		{ label: lang === 'en' ? 'greedy' : 'tham lam', value: best, mark: 'done', setMark: 'done' },
	];
	const caption = {
		en: `Taking every basis vector: 8 ^ 6 ^ 2 = ${all}. The last vector 2 turns bit 1 of 14 off. Greedy takes 2 only if the value grows, and keeps ${best}.`,
		vi: `Lấy mọi vector của cơ sở: 8 ^ 6 ^ 2 = ${all}. Vector cuối 2 tắt bit 1 của 14. Tham lam chỉ lấy 2 khi giá trị tăng, và giữ ${best}.`,
	}[lang];
	return { state: { width: W, rows, weights: false }, caption };
}

/** Prefix basis of a[1..4] = 8 2 14 12 with position tags, keeping the newest vector vs keeping the oldest. */
export function prefixFigure(lang: Lang, keepNewest: boolean): { state: BitsState; caption: string } {
	const { vec, pos } = prefixBasis(EXAMPLE, W, keepNewest);
	const l = 3;
	const rows: BitRow[] = [];
	for (let b = W - 1; b >= 0; b--) {
		if (!vec[b]) continue;
		const inRange = pos[b] >= l;
		rows.push({ label: `vec[${b}]`, value: vec[b], bitMarks: { [b]: 'active' }, muted: !inRange, cells: [pos[b]], cellMarks: [inRange ? 'done' : undefined] });
	}
	const got = prefixMax(EXAMPLE, W, l, 4, keepNewest);
	const truth = prefixMax(EXAMPLE, W, l, 4, true);
	const caption = keepNewest
		? {
				en: `Keep the newest: after a[1..4] the vectors carry positions ${pos[3]}, ${pos[2]}, ${pos[1]}. For l = ${l} use only pos ≥ ${l}: 12 and 2 give ${got}, the true maximum of {14, 12}.`,
				vi: `Giữ vector mới nhất: sau a[1..4] các vector mang vị trí ${pos[3]}, ${pos[2]}, ${pos[1]}. Với l = ${l} chỉ dùng pos ≥ ${l}: 12 và 2 cho ${got}, đúng bằng giá trị lớn nhất của {14, 12}.`,
			}[lang]
		: {
				en: `Keep the oldest (plain insert): positions ${pos[3]}, ${pos[2]}, ${pos[1]}. For l = ${l} only 6 survives and the answer is ${got}, not ${truth}: vector 8 came from a[1], so 14 and 12 were never stored with a recent tag.`,
				vi: `Giữ vector cũ nhất (chèn thường): vị trí ${pos[3]}, ${pos[2]}, ${pos[1]}. Với l = ${l} chỉ còn 6 và đáp án là ${got}, không phải ${truth}: vector 8 đến từ a[1], nên 14 và 12 không bao giờ được lưu với vị trí gần đây.`,
			}[lang];
	return { state: { width: W, rows, weights: false, cellHeaders: ['pos'] }, caption };
}

export function figureLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'visited', label: 'set bit (1)' },
				{ mark: 'active', label: 'pivot (leading) bit' },
				{ mark: 'done', label: 'basis / answer' },
				{ mark: 'bad', label: 'wrong result' },
			]
		: [
				{ mark: 'visited', label: 'bit bật (1)' },
				{ mark: 'active', label: 'bit chốt (bit dẫn đầu)' },
				{ mark: 'done', label: 'cơ sở / đáp án' },
				{ mark: 'bad', label: 'kết quả sai' },
			];
}
