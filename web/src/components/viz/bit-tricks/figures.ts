/**
 * Static figures and computed tables of the bit-tricks page (EN and VI). Every number shown is computed
 * from the model in ./bit-tricks.ts, never typed by hand; bit-tricks.test.ts asserts the numbers the prose prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { bin, bit, bitsHighToLow, diffOf, groupA, lowbit, lowestIndex, SAMPLE_P, submasks, submasksWithoutAnd, subsetSums, total, weightA, bestMasks, popcount } from './bit-tricks';

type Marks = Record<number, Mark | undefined>;
type CellMarks = Record<string, Mark | undefined>;

const sub2 = (s: string) => `${s}₂`;

const T = {
	en: {
		set: 'subset',
		items: 'items a = bit 0, b = bit 1, c = bit 2',
		inA: 'in group A (bit is 1)',
		inB: 'in group B (bit is 0)',
		low: 'the lowest set bit',
		inSet: 'item in the subset (bit is 1)',
		submasksOf: 'submasks of {M} = {B}, in loop order',
		notInM: 'bit not in M: never 1',
		withoutAnd: 'sub = sub − 1 from {M}: {X} is not a submask',
		badBit: 'bit outside M',
		vocab: {
			and: 'intersection',
			or: 'union',
			xor: 'in exactly one',
			minus: 'a minus b',
			has: 'is item 2 in a?',
			add: 'add item 0',
			low: 'lowest item (lowbit)',
			drop: 'drop the lowest item',
			pop: 'number of items',
			ctz: 'index of lowest item',
		},
	},
	vi: {
		set: 'tập con',
		items: 'phần tử a = bit 0, b = bit 1, c = bit 2',
		inA: 'thuộc nhóm A (bit bằng 1)',
		inB: 'thuộc nhóm B (bit bằng 0)',
		low: 'bit bật thấp nhất',
		inSet: 'phần tử thuộc tập con (bit bằng 1)',
		submasksOf: 'các mask con của {M} = {B}, theo thứ tự vòng lặp',
		notInM: 'bit không thuộc M: không bao giờ bằng 1',
		withoutAnd: 'sub = sub − 1 từ {M}: {X} không phải mask con',
		badBit: 'bit nằm ngoài M',
		vocab: {
			and: 'giao',
			or: 'hợp',
			xor: 'thuộc đúng một tập',
			minus: 'a trừ b',
			has: 'phần tử 2 có thuộc a?',
			add: 'thêm phần tử 0',
			low: 'phần tử thấp nhất (lowbit)',
			drop: 'bỏ phần tử thấp nhất',
			pop: 'số phần tử',
			ctz: 'chỉ số phần tử thấp nhất',
		},
	},
} as const;

const bitHeaders = (n: number) => Array.from({ length: n }, (_, c) => `bit ${n - 1 - c}`);
const setText = (mask: number, names: string[]) => `{${names.filter((_, i) => bit(mask, i)).join(', ')}}`;

/** Overview: the 8 masks of 3 bits are the 8 subsets of {a, b, c}. */
export function overview(lang: Lang, n = 3, names = ['a', 'b', 'c']) {
	const t = T[lang];
	const rows: (string | number)[][] = [];
	const marks: CellMarks = {};
	for (let mask = 0; mask < 1 << n; mask++) {
		const bits = bitsHighToLow(mask, n);
		bits.forEach((b, c) => {
			if (b) marks[`${mask},${c}`] = 'done';
		});
		rows.push([...bits, setText(mask, names)]);
	}
	return {
		matrix: { rows, rowHeaders: rows.map((_, m) => m), colHeaders: [...bitHeaders(n), t.set], marks, separatorBefore: n, title: t.items },
		legend: [{ mark: 'done' as Mark, label: t.inSet }],
		count: 1 << n,
	};
}

/** The vocabulary table on a = 12, b = 10 (4 bits). */
export function vocabulary(lang: Lang, a = 12, b = 10, n = 4) {
	const v = T[lang].vocab;
	const row = (expr: string, value: number, meaning: string, binary = true) => ({ expr, value, bin: binary ? sub2(bin(value, n)) : '', meaning });
	return {
		a,
		b,
		aBin: sub2(bin(a, n)),
		bBin: sub2(bin(b, n)),
		rows: [
			row('a & b', a & b, v.and),
			row('a | b', a | b, v.or),
			row('a ^ b', a ^ b, v.xor),
			row('a & ~b', a & ~b, v.minus),
			row('(a >> 2) & 1', (a >> 2) & 1, v.has, false),
			row('a | (1 << 0)', a | 1, v.add),
			row('a & -a', lowbit(a), v.low),
			row('a & (a - 1)', a & (a - 1), v.drop),
			row('popcount(a)', popcount(a), v.pop, false),
			row('ctz(a)', lowestIndex(a), v.ctz, false),
		],
		subset: (a & b) === b,
		and: a & b,
	};
}

/** Legend of the worked-example mask figures. */
export function maskLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'done' as Mark, label: t.inA },
		{ mark: 'muted' as Mark, label: t.inB },
		{ mark: 'active' as Mark, label: t.low },
	];
}

