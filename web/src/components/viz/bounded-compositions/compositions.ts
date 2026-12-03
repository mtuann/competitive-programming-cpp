/**
 * Model and visualizer steps of the Bounded Compositions page (dp-table engine): count_bounds_dp of
 * templates/combinatorics/bounded-compositions.cpp with the same bounds lo..hi on every slot.
 * Row i = sums reachable with the first i slots; cell (i, s) = window sum of row i - 1 over s - hi .. s - lo.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/combinatorics/bounded-compositions.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

export const CODE = extractBlock(template, 'vector<long long> count_bounds_dp(', 'int main() {');

export interface BoundedInput {
	n: number;
	lo: number;
	hi: number;
	S: number;
}
/** Worked example: three 4-sided dice with sum 7 (faces 1..4). */
export const EXAMPLE: BoundedInput = { n: 3, lo: 1, hi: 4, S: 7 };
export const LIMITS = { nMax: 5, hiMax: 6, sMax: 12 };

/** Exact C(a, b) (0 outside 0 <= b <= a). */
export function binom(a: number, b: number): number {
	if (b < 0 || a < 0 || b > a) return 0;
	let r = 1;
	for (let i = 1; i <= b; i++) r = (r * (a - b + i)) / i;
	return Math.round(r);
}

/** The full table dp[i][s], i = 0..n, s = 0..S (exact numbers; inputs are small). */
export function table({ n, lo, hi, S }: BoundedInput): number[][] {
	const dp = Array.from({ length: n + 1 }, () => Array<number>(S + 1).fill(0));
	dp[0][0] = 1;
	for (let i = 1; i <= n; i++)
		for (let s = 0; s <= S; s++) for (let v = lo; v <= hi && v <= s; v++) dp[i][s] += dp[i - 1][s - v];
	return dp;
}

/** Brute force: enumerate every tuple. */
export function brute({ n, lo, hi, S }: BoundedInput): number {
	const rec = (i: number, left: number): number => {
		if (i === n) return left === 0 ? 1 : 0;
		let c = 0;
		for (let v = lo; v <= hi && v <= left; v++) c += rec(i + 1, left - v);
		return c;
	};
	return rec(0, S);
}

/** The inclusion-exclusion terms of count_uniform: t slots forced over the cap. */
export function pieTerms({ n, lo, hi, S }: BoundedInput) {
	const rest = S - n * lo;
	const width = hi - lo + 1;
	const rows: { t: number; ways: number; left: number; free: number; term: number }[] = [];
	if (rest < 0) return { rest, width, rows, total: 0 };
	for (let t = 0; t <= n && t * width <= rest; t++) {
		const left = rest - t * width;
		const free = binom(left + n - 1, n - 1);
		const ways = binom(n, t);
		rows.push({ t, ways, left, free, term: (t % 2 ? -1 : 1) * ways * free });
	}
	return { rest, width, rows, total: rows.reduce((a, r) => a + r.term, 0) };
}

/** "C(6, 2) − 3·C(2, 2) = 15 − 3 = 12" */
export function pieText(input: BoundedInput): string {
	const { n } = input;
	const { rows, total } = pieTerms(input);
	if (!rows.length) return `S − n·lo < 0 → 0`;
	const sym = rows
		.map((r, i) => {
			const c = `${r.ways === 1 ? '' : `${r.ways}·`}C(${r.left + n - 1}, ${n - 1})`;
			return i === 0 ? c : `${r.t % 2 ? '−' : '+'} ${c}`;
		})
		.join(' ');
	const num = rows.map((r, i) => (i === 0 ? `${r.term}` : `${r.term < 0 ? '−' : '+'} ${Math.abs(r.term)}`)).join(' ');
	return rows.length === 1 ? `${sym} = ${total}` : `${sym} = ${num} = ${total}`;
}

