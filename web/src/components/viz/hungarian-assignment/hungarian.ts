/**
 * The Hungarian algorithm (assignment problem) on the pairing engine, running the lines of
 * templates/graphs/hungarian-assignment.cpp: rows 1..n on the left, columns 1..m (n <= m) on the right, potentials
 * u / v, the virtual column 0 and the arrays minv / way / p. Edges drawn are the tight cells (reduced cost 0).
 */
import template from '../../../../../templates/graphs/hungarian-assignment.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { PairCanvas, type LText, type PairEdge, type PairingDef, type PairStep, type Panel, type ParseResult } from '../engines/pairing/types';

export const code = extractBlock(template, 'long long solve()');
export const hungarianLines = lineTable(code, {
	start: 'p[0] = i;',
	scan: 'if (cur < minv[j])',
	shift: 'if (used[j]) u[p[j]] += delta',
	next: 'while (p[j0] != 0);',
	flip: 'p[j0] = p[j1];',
	done: 'return -v[0];',
});
const L = hungarianLines;

export interface MatInput {
	n: number;
	m: number;
	/** a[i - 1][j - 1] = cost of row i in column j */
	a: number[][];
}

export const MAT_MAX = 5;
const err = (en: string, vi: string): { ok: false; error: LText } => ({ ok: false, error: { en, vi } });

export function parseMat(text: string): ParseResult<MatInput> {
	const mm = text.trim().match(/^(\d+)\s+(\d+)\s*:(.*)$/s);
	if (!mm) return err('Write "n m: row / row / ...", e.g. "2 2: 1 2 / 1 9".', 'Viết "n m: hàng / hàng / ...", ví dụ "2 2: 1 2 / 1 9".');
	const n = Number(mm[1]);
	const m = Number(mm[2]);
	if (n < 1 || m < 1 || n > MAT_MAX || m > MAT_MAX) return err(`n and m are 1..${MAT_MAX}.`, `n và m nằm trong 1..${MAT_MAX}.`);
	if (n > m) return err('The template needs n <= m (transpose the matrix).', 'Template cần n <= m (hãy chuyển vị ma trận).');
	const rows = mm[3].split('/').map((r) => r.trim().split(/\s+/).filter(Boolean));
	if (rows.length !== n) return err(`Expected ${n} rows separated by "/".`, `Cần ${n} hàng, cách nhau bởi "/".`);
	const a: number[][] = [];
	for (let i = 0; i < n; i += 1) {
		if (rows[i].length !== m) return err(`Row ${i + 1} needs ${m} costs.`, `Hàng ${i + 1} cần ${m} chi phí.`);
		const row: number[] = [];
		for (const t of rows[i]) {
			if (!/^-?\d+$/.test(t) || Math.abs(Number(t)) > 999) return err(`"${t}" is not an integer in -999..999.`, `"${t}" không phải số nguyên trong -999..999.`);
			row.push(Number(t));
		}
		a.push(row);
	}
	return { ok: true, input: { n, m, a } };
}

export function formatMat(x: MatInput): string {
	return `${x.n} ${x.m}: ${x.a.map((r) => r.join(' ')).join(' / ')}`;
}

export function randomMat(rand: () => number): MatInput {
	const r = (k: number) => Math.floor(rand() * k);
	const n = 3 + r(2);
	const m = n + r(2);
	return { n, m, a: Array.from({ length: n }, () => Array.from({ length: m }, () => 1 + r(20))) };
}

export const messages = {
	en: {
		start: 'Row {i}: it waits in the virtual column 0 (p[0] = {i}); every minv[j] = ∞.',
		scan: 'Scan from row {r} (column {c} is visited): minv[j] = smallest reduced cost from a visited row to column j. The smallest unvisited is minv[{j}] = {d}.',
		shift: 'Shift by delta = {d}: visited rows ({rows}) get u += {d}, visited columns get v −= {d}, the other minv −= {d}. Column {j}′ is now tight.',
		busy: 'Column {j}′ is taken by row {w}: mark it visited and continue from row {w}.',
		free: 'Column {j}′ is free: the alternating path of tight edges ends here.',
		flip: 'Flip the path {path}: row {i} is placed. Placed rows cost {cost}.',
		done: 'All rows placed: minimum cost {cost} = Σu + Σv = −v[0].',
	},
	vi: {
		start: 'Hàng {i}: hàng chờ ở cột ảo 0 (p[0] = {i}); mọi minv[j] = ∞.',
		scan: 'Quét từ hàng {r} (cột {c} đã thăm): minv[j] = chi phí rút gọn nhỏ nhất từ một hàng đã thăm tới cột j. Nhỏ nhất trong các cột chưa thăm là minv[{j}] = {d}.',
		shift: 'Dịch thế vị delta = {d}: các hàng đã thăm ({rows}) có u += {d}, các cột đã thăm có v −= {d}, minv còn lại −= {d}. Cột {j}′ giờ là cạnh chặt.',
		busy: 'Cột {j}′ đã thuộc hàng {w}: đánh dấu đã thăm và đi tiếp từ hàng {w}.',
		free: 'Cột {j}′ còn trống: đường xen kẽ gồm các cạnh chặt kết thúc ở đây.',
		flip: 'Lật đường {path}: hàng {i} được xếp. Các hàng đã xếp tốn {cost}.',
		done: 'Mọi hàng đã được xếp: chi phí nhỏ nhất {cost} = Σu + Σv = −v[0].',
	},
};

