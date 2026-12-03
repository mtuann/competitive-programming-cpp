/**
 * Figures of the Balanced BSTs page (EN and VI import the same functions). The AVL figures are steps of the
 * visualizer's generator (avl.ts); the overview and the red-black figure come from rb.ts. figures.test.ts asserts
 * every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, avlSteps, type AvlFrame, type AvlInput } from './avl';
import { drawForest, type BTree } from './bst-draw';
import { plainBst, rbCheck, rbInsertAll, treeHeight } from './rb';

export { EXAMPLE };

export const runAvl = (input: AvlInput = EXAMPLE, lang: Lang = 'en') => collect(avlSteps(input, lang), 1000);

const findIn = (input: AvlInput, msg: string, nth = 0) => {
	const st = runAvl(input);
	let seen = 0;
	for (let i = 0; i < st.length; i += 1) {
		if (st[i].msg === msg) {
			if (seen === nth) return i;
			seen += 1;
		}
	}
	throw new Error(`no step ${msg} #${nth}`);
};

/** Step indices of the worked example, in page order. */
export function frames() {
	return {
		count: runAvl().length,
		rr1: findIn(EXAMPLE, 'caseRR', 0),
		rot1: findIn(EXAMPLE, 'rotated', 0),
		rr2: findIn(EXAMPLE, 'caseRR', 1),
		rot2: findIn(EXAMPLE, 'rotated', 1),
		rl: findIn(EXAMPLE, 'caseRL', 0),
		rot3: findIn(EXAMPLE, 'rotated', 2),
		ll: findIn(EXAMPLE, 'caseLL', 0),
		rot4: findIn(EXAMPLE, 'rotated', 3),
		last: runAvl().length - 1,
	};
}

export const SORTED = [1, 2, 3, 4, 5, 6, 7];
export const WORKED_KEYS = [10, 20, 30, 40, 50, 25];

const TXT = {
	en: {
		plain: 'plain BST: no balancing',
		avl: 'AVL tree: |h(left) − h(right)| ≤ 1 at every node',
		rb: 'red-black tree: no red node has a red child; equal black count on every root-to-empty path',
		red: 'red node',
		h: 'height',
		bh: 'black nodes per path',
	},
	vi: {
		plain: 'BST thường: không cân bằng',
		avl: 'cây AVL: |h(trái) − h(phải)| ≤ 1 tại mọi nút',
		rb: 'cây đỏ-đen: không nút đỏ nào có con đỏ; mọi đường từ gốc tới chỗ trống có cùng số nút đen',
		red: 'nút đỏ',
		h: 'chiều cao',
		bh: 'số nút đen mỗi đường',
	},
} as const;

export interface TreesFig {
	panels: { title: string; tree: BTree }[];
	stats: { label: string; value: string | number }[];
	legend: { mark: Mark; label: string }[];
}

function rbPanel(keys: number[], lang: Lang) {
	const { tree: T, log } = rbInsertAll(keys);
	const tree = drawForest([
		{
			root: T.root,
			left: (v: number) => T.left[v],
			right: (v: number) => T.right[v],
			label: (v: number) => String(T.key[v]),
			id: (v: number) => `rb${v}`,
			sub: (v: number) => (T.red[v] ? (lang === 'en' ? 'red' : 'đỏ') : lang === 'en' ? 'black' : 'đen'),
			mark: (v: number) => (T.red[v] ? 'bad' : undefined),
			empty: (v: number) => !v,
		},
	]);
	return { tree, height: treeHeight(T.left, T.right, T.root), blackHeight: rbCheck(T), log };
}

/** Overview: the keys 1..7 inserted in sorted order into a plain BST, an AVL tree and a red-black tree. */
export function overview(lang: Lang = 'en'): TreesFig & { heights: number[]; blackHeight: number | null } {
	const t = TXT[lang];
	const P = plainBst(SORTED);
	const plain = drawForest([
		{ root: P.root, left: (v: number) => P.left[v], right: (v: number) => P.right[v], label: (v: number) => String(P.key[v]), id: (v: number) => `p${v}`, empty: (v: number) => !v },
	]);
	const avlRun = runAvl({ ops: SORTED }, lang);
	const avl: AvlFrame = avlRun[avlRun.length - 1].state;
	const rb = rbPanel(SORTED, lang);
	const heights = [treeHeight(P.left, P.right, P.root), Number(avl.stats[1].value), rb.height];
	return {
		panels: [
			{ title: `${t.plain} (${t.h} ${heights[0]})`, tree: plain },
			{ title: `${t.avl} (${t.h} ${heights[1]})`, tree: avl.panels[0].tree },
			{ title: `${t.rb} (${t.h} ${heights[2]})`, tree: rb.tree },
		],
		stats: [],
		legend: [{ mark: 'bad', label: t.red }],
		heights,
		blackHeight: rb.blackHeight,
	};
}

/** The worked example's keys through a red-black tree (the second member). */
export function rbWorked(lang: Lang = 'en'): TreesFig & { height: number; blackHeight: number | null; cases: number[][] } {
	const t = TXT[lang];
	const rb = rbPanel(WORKED_KEYS, lang);
	return {
		panels: [{ title: t.rb, tree: rb.tree }],
		stats: [
			{ label: t.h, value: rb.height },
			{ label: t.bh, value: rb.blackHeight ?? '?' },
		],
		legend: [{ mark: 'bad', label: t.red }],
		height: rb.height,
		blackHeight: rb.blackHeight,
		cases: rb.log.map((l) => l.cases),
	};
}
