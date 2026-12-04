/**
 * Static figures of the recursion-backtracking page (EN and VI). Every board and tree is computed by the
 * n-queens search in ./recursion-backtracking, never typed by hand. Each helper returns kit props.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { attacked, BNB_CAP, BNB_ITEMS, factorial, knapsackBnb, queensSearch } from './recursion-backtracking';

type CellMarks = Record<string, Mark | undefined>;

const T = {
	en: {
		start: 'start',
		placed: 'queen already placed (Q)',
		chosen: 'square chosen now',
		free: 'free square, still to try',
		attackedSq: 'attacked square (×), skipped',
		solution: 'full solution',
		dead: 'dead end',
		treeTitle: '{n} × {n} board: every state the search visits (labels = queen columns, row by row)',
		ovTitle: 'Permutation tree of 4 × 4, first two rows: the search keeps {kept} of {all} second-row states',
		kept: 'legal: the search goes on',
		pruned: 'attacked: skipped with its whole subtree ({k} leaves)',
		row: 'row',
		col: 'col',
		state: 'state',
		bnbTitle: 'Branch and bound on items A, B, C, D (capacity {cap}), no initial incumbent: {count} nodes. Node = value so far, b = bound',
		bnbExpanded: 'kept: children tried, or every item decided',
		bnbCut: '✂ cut: bound ≤ best, no child',
		bnbOpt: 'reaches the optimum {opt}',
		best: 'best',
	},
	vi: {
		start: 'bắt đầu',
		placed: 'quân hậu đã đặt (Q)',
		chosen: 'ô vừa chọn',
		free: 'ô trống, còn phải thử',
		attackedSq: 'ô bị ăn (×), bỏ qua',
		solution: 'lời giải đầy đủ',
		dead: 'ngõ cụt',
		treeTitle: 'Bàn {n} × {n}: mọi trạng thái phép tìm kiếm đi qua (nhãn = cột của quân hậu, từng hàng)',
		ovTitle: 'Cây hoán vị của bàn 4 × 4, hai hàng đầu: phép tìm kiếm giữ {kept} trong {all} trạng thái ở hàng thứ hai',
		kept: 'hợp lệ: tìm tiếp',
		pruned: 'bị ăn: bỏ qua cùng cả cây con ({k} lá)',
		row: 'hàng',
		col: 'cột',
		state: 'trạng thái',
		bnbTitle: 'Nhánh cận trên các món A, B, C, D (sức chứa {cap}), không có lời giải ban đầu: {count} nút. Nút = giá trị đã có, b = cận',
		bnbExpanded: 'giữ lại: thử các con, hoặc đã quyết xong mọi món',
		bnbCut: '✂ bị cắt: cận ≤ best, không sinh con',
		bnbOpt: 'đạt tối ưu {opt}',
		best: 'best',
	},
} as const;

const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k]));
const label = (cols: number[], lang: Lang) => (cols.length ? cols.join(' ') : T[lang].start);

/** Legend of the board figures. */
export function boardLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'visited' as Mark, label: t.placed },
		{ mark: 'active' as Mark, label: t.chosen },
		{ mark: 'candidate' as Mark, label: t.free },
		{ mark: 'bad' as Mark, label: t.attackedSq },
	];
}

/** One board: the queens of `prefix` (rows above), the row being decided with its attacked squares, and an optional chosen column. */
export function board(prefix: number[], pick: number | undefined, lang: Lang, n = 4) {
	const r0 = prefix.length;
	const rows = Array.from({ length: n }, (_, r) =>
		Array.from({ length: n }, (_, c) => {
			if (r < r0) return prefix[r] === c ? 'Q' : '';
			if (r === r0 && pick === c) return 'Q';
			if (r === r0) return attacked(prefix, r, c) ? '×' : '';
			return '';
		}),
	);
	const marks: CellMarks = {};
	prefix.forEach((c, r) => (marks[`${r},${c}`] = 'visited'));
	const free: number[] = [];
	if (r0 < n)
		for (let c = 0; c < n; c++) {
			const bad = attacked(prefix, r0, c);
			marks[`${r0},${c}`] = bad ? 'bad' : 'candidate';
			if (!bad) free.push(c);
		}
	if (pick !== undefined) marks[`${r0},${pick}`] = 'active';
	const state = `(${prefix.join(', ')})`;
	return {
		rows,
		marks,
		rowHeaders: Array.from({ length: n }, (_, r) => `r${r}`),
		colHeaders: Array.from({ length: n }, (_, c) => `c${c}`),
		title: `${T[lang].state} ${state}`,
		/** Free columns of the row being decided (used by the captions and the test). */
		free,
	};
}

