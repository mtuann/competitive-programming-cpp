/**
 * Static figures of the reasoning page (EN and VI), computed from reasoning.ts so every number is computed,
 * never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { EXAMPLE_X, scan } from './reasoning';

type Marks = Record<number, Mark | undefined>;

/** Words shared by the static figures and the visualizer (increasing-array.ts). */
export const scanWords = {
	en: {
		input: 'input x',
		repaired: 'repaired array = running maximum',
		raised: 'raised (cost below)',
		kept: 'already large enough (cost 0)',
		processed: 'processed (repaired value below)',
		current: 'current position',
		unread: 'not read yet',
		repairedTitle: 'repaired array',
	},
	vi: {
		input: 'input x',
		repaired: 'mảng sau khi sửa = maximum chạy',
		raised: 'được tăng (chi phí ghi bên dưới)',
		kept: 'đã đủ lớn (chi phí 0)',
		processed: 'đã xử lý (giá trị sau khi sửa ghi bên dưới)',
		current: 'vị trí đang xét',
		unread: 'chưa đọc',
		repairedTitle: 'mảng sau khi sửa',
	},
} as const;

/** Overview: the input and the repaired array (the running maximum), with the cost of every raise. */
export function overview(lang: Lang, x = EXAMPLE_X) {
	const t = scanWords[lang];
	const rows = scan(x);
	const marks: Marks = {};
	rows.forEach((r, k) => (marks[k] = r.cost > 0 ? 'active' : 'done'));
	return {
		input: { values: x, indexBase: 1, title: t.input },
		repaired: {
			values: rows.map((r) => r.need),
			indexBase: 1,
			marks,
			subs: rows.map((r) => (r.cost > 0 ? `+${r.cost}` : '+0')),
			title: t.repairedTitle,
			caption: `${t.repaired}: ${rows.map((r) => r.cost).join(' + ')} = ${rows[rows.length - 1].moves}`,
		},
		legend: [
			{ mark: 'active' as Mark, label: t.raised },
			{ mark: 'done' as Mark, label: t.kept },
		],
		answer: rows[rows.length - 1].moves,
	};
}

/** The scan after step k (1-based): processed cells show their repaired value, the current cell is active. */
export function scanStep(k: number, x = EXAMPLE_X) {
	const rows = scan(x);
	const r = rows[k - 1];
	const last = k === x.length;
	const marks: Marks = {};
	for (let j = 0; j < x.length; j++) marks[j] = j < k - 1 || (last && j === k - 1) ? 'done' : j === k - 1 ? 'active' : 'muted';
	return {
		values: x,
		indexBase: 1,
		marks,
		subs: x.map((_, j) => (j < k ? `→ ${rows[j].need}` : undefined)),
		pointers: last ? [] : [{ at: k - 1, label: 'i' }],
		title: last
			? `need = ${r.need}, moves = ${r.moves}, ${rows.map((q) => q.need).join(' ')}`
			: `need = ${r.need}, moves = ${r.moves}`,
		row: r,
	};
}

export function scanLegend(lang: Lang) {
	const t = scanWords[lang];
	return [
		{ mark: 'done' as Mark, label: t.processed },
		{ mark: 'active' as Mark, label: t.current },
		{ mark: 'muted' as Mark, label: t.unread },
	];
}
