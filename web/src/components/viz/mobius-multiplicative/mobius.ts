/**
 * Möbius and multiplicative counting: the model behind every figure, number and the visualizer of the page.
 * The generator mirrors LinearSieve (the mu part), count_divisible_multiples and count_coprime_pairs of
 * templates/math/mobius-linear-sieve.cpp (dp-table engine): one row per array of the template, one column per
 * d = 1..max_v. Indices are the numbers themselves (column c is d = c + 1), as in the template.
 */
import template from '../../../../../templates/math/mobius-linear-sieve.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { dedent, extractBlock, lineFinder } from '../kit/stepper/code';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';

/** Worked example of the page (and the template's demo): 6 numbers, max 12, 4 coprime pairs. */
export const EXAMPLE = [2, 3, 4, 6, 9, 12];
/** CSES 2417 sample: 19 coprime pairs. */
export const SAMPLE = [5, 4, 20, 1, 16, 17, 5, 15];
/** Visualizer limits: 1..MAX_COUNT numbers, each in 1..MAX_VALUE (columns d = 1..20). */
export const MAX_COUNT = 10;
export const MAX_VALUE = 20;

export const CODE = [
	dedent(extractBlock(template, 'explicit LinearSieve(int n)')),
	extractBlock(template, 'vector<int> count_divisible_multiples('),
	extractBlock(template, 'long long count_coprime_pairs('),
].join('\n\n');

/* ------------------------------------------------------------------ plain model (reference for tests) */

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** mu(1..n) by factorization (index 0 unused). */
export function mobius(n: number): number[] {
	const mu = new Array<number>(n + 1).fill(0);
	for (let x = 1; x <= n; x++) {
		let v = x;
		let k = 0;
		let sq = false;
		for (let p = 2; p * p <= v; p++) {
			if (v % p) continue;
			let e = 0;
			while (v % p === 0) {
				v /= p;
				e++;
			}
			k++;
			if (e > 1) sq = true;
		}
		if (v > 1) k++;
		mu[x] = sq ? 0 : k % 2 ? -1 : 1;
	}
	return mu;
}

/** phi(1..n) by factorization. */
export function phi(n: number): number[] {
	const out = new Array<number>(n + 1).fill(0);
	for (let x = 1; x <= n; x++) {
		let v = x;
		let r = x;
		for (let p = 2; p * p <= v; p++) {
			if (v % p) continue;
			while (v % p === 0) v /= p;
			r = (r / p) * (p - 1);
		}
		if (v > 1) r = (r / v) * (v - 1);
		out[x] = r;
	}
	return out;
}

export const choose2 = (c: number) => (c * (c - 1)) / 2;

/** cnt[d] = how many values are divisible by d, d = 1..max. */
export function divisibleCounts(values: number[], max = Math.max(...values)): number[] {
	const cnt = new Array<number>(max + 1).fill(0);
	for (let d = 1; d <= max; d++) for (const x of values) if (x % d === 0) cnt[d]++;
	return cnt;
}

/** Unordered coprime pairs by brute force. */
export function bruteCoprime(values: number[]): number {
	let c = 0;
	for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) if (gcd(values[i], values[j]) === 1) c++;
	return c;
}

/** sum_d mu(d) C(cnt[d], 2): the template's formula. */
export function mobiusCoprime(values: number[]): number {
	const max = Math.max(...values);
	const mu = mobius(max);
	const cnt = divisibleCounts(values, max);
	let s = 0;
	for (let d = 1; d <= max; d++) s += mu[d] * choose2(cnt[d]);
	return s;
}

/** The wrong formula: C(n, 2) minus the pairs under each prime only. */
export function primesOnly(values: number[]): number {
	const max = Math.max(...values);
	const mu = mobius(max);
	const cnt = divisibleCounts(values, max);
	let s = choose2(values.length);
	for (let d = 2; d <= max; d++) if (mu[d] === -1 && isPrime(d)) s -= choose2(cnt[d]);
	return s;
}

export const isPrime = (x: number) => {
	if (x < 2) return false;
	for (let p = 2; p * p <= x; p++) if (x % p === 0) return false;
	return true;
};

/** exact[g] = pairs with gcd exactly g, from the top (pairs_with_gcd_exactly). */
export function exactLayers(values: number[]): number[] {
	const max = Math.max(...values);
	const cnt = divisibleCounts(values, max);
	const exact = new Array<number>(max + 1).fill(0);
	for (let g = max; g >= 1; g--) {
		exact[g] = choose2(cnt[g]);
		for (let k = 2 * g; k <= max; k += g) exact[g] -= exact[k];
	}
	return exact;
}

