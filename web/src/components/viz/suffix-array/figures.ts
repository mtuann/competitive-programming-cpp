/**
 * Static figures and numbers of the Suffix Array And LCP page (EN and VI import the same functions).
 * Step figures are steps of the demo (demo.ts runs the lines of templates/strings/suffix-array.cpp) on
 * banana, picked by message; the overview and the counterexample are frames built here.
 * figures.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark, StrFrame, StrRow } from '../engines/strings/types';
import { doubling, EXAMPLE, kasai, saDemo } from './demo';

const T = {
	en: {
		row: (k: number, x: number, l: number | null) => `k = ${k}: suffix ${x}${l === null ? '' : `, lcp[${k - 1}] = ${l}`}`,
		lShared: 'prefix shared with the suffix above (= lcp)',
		lBest: 'the largest lcp: the longest repeat',
		t: 't = s + $',
		p: 'p after 2 rounds (first 4 letters)',
		tie: 'tied',
		sh: (i: number) => `shift ${i}`,
		lTie: 'same first 4 letters: one class',
		lDiff: 'letter 5 decides the order',
	},
	vi: {
		row: (k: number, x: number, l: number | null) => `k = ${k}: hậu tố ${x}${l === null ? '' : `, lcp[${k - 1}] = ${l}`}`,
		lShared: 'tiền tố chung với hậu tố phía trên (= lcp)',
		lBest: 'lcp lớn nhất: xâu lặp lại dài nhất',
		t: 't = s + $',
		p: 'p sau 2 vòng (4 chữ đầu)',
		tie: 'còn hòa',
		sh: (i: number) => `phép quay ${i}`,
		lTie: '4 chữ đầu giống nhau: cùng một lớp',
		lDiff: 'chữ thứ 5 quyết định thứ tự',
	},
} as const;

/** F1: the suffixes of banana in sorted order; each shares lcp letters with the one above it. */
export function overview(lang: Lang, s = EXAMPLE): StrFrame {
	const t = T[lang];
	const { sa } = doubling(s);
	const { lcp } = kasai(s, sa);
	const best = Math.max(0, ...lcp);
	const rows: StrRow[] = sa.map((x, k) => {
		const l = k ? lcp[k - 1] : null;
		const marks: Record<number, Mark | undefined> = {};
		for (let q = 0; q < (l ?? 0); q++) marks[q] = l === best ? 'done' : 'candidate';
		return { title: t.row(k, x, l), values: [...s.slice(x)], marks, indexBase: null };
	});
	return {
		rows,
		legend: [
			{ mark: 'candidate', label: t.lShared },
			{ mark: 'done', label: t.lBest },
		],
		result: { sa, lcp },
	};
}

export const COUNTER = 'bbabbab';

/** F4: stopping the doubling one round early (while 2 * len < n): on bbabbab the shifts 0 and 3 still
 *  share a class after the classes of 4 letters, so their order is a guess. */
export function counterexample(lang: Lang): StrFrame {
	const t = T[lang];
	const s = `${COUNTER}$`;
	const r = doubling(COUNTER).rounds.find((x) => x.len === 4)!;
	const tied: number[] = [];
	for (let k = 0; k < r.p.length; k++) {
		const same = r.p.filter((q) => r.c[q] === r.c[r.p[k]]);
		if (same.length > 1 && !tied.includes(r.p[k])) tied.push(r.p[k]);
	}
	const shiftRow = (i: number): StrRow => {
		const v = [...s.slice(i), ...s.slice(0, i)];
		return { title: t.sh(i), values: v, marks: { 0: 'candidate', 1: 'candidate', 2: 'candidate', 3: 'candidate', 4: 'bad' }, indexBase: null };
	};
	const pos = (i: number) => r.p.indexOf(i);
	return {
		rows: [
			{ title: t.t, values: [...s] },
			{ title: t.p, values: [...r.p], marks: { [pos(0)]: 'candidate', [pos(3)]: 'candidate' }, brackets: [{ from: Math.min(pos(0), pos(3)), to: Math.max(pos(0), pos(3)), label: t.tie, mark: 'candidate' }] },
			shiftRow(3),
			shiftRow(0),
		],
		legend: [
			{ mark: 'candidate', label: t.lTie },
			{ mark: 'bad', label: t.lDiff },
		],
		result: { tied, p: r.p, c: r.c },
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean, nth = 0) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (idx.length <= nth) throw new Error('figure step not found');
	return idx[nth];
};

/** Steps of the demo on banana shown by the worked example. */
export function exampleSteps() {
	const s = collect(saDemo.run(EXAMPLE, 'en'));
	return {
		total: s.length,
		init: at(s, (x) => x.msg === 'init'),
		keys1: at(s, (x) => x.msg === 'keys'),
		round1: at(s, (x) => x.msg === 'round'),
		round2: at(s, (x) => x.msg === 'round', 1),
		saDone: at(s, (x) => x.msg === 'saDone'),
		set3: at(s, (x) => x.msg === 'kSet' && x.vars?.i === 3),
		reuse4: at(s, (x) => x.msg === 'kReuse' && x.vars?.i === 4),
		done: s.length - 1,
	};
}

/** How Far It Scales: n = 1e5 (CSES Repeating Substring) and 1e6. */
export function scale() {
	const rows = [1e3, 1e4, 1e5, 1e6].map((n) => {
		const lg = Math.ceil(Math.log2(n + 1));
		return {
			n,
			rounds: lg,
			// sorting suffixes as strings: ~ n log2 n comparisons of up to n/2 letters on a^n
			naive: n * Math.log2(n) * (n / 2),
			// one round = about 6 passes over n + 1 entries (shift, count, prefix sums, place, classes, ...)
			doubling: 6 * (n + 1) * lg,
			kasai: 2 * n,
		};
	});
	const N = 1e5;
	return { rows, memorySA: 5 * 4 * (N + 1), memoryKasai: 2 * 4 * N, sparse: 4 * N * Math.floor(Math.log2(N - 1) + 1) };
}
