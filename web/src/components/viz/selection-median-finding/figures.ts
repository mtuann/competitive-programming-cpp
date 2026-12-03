/** Figures of the Selection page, generated from the quickselect model (EN and VI import the same functions). */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import { EXAMPLE, quickselectSteps, trace, type QsInput } from './quickselect';

/** Killer input for the fixed "middle element" pivot, n = 10, rank k = 5 (built by solutions/.../sticklengths.gen.cpp edge 9). */
export const KILLER: QsInput = { a: [7, 8, 5, 9, 6, 1, 2, 10, 3, 4], k: 5, seed: 0 };
export const KILLER_RANDOM: QsInput = { ...KILLER, seed: 30 };

/** Step indices of the worked example that the page shows. */
export function stepIndex(input: QsInput = EXAMPLE) {
	const s = collect(quickselectSteps(input, 'en'));
	const all = (m: string) => s.map((x, i) => (x.msg === m ? i : -1)).filter((i) => i >= 0);
	const pivots = all('pivot');
	return {
		pivot1: pivots[0],
		mid1: pivots[0] + 5,
		round1: all('right')[0],
		round2: all('left')[0],
		pivot3: pivots[2],
		end: s.length - 1,
		total: s.length,
	};
}

type StripProps = {
	values: number[];
	marks?: Record<number, Mark | undefined>;
	brackets?: { from: number; to: number; label?: string; mark?: Mark }[];
	pointers?: { at: number; label: string; mark?: Mark }[];
	title?: string;
	caption?: string;
};

const ovText = {
	en: {
		before: 'input a (n = 10), k = 4',
		after: 'after quickselect(a, 4): only position 4 is final',
		sorted: 'for comparison: fully sorted',
		cap: 'Selection leaves the array partitioned around position k, not sorted.',
		small: 'smaller or equal, any order',
		large: 'larger or equal, any order',
	},
	vi: {
		before: 'mảng vào a (n = 10), k = 4',
		after: 'sau quickselect(a, 4): chỉ vị trí 4 là cố định',
		sorted: 'để so sánh: sắp xếp toàn bộ',
		cap: 'Chọn phần tử để mảng được phân hoạch quanh vị trí k, không được sắp xếp.',
		small: 'nhỏ hơn hoặc bằng, thứ tự bất kỳ',
		large: 'lớn hơn hoặc bằng, thứ tự bất kỳ',
	},
};

/** Overview: the input, the array after quickselect, and the sorted array. */
export function overview(lang: Lang): { before: StripProps; after: StripProps; sorted: StripProps; legend: { mark: Mark; label: string }[] } {
	const t = ovText[lang];
	const { final, answer } = trace(EXAMPLE);
	const k = EXAMPLE.k;
	const sorted = [...EXAMPLE.a].sort((x, y) => x - y);
	const marksAfter: Record<number, Mark> = {};
	for (let i = 0; i < final.length; i++) marksAfter[i] = i < k ? 'visited' : i > k ? 'candidate' : 'done';
	return {
		before: { values: [...EXAMPLE.a], title: t.before, pointers: [{ at: k, label: 'k' }] },
		after: {
			values: final,
			title: t.after,
			marks: marksAfter,
			brackets: [
				{ from: 0, to: k - 1, label: `≤ ${answer}` },
				{ from: k + 1, to: final.length - 1, label: `≥ ${answer}` },
			],
			pointers: [{ at: k, label: 'k', mark: 'done' }],
		},
		sorted: { values: sorted, title: t.sorted, marks: { [k]: 'done' }, caption: t.cap },
		legend: [
			{ mark: 'visited', label: t.small },
			{ mark: 'done', label: lang === 'en' ? 'the k-th smallest' : 'phần tử nhỏ thứ k' },
			{ mark: 'candidate', label: t.large },
		],
	};
}

/** Numbers the page prints about the worked example and the killer input. */
export function numbers() {
	const ex = trace(EXAMPLE);
	const kill = trace(KILLER);
	const killRand = trace(KILLER_RANDOM);
	return {
		answer: ex.answer,
		rounds: ex.rounds.length,
		visits: ex.visits,
		pivots: ex.rounds.map((r) => r.p),
		ranges: ex.rounds.map((r) => [r.lo, r.hi, r.lt, r.gt]),
		afterRound1: ex.rounds[0].after,
		final: ex.final,
		killerRounds: kill.rounds.length,
		killerVisits: kill.visits,
		killerAnswer: kill.answer,
		killerPivots: kill.rounds.map((r) => r.p),
		killerRandomVisits: killRand.visits,
	};
}
