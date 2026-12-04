/**
 * Static figures of the Contribution Technique page (EN and VI), computed from contribution.ts.
 * Each helper returns kit props (Matrix, ArrayStrip, Legend).
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { EXAMPLE, doubleCounted, minTable, ownerTable, owners, type Owner } from './contribution';

type Marks = Record<number, Mark | undefined>;

const T = {
	en: {
		tableTitle: 'min(a[l..r]): row l, column r',
		ownedBy: (i: number, v: number) => `owned by a${i} = ${v}`,
		rect: (i: number, left: number, right: number) => `a${i} owns a ${left} × ${right} block`,
		stripTitle: 'a, with the number of subarrays each element owns',
		stripCaption: (counts: number[], total: number) => `owned counts ${counts.join(' + ')} = ${total} = all subarrays`,
		owner: 'the element whose subarrays we count',
		blocker: 'stops the range (L or R)',
		range: 'free choice of l and r',
		step: (o: Owner) =>
			`a${o.i} = ${o.value}: L = ${o.L}, R = ${o.R}; l in [${o.L + 1}, ${o.i}], r in [${o.i}, ${o.R - 1}]; ${o.value} × ${o.left} × ${o.right} = ${o.term}; total so far ${o.running}`,
		twice: 'counted twice (two minimums, two owners)',
		once: 'counted once',
		badTitle: 'strict on both sides: owners per subarray',
	},
	vi: {
		tableTitle: 'min(a[l..r]): hàng l, cột r',
		ownedBy: (i: number, v: number) => `thuộc về a${i} = ${v}`,
		rect: (i: number, left: number, right: number) => `a${i} sở hữu một khối ${left} × ${right}`,
		stripTitle: 'mảng a, kèm số đoạn con mỗi phần tử sở hữu',
		stripCaption: (counts: number[], total: number) => `số đoạn sở hữu ${counts.join(' + ')} = ${total} = mọi đoạn con`,
		owner: 'phần tử đang đếm đoạn con',
		blocker: 'chặn khoảng (L hoặc R)',
		range: 'vùng chọn tự do của l và r',
		step: (o: Owner) =>
			`a${o.i} = ${o.value}: L = ${o.L}, R = ${o.R}; l thuộc [${o.L + 1}, ${o.i}], r thuộc [${o.i}, ${o.R - 1}]; ${o.value} × ${o.left} × ${o.right} = ${o.term}; tổng đến đây ${o.running}`,
		twice: 'bị đếm hai lần (hai minimum, hai chủ)',
		once: 'được đếm một lần',
		badTitle: 'chặt ở cả hai phía: số chủ của mỗi đoạn con',
	},
} as const;

const headers = (n: number, p: string) => Array.from({ length: n }, (_, k) => `${p}=${k + 1}`);

/** The two owners highlighted in the overview: the two 1s of the example (positions 2 and 4). */
export const OVERVIEW_OWNERS = [4, 2] as const;

/** Overview: the triangle of subarray minimums; the cells owned by a4 and a2 form rectangles. */
export function overview(lang: Lang, a = EXAMPLE) {
	const t = T[lang];
	const table = minTable(a);
	const own = ownerTable(a);
	const os = owners(a);
	const [p, q] = OVERVIEW_OWNERS;
	const marks: Record<string, Mark> = {};
	own.forEach((row, l) =>
		row.forEach((o, r) => {
			if (r < l) return;
			if (o === p || o === q) marks[`${l},${r}`] = o === p ? 'active' : 'visited';
		}),
	);
	const counts = os.map((o) => o.count);
	const total = counts.reduce((s, c) => s + c, 0);
	return {
		table: {
			rows: table,
			rowHeaders: headers(a.length, 'l'),
			colHeaders: headers(a.length, 'r'),
			marks,
			title: t.tableTitle,
			caption: `${t.rect(p, os[p - 1].left, os[p - 1].right)}; ${t.rect(q, os[q - 1].left, os[q - 1].right)}`,
			minScale: 0.75,
		},
		strip: {
			values: a,
			indexBase: 1,
			marks: { [p - 1]: 'active', [q - 1]: 'visited' } as Marks,
			subs: counts.map((c) => `×${c}`),
			title: t.stripTitle,
			caption: t.stripCaption(counts, total),
		},
		legend: [
			{ mark: 'active' as Mark, label: t.ownedBy(p, a[p - 1]) },
			{ mark: 'visited' as Mark, label: t.ownedBy(q, a[q - 1]) },
		],
		counts,
		total,
	};
}

/** Step k (1-based): the range of a_k, its blockers L and R, and the term it adds. */
export function step(k: number, lang: Lang, a = EXAMPLE) {
	const t = T[lang];
	const o = owners(a)[k - 1];
	const marks: Marks = {};
	for (let j = 0; j < a.length; j++) marks[j] = 'muted';
	for (let j = o.L; j <= o.R - 2; j++) marks[j] = undefined;
	marks[k - 1] = 'active';
	if (o.L >= 1) marks[o.L - 1] = 'bad';
	if (o.R <= a.length) marks[o.R - 1] = 'bad';
	return {
		values: a,
		indexBase: 1,
		marks,
		box: { from: o.L, to: o.R - 2, mark: 'range' as Mark },
		pointers: [{ at: k - 1, label: 'i' }],
		caption: t.step(o),
		owner: o,
	};
}

export function stepLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'active' as Mark, label: t.owner },
		{ mark: 'range' as Mark, label: t.range },
		{ mark: 'bad' as Mark, label: t.blocker },
	];
}

/** Counterexample: the subarrays counted twice when both sides use "strictly smaller". */
export function strictBoth(lang: Lang, a = EXAMPLE) {
	const t = T[lang];
	const twice = new Set(doubleCounted(a).map(([l, r]) => `${l - 1},${r - 1}`));
	const rows = minTable(a);
	const marks: Record<string, Mark> = {};
	rows.forEach((row, l) =>
		row.forEach((_, r) => {
			if (r >= l) marks[`${l},${r}`] = twice.has(`${l},${r}`) ? 'bad' : 'done';
		}),
	);
	return {
		table: {
			rows,
			rowHeaders: headers(a.length, 'l'),
			colHeaders: headers(a.length, 'r'),
			marks,
			title: t.badTitle,
			minScale: 0.75,
		},
		legend: [
			{ mark: 'bad' as Mark, label: t.twice },
			{ mark: 'done' as Mark, label: t.once },
		],
		twice: twice.size,
	};
}
