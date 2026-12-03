/**
 * Model of the recurrences / master theorem page: exact evaluation of divide-and-conquer recurrences,
 * level sums of the recursion tree, the master-theorem case, and a recursion-tree generator for the
 * recursion-tree engine. Every number the page prints comes from here (asserted in recurrences.test.ts).
 */
import type { Messages, Step } from '../kit/types';
import { lineFinder } from '../kit/stepper/code';
import { CallTree, type RecursionTreeState } from '../engines/recursion-tree/recursion-tree';

/* ------------------------------------------------------------------ exact recurrences */

/** T(n) = a T(floor(n * num / den)) + f(n), T(n) = 1 for n <= 1 (the template's Recurrence). */
export interface Recurrence {
	a: number;
	num: number;
	den: number;
	f: (n: number) => number;
}

/** Exact T(n), memoized over the O(log n) sizes that appear. Mirrors Recurrence::T in recurrence-check.cpp. */
export function evalT(r: Recurrence, n: number, memo = new Map<number, number>()): number {
	if (n <= 1) return 1;
	const hit = memo.get(n);
	if (hit !== undefined) return hit;
	const v = r.a * evalT(r, Math.floor((n * r.num) / r.den), memo) + r.f(n);
	memo.set(n, v);
	return v;
}

export const lg = Math.log2;

/** Rows of the "common contest recurrences" table: recurrence, claimed bound, and a wrong guess. */
export interface TableRow {
	id: string;
	rec: Recurrence;
	g: (n: number) => number;
	wrong: (n: number) => number;
}

export const TABLE: TableRow[] = [
	{ id: 'binary', rec: { a: 1, num: 1, den: 2, f: () => 1 }, g: lg, wrong: () => 1 },
	{ id: 'ternary', rec: { a: 1, num: 2, den: 3, f: () => 1 }, g: lg, wrong: () => 1 },
	{ id: 'build', rec: { a: 2, num: 1, den: 2, f: () => 1 }, g: (n) => n, wrong: lg },
	{ id: 'merge', rec: { a: 2, num: 1, den: 2, f: (n) => n }, g: (n) => n * lg(n), wrong: (n) => n },
	{ id: 'cdq', rec: { a: 2, num: 1, den: 2, f: (n) => n * lg(n) }, g: (n) => n * lg(n) ** 2, wrong: (n) => n * lg(n) },
	{ id: 'karatsuba', rec: { a: 3, num: 1, den: 2, f: (n) => n }, g: (n) => n ** lg(3), wrong: (n) => n * lg(n) },
	{ id: 'strassen', rec: { a: 7, num: 1, den: 2, f: (n) => n * n }, g: (n) => n ** lg(7), wrong: (n) => n ** 3 },
	{ id: 'halving', rec: { a: 1, num: 1, den: 2, f: (n) => n }, g: (n) => n, wrong: (n) => n * lg(n) },
];

/** The gap case 2T(n/2) + n / log n = Theta(n log log n) (no case of the basic theorem applies). */
export const GAP: TableRow = {
	id: 'gap',
	rec: { a: 2, num: 1, den: 2, f: (n) => n / lg(n) },
	g: (n) => n * lg(lg(n)),
	wrong: (n) => n,
};

export const ratioAt = (row: TableRow, k: number, which: 'g' | 'wrong' = 'g') => evalT(row.rec, 2 ** k) / (which === 'g' ? row.g : row.wrong)(2 ** k);

/* ------------------------------------------------------------------ the master theorem */

export type MasterCase = 'leaves' | 'balanced' | 'root';

/** For f(n) = n^p: compare a with b^p (the ratio of consecutive level sums is a / b^p). */
export function caseOf(a: number, b: number, p: number): MasterCase {
	const r = a / b ** p;
	if (Math.abs(r - 1) < 1e-12) return 'balanced';
	return r > 1 ? 'leaves' : 'root';
}

/* ------------------------------------------------------------------ the interactive tree */

export type FKind = '1' | 'n' | 'n2';
export interface TreeInput {
	a: number;
	b: number;
	f: FKind;
	n: number;
}

export const fCost = (f: FKind, n: number) => (f === '1' ? 1 : f === 'n' ? n : n * n);
export const fPower = (f: FKind) => (f === '1' ? 0 : f === 'n' ? 1 : 2);
export const fText = (f: FKind) => (f === '1' ? '1' : f === 'n' ? 'n' : 'n^2');

/** Level sums a^j f(n / b^j) for j = 0..log_b n. */
export function levelSums({ a, b, f, n }: TreeInput): number[] {
	const out: number[] = [];
	for (let size = n, count = 1; ; size /= b, count *= a) {
		out.push(count * fCost(f, size));
		if (size === 1) break;
	}
	return out;
}

export const TREE_CODE = `long long solve(long long n) {    // T(n) = a T(n / b) + f(n)
    long long work = f(n);           // this call's own work
    if (n == 1) return work;         // a leaf
    for (int i = 0; i < a; ++i)
        work += solve(n / b);        // a calls on size n / b
    return work;                     // = T(n)
}`;

export const TREE_EXAMPLE = '2 2 n 16';
export const PRESETS: { id: string; input: string }[] = [
	{ id: 'merge', input: '2 2 n 16' },
	{ id: 'binary', input: '1 2 1 16' },
	{ id: 'leaves', input: '4 2 n 4' },
	{ id: 'karatsuba', input: '3 2 n 4' },
	{ id: 'root', input: '2 2 n2 16' },
];