/** One mask over the sample: bits (bit n-1 left) and weights, group A green, group B faded. */
export function maskFigure(mask: number, p = SAMPLE_P) {
	const n = p.length;
	const colMarks: Marks = {};
	for (let c = 0; c < n; c++) colMarks[c] = bit(mask, n - 1 - c) ? 'done' : 'muted';
	const a = weightA(mask, p);
	const A = groupA(mask, p);
	return {
		matrix: {
			rows: [bitsHighToLow(mask, n), Array.from({ length: n }, (_, c) => p[n - 1 - c])],
			rowHeaders: ['mask', 'w'],
			colHeaders: bitHeaders(n),
			colMarks,
			title: `mask = ${mask} = ${sub2(bin(mask, n))} → A = {${A.join(', ')}}, a = ${a}`,
		},
		bin: bin(mask, n),
		group: A,
		a,
		total: total(p),
		diff: diffOf(mask, p),
	};
}

/** The lowbit step of subset_sums: sum[mask] = sum[mask ^ low] + w[index of low]. */
export function lowbitFigure(mask: number, p = SAMPLE_P) {
	const n = p.length;
	const f = maskFigure(mask, p);
	const low = lowbit(mask);
	const i = lowestIndex(low);
	const rest = mask ^ low;
	const sums = subsetSums(p);
	const colMarks: Marks = { ...f.matrix.colMarks, [n - 1 - i]: 'active' };
	return {
		matrix: { ...f.matrix, colMarks, title: `sum[${mask}] = sum[${rest}] + w[${i}] = ${sums[rest]} + ${p[i]} = ${sums[mask]}` },
		bin: f.bin,
		low,
		lowBin: bin(low, n),
		index: i,
		rest,
		restBin: bin(rest, n),
		restGroup: groupA(rest, p),
		restSum: sums[rest],
		wi: p[i],
		sum: sums[mask],
	};
}

/** Rows of the "all optimal masks" table. */
export function bestRows(p = SAMPLE_P) {
	return bestMasks(p).map((mask) => ({ mask, bin: bin(mask, p.length), group: groupA(mask, p).join(', '), a: weightA(mask, p), diff: diffOf(mask, p) }));
}

/** The submask loop on M, one row per visited submask (bits of M on the right). */
export function submaskFigure(lang: Lang, M = 11, n = 4) {
	const t = T[lang];
	const list = submasks(M);
	const colMarks: Marks = {};
	for (let c = 0; c < n; c++) if (!bit(M, n - 1 - c)) colMarks[c] = 'muted';
	return {
		matrix: {
			rows: list.map((s) => bitsHighToLow(s, n)),
			rowHeaders: list,
			colHeaders: bitHeaders(n),
			colMarks,
			title: t.submasksOf.replace('{M}', String(M)).replace('{B}', sub2(bin(M, n))),
		},
		legend: [{ mark: 'muted' as Mark, label: t.notInM }],
		list,
		count: list.length,
		popcount: popcount(M),
	};
}

/** Counterexample: without & M the loop leaves the submasks of M. */
export function counterFigure(lang: Lang, M = 11, n = 4) {
	const t = T[lang];
	const list = submasksWithoutAnd(M);
	const last = list[list.length - 1];
	const marks: CellMarks = {};
	for (let c = 0; c < n; c++) {
		const b = n - 1 - c;
		if (bit(last, b) && !bit(M, b)) marks[`${list.length - 1},${c}`] = 'bad';
	}
	const extra = Array.from({ length: n }, (_, b) => b).filter((b) => bit(last, b) && !bit(M, b));
	return {
		matrix: {
			rows: list.map((s) => bitsHighToLow(s, n)),
			rowHeaders: list,
			colHeaders: bitHeaders(n),
			marks,
			title: t.withoutAnd.replace('{M}', String(M)).replace('{X}', String(last)),
		},
		legend: [{ mark: 'bad' as Mark, label: t.badBit }],
		list,
		last,
		lastBin: bin(last, n),
		extra,
	};
}

/** Scientific format like 2.1·10⁷ (plain below 10^5). */
export function sci(x: number) {
	if (x < 1e5) return String(x);
	const e = Math.floor(Math.log10(x));
	let m = Math.round((x / 10 ** e) * 10) / 10;
	let k = e;
	if (m >= 10) {
		m /= 10;
		k += 1;
	}
	const sup = String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	return `${m.toFixed(1)}·10${sup}`;
}

/** ✓ at most 10^8 operations, ? up to 10^9 (risky), ✗ beyond. */
export const verdict = (ops: number) => (ops <= 1e8 ? '✓' : ops <= 1e9 ? '?' : '✗');

/** The limits table of How Far It Scales. */
export function limitsRows(ns = [10, 15, 20, 25, 30, 40]) {
	return ns.map((n) => {
		const two = 2 ** n;
		const ntwo = n * two;
		const three = 3 ** n;
		return { n, two: `${sci(two)} ${verdict(two)}`, ntwo: `${sci(ntwo)} ${verdict(ntwo)}`, three: `${sci(three)} ${verdict(three)}` };
	});
}

/** Bytes of a long long array indexed by mask, in MiB. */
export const maskArrayMiB = (n: number) => (8 * 2 ** n) / 2 ** 20;
