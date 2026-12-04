/** Figures of the Sorting Algorithms And Lower Bounds page (EN and VI import the same functions). */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { collect } from '../kit/types';
import { EXAMPLE, countPairs, mergeSortSteps, trace, type MsInput } from './mergesort';
import { heapsort, hoare, lomuto, quicksortVisits, radixPasses, threeWay } from './partitions';

type StripProps = {
	values: (number | string | null)[];
	marks?: Record<number, Mark | undefined>;
	brackets?: { from: number; to: number; label?: string; mark?: Mark }[];
	pointers?: { at: number; label: string; mark?: Mark }[];
	title?: string;
	caption?: string;
	indexBase?: number | null;
};

const tx = {
	en: {
		input: (k: number) => `input a: ${k} inversions`,
		halves: 'after sorting each half',
		merged: 'after merging the halves',
		inside: (k: number) => `${k} inside`,
		cross: (k: number) => `${k} cross pairs`,
		cap: (l: number, r: number, c: number, t: number) => `${l} + ${r} + ${c} = ${t}: inversions inside the left half, inside the right half, and across.`,
		left: 'left half',
		right: 'right half',
		le: '≤ pivot',
		eq: '= pivot',
		gt: '> pivot',
		ge: '≥ pivot',
		lom: 'Lomuto, pivot = last element 4',
		hoa: 'Hoare, pivot = first element 4',
		thr: 'three-way, pivot 4',
		inp: 'input (the pivot value is 4 in all three)',
		pass: (d: number) => `after pass ${d} (stable by digit ${d})`,
		rin: 'input',
		yes: 'yes',
		no: 'no',
	},
	vi: {
		input: (k: number) => `mảng vào a: ${k} nghịch thế`,
		halves: 'sau khi sắp xếp từng nửa',
		merged: 'sau khi trộn hai nửa',
		inside: (k: number) => `${k} bên trong`,
		cross: (k: number) => `${k} cặp chéo`,
		cap: (l: number, r: number, c: number, t: number) => `${l} + ${r} + ${c} = ${t}: nghịch thế trong nửa trái, trong nửa phải, và giữa hai nửa.`,
		left: 'nửa trái',
		right: 'nửa phải',
		le: '≤ chốt',
		eq: '= chốt',
		gt: '> chốt',
		ge: '≥ chốt',
		lom: 'Lomuto, chốt = phần tử cuối 4',
		hoa: 'Hoare, chốt = phần tử đầu 4',
		thr: 'ba nhánh, chốt 4',
		inp: 'mảng vào (giá trị chốt là 4 ở cả ba)',
		pass: (d: number) => `sau lượt ${d} (ổn định theo chữ số ${d})`,
		rin: 'mảng vào',
		yes: 'có',
		no: 'không',
	},
};

/** Overview: input, the two sorted halves, the merged array, with the three inversion counts. */
export function overview(lang: Lang): { input: StripProps; halves: StripProps; merged: StripProps; legend: { mark: Mark; label: string }[] } {
	const t = tx[lang];
	const a = EXAMPLE.a;
	const n = a.length;
	const mid = n / 2;
	const tr = trace(EXAMPLE);
	const L = tr.merges.find((m) => m.lo === 0 && m.hi === mid)!;
	const R = tr.merges.find((m) => m.lo === mid && m.hi === n)!;
	const top = tr.merges[tr.merges.length - 1];
	const sideMarks: Record<number, Mark> = {};
	for (let i = 0; i < n; i++) sideMarks[i] = i < mid ? 'visited' : 'candidate';
	return {
		input: { values: [...a], title: t.input(tr.inversions), marks: sideMarks },
		halves: {
			values: [...L.after, ...R.after],
			title: t.halves,
			marks: sideMarks,
			brackets: [
				{ from: 0, to: mid - 1, label: t.inside(L.left + L.right + L.cross) },
				{ from: mid, to: n - 1, label: t.inside(R.left + R.right + R.cross) },
			],
		},
		merged: {
			values: tr.sorted,
			title: t.merged,
			marks: Object.fromEntries(tr.sorted.map((_, i) => [i, 'done' as Mark])),
			brackets: [{ from: 0, to: n - 1, label: t.cross(top.cross) }],
			caption: t.cap(top.left, top.right, top.cross, tr.inversions),
		},
		legend: [
			{ mark: 'visited', label: t.left },
			{ mark: 'candidate', label: t.right },
			{ mark: 'done', label: lang === 'en' ? 'sorted' : 'đã sắp xếp' },
		],
	};
}

