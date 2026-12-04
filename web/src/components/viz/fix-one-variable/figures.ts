/**
 * Static figures of the Fix One Variable page (EN and VI), computed from three-sum.ts. The step figures are
 * steps of the visualizer itself (ArrayPointersFrame), picked here by message so the page never types an index.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import { EXAMPLE, comparisonsPerFixed, sortedOf, threeSumDemo } from './three-sum';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		sortedTitle: 'sorted values (original position below)',
		suffix: 'Sum of Two Values: need = x − a[i]',
		costTitle: 'pair sums looked at, per fixed i',
		costCaption: (c: number[], total: number) => `${c.join(' + ')} = ${total} pair sums instead of all C(6, 3) = 20 triples; in general at most n − 1 − i per i, O(n²) in total`,
		fixed: 'the fixed value a[i]',
		rest: 'the easy problem that remains',
		reuseTitle: 'sorted 3 3 5, x = 9, inner scan from l = i',
		reuseCaption: 'l = i = 0: the same 3 is used twice, 3 + 3 + 3 = 9 with only two 3s',
		reused: 'one position used twice',
	},
	vi: {
		sortedTitle: 'giá trị đã sắp (vị trí gốc ở dưới)',
		suffix: 'Sum of Two Values: need = x − a[i]',
		costTitle: 'số tổng cặp đã xét, theo từng i cố định',
		costCaption: (c: number[], total: number) => `${c.join(' + ')} = ${total} tổng cặp thay vì cả C(6, 3) = 20 bộ ba; tổng quát tối đa n − 1 − i cho mỗi i, tổng cộng O(n²)`,
		fixed: 'giá trị cố định a[i]',
		rest: 'bài toán dễ còn lại',
		reuseTitle: 'đã sắp 3 3 5, x = 9, vòng trong bắt đầu từ l = i',
		reuseCaption: 'l = i = 0: cùng một số 3 được dùng hai lần, 3 + 3 + 3 = 9 dù chỉ có hai số 3',
		reused: 'một vị trí bị dùng hai lần',
	},
} as const;

/** Overview: fix a[i], the rest is a two-pointer pair search on the suffix; then the cost per fixed i. */
export function overview(lang: Lang, input = EXAMPLE) {
	const t = T[lang];
	const s = sortedOf(input.a);
	const costs = comparisonsPerFixed(input);
	const total = costs.reduce((p, q) => p + q, 0);
	const i = 0;
	const marks: Marks = { [i]: 'active' };
	for (let k = i + 1; k < s.length; k++) marks[k] = 'range';
	return {
		strip: {
			values: s.map((p) => p.v),
			subs: s.map((p) => `#${p.pos}`),
			marks,
			box: { from: i + 1, to: s.length - 1, label: t.suffix, mark: 'range' as Mark },
			pointers: [
				{ at: i, label: 'i' },
				{ at: i + 1, label: 'l' },
				{ at: s.length - 1, label: 'r' },
			],
			title: t.sortedTitle,
		},
		cost: {
			values: costs,
			indexBase: 0,
			title: t.costTitle,
			caption: t.costCaption(costs, total),
		},
		legend: [
			{ mark: 'active' as Mark, label: t.fixed },
			{ mark: 'range' as Mark, label: t.rest },
		],
		costs,
		total,
	};
}

/** Step indices of the visualizer on the worked example, found by message. */
export function stepIndex() {
	const steps = stepsOf(threeSumDemo, EXAMPLE, 'en');
	const idx = (msg: string, nth = 0) => {
		let seen = 0;
		for (let k = 0; k < steps.length; k++) if (steps[k].msg === msg && seen++ === nth) return k;
		throw new Error(`no step ${msg} #${nth}`);
	};
	return {
		total: steps.length,
		fix0: idx('fix', 0),
		end0: idx('exhausted', 0),
		end1: idx('exhausted', 1),
		fix2: idx('fix', 2),
		found: idx('found', 0),
	};
}

/** Wrong Reasoning 1: the inner scan restarted at l = i reuses the fixed position. */
export function reuseFigure(lang: Lang) {
	const t = T[lang];
	return {
		values: [3, 3, 5],
		subs: ['#1', '#2', '#3'],
		marks: { 0: 'bad', 1: 'candidate' } as Marks,
		pointers: [
			{ at: 0, label: 'i' },
			{ at: 0, label: 'l' },
			{ at: 1, label: 'r' },
		],
		title: t.reuseTitle,
		caption: t.reuseCaption,
		legend: [{ mark: 'bad' as Mark, label: t.reused }],
	};
}