/** The five step states of the worked example (4 x 4, columns left to right). */
export const STEPS: { prefix: number[]; pick?: number }[] = [
	{ prefix: [], pick: 0 },
	{ prefix: [0], pick: 2 },
	{ prefix: [0, 2] },
	{ prefix: [0, 3, 1] },
	{ prefix: [1, 3, 0], pick: 2 },
];

export function steps(lang: Lang) {
	return STEPS.map((s) => board(s.prefix, s.pick, lang));
}

/** The whole recursion tree of the n x n search, solutions green and dead ends red. */
export function recursionTree(lang: Lang, n = 4, rightToLeft = false) {
	const t = T[lang];
	const res = queensSearch(n, undefined, rightToLeft);
	const id = (cols: number[]) => (cols.length ? cols.join('') : 'root');
	const nodes = res.nodes.map((node) => ({
		id: id(node.cols),
		parent: node.cols.length ? id(node.cols.slice(0, -1)) : undefined,
		label: label(node.cols, lang),
		mark: node.kind === 'solution' ? ('done' as Mark) : node.kind === 'dead' ? ('bad' as Mark) : undefined,
	}));
	const depthCounts = Array.from({ length: n + 1 }, (_, d) => res.nodes.filter((x) => x.cols.length === d).length);
	return {
		tree: { nodes, title: fmt(t.treeTitle, { n }) },
		legend: [
			{ mark: 'done' as Mark, label: t.solution },
			{ mark: 'bad' as Mark, label: t.dead },
		],
		total: res.nodes.length,
		depthCounts,
		dead: res.nodes.filter((x) => x.kind === 'dead').map((x) => x.cols.join(' ')),
		solutions: res.solutions,
		/** 1-based visiting position of each solution (the empty state is visited first). */
		solutionPositions: res.solutions.map((s) => res.nodes.findIndex((x) => x.cols.join() === s.join()) + 1),
	};
}

/** Overview: the first two levels of the 4 x 4 permutation tree; attacked second-row states are pruned with their subtree. */
export function overview(lang: Lang, n = 4) {
	const t = T[lang];
	const nodes: { id: string; parent?: string; label: string; mark?: Mark }[] = [{ id: 'root', label: '()' }];
	let kept = 0;
	let all = 0;
	const cutLeaves = factorial(n - 2);
	for (let a = 0; a < n; a++) {
		nodes.push({ id: `${a}`, parent: 'root', label: `${a}`, mark: 'visited' });
		for (let b = 0; b < n; b++) {
			if (b === a) continue;
			all++;
			const ok = !attacked([a], 1, b);
			if (ok) kept++;
			nodes.push({
				id: `${a}${b}`,
				parent: `${a}`,
				label: `${a} ${b}`,
				mark: ok ? 'visited' : 'bad',
			});
		}
	}
	return {
		tree: { nodes, title: fmt(t.ovTitle, { kept, all }), nodeWidth: 40 },
		legend: [
			{ mark: 'visited' as Mark, label: t.kept },
			{ mark: 'bad' as Mark, label: fmt(t.pruned, { k: cutLeaves }) },
		],
		kept,
		all,
		cutLeaves,
		leaves: factorial(n),
	};
}

/** Branch-and-bound tree of the knapsack worked example (depth-first, take before skip, no initial incumbent). */
export function bnbTree(lang: Lang) {
	const t = T[lang];
	const res = knapsackBnb(BNB_ITEMS, BNB_CAP);
	const id = (p: string) => (p ? `k${p}` : 'root');
	const nodes = res.nodes.map((nd) => {
		const k = nd.path.length;
		const item = k ? BNB_ITEMS[k - 1].name : '';
		const mark = (nd.V === res.best && nd.improved ? 'done' : nd.cut ? 'bad' : 'visited') as Mark;
		return {
			id: id(nd.path),
			parent: k ? id(nd.path.slice(0, -1)) : undefined,
			label: nd.V,
			sub: mark === 'bad' ? `b ${nd.bound} ✂` : `b ${nd.bound}`, // the text mark, so a cut node does not rely on color
			badge: nd.improved ? `${t.best} ${nd.best}` : undefined,
			edgeLabel: k ? (nd.path[k - 1] === '1' ? `+${item}` : `−${item}`) : undefined,
			mark,
		};
	});
	return {
		tree: { nodes, title: fmt(t.bnbTitle, { cap: BNB_CAP, count: res.count }), nodeWidth: 44 },
		legend: [
			{ mark: 'visited' as Mark, label: t.bnbExpanded },
			{ mark: 'bad' as Mark, label: t.bnbCut },
			{ mark: 'done' as Mark, label: fmt(t.bnbOpt, { opt: res.best }) },
		],
		count: res.count,
		best: res.best,
		paths: res.nodes.map((nd) => nd.path),
	};
}