/** Step indices of the worked example that the page shows. */
export function stepIndex(input: MsInput = EXAMPLE) {
	const s = collect(mergeSortSteps(input, 'en'));
	const all = (m: string) => s.map((x, i) => (x.msg === m ? i : -1)).filter((i) => i >= 0);
	const merges = all('merge');
	const copies = all('copy');
	const rights = all('right');
	return {
		firstSplit: all('split')[0],
		firstCopy: copies[0],
		/** the merge of [0, 2) and [2, 4) starts, and its first right take */
		midMerge: merges[2],
		midRight: rights.find((i) => i > merges[2])!,
		leftDone: copies[2], // [0, 4) sorted: the third copy
		lastMerge: merges[merges.length - 1],
		/** first comparison of the last merge that takes from the right */
		lastMergeRight: rights.find((i) => i > merges[merges.length - 1])!,
		lastMergeRight2: rights.filter((i) => i > merges[merges.length - 1])[1],
		lastCopy: copies[copies.length - 1],
		end: s.length - 1,
		total: s.length,
	};
}

/** Numbers printed on the page about the worked example. */
export function numbers() {
	const tr = trace(EXAMPLE);
	return {
		inversions: tr.inversions,
		pairs: countPairs(EXAMPLE.a),
		comparisons: tr.comparisons,
		merges: tr.merges.map((m) => [m.lo, m.hi, m.cross]),
		sorted: tr.sorted,
	};
}

export const PART_INPUT = [4, 7, 1, 4, 9, 2, 6, 4];

/** The three partition schemes on one input with the same pivot value. */
export function partitionFigure(lang: Lang): { input: StripProps; lomuto: StripProps; hoare: StripProps; three: StripProps; legend: { mark: Mark; label: string }[] } {
	const t = tx[lang];
	const n = PART_INPUT.length;
	const L = lomuto([...PART_INPUT]);
	const H = hoare([...PART_INPUT]);
	const T = threeWay([...PART_INPUT], 4);
	const lm: Record<number, Mark> = {};
	for (let i = 0; i < n; i++) lm[i] = i < L.q ? 'visited' : i === L.q ? 'active' : 'candidate';
	const hm: Record<number, Mark> = {};
	for (let i = 0; i < n; i++) hm[i] = i <= H.j ? 'visited' : 'candidate';
	const tm: Record<number, Mark> = {};
	for (let i = 0; i < n; i++) tm[i] = i < T.lt ? 'visited' : i < T.gt ? 'active' : 'candidate';
	return {
		input: { values: [...PART_INPUT], title: t.inp },
		lomuto: {
			values: L.after,
			title: t.lom,
			marks: lm,
			brackets: [
				{ from: 0, to: L.q - 1, label: t.le },
				{ from: L.q + 1, to: n - 1, label: t.gt },
			],
			pointers: [{ at: L.q, label: 'q' }],
		},
		hoare: {
			values: H.after,
			title: t.hoa,
			marks: hm,
			brackets: [
				{ from: 0, to: H.j, label: t.le },
				{ from: H.j + 1, to: n - 1, label: t.ge },
			],
			pointers: [{ at: H.j, label: 'j' }],
		},
		three: {
			values: T.after,
			title: t.thr,
			marks: tm,
			brackets: [
				{ from: 0, to: T.lt - 1, label: '<' },
				{ from: T.lt, to: T.gt - 1, label: '=' },
				{ from: T.gt, to: n - 1, label: '>' },
			],
			pointers: [
				{ at: T.lt, label: 'lt' },
				{ at: T.gt, label: 'gt' },
			],
		},
		legend: [
			{ mark: 'visited', label: t.le },
			{ mark: 'active', label: t.eq },
			{ mark: 'candidate', label: `${t.gt} / ${t.ge}` },
		],
	};
}

/** Whole-quicksort cost on all-equal and on sorted input, per scheme. */
export function partitionCosts(n: number) {
	const eq = new Array<number>(n).fill(7);
	const inc = Array.from({ length: n }, (_, i) => i);
	return {
		equal: { lomuto: quicksortVisits(eq, 'lomuto').visits, hoare: quicksortVisits(eq, 'hoare').visits, threeway: quicksortVisits(eq, 'threeway').visits },
		sorted: { lomuto: quicksortVisits(inc, 'lomuto').visits, hoare: quicksortVisits(inc, 'hoare').visits, threeway: quicksortVisits(inc, 'threeway').visits },
	};
}

