/**
 * Figures of the Persistent Data Structures page (EN and VI import the same functions). Every path-copying figure is a
 * step of the visualizer's generator (model.ts), found by what it shows; the k-th smallest table is computed here.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import { EXAMPLE, pdsSteps, type PdsInput } from './model';

export { EXAMPLE };

export const runPds = (input: PdsInput = EXAMPLE, lang: Lang = 'en') => collect(pdsSteps(input, lang), 1000);

const find = (msg: string, args: Record<string, string | number> = {}, input: PdsInput = EXAMPLE) => {
	const i = runPds(input).findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));
	if (i < 0) throw new Error(`no step ${msg} ${JSON.stringify(args)}`);
	return i;
};

/** Step indices of the worked example (the CSES sample), in page order. */
export function frames() {
	return {
		count: runPds().length,
		built: find('build'),
		copied: find('copy'),
		leaf: find('leaf'),
		mid: find('copyNode', { tl: 1, tr: 3 }),
		root: find('root'),
		query1: find('query', { k: 1, ans: 13 }),
		query2: find('query', { k: 2, ans: 15 }),
	};
}

export function resultOf(input: PdsInput) {
	const st = runPds(input);
	return st[st.length - 1].state.result!;
}

/** The k-th smallest example of Going Deeper: a = 5 1 4 1 3, one version per prefix, counts per rank. */
export const KTH_A = [5, 1, 4, 1, 3];
export function kthTable(a: number[] = KTH_A) {
	const vals = [...new Set(a)].sort((x, y) => x - y);
	const rank = a.map((x) => vals.indexOf(x) + 1);
	const m = vals.length;
	const prefix: number[][] = [Array(m).fill(0)];
	for (let i = 0; i < a.length; i += 1) {
		const row = [...prefix[i]];
		row[rank[i] - 1] += 1;
		prefix.push(row);
	}
	/** counts of a[l..r] per rank = prefix[r] - prefix[l - 1] */
	const range = (l: number, r: number) => prefix[r].map((c, j) => c - prefix[l - 1][j]);
	/** the descent of kth(root[l-1], root[r], k) on the tree over ranks [1, m] */
	const descent = (l: number, r: number, k: number) => {
		const cnt = range(l, r);
		const sum = (x: number, y: number) => cnt.slice(x - 1, y).reduce((s, c) => s + c, 0);
		const path: { tl: number; tr: number; left: number; k: number; go: 'left' | 'right' }[] = [];
		let tl = 1;
		let tr = m;
		while (tl < tr) {
			const tm = Math.floor((tl + tr) / 2);
			const left = sum(tl, tm);
			if (k <= left) {
				path.push({ tl, tr, left, k, go: 'left' });
				tr = tm;
			} else {
				path.push({ tl, tr, left, k, go: 'right' });
				k -= left;
				tl = tm + 1;
			}
		}
		return { path, rank: tl, value: vals[tl - 1] };
	};
	return { vals, rank, prefix, range, descent };
}

/** Rows of the counts table (versions 0..n) for the Matrix figure. */
export function kthRows(lang: Lang = 'en') {
	const t = kthTable();
	return {
		rows: t.prefix.map((r) => r.map(String)),
		rowHeaders: t.prefix.map((_, i) => (lang === 'en' ? `root[${i}]` : `root[${i}]`)),
		colHeaders: t.vals.map((v, j) => `${j + 1}:${v}`),
	};
}
