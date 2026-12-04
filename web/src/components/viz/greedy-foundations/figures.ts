/**
 * Static figures of the Greedy Foundations page (EN and VI), computed from reststops.ts and models.ts.
 * The worked-example figures are steps of the visualizer itself (ArrayPointersFrame), picked here by
 * message so the page never types a step index.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { stepsOf } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, FORWARD_TRAP, brute, restDemo, ruleStops, valueOf, type RestRule, type Trail } from './reststops';
import { garden, stonks } from './models';
import type { DecisionTreeSpec } from '../../visual/decision-tree/types';

const T = {
	en: {
		c: 'tastiness c (position x below)',
		tastiest: 'rest at the tastiest stop only',
		every: 'rest at every stop',
		greedy: 'rest where no later stop is tastier',
		statT: 'tastiest only',
		statE: 'every stop',
		statG: 'greedy',
		statB: 'brute force',
		restRow: 'rest (seconds)',
		used: 'rest taken',
		usedWrong: 'rest taken (wrong rule)',
		usedGreedy: 'rest taken (greedy)',
		wasted: 'time spent on a worse stop',
		trap: 'stops 3:1 and 7:2, one second per meter',
		h: 'target height h',
		rise: 'rise max(0, h_i − h_{i−1})',
		rises: 'rise: ranges must start here',
		total: 'answer',
		days: 'price on each day',
		heap: 'buy options after the day (min-heap)',
		profit: 'profit',
		sale: 'sale against the cheapest option',
		regret: 'copy of the sale price: the undo option',
	},
	vi: {
		c: 'độ ngon c (vị trí x ở dưới)',
		tastiest: 'chỉ nghỉ ở trạm ngon nhất',
		every: 'nghỉ ở mọi trạm',
		greedy: 'nghỉ ở trạm không có trạm sau nào ngon hơn',
		statT: 'chỉ trạm ngon nhất',
		statE: 'mọi trạm',
		statG: 'tham lam',
		statB: 'vét cạn',
		restRow: 'nghỉ (giây)',
		used: 'thời gian nghỉ',
		usedWrong: 'thời gian nghỉ (quy tắc sai)',
		usedGreedy: 'thời gian nghỉ (tham lam)',
		wasted: 'thời gian tiêu ở trạm kém hơn',
		trap: 'trạm 3:1 và 7:2, mỗi mét dẫn một giây',
		h: 'chiều cao cần đạt h',
		rise: 'độ tăng max(0, h_i − h_{i−1})',
		rises: 'độ tăng: phải có đoạn bắt đầu tại đây',
		total: 'đáp án',
		days: 'giá mỗi ngày',
		heap: 'các lựa chọn mua sau ngày đó (min-heap)',
		profit: 'lợi nhuận',
		sale: 'bán với lựa chọn rẻ nhất',
		regret: 'bản sao giá bán: lựa chọn để hoàn tác',
	},
} as const;

function ruleRow(t: Trail, rule: RestRule, title: string, mark: Mark) {
	const chosen = ruleStops(t, rule);
	const { rest, total } = valueOf(t, chosen);
	return {
		row: {
			title,
			values: rest.map((s, i) => (chosen[i] ? s : '·')),
			marks: Object.fromEntries(chosen.map((ch, i) => [i, ch ? mark : undefined])) as Record<number, Mark | undefined>,
			indexBase: null,
		},
		total,
	};
}

/** Overview: the worked example under three extremal rules, with the brute force as referee. */
export function overview(lang: Lang): ApFrame & { totals: Record<'tastiest' | 'every' | 'greedy' | 'brute', number> } {
	const t = T[lang];
	const a = ruleRow(EXAMPLE, 'tastiest', t.tastiest, 'bad');
	const e = ruleRow(EXAMPLE, 'every', t.every, 'bad');
	const g = ruleRow(EXAMPLE, 'greedy', t.greedy, 'done');
	const b = brute(EXAMPLE);
	return {
		rows: [{ title: t.c, values: [...EXAMPLE.c], subs: EXAMPLE.x.map((x) => `x=${x}`), indexBase: null }, a.row, e.row, g.row],
		stats: [
			{ label: t.statT, value: a.total },
			{ label: t.statE, value: e.total },
			{ label: t.statG, value: g.total, mark: 'done' },
			{ label: t.statB, value: b },
		],
		legend: [
			{ mark: 'bad', label: t.usedWrong },
			{ mark: 'done', label: t.usedGreedy },
		],
		totals: { tastiest: a.total, every: e.total, greedy: g.total, brute: b },
	};
}

/** Counterexample: "rest at every stop" on the kit's edge case 3 (11 instead of 14). */
export function forwardTrap(lang: Lang): ApFrame & { every: number; greedy: number } {
	const t = T[lang];
	const e = ruleRow(FORWARD_TRAP, 'every', t.every, 'bad');
	const g = ruleRow(FORWARD_TRAP, 'greedy', t.greedy, 'done');
	return {
		rows: [{ title: t.trap, values: [...FORWARD_TRAP.c], subs: FORWARD_TRAP.x.map((x) => `x=${x}`), indexBase: null }, e.row, g.row],
		stats: [
			{ label: t.statE, value: e.total },
			{ label: t.statG, value: g.total, mark: 'done' },
		],
		legend: [
			{ mark: 'bad', label: t.wasted },
			{ mark: 'done', label: t.used },
		],
		every: e.total,
		greedy: g.total,
	};
}

