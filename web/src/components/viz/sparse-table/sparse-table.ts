/**
 * Model of the Sparse Table page: runs the template's SparseTable (templates/data-structures/sparse-table-rmq.cpp)
 * on the dp-table engine. Rows are k (block length 2^k), columns are i; each build step reads two cells of
 * row k - 1, each query reads two cells of row lg[len]. figures.ts picks steps of this same generator.
 * Indices are 1-based like the template (a[1..n]); the JS arrays are stored by position, so index i lives at [i - 1].
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/sparse-table-rmq.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpRead, DpTableState } from '../engines/dp-table/dp-table';

export const ST_CODE = extractBlock(template, 'struct SparseTable');

export interface StInput {
	/** a[1..n] by position (a[0] of the template is not stored). */
	a: number[];
	/** 1-based inclusive queries. */
	queries: [number, number][];
}

export const ST_EXAMPLE: StInput = { a: [5, 2, 7, 1, 3, 6], queries: [[2, 6], [5, 6], [1, 3]] };

/** The table as the template builds it: st[k][i] for i + 2^k - 1 <= n, stored at [k][i - 1], and lg[len]. */
export function buildTable(a: number[]) {
	const n = a.length;
	const lg = new Array<number>(n + 1).fill(0);
	for (let i = 2; i <= n; i++) lg[i] = lg[i >> 1] + 1;
	const levels = lg[n] + 1;
	const st: number[][] = [[...a]];
	for (let k = 1; k < levels; k++) {
		st.push([]);
		for (let i = 0; i + (1 << k) <= n; i++) st[k].push(Math.min(st[k - 1][i], st[k - 1][i + (1 << (k - 1))]));
	}
	return { st, lg, levels };
}

/** Query [l, r], 1-based inclusive; j is the 1-based start of the block that ends at r. */
export function query(t: ReturnType<typeof buildTable>, l: number, r: number) {
	const k = t.lg[r - l + 1];
	const j = r - (1 << k) + 1;
	return { k, j, left: t.st[k][l - 1], right: t.st[k][j - 1], ans: Math.min(t.st[k][l - 1], t.st[k][j - 1]) };
}

const text = {
	en: { title: 'st[k][i] = min of a[i .. i + 2^k − 1]' },
	vi: { title: 'st[k][i] = min của a[i .. i + 2^k − 1]' },
} satisfies Record<Lang, Record<string, string>>;

export function* sparseTable({ a, queries }: StInput, lang: Lang = 'en', code = ST_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const n = a.length;
	const t = buildTable(a);
	const cells: (number | string | null)[][] = Array.from({ length: t.levels }, (_, k) => Array.from({ length: n }, (_, i) => (k === 0 ? a[i] : i + (1 << k) <= n ? null : '·')));
	const muted = (): [number, number][] => {
		const out: [number, number][] = [];
		for (let k = 1; k < t.levels; k++) for (let i = n - (1 << k) + 1; i < n; i++) if (i >= 0) out.push([k, i]);
		return out;
	};
	const base = (): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: Array.from({ length: t.levels }, (_, k) => `k=${k}`),
		colHeaders: Array.from({ length: n }, (_, p) => p + 1),
		corner: 'k \\ i',
		title: text[lang].title,
		muted: muted(),
	});

	yield { state: { ...base(), focusRow: 0 }, line: line('st[0] = a;'), msg: 'row0', vars: { n, levels: t.levels }, args: { n, levels: t.levels, top: t.levels - 1 } };
	for (let k = 1; k < t.levels; k++) {
		const half = 1 << (k - 1);
		for (let i = 1; i + (1 << k) - 1 <= n; i++) {
			const p = i - 1; // position of index i
			const x = t.st[k - 1][p];
			const y = t.st[k - 1][p + half];
			cells[k][p] = t.st[k][p];
			const reads: DpRead[] = [
				{ at: [k - 1, p], chosen: x <= y },
				{ at: [k - 1, p + half], chosen: y < x },
			];
			yield {
				state: { ...base(), active: [k, p], reads },
				line: line('st[k][i] = min('),
				msg: 'cell',
				vars: { k, i, 'st[k][i]': t.st[k][p] },
				args: { k, i, km: k - 1, ih: i + half, x, y, v: t.st[k][p], end: i + (1 << k) - 1, len: 1 << k },
			};
		}
	}
	yield { state: base(), line: line('int query'), msg: 'built', vars: { cells: t.st.reduce((s, r) => s + r.length, 0) }, args: { cells: t.st.reduce((s, r) => s + r.length, 0) } };
	for (const [l, r] of queries) {
		const q = query(t, l, r);
		const marks: Record<string, Mark | undefined> = {};
		for (let i = l; i <= r; i++) marks[`0,${i - 1}`] = 'range';
		marks[`${q.k},${(q.left <= q.right ? l : q.j) - 1}`] = 'done';
		const same = q.j === l;
		yield {
			state: { ...base(), reads: [{ at: [q.k, l - 1] }, { at: [q.k, q.j - 1] }], marks },
			line: line('return min(st[k][l]'),
			msg: same ? 'query.same' : 'query',
			vars: { l, r, k: q.k, ans: q.ans },
			args: { l, r, len: r - l + 1, k: q.k, b: 1 << q.k, lend: l + (1 << q.k) - 1, j: q.j, x: q.left, y: q.right, ans: q.ans },
		};
	}
}

