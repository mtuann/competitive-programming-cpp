/**
 * Static figures of the Divide And Conquer Over The Array page: data for ArrayPointersView, no demo.
 * The worked example: items 1..4, queries (1, 4), (2, 3), (1, 2), (3, 4). `at` / `from` / `to` are 0-based cells.
 */
import type { ApFrame } from '../engines/array-pointers/types';
import type { Lang } from '../kit/types';

const T = {
	en: {
		items: 'items (h, w)',
		root: 'states of the node [1, 4]',
		child: 'states of the node [3, 4]',
		plus: '+ item',
		left: 'left states, end at mid',
		right: 'right states, start at mid + 1',
		here: 'query answered at this node',
		down: 'query sent to a child',
		old: 'not in this node',
	},
	vi: {
		items: 'các vật (h, w)',
		root: 'trạng thái của nút [1, 4]',
		child: 'trạng thái của nút [3, 4]',
		plus: '+ vật',
		left: 'trạng thái trái, kết thúc tại mid',
		right: 'trạng thái phải, bắt đầu tại mid + 1',
		here: 'truy vấn được trả lời ở nút này',
		down: 'truy vấn gửi xuống nút con',
		old: 'không thuộc nút này',
	},
};

const ITEMS = ['2, 3', '3, 4', '1, 2', '2, 2'];

/** The root [1, 4]: states walk outward from mid = 2; three queries contain mid, (3, 4) goes right. */
export function rootSplit(lang: Lang): ApFrame {
	const t = T[lang];
	return {
		rows: [
			{
				title: t.items,
				values: ITEMS,
				indexBase: 1,
				pointers: [{ at: 1, label: 'mid' }],
				brackets: [
					{ from: 0, to: 3, label: '(1, 4)', mark: 'done' },
					{ from: 1, to: 2, label: '(2, 3)', mark: 'done' },
					{ from: 0, to: 1, label: '(1, 2)', mark: 'done' },
					{ from: 2, to: 3, label: '(3, 4)', mark: 'active' },
				],
			},
			{
				title: t.root,
				values: ['L[1]', 'L[2]', 'R[3]', 'R[4]'],
				indexBase: null,
				marks: { 0: 'visited', 1: 'visited', 2: 'candidate', 3: 'candidate' },
				arcs: [
					{ from: 1, to: 0, label: `${t.plus} 1`, mark: 'visited' },
					{ from: 2, to: 3, label: `${t.plus} 4`, mark: 'candidate' },
				],
			},
		],
		legend: [
			{ mark: 'visited', label: t.left },
			{ mark: 'candidate', label: t.right },
			{ mark: 'done', label: t.here },
			{ mark: 'active', label: t.down },
		],
	};
}

/** The right child [3, 4], mid = 3: its states overwrite cells 3 and 4; (3, 4) is answered here. */
export function childSplit(lang: Lang): ApFrame {
	const t = T[lang];
	return {
		rows: [
			{
				title: t.items,
				values: ITEMS,
				indexBase: 1,
				marks: { 0: 'muted', 1: 'muted' },
				pointers: [{ at: 2, label: 'mid' }],
				brackets: [{ from: 2, to: 3, label: '(3, 4)', mark: 'done' }],
			},
			{
				title: t.child,
				values: ['L[1]', 'L[2]', "L'[3]", "R'[4]"],
				indexBase: null,
				marks: { 0: 'muted', 1: 'muted', 2: 'visited', 3: 'candidate' },
			},
		],
		legend: [
			{ mark: 'visited', label: t.left },
			{ mark: 'candidate', label: t.right },
			{ mark: 'done', label: t.here },
			{ mark: 'muted', label: t.old },
		],
	};
}
