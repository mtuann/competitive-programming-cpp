import { format, type Lang, type Messages, type Step } from '../kit/types';

/**
 * Default input: the worked example on the topic page. The array is a[1..n] (the JS array holds a[1] at position 0);
 * queries are 1-based inclusive, like the template's sum(l, r).
 */
export const EXAMPLE_A = [3, 1, 4, 1, 5, 9, 2, 6];
export const EXAMPLE_QUERIES = '3 6; 1 3; 6 8';
export const MAX_N = 12;
export const MAX_QUERIES = 4;
export const MAX_ABS = 99;

/** One query: a[l] + ... + a[r], 1-based inclusive (l = r + 1 is the empty range). */
export interface Query {
	l: number;
	r: number;
}

export interface PrefixInput {
	a: number[];
	queries: Query[];
}

export type Phase = 'init' | 'build' | 'read-r' | 'answer' | 'done';

export interface PrefixState {
	phase: Phase;
	a: number[];
	/** pref[0..n]; cells after the build position still hold the initial 0. */
	pref: (number | null)[];
	/** Build: 1-based index i of the loop (0 outside the build). */
	i: number;
	queries: Query[];
	/** Query being answered (-1 outside the query phase). */
	k: number;
	/** Answers so far (null = not answered yet). */
	answers: (number | null)[];
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Cuts `struct PrefixSum1D { ... };` out of the template so the code panel shows only the struct. */
export function extractStruct(template: string): string {
	const lines = template.split('\n');
	const start = lines.findIndex((l) => l.startsWith('struct PrefixSum1D'));
	if (start < 0) return template;
	const end = lines.findIndex((l, k) => k > start && l.startsWith('};'));
	return lines.slice(start, end < 0 ? undefined : end + 1).join('\n');
}

/** pref[0..n] with pref[i] = a[1] + ... + a[i] (the JS array `a` holds a[1..n] at positions 0..n-1). */
export function prefixSums(a: number[]): number[] {
	const pref = [0];
	for (const x of a) pref.push(pref[pref.length - 1] + x);
	return pref;
}

/** O(r - l + 1) reference for one 1-based inclusive query a[l] + ... + a[r] (a[i] is the JS a[i - 1]). */
export function bruteSum(a: number[], l: number, r: number): number {
	let s = 0;
	for (let i = l; i <= r; i++) s += a[i - 1];
	return s;
}

export type InputError = { code: 'n' } | { code: 'value' } | { code: 'syntax'; k: number } | { code: 'range'; k: number } | { code: 'count' };
export type ParseResult = { ok: true; input: PrefixInput } | { ok: false; error: InputError };

const numbers = (text: string) =>
	text
		.split(/[\s,]+/)
		.filter(Boolean)
		.map(Number);

/** Validates the two text fields. Never throws; errors carry a code so the page can show them in its language. */
export function parseInput(arrayText: string, queriesText: string): ParseResult {
	const a = numbers(arrayText);
	if (a.length < 1 || a.length > MAX_N) return { ok: false, error: { code: 'n' } };
	if (a.some((v) => !Number.isInteger(v) || Math.abs(v) > MAX_ABS)) return { ok: false, error: { code: 'value' } };
	const n = a.length;
	const parts = queriesText
		.split(/[;\n]+/)
		.map((p) => p.trim())
		.filter(Boolean);
	if (parts.length > MAX_QUERIES) return { ok: false, error: { code: 'count' } };
	const queries: Query[] = [];
	for (let k = 0; k < parts.length; k++) {
		const nums = numbers(parts[k]);
		if (nums.length !== 2 || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: { code: 'syntax', k: k + 1 } };
		const [l, r] = nums;
		if (l < 1 || r > n || l > r + 1) return { ok: false, error: { code: 'range', k: k + 1 } };
		queries.push({ l, r });
	}
	return { ok: true, input: { a, queries } };
}

export const inputErrors: Messages = {
	en: {
		n: `Give between 1 and ${MAX_N} numbers for the array.`,
		value: `Array values must be whole numbers between -${MAX_ABS} and ${MAX_ABS}.`,
		syntax: 'Query {k}: write two whole numbers "l r", and separate queries with ";".',
		range: 'Query {k}: need 1 ≤ l, r ≤ n = {n}, and l ≤ r + 1 (1-based, inclusive).',
		count: `At most ${MAX_QUERIES} queries, so the steps stay readable.`,
	},
	vi: {
		n: `Mảng cần từ 1 đến ${MAX_N} số.`,
		value: `Giá trị trong mảng phải là số nguyên trong khoảng -${MAX_ABS}..${MAX_ABS}.`,
		syntax: 'Truy vấn thứ {k}: cần hai số nguyên "l r", các truy vấn cách nhau bởi dấu ";".',
		range: 'Truy vấn thứ {k}: cần 1 ≤ l, r ≤ n = {n} và l ≤ r + 1 (đánh số từ 1, lấy cả hai đầu).',
		count: `Tối đa ${MAX_QUERIES} truy vấn để các bước còn dễ theo dõi.`,
	},
};

export function errorText(lang: Lang, error: InputError, n: number): string {
	return format(inputErrors[lang][error.code], { ...error, n } as Record<string, string | number>);
}

export const formatQueries = (queries: Query[]) => queries.map((q) => `${q.l} ${q.r}`).join('; ');

/** Runs the template's constructor loop, then answers each query with sum(l, r) = pref[r] - pref[l - 1]. */
export function* prefixSum(input: PrefixInput, code: string): Generator<Step<PrefixState>> {
	const { a, queries } = input;
	const n = a.length;
	const lines = {
		ctor: lineOf(code, 'explicit PrefixSum1D'),
		loop: lineOf(code, 'pref[i] = pref[i - 1] + a[i]'),
		sum: lineOf(code, 'return pref[r] - pref[l - 1]'),
	};
	const pref: (number | null)[] = Array(n + 1).fill(0); // the template fills pref with zeros
	const answers: (number | null)[] = queries.map(() => null);
	const snap = (phase: Phase, extra: Partial<PrefixState> = {}): PrefixState => ({
		phase,
		a: [...a],
		pref: [...pref],
		i: 0,
		queries: queries.map((q) => ({ ...q })),
		k: -1,
		answers: [...answers],
		...extra,
	});

	pref[0] = 0;
	yield { state: snap('init', { i: 0 }), line: lines.ctor, msg: 'init', vars: { n, 'pref.size()': n + 1 }, args: { size: n + 1 } };
	for (let i = 1; i <= n; i++) {
		const before = pref[i - 1] as number;
		const ai = a[i - 1];
		pref[i] = before + ai;
		yield {
			state: snap('build', { i }),
			line: lines.loop,
			msg: i === 1 ? 'build.first' : 'build.step',
			vars: { i, 'a[i]': ai, 'pref[i]': pref[i] as number },
			args: { i, im1: i - 1, before, ai: ai < 0 ? `(${ai})` : ai, after: pref[i] as number },
		};
	}
	yield { state: snap('done', { i: 0 }), line: lines.ctor, msg: 'built', vars: { 'pref[n]': pref[n] as number }, args: { total: pref[n] as number } };

	for (let k = 0; k < queries.length; k++) {
		const { l, r } = queries[k];
		const pr = pref[r] as number;
		const pl = pref[l - 1] as number;
		yield {
			state: snap('read-r', { i: 0, k }),
			line: lines.sum,
			msg: l > r ? 'query.empty' : l === 1 ? 'query.read1' : 'query.read',
			vars: { l, r, 'pref[r]': pr, 'pref[l - 1]': pl },
			args: { q: k + 1, pr, pl, len: r - l + 1, lm1: l - 1 },
		};
		answers[k] = pr - pl;
		const brute = bruteSum(a, l, r);
		yield {
			state: snap('answer', { i: 0, k }),
			line: lines.sum,
			msg: answers[k] === brute ? 'query.ok' : 'query.bad',
			vars: { l, r, 'sum(l, r)': answers[k] as number },
			args: { lm1: l - 1, pr, pl: pl < 0 ? `(${pl})` : pl, ans: answers[k] as number, len: r - l + 1, brute },
		};
	}
}

export const messages: Messages = {
	en: {
		init: 'pref gets n + 1 = {size} cells, all 0. pref[0] = 0 is the empty prefix: the base case of the invariant.',
		'build.first': 'i = 1: pref[1] = pref[0] + a[1] = {before} + {ai} = {after}.',
		'build.step': 'i = {i}: pref[{i}] = pref[{im1}] + a[{i}] = {before} + {ai} = {after}. Everything already inside pref[{im1}] is not added again.',
		built: 'Build done: n additions. pref[n] = {total} is the sum of the whole array.',
		'query.read': 'Query {q}: sum({l}, {r}) reads two cells. pref[{r}] = {pr} covers a[1..{r}]; pref[{lm1}] = {pl} covers a[1..{lm1}], the part before the range.',
		'query.read1': 'Query {q}: sum(1, {r}) reads pref[{r}] = {pr}, which covers a[1..{r}], and pref[0] = 0, the empty prefix: nothing to remove, no special case.',
		'query.empty': 'Query {q}: l = r + 1, the empty range. pref[{r}] and pref[{lm1}] are the same cell ({pr}).',
		'query.ok': 'pref[{r}] − pref[{lm1}] = {pr} − {pl} = {ans}. The brute force adds {len} cell(s) and gets {brute} too: same answer, two reads.',
		'query.bad': 'pref[{r}] − pref[{lm1}] = {ans}, but the brute force gives {brute}.',
	},
	vi: {
		init: 'pref có n + 1 = {size} ô, đều bằng 0. pref[0] = 0 là tiền tố rỗng: bước cơ sở của bất biến.',
		'build.first': 'i = 1: pref[1] = pref[0] + a[1] = {before} + {ai} = {after}.',
		'build.step': 'i = {i}: pref[{i}] = pref[{im1}] + a[{i}] = {before} + {ai} = {after}. {im1} phần tử đã nằm trong pref[{im1}] không phải cộng lại.',
		built: 'Xây xong: n phép cộng. pref[n] = {total} là tổng cả mảng.',
		'query.read': 'Truy vấn {q}: sum({l}, {r}) đọc hai ô. pref[{r}] = {pr} phủ a[1..{r}]; pref[{lm1}] = {pl} phủ a[1..{lm1}], phần đứng trước đoạn.',
		'query.read1': 'Truy vấn {q}: sum(1, {r}) đọc pref[{r}] = {pr}, phủ a[1..{r}], và pref[0] = 0 là tiền tố rỗng: không có gì để trừ, không cần trường hợp riêng.',
		'query.empty': 'Truy vấn {q}: l = r + 1, đoạn rỗng. pref[{r}] và pref[{lm1}] là cùng một ô ({pr}).',
		'query.ok': 'pref[{r}] − pref[{lm1}] = {pr} − {pl} = {ans}. Vét cạn cộng {len} ô và cũng được {brute}: cùng đáp án, chỉ hai lần đọc.',
		'query.bad': 'pref[{r}] − pref[{lm1}] = {ans}, nhưng vét cạn cho {brute}.',
	},
};