export const stMessages: Messages = {
	en: {
		row0: 'Row k = 0 is the array itself (blocks of length 1). n = {n}, so lg[n] = {top} and the table has {levels} rows; row k has n − 2^k + 1 cells.',
		cell: 'st[{k}][{i}] covers a[{i}..{end}] ({len} values) = its two halves st[{km}][{i}] = {x} and st[{km}][{ih}] = {y}. min = {v}.',
		built: 'The table is built: {cells} cells in total, O(n log n). Now every query reads just two cells.',
		query: 'Query [{l}, {r}]: length {len}, k = lg[{len}] = {k}. Blocks [{l}, {lend}] and [{j}, {r}] of length {b} overlap but cover the range: min(st[{k}][{l}], st[{k}][{j}]) = min({x}, {y}) = {ans}.',
		'query.same': 'Query [{l}, {r}]: length {len} = 2^{k}, so both blocks are the same block [{l}, {r}]: st[{k}][{l}] = {ans}.',
	},
	vi: {
		row0: 'Hàng k = 0 chính là mảng (các khối độ dài 1). n = {n}, nên lg[n] = {top} và bảng có {levels} hàng; hàng k có n − 2^k + 1 ô.',
		cell: 'st[{k}][{i}] phủ a[{i}..{end}] ({len} giá trị) = hai nửa của nó st[{km}][{i}] = {x} và st[{km}][{ih}] = {y}. min = {v}.',
		built: 'Bảng đã dựng xong: tổng cộng {cells} ô, O(n log n). Giờ mỗi truy vấn chỉ đọc hai ô.',
		query: 'Truy vấn [{l}, {r}]: độ dài {len}, k = lg[{len}] = {k}. Hai khối [{l}, {lend}] và [{j}, {r}] độ dài {b} chồng lên nhau nhưng phủ kín đoạn: min(st[{k}][{l}], st[{k}][{j}]) = min({x}, {y}) = {ans}.',
		'query.same': 'Truy vấn [{l}, {r}]: độ dài {len} = 2^{k}, nên hai khối trùng nhau, đều là [{l}, {r}]: st[{k}][{l}] = {ans}.',
	},
};

/** Parses "5 2 7" and "1 3; 2 3" (1-based inclusive); null when invalid. Limits keep the table readable. */
export function parseInput(rawA: string, rawQ: string): StInput | null {
	const a = rawA.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (a.length < 1 || a.length > 10 || a.some((v) => !Number.isInteger(v) || v < -99 || v > 99)) return null;
	const parts = rawQ.split(';').map((p) => p.trim()).filter(Boolean);
	if (parts.length > 4) return null;
	const queries: [number, number][] = [];
	for (const p of parts) {
		const lr = p.split(/[\s,]+/).map(Number);
		if (lr.length !== 2 || lr.some((v) => !Number.isInteger(v))) return null;
		const [l, r] = lr;
		if (l < 1 || r > a.length || l > r) return null;
		queries.push([l, r]);
	}
	return { a, queries };
}

export const formatInput = (s: StInput) => ({ a: s.a.join(' '), q: s.queries.map(([l, r]) => `${l} ${r}`).join('; ') });

/** Legend labels for this page (the engine's defaults speak of DP rows and options). */
const LEG = {
	en: { active: 'cell being computed', visited: 'cells it reads (two halves / two blocks)', done: 'the answer of the query', range: 'the query range (row 0)', muted: 'block does not fit (not stored)' },
	vi: { active: 'ô đang tính', visited: 'các ô được đọc (hai nửa / hai khối)', done: 'đáp án của truy vấn', range: 'đoạn truy vấn (hàng 0)', muted: 'khối không vừa (không lưu)' },
} as const;
export function stLegend(lang: Lang, kind: 'build' | 'query' | 'all' = 'all'): { mark: Mark; label: string }[] {
	const order: Mark[] = kind === 'build' ? ['active', 'visited', 'muted'] : kind === 'query' ? ['range', 'visited', 'done', 'muted'] : ['active', 'visited', 'range', 'done', 'muted'];
	return order.map((m) => ({ mark: m, label: LEG[lang][m as keyof (typeof LEG)['en']] }));
}