export const HEAP_INPUT = [5, 2, 8, 4, 7, 1, 3, 6];

export function heapNumbers() {
	return heapsort(HEAP_INPUT);
}

export const RADIX_INPUT = [170, 45, 75, 90, 802, 24, 2, 66];

/** LSD radix sort, base 10: the input and the array after each pass. */
export function radixFigure(lang: Lang): StripProps[] {
	const t = tx[lang];
	const passes = radixPasses(RADIX_INPUT, 10);
	const pad = (x: number) => String(x).padStart(3, '0');
	return [
		{ values: RADIX_INPUT.map(pad), title: t.rin, indexBase: null },
		...passes.map((p, d) => {
			const marks: Record<number, Mark> = {};
			// group runs with the same digit d: alternate two marks so a reader sees the buckets
			let flip = false;
			for (let i = 0; i < p.length; i++) {
				const dig = Math.floor(p[i] / 10 ** d) % 10;
				if (i > 0 && dig !== Math.floor(p[i - 1] / 10 ** d) % 10) flip = !flip;
				marks[i] = flip ? 'candidate' : 'visited';
			}
			return { values: p.map(pad), title: t.pass(d + 1), marks, indexBase: null };
		}),
	];
}

/** Decision tree of insertion sort on three distinct values a, b, c (TreeView props). */
export function decisionTree(lang: Lang) {
	const t = tx[lang];
	const q = (x: string, y: string) => `${x} < ${y}?`;
	const nodes = [
		{ id: 'r', label: q('a', 'b') },
		{ id: 'y', parent: 'r', label: q('b', 'c'), edgeLabel: t.yes },
		{ id: 'n', parent: 'r', label: q('a', 'c'), edgeLabel: t.no },
		{ id: 'y1', parent: 'y', label: 'a b c', mark: 'done' as Mark, edgeLabel: t.yes },
		{ id: 'y0', parent: 'y', label: q('a', 'c'), edgeLabel: t.no },
		{ id: 'y01', parent: 'y0', label: 'a c b', mark: 'done' as Mark, edgeLabel: t.yes },
		{ id: 'y00', parent: 'y0', label: 'c a b', mark: 'done' as Mark, edgeLabel: t.no },
		{ id: 'n1', parent: 'n', label: 'b a c', mark: 'done' as Mark, edgeLabel: t.yes },
		{ id: 'n0', parent: 'n', label: q('b', 'c'), edgeLabel: t.no },
		{ id: 'n01', parent: 'n0', label: 'b c a', mark: 'done' as Mark, edgeLabel: t.yes },
		{ id: 'n00', parent: 'n0', label: 'c b a', mark: 'done' as Mark, edgeLabel: t.no },
	];
	return {
		nodes,
		caption:
			lang === 'en'
				? 'Insertion sort on three distinct values: every run is a root-to-leaf path. 3! = 6 orders need 6 leaves, so some path has at least ⌈log₂ 6⌉ = 3 comparisons.'
				: 'Sắp xếp chèn trên ba giá trị phân biệt: mỗi lần chạy là một đường từ gốc đến lá. 3! = 6 thứ tự cần 6 lá, nên có đường dài ít nhất ⌈log₂ 6⌉ = 3 phép so sánh.',
	};
}

/** Checks a decision tree: every permutation of 3 distinct values reaches the leaf with its sorted order. */
export function decisionTreeSorts(): boolean {
	const perms = [
		[1, 2, 3],
		[1, 3, 2],
		[2, 1, 3],
		[2, 3, 1],
		[3, 1, 2],
		[3, 2, 1],
	];
	const { nodes } = decisionTree('en');
	const byId = new Map(nodes.map((x) => [x.id, x]));
	const kids = (id: string) => nodes.filter((x) => x.parent === id);
	return perms.every(([a, b, c]) => {
		const v: Record<string, number> = { a, b, c };
		let cur = byId.get('r')!;
		while (cur.label.endsWith('?')) {
			const [x, , y] = cur.label.replace('?', '').split(' ');
			const [yes, no] = kids(cur.id);
			cur = v[x] < v[y] ? yes : no;
		}
		const order = cur.label.split(' ');
		return order.every((name, i) => i === 0 || v[order[i - 1]] < v[name]);
	});
}