/** Pairs (i < j) with their gcd, for the brute-force overview. */
export function gcdTable(values: number[]): (number | '')[][] {
	return values.map((a, i) => values.map((b, j) => (j > i ? gcd(a, b) : '')));
}

/** Sum over d <= n of n / d (integer division): the multiples loop's work. */
export function harmonicWork(n: number): number {
	let s = 0;
	for (let d = 1; d <= n; d++) s += Math.floor(n / d);
	return s;
}

/* ------------------------------------------------------------------ visualizer steps */

export const ROWS = { freq: 0, mu: 1, cnt: 2, pairs: 3, add: 4 } as const;

export const messages: Messages = {
	en: {
		freq: 'freq[x] counts each value: {list}. Columns are d = 1..{max}.',
		prime: 'i = {i} has no smaller prime factor: it is prime, μ({i}) = −1. The inner loop sets {set}.',
		comp: 'i = {i} is composite (lp = {lp}), μ({i}) = {mui} was set earlier. The inner loop sets {set}.',
		cnt: 'cnt[{d}] adds freq of the multiples {mults}: {c} values are divisible by {d}.',
		sum: 'd = {d}: μ = {m}, C(cnt, 2) = C({c}, 2) = {p} pairs with d | gcd. Add {add}: answer = {total}.',
		skipMu: 'd = {d}: μ = 0 ({d} has a square factor), so its {p} pairs are not counted again. Answer stays {total}.',
		skipPairs: 'd = {d}: cnt = {c}, no pair has a gcd divisible by {d}. Answer stays {total}.',
		ret: 'Answer {total} coprime pairs (brute force over all {all} pairs: {brute}).',
	},
	vi: {
		freq: 'freq[x] đếm mỗi giá trị: {list}. Các cột là d = 1..{max}.',
		prime: 'i = {i} không có ước nguyên tố nhỏ hơn: nó là số nguyên tố, μ({i}) = −1. Vòng lặp trong gán {set}.',
		comp: 'i = {i} là hợp số (lp = {lp}), μ({i}) = {mui} đã được gán trước đó. Vòng lặp trong gán {set}.',
		cnt: 'cnt[{d}] cộng freq của các bội {mults}: có {c} giá trị chia hết cho {d}.',
		sum: 'd = {d}: μ = {m}, C(cnt, 2) = C({c}, 2) = {p} cặp có d | gcd. Cộng {add}: đáp án = {total}.',
		skipMu: 'd = {d}: μ = 0 ({d} có thừa số chính phương), nên {p} cặp của nó không được đếm lại. Đáp án vẫn là {total}.',
		skipPairs: 'd = {d}: cnt = {c}, không cặp nào có gcd chia hết cho {d}. Đáp án vẫn là {total}.',
		ret: 'Đáp án {total} cặp nguyên tố cùng nhau (vét cạn trên cả {all} cặp: {brute}).',
	},
};

const sign = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');
const showMu = (m: number) => (m < 0 ? `−${-m}` : `${m}`);

