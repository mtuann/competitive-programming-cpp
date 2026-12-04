/**
 * Static figures of the Invariants And Monovariants page (EN and VI), computed from model.ts. Each helper returns
 * kit props (Matrix, Legend); invariants-monovariants.test.ts checks the numbers the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { coinPiles, EXAMPLE, GRID, path, reachTable } from './model';

const T = {
	en: {
		axes: 'row a (left pile), column b (right pile)',
		overview: 'states (a, b), 0 to 8: ✓ = can be emptied, ✗ = (a + b) mod 3 = 0 but NO, otherwise the remainder (a + b) mod 3',
		yes: 'can be emptied (YES)',
		yesMark: '✓ can be emptied (YES)',
		unbalanced: '✗ (a + b) mod 3 = 0, but one pile is more than twice the other (NO)',
		wrongSum: '1 or 2: (a + b) mod 3 ≠ 0, never (NO)',
		brute: 'brute force: ✓ = the DP says the piles can be emptied',
		residues: 'the same table, each cell showing (a + b) mod 3',
		zero: '(a + b) mod 3 = 0',
		other: 'any other remainder',
		stuck: (a: number, b: number) => `everything reachable from (${a}, ${b}): (0, 0) is not among it`,
		start: 'start',
		reached: 'reachable, but stuck or leading nowhere',
		pathTitle: (a: number, b: number, x: number, y: number) => `(${a}, ${b}): x = ${x} moves (−1, −2), then y = ${y} move (−2, −1)`,
		onPath: 'state on the constructed path',
	},
	vi: {
		axes: 'hàng a (cọc trái), cột b (cọc phải)',
		overview: 'trạng thái (a, b) từ 0 đến 8: ✓ = lấy hết được, ✗ = (a + b) mod 3 = 0 nhưng NO, còn lại là số dư (a + b) mod 3',
		yes: 'lấy hết được (YES)',
		yesMark: '✓ lấy hết được (YES)',
		unbalanced: '✗ (a + b) mod 3 = 0, nhưng một cọc lớn hơn gấp đôi cọc kia (NO)',
		wrongSum: '1 hoặc 2: (a + b) mod 3 ≠ 0, không bao giờ (NO)',
		brute: 'vét cạn: ✓ = QHĐ nói lấy hết được',
		residues: 'cùng bảng đó, mỗi ô ghi (a + b) mod 3',
		zero: '(a + b) mod 3 = 0',
		other: 'số dư khác',
		stuck: (a: number, b: number) => `mọi trạng thái đi tới được từ (${a}, ${b}): không có (0, 0)`,
		start: 'xuất phát',
		reached: 'đi tới được, nhưng kẹt hoặc không dẫn tới đâu',
		pathTitle: (a: number, b: number, x: number, y: number) => `(${a}, ${b}): x = ${x} nước (−1, −2), rồi y = ${y} nước (−2, −1)`,
		onPath: 'trạng thái trên đường đi dựng được',
	},
} as const;

const N = GRID;
const idx = Array.from({ length: N + 1 }, (_, k) => k);
const headers = (p: string) => idx.map((k) => `${p}=${k}`);
const residueRows = () => idx.map((a) => idx.map((b) => (a + b) % 3));
const base = (lang: Lang) => ({ rowHeaders: headers('a'), colHeaders: headers('b'), cellWidth: 34, cellHeight: 30, minScale: 0.7, caption: T[lang].axes });

/**
 * Overview: every state classified, by text as well as color: ✓ (green) = YES, ✗ (red) = the invariant holds but the bound
 * fails, the remainder 1 or 2 (faded) = the invariant fails.
 */