export interface HungarianResult {
	cost: number;
	/** index 0 unused: assign[i] = column of row i */
	assign: number[];
	u: number[];
	v: number[];
	/** sum u[1..n] + v[1..m] */
	dual: number;
	/** the flipped path of every row insertion, as "4 – 2′ = 1 – 4′" (row – its new column) */
	paths: string[];
	/** delta of every shift, row by row */
	deltas: number[][];
}

const INF = Number.POSITIVE_INFINITY;
const show = (x: number) => (x === INF ? '∞' : String(x));

export function* hungarianSteps(x: MatInput): Generator<PairStep> {
	const { n, m } = x;
	const a = (i: number, j: number) => x.a[i - 1][j - 1];
	const u = Array(n + 1).fill(0);
	const v = Array(m + 1).fill(0);
	const p = Array(m + 1).fill(0);
	const way = Array(m + 1).fill(0);
	let minv: number[] = Array(m + 1).fill(INF);
	let used: boolean[] = Array(m + 1).fill(false);
	const c = new PairCanvas(n, m);
	const paths: string[] = [];
	const deltas: number[][] = [];
	const red = (i: number, j: number) => a(i, j) - u[i] - v[j];
	const subs = () => {
		for (let i = 1; i <= n; i += 1) c.subL(i, `u=${u[i]}`);
		for (let j = 1; j <= m; j += 1) c.subR(j, `v=${v[j]}`);
	};
	const placed = () => {
		let s = 0;
		for (let j = 1; j <= m; j += 1) if (p[j]) s += a(p[j], j);
		return s;
	};
	/** tight cells as edges; matched ones green; `over` marks "i-j" keys */
	const edges = (over: Record<string, Mark> = {}): PairEdge[] => {
		const out: PairEdge[] = [];
		for (let i = 1; i <= n; i += 1)
			for (let j = 1; j <= m; j += 1) {
				const k = `${i}-${j}`;
				if (k in over) out.push({ u: i, v: j, mark: over[k], label: String(red(i, j)) });
				else if (p[j] === i) out.push({ u: i, v: j, mark: 'done' });
				else if (red(i, j) === 0) out.push({ u: i, v: j, dashed: true });
			}
		return out;
	};
	const panels = (hot?: [number, number]): Panel[] => {
		const marks: Record<string, Mark | undefined> = {};
		for (let i = 1; i <= n; i += 1)
			for (let j = 1; j <= m; j += 1) {
				if (p[j] === i) marks[`${i - 1},${j - 1}`] = 'done';
				else if (red(i, j) === 0) marks[`${i - 1},${j - 1}`] = 'visited';
			}
		if (hot) marks[`${hot[0] - 1},${hot[1] - 1}`] = 'active';
		const colMarks: Record<number, Mark | undefined> = {};
		for (let j = 0; j <= m; j += 1) if (used[j]) colMarks[j] = 'visited';
		if (hot) colMarks[hot[1]] = 'active';
		return [
			{
				kind: 'table',
				title: { en: 'reduced cost a[i][j] − u[i] − v[j]', vi: 'chi phí rút gọn a[i][j] − u[i] − v[j]' },
				rows: Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => red(i + 1, j + 1))),
				rowHeaders: Array.from({ length: n }, (_, i) => i + 1),
				colHeaders: Array.from({ length: m }, (_, j) => `${j + 1}′`),
				marks,
			},
			{
				kind: 'table',
				title: { en: 'columns (0 = virtual)', vi: 'các cột (0 = cột ảo)' },
				rows: [minv.map(show), way.map(String), p.map(String), v.map(String)],
				rowHeaders: ['minv', 'way', 'p', 'v'],
				colHeaders: Array.from({ length: m + 1 }, (_, j) => j),
				colMarks,
			},
			{ kind: 'array', title: 'u', values: u.slice(1), indexBase: 1 },
		];
	};

	for (let i = 1; i <= n; i += 1) {
		p[0] = i;
		let j0 = 0;
		minv = Array(m + 1).fill(INF);
		used = Array(m + 1).fill(false);
		const rowDeltas: number[] = [];
		deltas.push(rowDeltas);
		c.clear();
		subs();
		yield c.step('start', { line: L.start, vars: { i }, args: { i }, edges: edges(), leftMarks: { [i]: 'active' }, panels: panels() });
		let j1 = 0;
		do {
			used[j0] = true;
			const i0 = p[j0];
			c.markL(i0, 'visited');
			if (j0) c.markR(j0, 'visited');
			let delta = INF;
			j1 = 0;
			for (let j = 1; j <= m; j += 1) {
				if (used[j]) continue;
				const cur = red(i0, j);
				if (cur < minv[j]) (minv[j] = cur), (way[j] = j0);
				if (minv[j] < delta) (delta = minv[j]), (j1 = j);
			}
			const from = way[j1] === 0 ? i : p[way[j1]];
			yield c.step('scan', { line: L.scan, vars: { i0, j0, j1, delta }, args: { r: i0, c: j0, j: j1, d: delta }, edges: edges({ [`${from}-${j1}`]: 'candidate' }), leftMarks: { [i0]: 'active' }, panels: panels([from, j1]) });
			const rows: number[] = [];
			for (let j = 0; j <= m; j += 1) {
				if (used[j]) (u[p[j]] += delta), (v[j] -= delta), rows.push(p[j]);
				else minv[j] -= delta;
			}
			rowDeltas.push(delta);
			subs();
			j0 = j1;
			yield c.step('shift', { line: L.shift, vars: { delta, j1 }, args: { d: delta, rows: rows.join(', '), j: j1 }, edges: edges({ [`${from}-${j1}`]: 'active' }), panels: panels([from, j1]) });
			if (p[j0] !== 0) {
				yield c.step('busy', { line: L.next, vars: { j0 }, args: { j: j0, w: p[j0] }, edges: edges(), rightMarks: { [j0]: 'active' }, panels: panels() });
			}
		} while (p[j0] !== 0);
		yield c.step('free', { line: L.next, vars: { j0 }, args: { j: j0 }, edges: edges(), rightMarks: { [j0]: 'candidate' }, panels: panels() });
		// the path: columns j0, way[j0], ... back to 0
		const cols: number[] = [];
		for (let j = j0; j !== 0; j = way[j]) cols.push(j);
		const over: Record<string, Mark> = {};
		let jj = j0;
		do {
			const jPrev = way[jj];
			p[jj] = p[jPrev];
			over[`${p[jj]}-${jj}`] = 'active';
			jj = jPrev;
		} while (jj !== 0);
		// as rows: the new row takes the first column, the row it displaces takes the next one, ...
		const path = cols
			.reverse()
			.map((j) => `${p[j]} – ${j}′`)
			.join(' = ');
		paths.push(path);
		c.clear();
		const busyEdges = edges();
		for (const e of busyEdges) if (over[`${e.u}-${e.v}`]) e.mark = 'active';
		yield c.step('flip', { line: L.flip, vars: { i }, args: { path, i, cost: placed() }, edges: busyEdges, panels: panels() });
	}
	const assign = Array(n + 1).fill(0);
	for (let j = 1; j <= m; j += 1) if (p[j]) assign[p[j]] = j;
	const cost = 0 - v[0] || 0;
	let dual = 0;
	for (let i = 1; i <= n; i += 1) dual += u[i];
	for (let j = 1; j <= m; j += 1) dual += v[j];
	used = Array(m + 1).fill(false);
	minv = Array(m + 1).fill(INF);
	c.clear();
	for (let i = 1; i <= n; i += 1) c.markL(i, 'done');
	for (let j = 1; j <= m; j += 1) if (p[j]) c.markR(j, 'done');
	const result: HungarianResult = { cost, assign, u: [...u], v: [...v], dual, paths, deltas };
	yield c.step('done', { line: L.done, args: { cost }, edges: edges(), panels: panels(), result: result as unknown as Record<string, unknown> });
}

