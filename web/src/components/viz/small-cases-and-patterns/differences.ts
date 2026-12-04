/**
 * guess_degree() of templates/foundations/difference-table.cpp on the dp-table engine: row d of the
 * difference table is checked for being constant; if not, the next row is computed in place, one cell
 * per step (row[i] = row[i + 1] - row[i]), and is one entry shorter. The code panel is cut from the
 * template with ?raw, so its lines are the template's lines.
 */
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/foundations/difference-table.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, emptyTable, type Cell, type DpTableState } from '../engines/dp-table/dp-table';
import type { Mark } from '../kit/marks';

export const CODE = extractBlock(template, 'int guess_degree');
const line = lineFinder(CODE);
export const L = {
	start: line('vector<long long> row = f;'),
	check: line('if (constant) return d;'),
	cell: line('row[i] = row[i + 1] - row[i];'),
	none: line('return -1;'),
};

/** The worked example: attacking knight pairs on a k x k board, k = 1..8 (from the brute force). */
export const EXAMPLE = [0, 0, 8, 24, 48, 80, 120, 168];
/** The CSES sample output: the answers for k = 1..8. */
export const ANSWERS = [0, 6, 28, 96, 252, 550, 1056, 1848];

/** rows[0] = f, rows[j][i] = rows[j - 1][i + 1] - rows[j - 1][i] (the whole table). */
export function differenceTable(f: number[]): number[][] {
	const rows = [f.slice()];
	while (rows[rows.length - 1].length > 1) {
		const p = rows[rows.length - 1];
		rows.push(p.slice(1).map((v, i) => v - p[i]));
	}
	return rows;
}

/** Mirror of guess_degree(f, checks): smallest d whose row is constant with at least `checks` entries, else -1. */
export function guessDegree(f: number[], checks = 3): number {
	let row = f.slice();
	for (let d = 0; row.length >= checks; d++) {
		if (row.every((v) => v === row[0])) return d;
		row = row.slice(1).map((v, i) => v - row[i]);
	}
	return -1;
}

/** Newton's forward formula: the degree-d polynomial through f(1..d+1), evaluated at n. */
export function newtonValue(rows: number[][], d: number, n: number): number {
	let sum = 0;
	let c = 1; // C(n - 1, j)
	for (let j = 0; j <= d; j++) {
		if (j > 0) c = (c * (n - j)) / j;
		sum += c * rows[j][0];
	}
	return sum;
}

export const messages: Messages = {
	en: {
		start: 'Row 0 is the brute force output f(1..{m}). Is it constant?',
		notConst: 'Row {d} is not constant ({a} ≠ {b}): compute the next row of differences.',
		cell: 'Row {d1}, column {c}: {right} − {left} = {v}.',
		constant: 'Row {d} is constant ({v}) on {len} entries: guess a polynomial of degree {d}. A guess, not a proof.',
		none: 'Row {d} has only {len} entries: too few to trust a constant row. No polynomial guess; try a recurrence or a period.',
	},
	vi: {
		start: 'Hàng 0 là kết quả vét cạn f(1..{m}). Hàng này có hằng không?',
		notConst: 'Hàng {d} không hằng ({a} ≠ {b}): tính hàng hiệu tiếp theo.',
		cell: 'Hàng {d1}, cột {c}: {right} − {left} = {v}.',
		constant: 'Hàng {d} hằng ({v}) trên {len} phần tử: đoán đa thức bậc {d}. Đây là phỏng đoán, chưa phải chứng minh.',
		none: 'Hàng {d} chỉ còn {len} phần tử: quá ít để tin một hàng hằng. Không đoán được đa thức; hãy thử truy hồi hoặc chu kỳ.',
	},
};

const rowName = (d: number) => (d === 0 ? 'f' : d === 1 ? 'Δ' : `Δ${'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]}`);

/** Steps of guess_degree(f, checks) on the dp-table engine. Columns are n = 1..m; row d starts at column 1. */
export function* guessSteps(f: number[], checks = 3): Generator<Step<DpTableState>> {
	const m = f.length;
	const maxRows = Math.max(1, m - checks + 2);
	const cells = emptyTable(Math.min(m, maxRows), m);
	f.forEach((v, i) => (cells[0][i] = v));
	let row = f.slice();
	let shown = 1;
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({
		cells: copyTable(cells.slice(0, shown)),
		rowHeaders: Array.from({ length: shown }, (_, d) => rowName(d)),
		colHeaders: Array.from({ length: m }, (_, i) => i + 1),
		corner: 'd \\ n',
		...extra,
	});
	const rowCells = (d: number, len: number): Cell[] => Array.from({ length: len }, (_, i) => [d, i] as Cell);
	yield { state: snap({ focusRow: 0 }), line: L.start, msg: 'start', vars: { d: 0 }, args: { m } };
	for (let d = 0; row.length >= checks; d++) {
		const bad = row.findIndex((v) => v !== row[0]);
		if (bad < 0) {
			yield {
				state: snap({ path: rowCells(d, row.length) }),
				line: L.check,
				msg: 'constant',
				vars: { d, 'row.size()': row.length },
				args: { v: row[0], len: row.length },
			};
			return;
		}
		yield {
			state: snap({ focusRow: d, marks: { [`${d},0`]: 'visited' as Mark, [`${d},${bad}`]: 'bad' as Mark } }),
			line: L.check,
			msg: 'notConst',
			vars: { d, 'row.size()': row.length },
			args: { a: row[0], b: row[bad] },
		};
		shown = d + 2;
		for (let i = 0; i + 1 < row.length; i++) {
			const left = row[i];
			const right = row[i + 1];
			const v = right - left;
			cells[d + 1][i] = v;
			yield {
				state: snap({
					active: [d + 1, i],
					reads: [
						{ at: [d, i], label: '−' },
						{ at: [d, i + 1], label: '+' },
					],
				}),
				line: L.cell,
				msg: 'cell',
				vars: { d, i, 'row[i]': v },
				args: { d1: d + 1, c: i + 1, left, right, v },
			};
		}
		row = row.slice(1).map((v, i) => v - row[i]);
	}
	const d = shown - 1;
	yield { state: snap({ focusRow: d }), line: L.none, msg: 'none', vars: { d }, args: { len: row.length } };
}
