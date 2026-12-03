/**
 * Model and visualizer steps of the Algorithm Engineering page (dp-table engine): min_pair_hamming of
 * templates/advanced/min-pair-hamming.cpp. Cell (i, j), j > i, is popcount(mask_i xor mask_j); row = the
 * minimum of the current row, best = the minimum so far; the outer loop stops once best is 0.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/advanced/min-pair-hamming.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { copyTable, emptyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';

export const CODE = extractBlock(template, 'int min_pair_hamming(const vector<uint64_t>& masks)');

/** The CSES sample. */
export const EXAMPLE = ['110111', '001000', '100001', '101000', '101110'];
export const LIMITS = { nMax: 6, kMax: 8 };

export const xorString = (a: string, b: string) => Array.from(a, (c, i) => (c === b[i] ? '0' : '1')).join('');
export const hamming = (a: string, b: string) => Array.from(a).filter((c, i) => c !== b[i]).length;

/** Brute force: the minimum over all pairs. */
export function minPair(v: string[]): number {
	let best = Infinity;
	for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) best = Math.min(best, hamming(v[i], v[j]));
	return best;
}

export const messages: Messages = {
	en: {
		start: '{n} strings of length {k}, each packed into one word (bit c = character c). The scan visits the {pairs} cells above the diagonal, one xor and one popcount each.',
		pair: 'i = {i}, j = {j}: {a} xor {b} = {x}, popcount = {d}. Row minimum {row}, best so far {best}.',
		pairNew: 'i = {i}, j = {j}: {a} xor {b} = {x}, popcount = {d}: a new row minimum {row}. Best so far {best}.',
		rowEnd: 'Row {i} done: best = min(best, row) = {best}.',
		stop: 'best = 0: no pair can do better, so the outer loop stops here and skips the remaining rows.',
		done: 'Answer {best}: the pair(s) in green. {pairs} pairs, each one xor and one popcount instead of {k} character comparisons.',
	},
	vi: {
		start: '{n} xâu độ dài {k}, mỗi xâu được nén vào một word (bit c = ký tự c). Phép quét đi qua {pairs} ô phía trên đường chéo, mỗi ô một phép xor và một popcount.',
		pair: 'i = {i}, j = {j}: {a} xor {b} = {x}, popcount = {d}. Nhỏ nhất của hàng {row}, tốt nhất đến giờ {best}.',
		pairNew: 'i = {i}, j = {j}: {a} xor {b} = {x}, popcount = {d}: nhỏ nhất mới của hàng là {row}. Tốt nhất đến giờ {best}.',
		rowEnd: 'Xong hàng {i}: best = min(best, row) = {best}.',
		stop: 'best = 0: không cặp nào tốt hơn được nữa, nên vòng ngoài dừng ở đây và bỏ qua các hàng còn lại.',
		done: 'Đáp án {best}: (các) cặp màu xanh lá. {pairs} cặp, mỗi cặp một phép xor và một popcount thay vì {k} phép so sánh ký tự.',
	},
};

export function* hammingSteps(v: string[], code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('int n = (int)masks.size(), best = 64;'),
		pair: line('row = min(row, __builtin_popcountll(x ^ masks[j]));'),
		rowEnd: line('best = min(best, row);'),
		stop: line('for (int i = 0; i + 1 < n && best > 0; ++i) {'),
	};
	const n = v.length;
	const k = v[0].length;
	const pairs = (n * (n - 1)) / 2;
	const cells = emptyTable(n, n);
	const muted: Cell[] = [];
	for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) muted.push([i, j]);
	let best = Infinity;
	let bestCells: Cell[] = [];
	const marksOf = (): Record<string, Mark> => Object.fromEntries(bestCells.map((c) => [`${c[0]},${c[1]}`, 'done' as Mark]));
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: copyTable(cells),
		rowHeaders: v.map((s, i) => `${i}: ${s}`),
		colHeaders: v.map((_, j) => j),
		corner: 'i \\ j',
		muted,
		marks: marksOf(),
		...extra,
	});
	const show = (x: number) => (x === Infinity ? '∞' : x);
	yield { state: st({}), line: L.start, msg: 'start', vars: { n, k }, args: { n, k, pairs } };
	for (let i = 0; i + 1 < n; i++) {
		if (best === 0) {
			yield { state: st({ focusRow: i }), line: L.stop, msg: 'stop', vars: { i, best: 0 } };
			break;
		}
		let row = Infinity;
		let rowCells: Cell[] = [];
		for (let j = i + 1; j < n; j++) {
			const d = hamming(v[i], v[j]);
			cells[i][j] = d;
			const better = d < row;
			if (d < row) (row = d), (rowCells = [[i, j]]);
			else if (d === row) rowCells.push([i, j]);
			yield {
				state: st({ active: [i, j] }),
				line: L.pair,
				msg: better ? 'pairNew' : 'pair',
				vars: { i, j, 'x ^ masks[j]': xorString(v[i], v[j]), row, best: show(best) },
				args: { i, j, a: v[i], b: v[j], x: xorString(v[i], v[j]), d, row, best: show(best) },
			};
		}
		if (row < best) (best = row), (bestCells = rowCells);
		else if (row === best) bestCells = [...bestCells, ...rowCells];
		yield { state: st({ focusRow: i }), line: L.rowEnd, msg: 'rowEnd', vars: { i, row, best }, args: { i, best } };
	}
	yield { state: st({}), line: L.rowEnd, msg: 'done', vars: { best }, args: { best, pairs, k } };
}

export function parseInput(t: string): string[] | null {
	const v = t.trim().split(/[\s,]+/).filter(Boolean);
	if (v.length < 2 || v.length > LIMITS.nMax) return null;
	const k = v[0].length;
	if (k < 1 || k > LIMITS.kMax || v.some((s) => s.length !== k || !/^[01]+$/.test(s))) return null;
	return v;
}

export const legendItems = {
	en: [
		{ mark: 'active', label: 'pair being compared' },
		{ mark: 'done', label: 'closest pair so far' },
		{ mark: 'range', label: 'row just finished' },
		{ mark: 'muted', label: 'j ≤ i: never compared' },
	],
	vi: [
		{ mark: 'active', label: 'cặp đang so sánh' },
		{ mark: 'done', label: 'cặp gần nhất đến giờ' },
		{ mark: 'range', label: 'hàng vừa xong' },
		{ mark: 'muted', label: 'j ≤ i: không so sánh' },
	],
} as const;