/** count_coprime_pairs(values) step by step (sieve, multiples, sum). */
export function* mobiusSteps(values: number[], code = CODE): Generator<Step<DpTableState>> {
	const L = lineFinder(code);
	const max = Math.max(...values);
	const cols = max;
	const cells: (string | number | null)[][] = Array.from({ length: 5 }, () => new Array<string | number | null>(cols).fill(null));
	const rowHeaders = ['freq[d]', 'μ(d)', 'cnt[d]', 'C(cnt, 2)', 'μ · C'];
	const colHeaders = Array.from({ length: cols }, (_, c) => c + 1);
	const copy = () => cells.map((r) => [...r]);
	const at = (row: number, d: number): Cell => [row, d - 1];
	const base = (extra: Partial<DpTableState>): DpTableState => ({ cells: copy(), rowHeaders, colHeaders, corner: 'd', ...extra });

	const freq = new Array<number>(max + 1).fill(0);
	for (const x of values) freq[x]++;
	for (let d = 1; d <= max; d++) cells[ROWS.freq][d - 1] = freq[d];
	const list = [...new Set(values)]
		.sort((a, b) => a - b)
		.map((x) => `freq[${x}] = ${freq[x]}`)
		.join(', ');
	yield { state: base({ focusRow: ROWS.freq }), line: L('++freq[x]'), msg: 'freq', args: { list, max } };

	// linear sieve, mu only (the template computes phi alongside)
	const lp = new Array<number>(max + 1).fill(0);
	const mu = new Array<number>(max + 1).fill(0);
	const primes: number[] = [];
	mu[1] = 1;
	cells[ROWS.mu][0] = 1;
	for (let i = 2; i <= max; i++) {
		const isP = lp[i] === 0;
		if (isP) {
			lp[i] = i;
			primes.push(i);
			mu[i] = -1;
			cells[ROWS.mu][i - 1] = -1;
		}
		const set: string[] = [];
		const marks: Record<string, Mark> = {};
		for (const p of primes) {
			if (p > lp[i] || i * p > max) break;
			const v = i * p;
			lp[v] = p;
			mu[v] = p === lp[i] ? 0 : -mu[i];
			cells[ROWS.mu][v - 1] = mu[v];
			marks[`${ROWS.mu},${v - 1}`] = 'candidate';
			set.push(`μ(${v}) = ${p === lp[i] ? `0 (${p}² | ${v})` : `−μ(${i}) = ${showMu(mu[v])}`}`);
		}
		yield {
			state: base({ active: at(ROWS.mu, i), marks, arrows: [] }),
			line: isP ? L('mu[i] = -1;') : L('if (p > lp[i] || 1LL * i * p > n) break;'),
			msg: isP ? 'prime' : 'comp',
			vars: { i, 'mu[i]': mu[i] },
			args: { i, lp: lp[i], mui: showMu(mu[i]), set: set.length ? set.join(', ') : i * 2 > max ? `— (2 · ${i} > ${max})` : '—' },
		};
	}

	// cnt[d] by multiples
	const cnt = new Array<number>(max + 1).fill(0);
	for (let d = 1; d <= max; d++) {
		const mults: number[] = [];
		for (let m = d; m <= max; m += d) {
			mults.push(m);
			cnt[d] += freq[m];
		}
		cells[ROWS.cnt][d - 1] = cnt[d];
		yield {
			state: base({
				active: at(ROWS.cnt, d),
				reads: mults.map((m) => ({ at: at(ROWS.freq, m), mark: (freq[m] ? 'visited' : 'muted') as Mark })),
				arrows: [],
			}),
			line: L('cnt[d] += freq[multiple];'),
			msg: 'cnt',
			vars: { d, 'cnt[d]': cnt[d] },
			args: { d, c: cnt[d], mults: mults.join(', ') },
		};
	}

	// answer
	let total = 0;
	for (let d = 1; d <= max; d++) {
		const p = choose2(cnt[d]);
		const add = mu[d] * p;
		cells[ROWS.pairs][d - 1] = p;
		cells[ROWS.add][d - 1] = add === 0 ? 0 : sign(add);
		total += add;
		const msg = p === 0 ? 'skipPairs' : mu[d] === 0 ? 'skipMu' : 'sum';
		yield {
			state: base({
				active: at(ROWS.add, d),
				reads: [
					{ at: at(ROWS.mu, d), mark: mu[d] === 0 ? 'bad' : 'visited' },
					{ at: at(ROWS.pairs, d) },
				],
				arrows: [],
				focusCol: d - 1,
			}),
			line: L('answer += mu[d] * pairs;'),
			msg,
			vars: { d, 'mu[d]': mu[d], pairs: p, answer: total },
			args: { d, m: showMu(mu[d]), c: cnt[d], p, add: sign(add), total },
		};
	}
	const path: Cell[] = [];
	for (let d = 1; d <= max; d++) if (mu[d] * choose2(cnt[d]) !== 0) path.push(at(ROWS.add, d));
	yield {
		state: base({ path }),
		line: L('return answer;'),
		msg: 'ret',
		vars: { answer: total },
		args: { total, all: choose2(values.length), brute: bruteCoprime(values) },
	};
}

/** Visualizer input: 1..MAX_COUNT integers in 1..MAX_VALUE. */
export function parseValues(s: string): number[] | null {
	const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (v.length < 1 || v.length > MAX_COUNT) return null;
	if (!v.every((x) => Number.isInteger(x) && x >= 1 && x <= MAX_VALUE)) return null;
	return v;
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'value being computed' },
				{ mark: 'visited', label: 'values it reads' },
				{ mark: 'candidate', label: 'μ set by this sieve step' },
				{ mark: 'bad', label: 'μ(d) = 0: d ignored' },
				{ mark: 'range', label: 'current d' },
				{ mark: 'done', label: 'nonzero terms of the sum' },
				{ mark: 'muted', label: 'multiple that is not in the input' },
			]
		: [
				{ mark: 'active', label: 'giá trị đang tính' },
				{ mark: 'visited', label: 'các giá trị được đọc' },
				{ mark: 'candidate', label: 'μ được gán ở bước sàng này' },
				{ mark: 'bad', label: 'μ(d) = 0: bỏ qua d' },
				{ mark: 'range', label: 'd đang xét' },
				{ mark: 'done', label: 'các số hạng khác 0 của tổng' },
				{ mark: 'muted', label: 'bội không có trong dữ liệu' },
			];
}
