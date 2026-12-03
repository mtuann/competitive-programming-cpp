/**
 * Static figures and printed numbers of the Bit-Parallelism page (EN and VI import the same functions).
 * Step figures are steps of bitsetSteps (the template's subset_sums / add_copies lines) on the worked example;
 * the overview (CSES sample), the splitting figure and the counterexample are hand-built bits states computed
 * from the model. bitset.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { BitRow, BitsState } from '../engines/bits/bits';
import { answer, bitsetSteps, EXAMPLE, maskOf, messages, pieces, powersOnly, SAMPLE_SIZES, subsetSums } from './bitset';

export const steps = (): Step<BitsState>[] => collect(bitsetSteps(EXAMPLE));

/** Indices of the step figures in steps(): the count, the four shift-ORs, the end. */
export function stepIndex(S: Step<BitsState>[] = steps()) {
	const shifts = S.map((s, i) => (s.msg === 'shift' || s.msg === 'shiftNone' ? i : -1)).filter((i) => i >= 0);
	return { count: 0, shift1: shifts[0], shift2: shifts[1], shift3: shifts[2], shift4: shifts[3], end: S.length - 1 };
}

/** Caption of step k in the page language. */
export function caption(S: Step<BitsState>[], k: number, lang: Lang): string {
	const s = S[k];
	return messages[lang][s.msg].replace(/\{(\w+)\}/g, (_, v) => String({ ...(s.vars ?? {}), ...(s.args ?? {}) }[v] ?? `{${v}}`));
}

const fresh = (before: number, after: number, width: number, mark: Mark = 'candidate'): Record<number, Mark> => {
	const m: Record<number, Mark> = {};
	for (let x = 0; x < width; x++) if (((after & ~before) >> x) & 1) m[x] = mark;
	return m;
};

/** Overview: the CSES sample, sizes 4 and 1, n = 5: two shift-ORs give 10011. */
export function overview(lang: Lang): { state: BitsState; caption: string } {
	const [a, b] = SAMPLE_SIZES;
	const width = 6;
	const r0 = 1;
	const r1 = r0 | (r0 << a);
	const r2 = r1 | (r1 << b);
	const rows: BitRow[] = [
		{ label: 'reach', value: r0, note: '' },
		{ label: `reach << ${a}`, value: r0 << a, note: '' },
		{ label: `reach | …`, value: r1, note: '', result: true, bitMarks: fresh(r0, r1, width) },
		{ label: `reach << ${b}`, value: r1 << b, note: '' },
		{ label: `reach | …`, value: r2, note: '', result: true, bitMarks: fresh(r1, r2, width) },
	];
	const out = answer(SAMPLE_SIZES, 5);
	const caption = {
		en: `Sample: components of sizes ${a} and ${b}. Bit x = "exactly x children can go". Start with only sum 0; each component shifts the row left by its size and ORs it in. Final row: sums 0, 1, 4, 5; bits 1..5 give ${out}. In memory the row is one 64-bit word, so one shift and one OR update 64 sums at once.`,
		vi: `Ví dụ mẫu: hai thành phần cỡ ${a} và ${b}. Bit x = "đúng x bạn có thể đi". Ban đầu chỉ có tổng 0; mỗi thành phần dịch hàng sang trái đúng bằng cỡ của nó rồi OR vào. Hàng cuối: các tổng 0, 1, 4, 5; bit 1..5 cho ${out}. Trong bộ nhớ cả hàng nằm trong một từ 64 bit, nên một phép dịch và một phép OR cập nhật 64 tổng cùng lúc.`,
	}[lang];
	return { state: { width, rows, weights: false, title: lang === 'en' ? 'n = 5, sizes 4 and 1' : 'n = 5, cỡ 4 và 1' }, caption };
}

/** Binary splitting of c = 5 copies as a bitset over the number of copies used: 1, 2, 2 reach exactly 0..5. */
export function splitting(lang: Lang): { state: BitsState; caption: string } {
	const c = 5;
	const width = 8;
	const ps = pieces(c);
	const rows: BitRow[] = [{ label: lang === 'en' ? 'copies' : 'số bản', value: 1, note: '' }];
	let r = 1;
	ps.forEach((p, k) => {
		const next = r | (r << p);
		rows.push({ label: `+ ${p}${k === ps.length - 1 ? (lang === 'en' ? ' (rest)' : ' (dư)') : ''}`, value: next, note: '', result: true, bitMarks: fresh(r, next, width) });
		r = next;
	});
	const caption = {
		en: `Bit t = "t copies of one size can be used". Pieces ${ps.join(', ')} of c = ${c}: after 1 the counts 0..1, after 2 the counts 0..3, after the rest 2 exactly 0..5. Bits 6 and 7 stay 0: never more copies than exist.`,
		vi: `Bit t = "có thể dùng t bản của một cỡ". Các phần ${ps.join(', ')} của c = ${c}: sau 1 được 0..1, sau 2 được 0..3, sau phần dư 2 được đúng 0..5. Bit 6 và 7 vẫn là 0: không bao giờ dùng nhiều bản hơn số đang có.`,
	}[lang];
	return { state: { width, rows, weights: false }, caption };
}

/** Counterexample: splitting 5 pairs into 1, 2, 4 copies (no smaller rest) on the worked example. */
export function counterexample(lang: Lang): { state: BitsState; caption: string } {
	const width = 16;
	const good = maskOf(subsetSums(EXAMPLE, 15));
	const wrongPieces = powersOnly(5).map((t) => 2 * t);
	const bad = maskOf(subsetSums([...wrongPieces, 5], 15));
	const extra = bad & ~good;
	const badMarks: Record<number, Mark> = {};
	for (let x = 0; x < width; x++) if ((extra >> x) & 1) badMarks[x] = 'bad';
	const rows: BitRow[] = [
		{ label: '2, 4, 4, 5', value: good, note: '', result: true },
		{ label: `${wrongPieces.join(', ')}, 5`, value: bad, note: '', bitMarks: badMarks },
	];
	const caption = {
		en: `Five pairs and a group of five. Splitting c = 5 as 1, 2, 4 copies (shifts ${wrongPieces.join(', ')}) allows up to 7 pairs: bits 12 and 14 (6 and 7 pairs) turn on although only 5 pairs exist. Output ${answer([...wrongPieces, 5], 15)} instead of ${answer(EXAMPLE, 15)}.`,
		vi: `Năm cặp và một nhóm năm bạn. Tách c = 5 thành 1, 2, 4 bản (dịch ${wrongPieces.join(', ')}) cho phép tới 7 cặp: bit 12 và 14 (6 và 7 cặp) bật lên dù chỉ có 5 cặp. Kết quả ${answer([...wrongPieces, 5], 15)} thay vì ${answer(EXAMPLE, 15)}.`,
	}[lang];
	return { state: { width, rows, weights: false }, caption };
}

export function figureLegend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'visited', label: 'set bit (1)' },
				{ mark: 'done', label: 'row after the OR' },
				{ mark: 'candidate', label: 'new bits' },
				{ mark: 'bad', label: 'impossible sum' },
			]
		: [
				{ mark: 'visited', label: 'bit bật (1)' },
				{ mark: 'done', label: 'hàng sau phép OR' },
				{ mark: 'candidate', label: 'bit mới' },
				{ mark: 'bad', label: 'tổng không thể có' },
			];
}
