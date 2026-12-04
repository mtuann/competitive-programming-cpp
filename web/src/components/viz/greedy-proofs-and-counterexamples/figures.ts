/**
 * Static figures of the Greedy Proofs And Counterexamples page (EN and VI), computed from towers.ts. The
 * step figures are steps of the visualizer itself (ArrayPointersFrame), picked here by message so the page
 * never types an index.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';
import { BREAKER, SAMPLE, brute, simulate, towersDemo, type Rule } from './towers';

const T = {
	en: {
		cubes: 'cubes 2 3 1 2 (in this order)',
		largest: '"largest top": tower of each cube',
		smallest: '"smallest top": tower of each cube',
		largestStat: '"largest top"',
		smallestStat: '"smallest top"',
		bruteStat: 'brute force',
		wasted: 'cube 1 used up the tall tower',
		forced: 'forced to open a 3rd tower',
		fine: 'same cube, a better tower',
		tower: 'tower',
		bottom: 'bottom',
		top: 'top',
		sampleCubes: 'CSES sample 3 8 2 1 5, rule "largest top"',
		towers: 'towers',
		optimum: 'optimum',
		badMove: 'cube 2 put on 8 instead of 3',
		lonely: 'cube 5 finds no larger top',
		newLabel: 'new',
	},
	vi: {
		cubes: 'các khối 2 3 1 2 (theo thứ tự này)',
		largest: '"đỉnh lớn nhất": tháp của từng khối',
		smallest: '"đỉnh nhỏ nhất": tháp của từng khối',
		largestStat: '"đỉnh lớn nhất"',
		smallestStat: '"đỉnh nhỏ nhất"',
		bruteStat: 'vét cạn',
		wasted: 'khối 1 chiếm mất tháp cao',
		forced: 'buộc phải mở tháp thứ 3',
		fine: 'cùng khối đó, chọn tháp tốt hơn',
		tower: 'tháp',
		bottom: 'đáy',
		top: 'đỉnh',
		sampleCubes: 'ví dụ CSES 3 8 2 1 5, quy tắc "đỉnh lớn nhất"',
		towers: 'số tháp',
		optimum: 'tối ưu',
		badMove: 'khối 2 đặt lên 8 thay vì 3',
		lonely: 'khối 5 không tìm được đỉnh lớn hơn',
		newLabel: 'mới',
	},
} as const;

/** Overview: one four-cube input, two plausible rules, and the brute force as referee. */
export function overview(lang: Lang): ApFrame & { counts: Record<'largest' | 'smallest' | 'brute', number> } {
	const t = T[lang];
	const big = simulate(BREAKER, 'largest');
	const small = simulate(BREAKER, 'smallest');
	const opt = brute(BREAKER);
	return {
		rows: [
			{ title: t.cubes, values: [...BREAKER], indexBase: 1 },
			{
				title: t.largest,
				values: big.tower.map((j) => `T${j + 1}`),
				marks: { 2: 'bad', 3: 'bad' },
				indexBase: null,
			},
			{
				title: t.smallest,
				values: small.tower.map((j) => `T${j + 1}`),
				marks: { 2: 'done', 3: 'done' },
				indexBase: null,
			},
		],
		stats: [
			{ label: t.largestStat, value: big.count },
			{ label: t.smallestStat, value: small.count },
			{ label: t.bruteStat, value: opt },
		],
		legend: [
			{ mark: 'bad', label: `${t.wasted}; ${t.forced}` },
			{ mark: 'done', label: t.fine },
		],
		counts: { largest: big.count, smallest: small.count, brute: opt },
	};
}

/** Towers of one rule on one input, as chip panels (for Wrong Reasoning). */
export function rulePanels(lang: Lang, a: number[], rule: Rule) {
	const t = T[lang];
	const run = simulate(a, rule);
	return run.towers.map((tw, q) => ({
		title: `${t.tower} ${q + 1}`,
		items: tw.map((v) => ({ text: String(v) })),
		ends: [t.bottom, t.top] as [string, string],
	}));
}

/** Wrong Reasoning 1: the "largest top" rule on the CSES sample (3 towers instead of 2). */
export function largestOnSample(lang: Lang): ApFrame & { count: number; optimum: number } {
	const t = T[lang];
	const run = simulate(SAMPLE, 'largest');
	return {
		rows: [
			{
				title: t.sampleCubes,
				values: [...SAMPLE],
				indexBase: 1,
				marks: { 2: 'bad', 4: 'bad' } as Record<number, Mark | undefined>,
				pointers: [
					{ at: 2, label: '8?', mark: 'bad' as Mark },
					{ at: 4, label: t.newLabel, mark: 'bad' as Mark },
				],
			},
		],
		panels: rulePanels(lang, SAMPLE, 'largest'),
		stats: [
			{ label: t.towers, value: run.count },
			{ label: t.optimum, value: brute(SAMPLE) },
		],
		legend: [{ mark: 'bad', label: `${t.badMove}; ${t.lonely}` }],
		count: run.count,
		optimum: brute(SAMPLE),
	};
}

/** Step indices of the visualizer on the CSES sample, found by message. */
export function stepIndex() {
	const steps = stepsOf(towersDemo, SAMPLE, 'en');
	const idx = (msg: string, nth = 0) => {
		let seen = 0;
		for (let k = 0; k < steps.length; k++) if (steps[k].msg === msg && seen++ === nth) return k;
		throw new Error(`no step ${msg} #${nth}`);
	};
	return {
		total: steps.length,
		open8: idx('fresh', 1),
		find2: idx('find', 0),
		onto1: idx('onto', 1),
		onto5: idx('onto', 2),
		done: idx('done', 0),
	};
}