export const messages: Messages = {
	en: {
		start: 'Row 0: no slot filled yet, so only the sum 0 is reachable: ways[0] = 1. Every slot takes a value x from {lo} to {hi}.',
		cell: 'dp[{i}][{s}]: slot {i} takes x = {xlo}..{xhi}, leaving the sums {a}..{b} to row {prev}: {terms} = {v}. The code gets this window sum as pre[{b1}] − pre[{a}].',
		cellOne: 'dp[{i}][{s}]: only x = {xlo} fits, leaving the sum {a} to row {prev}: dp[{prev}][{a}] = {v}.',
		empty: 'dp[{i}][{s}] = 0: even the smallest value x = {lo} is larger than the sum {s}.',
		done: 'Answer dp[{n}][{S}] = {v}. Inclusion-exclusion gives the same number: {pie}.',
	},
	vi: {
		start: 'Hàng 0: chưa điền ô nào, nên chỉ đạt được tổng 0: ways[0] = 1. Mỗi ô nhận một giá trị x từ {lo} đến {hi}.',
		cell: 'dp[{i}][{s}]: ô thứ {i} nhận x = {xlo}..{xhi}, để lại các tổng {a}..{b} cho hàng {prev}: {terms} = {v}. Code lấy tổng cửa sổ này bằng pre[{b1}] − pre[{a}].',
		cellOne: 'dp[{i}][{s}]: chỉ x = {xlo} vừa, để lại tổng {a} cho hàng {prev}: dp[{prev}][{a}] = {v}.',
		empty: 'dp[{i}][{s}] = 0: ngay cả giá trị nhỏ nhất x = {lo} cũng lớn hơn tổng {s}.',
		done: 'Đáp án dp[{n}][{S}] = {v}. Bao hàm – loại trừ cho cùng con số: {pie}.',
	},
};

export function* boundedSteps(input: BoundedInput, code = CODE): Generator<Step<DpTableState>> {
	const { n, lo, hi, S } = input;
	const line = lineFinder(code);
	const L = {
		start: line('ways[0] = 1;'),
		cell: line('ways[s] = b < a ? 0'),
	};
	const full = table(input);
	const cells = emptyTable(n + 1, S + 1);
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: copyTable(cells),
		rowHeaders: Array.from({ length: n + 1 }, (_, i) => i),
		colHeaders: Array.from({ length: S + 1 }, (_, s) => s),
		corner: 'i \\ s',
		...extra,
	});
	for (let s = 0; s <= S; s++) cells[0][s] = full[0][s];
	yield { state: st({ focusRow: 0 }), line: L.start, msg: 'start', vars: { 'ways[0]': 1 }, args: { lo, hi } };
	for (let i = 1; i <= n; i++)
		for (let s = 0; s <= S; s++) {
			cells[i][s] = full[i][s];
			const a = Math.max(s - hi, 0);
			const b = s - lo;
			const v = full[i][s];
			const vars = { i: i - 1, s, a, b, [`dp[${i}][${s}]`]: v };
			if (b < a) {
				yield { state: st({ active: [i, s] }), line: L.cell, msg: 'empty', vars, args: { i, s, lo } };
				continue;
			}
			const reads: DpRead[] = [];
			for (let c = a; c <= b; c++) reads.push({ at: [i - 1, c] as Cell, label: `x=${s - c}` });
			const terms = Array.from({ length: b - a + 1 }, (_, k) => full[i - 1][a + k]).join(' + ');
			yield {
				state: st({ active: [i, s], reads }),
				line: L.cell,
				msg: a === b ? 'cellOne' : 'cell',
				vars,
				args: { i, s, xlo: s - b, xhi: s - a, a, b, b1: b + 1, prev: i - 1, terms, v },
			};
		}
	const v = full[n][S];
	yield { state: st({ path: [[n, S]] }), line: L.cell, msg: 'done', vars: { [`dp[${n}][${S}]`]: v }, args: { n, S, v, pie: pieText(input) } };
}

export function parseInput(t: string): BoundedInput | null {
	const v = t.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (v.length !== 4 || v.some((x) => !Number.isInteger(x))) return null;
	const [n, lo, hi, S] = v;
	if (n < 1 || n > LIMITS.nMax || lo < 0 || hi < lo || hi > LIMITS.hiMax || S < 0 || S > LIMITS.sMax) return null;
	return { n, lo, hi, S };
}

/** Legend of the page's figures and visualizer. */
export const legendItems = {
	en: [
		{ mark: 'active', label: 'cell being computed' },
		{ mark: 'visited', label: 'window it sums (x = value of the new slot)' },
		{ mark: 'done', label: 'answer / valid tuple' },
		{ mark: 'bad', label: 'tuple that breaks a cap' },
		{ mark: 'muted', label: 'impossible (x₃ < 1)' },
		{ mark: 'range', label: 'row in focus' },
	],
	vi: [
		{ mark: 'active', label: 'ô đang tính' },
		{ mark: 'visited', label: 'cửa sổ được cộng (x = giá trị của ô mới)' },
		{ mark: 'done', label: 'đáp án / bộ hợp lệ' },
		{ mark: 'bad', label: 'bộ vượt giới hạn trên' },
		{ mark: 'muted', label: 'không thể (x₃ < 1)' },
		{ mark: 'range', label: 'hàng đang xét' },
	],
} as const;