/** Grand Garden sample 2: heights and rises; the answer is the sum of the rises. */
export const GARDEN = [3, 1, 2, 3, 1];
export function gardenFigure(lang: Lang): ApFrame & { answer: number } {
	const t = T[lang];
	const { rises, answer } = garden(GARDEN);
	return {
		rows: [
			{ title: t.h, values: [...GARDEN], indexBase: 1 },
			{ title: t.rise, values: rises, marks: Object.fromEntries(rises.map((r, i) => [i, r > 0 ? ('candidate' as Mark) : undefined])), indexBase: 1 },
		],
		stats: [{ label: t.total, value: answer, mark: 'done' }],
		legend: [{ mark: 'candidate', label: t.rises }],
		answer,
	};
}

/** Stonks on 1 2 3: day 2 sells, day 3 undoes it through the regret copy. */
export const REGRET_DAYS = [1, 2, 3];
export function regretFigure(lang: Lang): ApFrame & { profit: number } {
	const t = T[lang];
	const run = stonks(REGRET_DAYS);
	const last = run.days[run.days.length - 1];
	return {
		rows: [
			{
				title: t.days,
				values: [...REGRET_DAYS],
				indexBase: 1,
				marks: Object.fromEntries(run.days.map((d, i) => [i, d.matched !== null ? ('done' as Mark) : undefined])),
			},
		],
		panels: run.days.map((d, i) => ({
			title: `${lang === 'vi' ? 'ngày' : 'day'} ${i + 1}: ${t.profit} ${d.profit}`,
			items: d.heap.map((v) => ({ text: String(v) })),
		})),
		stats: [{ label: t.profit, value: last.profit, mark: 'done' }],
		legend: [{ mark: 'done', label: t.sale }],
		profit: run.profit,
	};
}

/** Step indices of the visualizer on the worked example, found by message. */
export function stepIndex() {
	const steps = stepsOf(restDemo, EXAMPLE, 'en');
	const idx = (msg: string, nth = 0) => {
		let seen = 0;
		for (let k = 0; k < steps.length; k++) if (steps[k].msg === msg && seen++ === nth) return k;
		throw new Error(`no step ${msg} #${nth}`);
	};
	return {
		total: steps.length,
		firstSkip: idx('skip', 0),
		lastScan: idx('rest', 0) - 1,
		rest1: idx('rest', 0),
		done: idx('done', 0),
	};
}

/** The Variant Chooser of the page: a DecisionTree spec (leaves are topic pages). */
export const chooser: DecisionTreeSpec = {
	area: 'greedy',
	title: { en: 'Which greedy pattern fits?', vi: 'Mẫu tham lam nào hợp?' },
	lead: { en: 'Start at the top and follow the statement.', vi: 'Bắt đầu từ trên cùng và đi theo đề bài.' },
	root: {
		q: { en: 'What do you choose?', vi: 'Bạn phải chọn gì?' },
		answers: [
			{
				a: { en: 'The best item still available, again and again', vi: 'Món tốt nhất còn lại, lặp đi lặp lại' },
				to: {
					q: { en: 'Does a choice change the other items?', vi: 'Một lựa chọn có làm thay đổi các món khác không?' },
					answers: [
						{ a: { en: 'No: one pass after a sort or a suffix scan', vi: 'Không: một lượt sau khi sắp xếp hoặc quét hậu tố' }, to: { topics: ['greedy/greedy-foundations'], note: { en: 'extremal choice (Rest Stops)', vi: 'lựa chọn cực hạn (Rest Stops)' } } },
						{ a: { en: 'Yes: the chosen item comes back changed', vi: 'Có: món vừa chọn quay lại với giá trị mới' }, to: { topics: ['greedy/greedy-foundations', 'data-structures/heaps-and-ordered-sets'], note: { en: 'priority-queue greedy', vi: 'tham lam với hàng đợi ưu tiên' } } },
						{ a: { en: 'A later item can make an earlier choice wrong', vi: 'Một món sau có thể làm lựa chọn trước thành sai' }, to: { topics: ['greedy/greedy-foundations', 'greedy/prefix-constraints'], note: { en: 'regret: keep an undo option in the heap', vi: 'hoàn tác: giữ một lựa chọn để hoàn tác trong heap' } } },
					],
				},
			},
			{
				a: { en: 'An order of all items', vi: 'Một thứ tự cho mọi món' },
				to: { topics: ['greedy/scheduling-exchange-arguments', 'foundations/patterns/sorting'], note: { en: 'sort by the key an adjacent swap gives', vi: 'sắp theo khóa mà phép đổi chỗ kề nhau cho ra' } },
			},
			{
				a: { en: 'A pairing of two lists', vi: 'Một cách ghép cặp hai danh sách' },
				to: { topics: ['greedy/greedy-foundations'], note: { en: 'rearrangement: same order for the maximum, opposite for the minimum', vi: 'hoán vị: cùng chiều cho max, ngược chiều cho min' } },
			},
			{
				a: { en: 'Only the optimal value; a formula seems likely', vi: 'Chỉ cần giá trị tối ưu; có vẻ có công thức' },
				to: { topics: ['greedy/greedy-foundations', 'foundations/thinking/greedy-proofs-and-counterexamples'], note: { en: 'bound then construct', vi: 'tìm cận rồi dựng nghiệm' } },
			},
			{
				a: { en: 'A small counterexample breaks every rule you try', vi: 'Một phản ví dụ nhỏ phá mọi quy tắc bạn thử' },
				to: { topics: ['dp/foundations', 'dp/knapsack-family'], note: { en: 'the greedy choice fails: DP', vi: 'lựa chọn tham lam thất bại: QHĐ' } },
			},
		],
	},
};