/** The page's example: the CSES Task Assignment sample (employees = rows, tasks = columns). */
export const EXAMPLE: MatInput = {
	n: 4,
	m: 4,
	a: [
		[17, 8, 16, 9],
		[7, 15, 12, 19],
		[6, 9, 10, 11],
		[14, 7, 13, 10],
	],
};

export const legend: { mark: Mark; label: LText }[] = [
	{ mark: 'active', label: { en: 'current row / the cell of delta / flipped path', vi: 'hàng đang xét / ô của delta / đường được lật' } },
	{ mark: 'visited', label: { en: 'visited row or column; tight cell', vi: 'hàng hoặc cột đã thăm; ô chặt' } },
	{ mark: 'done', label: { en: 'chosen cell (p[j] = i)', vi: 'ô đã chọn (p[j] = i)' } },
	{ mark: 'candidate', label: { en: 'next tight edge / free column', vi: 'cạnh chặt tiếp theo / cột còn trống' } },
];

export const hungarianDef: PairingDef<MatInput> = {
	key: 'hung',
	code,
	messages,
	legend,
	example: EXAMPLE,
	parse: parseMat,
	format: formatMat,
	random: randomMat,
	inputLabel: { en: `n m: rows separated by "/", n <= m <= ${MAT_MAX}, costs -999..999`, vi: `n m: các hàng cách nhau bởi "/", n <= m <= ${MAT_MAX}, chi phí -999..999` },
	sides: [
		{ en: 'rows (employees)', vi: 'hàng (nhân viên)' },
		{ en: 'columns (tasks)', vi: 'cột (công việc)' },
	],
	run: hungarianSteps,
};