export function overview(lang: Lang) {
	const t = T[lang];
	const marks: Record<string, Mark> = {};
	for (const a of idx)
		for (const b of idx) marks[`${a},${b}`] = coinPiles(a, b) ? 'done' : (a + b) % 3 === 0 ? 'bad' : 'muted';
	return {
		grid: {
			...base(lang),
			rows: idx.map((a) => idx.map((b) => (coinPiles(a, b) ? '✓' : (a + b) % 3 === 0 ? '✗' : String((a + b) % 3)))),
			marks,
			title: t.overview,
		},
		legend: [
			{ mark: 'done' as Mark, label: t.yesMark },
			{ mark: 'bad' as Mark, label: t.unbalanced },
			{ mark: 'muted' as Mark, label: t.wrongSum },
		],
	};
}

/** Step 1: the brute-force table. */
export function bruteStep(lang: Lang) {
	const r = reachTable(N);
	const marks: Record<string, Mark> = {};
	for (const a of idx) for (const b of idx) if (r[a][b]) marks[`${a},${b}`] = 'done';
	return {
		grid: { ...base(lang), rows: idx.map((a) => idx.map((b) => (r[a][b] ? '✓' : ''))), marks, title: T[lang].brute },
		legend: [{ mark: 'done' as Mark, label: T[lang].yes }],
	};
}

/** Step 2: the remainders; every ✓ of step 1 sits on a 0. */
export function residueStep(lang: Lang) {
	const t = T[lang];
	const marks: Record<string, Mark> = {};
	for (const a of idx) for (const b of idx) marks[`${a},${b}`] = (a + b) % 3 === 0 ? 'candidate' : 'muted';
	return {
		grid: { ...base(lang), rows: residueRows(), marks, title: t.residues },
		legend: [
			{ mark: 'candidate' as Mark, label: t.zero },
			{ mark: 'muted' as Mark, label: t.other },
		],
	};
}

/** All states reachable from (a, b) by the two moves (inside the grid). */
export function reachableFrom(a: number, b: number): [number, number][] {
	const seen = new Set<string>([`${a},${b}`]);
	const out: [number, number][] = [[a, b]];
	for (let k = 0; k < out.length; k++) {
		const [p, q] = out[k];
		for (const [dp, dq] of [
			[1, 2],
			[2, 1],
		]) {
			const s: [number, number] = [p - dp, q - dq];
			if (s[0] < 0 || s[1] < 0 || seen.has(`${s[0]},${s[1]}`)) continue;
			seen.add(`${s[0]},${s[1]}`);
			out.push(s);
		}
	}
	return out;
}

export const STUCK: [number, number] = [2, 7];

/** Step 3: (2, 7) has sum 9, but nothing reachable from it is (0, 0). */
export function stuckStep(lang: Lang) {
	const t = T[lang];
	const marks: Record<string, Mark> = {};
	const [a0, b0] = STUCK;
	for (const [a, b] of reachableFrom(a0, b0)) marks[`${a},${b}`] = a === a0 && b === b0 ? 'active' : 'bad';
	return {
		grid: { ...base(lang), rows: residueRows(), marks, title: t.stuck(a0, b0) },
		legend: [
			{ mark: 'active' as Mark, label: t.start },
			{ mark: 'bad' as Mark, label: t.reached },
		],
	};
}

/** Step 4: the constructed path for the worked example (4, 5). */
export function pathStep(lang: Lang) {
	const t = T[lang];
	const [a0, b0] = EXAMPLE;
	const p = path(a0, b0)!;
	const marks: Record<string, Mark> = {};
	p.forEach(([a, b], k) => (marks[`${a},${b}`] = k === 0 ? 'active' : k === p.length - 1 ? 'done' : 'visited'));
	const x = p.filter((s, k) => k > 0 && p[k - 1][0] - s[0] === 1).length;
	return {
		grid: { ...base(lang), rows: residueRows(), marks, title: t.pathTitle(a0, b0, x, p.length - 1 - x) },
		legend: [
			{ mark: 'active' as Mark, label: t.start },
			{ mark: 'visited' as Mark, label: t.onPath },
			{ mark: 'done' as Mark, label: '(0, 0)' },
		],
	};
}
