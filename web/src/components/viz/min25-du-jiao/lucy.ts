/**
 * Model and visualizer steps of Lucy_Hedgehog's prime counting (dp-table engine): the constructor of
 * PrimeCount in templates/math/lucy-prime-count.cpp. One column per v in Q_n (ascending), one row per
 * round: "start" (g(v) = v - 1), then one row per prime p <= sqrt(n) holding g after that round.
 * The template updates one array in place, in descending v; the rows show that every update reads
 * values of the previous round: g(v / p) and g(p - 1).
 */
import type { Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/math/lucy-prime-count.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { quotients } from './du-jiao';

export const LUCY_CODE = extractBlock(template, 'explicit PrimeCount(long long n)');
export const EXAMPLE_N = 30;
export const N_MAX = 64;

export const isqrt = (n: number) => {
	let r = Math.floor(Math.sqrt(n));
	while (r * r > n) r--;
	while ((r + 1) * (r + 1) <= n) r++;
	return r;
};
export function primePi(v: number): number {
	let c = 0;
	for (let i = 2; i <= v; i++) {
		let p = true;
		for (let d = 2; d * d <= i; d++) if (i % d === 0) p = false;
		if (p) c++;
	}
	return c;
}

/** The rounds of the sieve: rows[k] = g after round k (row 0 = start), primes[k - 1] = p of round k. */
export function lucyRounds(n: number): { qs: number[]; primes: number[]; rows: number[][]; updates: number } {
	const qs = quotients(n);
	const at = new Map(qs.map((v, i) => [v, i]));
	let g = qs.map((v) => v - 1);
	const rows = [[...g]];
	const primes: number[] = [];
	let updates = 0;
	for (let p = 2; p * p <= n; p++) {
		if (g[at.get(p)!] === g[at.get(p - 1)!]) continue;
		const below = g[at.get(p - 1)!];
		const next = [...g];
		for (let i = qs.length - 1; i >= 0 && qs[i] >= p * p; i--) {
			next[i] = g[i] - (g[at.get(Math.floor(qs[i] / p))!] - below);
			updates++;
		}
		g = next;
		rows.push([...g]);
		primes.push(p);
	}
	return { qs, primes, rows, updates };
}

export const messages: Messages = {
	en: {
		start: 'n = {n}: Q_n has {size} values. Start with g(v) = v − 1: every integer 2..v is still a candidate prime.',
		round: 'p = {p}: g({p}) = {gp} > g({pm}) = {below}, so {p} is prime. Remove the numbers whose smallest prime factor is {p}; only v ≥ {p2} change.',
		skip: 'p = {p}: g({p}) = g({pm}) = {below}, so {p} is not prime (it was removed in an earlier round). Skip it.',
		update: 'g({v}) −= g(⌊{v}/{p}⌋) − g({pm}) = {gq} − {below}: the {cnt} numbers {p}·m ≤ {v} with smallest prime factor {p}. New g({v}) = {nv}.',
		answer: 'No prime left below √{n}: the last row is π(v) for every v in Q_n. π({n}) = {v}.',
	},
	vi: {
		start: 'n = {n}: Q_n có {size} giá trị. Bắt đầu với g(v) = v − 1: mọi số nguyên 2..v đều còn là ứng viên số nguyên tố.',
		round: 'p = {p}: g({p}) = {gp} > g({pm}) = {below}, nên {p} là số nguyên tố. Loại các số có ước nguyên tố nhỏ nhất là {p}; chỉ các v ≥ {p2} thay đổi.',
		skip: 'p = {p}: g({p}) = g({pm}) = {below}, nên {p} không phải số nguyên tố (đã bị loại ở vòng trước). Bỏ qua.',
		update: 'g({v}) −= g(⌊{v}/{p}⌋) − g({pm}) = {gq} − {below}: đó là {cnt} số {p}·m ≤ {v} có ước nguyên tố nhỏ nhất là {p}. g({v}) mới = {nv}.',
		answer: 'Không còn số nguyên tố nào nhỏ hơn √{n}: hàng cuối là π(v) với mọi v trong Q_n. π({n}) = {v}.',
	},
};

export function* lucySteps(n: number, code = LUCY_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('g.push_back(v - 1);'),
		test: line('if (g[idx(p)] == g[idx(p - 1)]) continue;'),
		below: line('long long below = g[idx(p - 1)];'),
		update: line('g[i] -= g[idx(vals[i] / p)] - below;'),
		ret: line('for (long long p = 2; p <= sq; ++p) {'),
	};
	const qs = quotients(n);
	const at = new Map(qs.map((v, i) => [v, i]));
	const rows: (number | null)[][] = [qs.map((v) => v - 1)];
	const heads = ['start'];
	const snap = (extra: Partial<DpTableState> = {}, marks: Record<string, Mark> = {}): DpTableState => ({
		cells: rows.map((r) => [...r]),
		rowHeaders: [...heads],
		colHeaders: qs.map(String),
		corner: 'v',
		marks,
		...extra,
	});
	yield { state: snap(), line: L.start, msg: 'start', vars: { n }, args: { size: qs.length } };
	for (let p = 2; p * p <= n; p++) {
		const prev = rows[rows.length - 1] as number[];
		const below = prev[at.get(p - 1)!];
		const gp = prev[at.get(p)!];
		if (gp === below) {
			yield { state: snap({ reads: [{ at: [rows.length - 1, at.get(p)!] }, { at: [rows.length - 1, at.get(p - 1)!] }] }), line: L.test, msg: 'skip', vars: { p }, args: { pm: p - 1, below } };
			continue;
		}
		const r = rows.length;
		rows.push(qs.map((v) => (v >= p * p ? null : prev[at.get(v)!])));
		heads.push(`p = ${p}`);
		const muted: [number, number][] = qs.map((_, i) => [r, i] as [number, number]).filter(([, i]) => qs[i] < p * p);
		yield { state: snap({ muted, reads: [{ at: [r - 1, at.get(p)!] }, { at: [r - 1, at.get(p - 1)!] }] }), line: L.below, msg: 'round', vars: { p, below }, args: { gp, pm: p - 1, p2: p * p } };
		for (let i = qs.length - 1; i >= 0 && qs[i] >= p * p; i--) {
			const v = qs[i];
			const q = Math.floor(v / p);
			const gq = prev[at.get(q)!];
			const nv = prev[i] - (gq - below);
			rows[r][i] = nv;
			yield {
				state: snap({
					active: [r, i],
					muted,
					reads: [
						{ at: [r - 1, i] },
						{ at: [r - 1, at.get(q)!], label: `÷${p}` },
						{ at: [r - 1, at.get(p - 1)!], label: '−' },
					],
				}),
				line: L.update,
				msg: 'update',
				vars: { v, p, below },
				args: { gq, pm: p - 1, nv, cnt: gq - below },
			};
		}
	}
	const last = rows.length - 1;
	const v = rows[last][at.get(n)!] as number;
	yield { state: snap({ path: [[last, at.get(n)!]] }), line: L.ret, msg: 'answer', vars: { n }, args: { v } };
}

export function parseN(s: string): number | null {
	const t = s.trim();
	if (!/^\d+$/.test(t)) return null;
	const n = Number(t);
	return n >= 2 && n <= N_MAX ? n : null;
}
