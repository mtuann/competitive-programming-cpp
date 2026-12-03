/**
 * Static figures and computed numbers of the Lexicographic Enumeration page (EN and VI share them).
 * Every number the page prints is computed here and asserted in perm.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE, RANK_EXAMPLE, allPermutations, fact, permSteps, permutationRank, type Query } from './perm';

/** Overview: the 6 permutations of 1..3 in order, grouped into blocks by the first value; rank 3 is 2 3 1. */
export function overview(lang: Lang, target = 3): ApFrame {
	const perms = allPermutations(3);
	const marks: Record<number, Mark | undefined> = {};
	perms.forEach((p, i) => (marks[i] = i === target ? 'done' : p[0] === perms[target][0] ? 'range' : undefined));
	const lead = lang === 'en' ? 'starts with' : 'bắt đầu bằng';
	return {
		rows: [
			{
				title: lang === 'en' ? 'all permutations of 1..3, by rank r' : 'mọi hoán vị của 1..3, theo hạng r',
				values: perms.map((p) => p.join('')),
				marks,
				brackets: [1, 2, 3].map((v) => ({ from: (v - 1) * 2, to: (v - 1) * 2 + 1, label: `${lead} ${v}`, mark: v === perms[target][0] ? ('range' as Mark) : undefined })),
			},
		],
		legend: [
			{ mark: 'range', label: lang === 'en' ? 'the block of the answer: 2! = 2 ranks' : 'khối chứa đáp án: 2! = 2 hạng' },
			{ mark: 'done', label: lang === 'en' ? 'rank 3 = 2·2! + 1·1!' : 'hạng 3 = 2·2! + 1·1!' },
		],
	};
}

export const exampleSteps = (lang: Lang) => collect(permSteps(EXAMPLE, lang));
export const rankSteps = (lang: Lang) => collect(permSteps(RANK_EXAMPLE, lang));

/** Indices of the worked-example figures. */
export function stepIndex() {
	const s = exampleSteps('en');
	const nth = (msg: string, k: number) => s.map((x, i) => (x.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { choose0: nth('choose', 0), place0: nth('place', 0), choose1: nth('choose', 1), place1: nth('place', 1), done: s.length - 1, total: s.length };
}

/** Unranking table: one row per position (the factorial digits of r). */
export function unrankRows(q: Query = EXAMPLE) {
	if (q.type !== 1) return [];
	let r = q.k - 1;
	const rest = Array.from({ length: q.n }, (_, i) => i + 1);
	return Array.from({ length: q.n }, (_, i) => {
		const block = fact(q.n - 1 - i);
		const d = Math.floor(r / block);
		const row = { i, r, block, d, v: rest[d], left: r % block };
		r %= block;
		rest.splice(d, 1);
		return row;
	});
}

/** Ranking table for the CSES sample 2 4 5 3 1. */
export function rankRows(p: number[] = RANK_EXAMPLE.type === 2 ? RANK_EXAMPLE.p : []) {
	let total = 0;
	return p.map((v, i) => {
		const smaller = p.slice(i + 1).filter((x) => x < v).length;
		const block = fact(p.length - 1 - i);
		total += smaller * block;
		return { i, v, smaller, block, add: smaller * block, total };
	});
}

/** Numbers of How Far It Scales and the capping discussion (BigInt where they pass 2^53). */
export function scaleNumbers() {
	const big = (m: number) => {
		let f = 1n;
		for (let i = 2n; i <= BigInt(m); i++) f *= i;
		return f;
	};
	const LL = (1n << 63n) - 1n;
	let maxFit = 0;
	while (big(maxFit + 1) <= LL) maxFit++;
	let mFor1e18 = 1;
	while (big(mFor1e18) <= 10n ** 18n) mFor1e18++;
	return {
		f20: big(20).toString(),
		f21: big(21).toString(),
		maxFit,
		mFor1e18,
		bruteSteps20: big(20).toString(),
		perQueryOps: 20 * 20,
		totalOps: 1000 * 20 * 20,
		rankSample: permutationRank([2, 4, 5, 3, 1]),
	};
}
