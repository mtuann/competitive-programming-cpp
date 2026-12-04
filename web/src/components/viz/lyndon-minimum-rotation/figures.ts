/**
 * Static figures and step picks of the Lyndon Factorization And Minimum Rotation page (EN and VI).
 * Step figures are steps of the demos in duval.ts (they run templates/strings/lyndon.cpp's loops) picked by
 * their message; the overview and the counterexample are hand-built frames from model.ts.
 * lyndon.test.ts asserts every number the page prints. Convention: 0-based, half-open s[i, j).
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark, StrFrame } from '../engines/strings/types';
import { DUVAL_EXAMPLE, ROTATION_EXAMPLE, duvalDemo, rotationDemo } from './duval';
import { duval, minRotation, rotate } from './model';

const T = {
	en: {
		s: 'string s = abcabcabab, during the round at i = 0',
		block: 's2 = s[0, 8) = w w w′',
		done: 'the factorization: abc ≥ abc ≥ ab ≥ ab',
		lBlock: 'block s[i, j): copies of w = abc, then w′ = ab',
		lK: 's[k] = c: the letter s[j] should repeat',
		lBad: 's[j] = a < c: the block ends here',
		lDone: 'final factors',
		ceS: 's = baaba: Duval on s alone gives b | aab | a',
		ceWrong: 'rotation from the last factor (index 4): abaab',
		ceRight: 'smallest rotation (index 1): aabab',
		lWrong: 'start of the last factor of s: not the answer',
		lRight: 'the true smallest rotation',
	},
	vi: {
		s: 'xâu s = abcabcabab, trong vòng tại i = 0',
		block: 's2 = s[0, 8) = w w w′',
		done: 'phân tích: abc ≥ abc ≥ ab ≥ ab',
		lBlock: 'khối s[i, j): các bản sao w = abc, rồi w′ = ab',
		lK: 's[k] = c: chữ mà s[j] lẽ ra phải lặp lại',
		lBad: 's[j] = a < c: khối dừng ở đây',
		lDone: 'các nhân tử cuối cùng',
		ceS: 's = baaba: Duval chỉ trên s cho b | aab | a',
		ceWrong: 'phép quay từ nhân tử cuối (chỉ số 4): abaab',
		ceRight: 'phép quay nhỏ nhất (chỉ số 1): aabab',
		lWrong: 'đầu nhân tử cuối của s: không phải đáp án',
		lRight: 'phép quay nhỏ nhất thật sự',
	},
} as const;

const marksOf = (from: number, to: number, m: Mark, out: Record<number, Mark | undefined> = {}) => {
	for (let q = from; q <= to; q += 1) out[q] = m;
	return out;
};

/** F1: the invariant s = s1 s2 s3 at the moment j = 8 of the worked example, and the final factorization. */
export function overview(lang: Lang): StrFrame {
	const t = T[lang];
	const s = DUVAL_EXAMPLE;
	const { cuts } = duval(s);
	const i = 0;
	const k = 5;
	const j = 8;
	const top = marksOf(i, j - 1, 'range');
	top[k] = 'candidate';
	top[j] = 'bad';
	return {
		rows: [
			{
				title: t.s,
				values: [...s],
				marks: top,
				box: { from: i, to: j - 1, label: t.block, mark: 'range' },
				brackets: [
					{ from: 0, to: 2, label: 'w' },
					{ from: 3, to: 5, label: 'w' },
					{ from: 6, to: 7, label: 'w′' },
				],
				pointers: [
					{ at: i, label: 'i', mark: 'range' },
					{ at: k, label: 'k', mark: 'candidate' },
					{ at: j, label: 'j', mark: 'bad' },
				],
			},
			{
				title: t.done,
				values: [...s],
				marks: marksOf(0, s.length - 1, 'done'),
				brackets: cuts.slice(1).map((c, q) => ({ from: cuts[q], to: c - 1, label: s.slice(cuts[q], c), mark: 'done' as Mark })),
			},
		],
		legend: [
			{ mark: 'range', label: t.lBlock },
			{ mark: 'candidate', label: t.lK },
			{ mark: 'bad', label: t.lBad },
			{ mark: 'done', label: t.lDone },
		],
		result: { cuts, i, k, j, p: j - k },
	};
}

/** F4: Duval on s alone does not give the smallest rotation; on s + s it does. */
export function counterexample(lang: Lang): StrFrame {
	const t = T[lang];
	const s = 'baaba';
	const { cuts } = duval(s);
	const last = cuts[cuts.length - 2];
	const right = minRotation(s).ans;
	return {
		rows: [
			{
				title: t.ceS,
				values: [...s],
				marks: { [last]: 'bad', [right]: 'done' },
				brackets: cuts.slice(1).map((c, q) => ({ from: cuts[q], to: c - 1, label: s.slice(cuts[q], c) })),
				pointers: [
					{ at: right, label: '1', mark: 'done' },
					{ at: last, label: '4', mark: 'bad' },
				],
			},
			{ title: t.ceWrong, values: [...rotate(s, last)], marks: marksOf(0, s.length - 1, 'bad') },
			{ title: t.ceRight, values: [...rotate(s, right)], marks: marksOf(0, s.length - 1, 'done') },
		],
		legend: [
			{ mark: 'bad', label: t.lWrong },
			{ mark: 'done', label: t.lRight },
		],
		result: { cuts, last, right, wrong: rotate(s, last), best: rotate(s, right) },
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean, nth = 0) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (idx.length <= nth) throw new Error('figure step not found');
	return idx[nth];
};

/** Steps of the Duval demo on abcabcabab shown by the worked example. */
export function duvalSteps() {
	const s = collect(duvalDemo.run(DUVAL_EXAMPLE, 'en'));
	return {
		total: s.length,
		greater: at(s, (x) => x.msg === 'greater' && x.vars?.j === 2),
		equal: at(s, (x) => x.msg === 'equal' && x.vars?.j === 7),
		less: at(s, (x) => x.msg === 'less' && x.vars?.j === 8),
		emit2: at(s, (x) => x.msg === 'emit' && x.vars?.i === 6),
		end: at(s, (x) => x.msg === 'end'),
		done: s.length - 1,
	};
}

/** Steps of the rotation demo on acab. */
export function rotationSteps() {
	const s = collect(rotationDemo.run(ROTATION_EXAMPLE, 'en'));
	return {
		total: s.length,
		less: at(s, (x) => x.msg === 'less'),
		done: s.length - 1,
	};
}