/** "a b f n": 1 <= a <= 4, 2 <= b <= 4, f in {1, n, n2}, n a power of b with at most 16 leaves and n <= 64. */
export function parseTree(s: string): TreeInput | null {
	const parts = s.trim().split(/[\s,]+/);
	if (parts.length !== 4) return null;
	const [a, b, n] = [Number(parts[0]), Number(parts[1]), Number(parts[3])];
	const f = parts[2].replace('^', '') as FKind;
	if (!['1', 'n', 'n2'].includes(f)) return null;
	if (![a, b, n].every(Number.isInteger) || a < 1 || a > 4 || b < 2 || b > 4 || n < 1 || n > 64) return null;
	let k = 0;
	for (let m = n; m > 1; m /= b) {
		if (m % b !== 0) return null;
		k++;
	}
	if (a ** k > 16) return null;
	return { a, b, f, n };
}

export const treeMessages: Messages = {
	en: {
		'rt.enter': 'solve({n}): its own work is f({n}) = {fn}. Now it makes {a} call(s) on size {m}.',
		'rt.leaf': 'solve(1) is a leaf: work {fn}, it returns at once.',
		'rt.ret': 'All calls of solve({n}) are back: T({n}) = {fn} + {a}·T({m}) = {T}.',
		'rt.done.leaves': 'Done: T({n}) = {T}. Level sums {sums} grow by a factor {ratio}: the leaves dominate.',
		'rt.done.balanced': 'Done: T({n}) = {T}. Level sums {sums} are all equal: total = one level × {levels} levels.',
		'rt.done.root': 'Done: T({n}) = {T}. Level sums {sums} shrink by a factor {ratio}: the root dominates.',
	},
	vi: {
		'rt.enter': 'solve({n}): công việc riêng là f({n}) = {fn}. Giờ nó gọi {a} lần trên kích thước {m}.',
		'rt.leaf': 'solve(1) là một lá: công việc {fn}, trả về ngay.',
		'rt.ret': 'Mọi lời gọi con của solve({n}) đã xong: T({n}) = {fn} + {a}·T({m}) = {T}.',
		'rt.done.leaves': 'Xong: T({n}) = {T}. Tổng các tầng {sums} tăng theo hệ số {ratio}: các lá chiếm ưu thế.',
		'rt.done.balanced': 'Xong: T({n}) = {T}. Tổng các tầng {sums} bằng nhau: tổng = một tầng × {levels} tầng.',
		'rt.done.root': 'Xong: T({n}) = {T}. Tổng các tầng {sums} giảm theo hệ số {ratio}: gốc chiếm ưu thế.',
	},
};

type Gen<R> = Generator<Step<RecursionTreeState>, R>;

/** Runs TREE_CODE on the input; node label = size, sub = own work; the note shows the level sums so far. */
export function* treeSteps(input: TreeInput, code = TREE_CODE): Generator<Step<RecursionTreeState>> {
	const { a, b, f, n } = input;
	const line = lineFinder(code);
	const t = new CallTree();
	const sums: number[] = [];
	const note = () => {
		t.note = `Σ: ${sums.join(' | ')}`;
	};

	function* go(size: number, level: number): Gen<number> {
		const fn = fCost(f, size);
		sums[level] = (sums[level] ?? 0) + fn;
		note();
		t.enter(String(size), { sub: `+${fn}`, frame: `solve(${size})` });
		const vars = { n: size, level };
		if (size === 1) {
			t.ret(fn, { sub: `+${fn}` });
			yield { state: t.snapshot(), line: line('if (n == 1)'), msg: 'rt.leaf', vars, args: { fn } };
			return fn;
		}
		yield { state: t.snapshot(), line: line('long long work = f(n);'), msg: 'rt.enter', vars, args: { fn, a, m: size / b } };
		let work = fn;
		for (let i = 0; i < a; i++) work += yield* go(size / b, level + 1);
		t.ret(work, { sub: `+${fn}` });
		yield { state: t.snapshot(), line: line('return work;'), msg: 'rt.ret', vars, args: { fn, a, m: size / b, T: work } };
		return work;
	}
	const total = yield* go(n, 0);
	const c = caseOf(a, b, fPower(f));
	const ratio = a / b ** fPower(f);
	yield {
		state: t.snapshot(),
		line: line('long long solve('),
		msg: `rt.done.${c}`,
		vars: { n, T: total },
		args: { sums: sums.join(', '), levels: sums.length, ratio: c === 'root' ? `1/${1 / ratio}` : String(ratio) },
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/** Operation counts at n = 2e5 for the common bounds, plus memory and recursion depth. */
export function scaling(n = 200000) {
	const L = lg(n);
	return {
		n,
		log: L,
		nlogn: n * L,
		nlog2n: n * L * L,
		karatsuba: n ** lg(3),
		n2: n * n,
		strassen: n ** lg(7),
		/** Halving recursion: depth = ceil(log2 n) + 1 frames. */
		depthHalving: Math.ceil(L) + 1,
		/** T(n - 1) + ... recursion: n frames. */
		depthLinear: n,
		/** Merge sort with one shared int buffer: the array plus the buffer. */
		mergeBytes: 2 * 4 * n,
		/** A frame of about 100 bytes (return address, saved registers, a few locals). */
		frameBytes: 100,
		limitBytes: 256 * 1024 * 1024,
	};
}

/** Peak memory along one root-to-leaf path when every call allocates a buffer of its own size: n + n/2 + ... */
export function pathPeak(n: number): number {
	let s = 0;
	for (let m = n; m >= 1; m = Math.floor(m / 2)) s += m;
	return s;
}
