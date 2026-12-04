/**
 * Models of the Streaming Sketches page on the array-pointers engine.
 *  - mgDemo: Misra-Gries with K counters, line by line as `MisraGries::add` / `reduce` of
 *    templates/advanced/streaming-sketches.cpp (K = 1 is exactly Boyer-Moore majority vote). The stream is a row,
 *    the counters are a chip panel; stats show n, the number of decrement rounds d and the bound n / (K + 1).
 *  - cmDemo: Count-Min with `depth` rows of `width` cells, as `CountMin::add` / `estimate`. To keep the numbers
 *    small the visualizer hashes with p = 101 instead of 2^61 - 1: h_r(x) = ((a_r x + b_r) mod 101) mod width.
 */
import template from '../../../../../templates/advanced/streaming-sketches.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const MG_CODE = extractBlock(template, 'struct MisraGries');
export const MG = lineTable(MG_CODE, {
	inc: 'c += w;',
	push: 'counters.push_back({x, w});',
	cut: 'll cut = counters[K].second;',
	keep: 'if (c > cut) kept.push_back',
	est: 'if (v == x) return c;',
});
export const CM_CODE = extractBlock(template, 'struct CountMin');
export const CM = lineTable(CM_CODE, {
	add: 'table[r][h[r](x)] += c;',
	est: 'best = min(best, table[r][h[r](x)]);',
});

// ---- Misra-Gries ---------------------------------------------------------------------------------------------

export type MgEvent =
	| { kind: 'inc'; i: number; x: number; counters: [number, number][] }
	| { kind: 'new'; i: number; x: number; counters: [number, number][] }
	| { kind: 'cut'; i: number; x: number; before: [number, number][]; cut: number; counters: [number, number][]; dropped: number[] };

/** The template's add/reduce on unit weights. Counters keep the template's order (reduce sorts by count, stably here). */
export function mgRun(stream: number[], K: number): { events: MgEvent[]; counters: [number, number][]; rounds: number } {
	let counters: [number, number][] = [];
	const events: MgEvent[] = [];
	let rounds = 0;
	stream.forEach((x, i) => {
		const hit = counters.find(([v]) => v === x);
		if (hit) {
			hit[1]++;
			events.push({ kind: 'inc', i, x, counters: counters.map((p) => [...p] as [number, number]) });
			return;
		}
		counters.push([x, 1]);
		if (counters.length <= K) {
			events.push({ kind: 'new', i, x, counters: counters.map((p) => [...p] as [number, number]) });
			return;
		}
		const before = [...counters].sort((p, q) => q[1] - p[1]).map((p) => [...p] as [number, number]);
		const cut = before[K][1];
		const kept = before.filter(([, c]) => c > cut).map(([v, c]) => [v, c - cut] as [number, number]);
		const dropped = before.filter(([, c]) => c <= cut).map(([v]) => v);
		rounds += cut;
		counters = kept;
		events.push({ kind: 'cut', i, x, before, cut, counters: kept.map((p) => [...p] as [number, number]), dropped });
	});
	return { events, counters, rounds };
}

export const exactCounts = (stream: number[]) => {
	const f = new Map<number, number>();
	for (const x of stream) f.set(x, (f.get(x) ?? 0) + 1);
	return f;
};

const mgText = {
	en: { stream: 'stream', counters: 'counters (value, count)', n: 'n', d: 'decrement rounds d', bound: 'n / (K + 1)', now: 'item now', seen: 'already read', counted: 'counted' },
	vi: { stream: 'luồng', counters: 'bộ đếm (giá trị, số đếm)', n: 'n', d: 'số lượt trừ d', bound: 'n / (K + 1)', now: 'phần tử đang đọc', seen: 'đã đọc', counted: 'được đếm' },
} satisfies Record<Lang, Record<string, string>>;

export interface MgInput {
	stream: number[];
	K: number;
}

export function* mgSteps({ stream, K }: MgInput, lang: Lang): Generator<Step<ApFrame>> {
	const t = mgText[lang];
	const run = mgRun(stream, K);
	const n = stream.length;
	const legend = [
		{ mark: 'active' as Mark, label: t.now },
		{ mark: 'muted' as Mark, label: t.seen },
		{ mark: 'candidate' as Mark, label: t.counted },
	];
	const frac = (a: number, b: number) => (a % b === 0 ? String(a / b) : `${a}/${b}`);
	const frame = (i: number, counters: [number, number][], rounds: number, hot?: number, extra?: Record<number, Mark | undefined>): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let j = 0; j < i; j++) marks[j] = 'muted';
		if (i < n) marks[i] = 'active';
		Object.assign(marks, extra ?? {});
		return {
			rows: [{ title: t.stream, values: [...stream], marks, pointers: i < n ? [{ at: i, label: 'x', mark: 'active' }] : [] }],
			panels: [{ title: `${t.counters}, K = ${K}`, items: counters.map(([v, c]) => ({ text: String(v), sub: `×${c}`, mark: v === hot ? 'active' : 'candidate' })), empty: '∅' }],
			stats: [
				{ label: t.n, value: Math.min(i + 1, n) },
				{ label: t.d, value: rounds },
				{ label: t.bound, value: frac(Math.min(i + 1, n), K + 1) },
			],
			legend,
		};
	};
	yield { state: { ...frame(n, [], 0), rows: [{ title: t.stream, values: [...stream] }] }, msg: K === 1 ? 'initBm' : 'init', vars: { K }, args: { n, K } };
	let rounds = 0;
	for (const e of run.events) {
		if (e.kind === 'inc') yield { state: frame(e.i, e.counters, rounds, e.x), line: MG.inc, msg: 'inc', vars: { x: e.x }, args: { x: e.x, c: e.counters.find(([v]) => v === e.x)![1] } };
		else if (e.kind === 'new') yield { state: frame(e.i, e.counters, rounds, e.x), line: MG.push, msg: 'new', vars: { x: e.x }, args: { x: e.x, size: e.counters.length, K } };
		else {
			yield { state: frame(e.i, e.before, rounds, e.x), line: MG.cut, msg: 'full', vars: { x: e.x, cut: e.cut }, args: { x: e.x, K1: K + 1, cut: e.cut } };
			rounds += e.cut;
			yield {
				state: frame(e.i, e.counters, rounds),
				line: MG.keep,
				msg: e.counters.length ? 'cut' : 'cutAll',
				vars: { x: e.x, cut: e.cut, d: rounds },
				args: { cut: e.cut, dropped: e.dropped.join(', '), K1: K + 1, d: rounds },
			};
		}
	}
	const f = exactCounts(stream);
	const rows = run.counters.map(([v, c]) => `${v}: ${c} ≤ ${f.get(v)}`).join('; ');
	const heavy = [...f.entries()].filter(([, c]) => c * (K + 1) > n).map(([v]) => v).sort((a, b) => a - b);
	yield {
		state: frame(n, run.counters, run.rounds),
		line: MG.est,
		msg: heavy.length ? 'done' : 'doneNone',
		vars: { d: run.rounds },
		args: { rows: rows || '∅', d: run.rounds, bound: frac(n, K + 1), heavy: heavy.join(', ') },
	};
}

export const mgMessages: Messages = {
	en: {
		init: 'Read the stream once with K = {K} counters. Every value that occurs more than n/(K + 1) times will still hold a counter at the end.',
		initBm: 'K = 1 is Boyer-Moore majority vote: one candidate and one counter. A value occurring more than n/2 times survives.',
		inc: '{x} already holds a counter: add 1 (now {c}).',
		new: '{x} has no counter and a slot is free ({size} of {K} in use): open a counter with 1.',
		full: '{x} has no counter and all K are in use: now K + 1 = {K1} values are in the list. The (K + 1)-th largest count is {cut}.',
		cut: 'Subtract {cut} from every counter (the new one included) and drop those at 0 ({dropped}). Each round removes K + 1 = {K1} distinct items, so d = {d} rounds so far.',
		cutAll: 'Subtract {cut} from every counter: all drop to 0 ({dropped}). Each round removes K + 1 = {K1} distinct items, so d = {d} rounds so far.',
		done: 'Done. Estimate vs true count: {rows}. Every estimate is low by at most d = {d} ≤ n/(K + 1) = {bound}; the values above n/(K + 1) ({heavy}) all hold counters. Verify the candidates with a second pass.',
		doneNone: 'Done. Estimate vs true count: {rows}. Every estimate is low by at most d = {d} ≤ n/(K + 1) = {bound}. No value occurs more than n/(K + 1) times here; a second pass would reject every candidate.',
	},
	vi: {
		init: 'Đọc luồng một lần với K = {K} bộ đếm. Mọi giá trị xuất hiện hơn n/(K + 1) lần chắc chắn còn giữ một bộ đếm ở cuối.',
		initBm: 'K = 1 chính là bỏ phiếu đa số Boyer-Moore: một ứng viên và một bộ đếm. Giá trị xuất hiện hơn n/2 lần sẽ sống sót.',
		inc: '{x} đã có bộ đếm: cộng 1 (giờ là {c}).',
		new: '{x} chưa có bộ đếm và còn chỗ trống ({size} trên {K} đang dùng): mở bộ đếm bằng 1.',
		full: '{x} chưa có bộ đếm và cả K bộ đã dùng: danh sách giờ có K + 1 = {K1} giá trị. Số đếm lớn thứ K + 1 là {cut}.',
		cut: 'Trừ {cut} khỏi mọi bộ đếm (kể cả bộ mới) và bỏ các bộ về 0 ({dropped}). Mỗi lượt xóa K + 1 = {K1} phần tử khác nhau, nên đến giờ d = {d} lượt.',
		cutAll: 'Trừ {cut} khỏi mọi bộ đếm: tất cả về 0 ({dropped}). Mỗi lượt xóa K + 1 = {K1} phần tử khác nhau, nên đến giờ d = {d} lượt.',
		done: 'Xong. Ước lượng so với số đếm thật: {rows}. Mọi ước lượng thiếu tối đa d = {d} ≤ n/(K + 1) = {bound}; các giá trị trên n/(K + 1) ({heavy}) đều giữ bộ đếm. Bạn cần kiểm tra lại các ứng viên bằng lượt đọc thứ hai.',
		doneNone: 'Xong. Ước lượng so với số đếm thật: {rows}. Mọi ước lượng thiếu tối đa d = {d} ≤ n/(K + 1) = {bound}. Ở đây không giá trị nào xuất hiện hơn n/(K + 1) lần; lượt đọc thứ hai sẽ loại mọi ứng viên.',
	},
};

const errors: Messages = {
	en: { ...apErrors.en, K: 'K must be a whole number from 1 to 4.', w: 'The width must be a whole number from 2 to 8.', d: 'The depth must be a whole number from 1 to 4.' },
	vi: { ...apErrors.vi, K: 'K phải là số nguyên từ 1 đến 4.', w: 'Độ rộng phải là số nguyên từ 2 đến 8.', d: 'Độ sâu phải là số nguyên từ 1 đến 4.' },
};

const parseSmall = (raw: string | undefined, lo: number, hi: number): number | null => {
	const s = (raw ?? '').trim();
	if (!/^\d+$/.test(s)) return null;
	const v = Number(s);
	return v >= lo && v <= hi ? v : null;
};

/** The page's running example: 14 items, K = 2; 1 occurs 5 times (> 14/3), 2 occurs 4 times (not > 14/3). */
export const MG_EXAMPLE: MgInput = { stream: [1, 2, 3, 1, 2, 4, 1, 5, 2, 1, 6, 1, 2, 7], K: 2 };
/** Boyer-Moore on the P2397 sample. */
export const BM_SAMPLE: MgInput = { stream: [2, 3, 3, 3, 3], K: 1 };

export const mgDemo: EngineDemo<MgInput, ApFrame> = {
	id: 'misra-gries',
	code: MG_CODE,
	messages: mgMessages,
	errors,
	fields: [
		{ key: 's', label: { en: 'Stream', vi: 'Luồng' }, hint: { en: '1–16 integers in 0..9', vi: '1–16 số nguyên trong 0..9' } },
		{ key: 'k', label: { en: 'Counters K', vi: 'Số bộ đếm K' }, hint: { en: '1..4 (1 = Boyer-Moore)', vi: '1..4 (1 = Boyer-Moore)' }, size: 'narrow' },
	],
	example: MG_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 6, 16), heavy = randInt(rnd, 0, 9);
		return { stream: Array.from({ length: n }, () => (rnd() < 0.4 ? heavy : randInt(rnd, 0, 9))), K: randInt(rnd, 1, 3) };
	},
	format: ({ stream, K }) => ({ s: stream.join(' '), k: String(K) }),
	parse: (raw): ParseResult<MgInput> => {
		const s = parseIntList(raw.s ?? '', { min: 0, max: 9, maxCount: 16 });
		if (!s.ok) return s;
		const K = parseSmall(raw.k, 1, 4);
		if (K === null) return { ok: false, error: 'K' };
		return { ok: true, value: { stream: s.value, K } };
	},
	run: (input, lang) => mgSteps(input, lang),
};

// ---- Count-Min -----------------------------------------------------------------------------------------------

export const CM_P = 101;
/** (a_r, b_r) of the visualizer's rows. */
export const CM_AB: [number, number][] = [
	[17, 5],
	[29, 11],
	[43, 2],
	[61, 7],
];
export const cmHash = (r: number, x: number, width: number) => ((CM_AB[r][0] * x + CM_AB[r][1]) % CM_P) % width;

export interface CmInput {
	stream: number[];
	width: number;
	depth: number;
}

export function cmRun({ stream, width, depth }: CmInput) {
	const table = Array.from({ length: depth }, () => Array<number>(width).fill(0));
	for (const x of stream) for (let r = 0; r < depth; r++) table[r][cmHash(r, x, width)]++;
	const estimate = (x: number) => Math.min(...table.map((row, r) => row[cmHash(r, x, width)]));
	return { table, estimate };
}

const cmText = {
	en: { row: 'row', n: 'n', bound: 'e·n / width', stream: 'stream', now: 'cell of x', min: 'minimum (the estimate)', item: 'item now', est: 'estimates (true count)' },
	vi: { row: 'hàng', n: 'n', bound: 'e·n / width', stream: 'luồng', now: 'ô của x', min: 'nhỏ nhất (ước lượng)', item: 'phần tử đang đọc', est: 'ước lượng (số đếm thật)' },
} satisfies Record<Lang, Record<string, string>>;

export function* cmSteps(input: CmInput, lang: Lang): Generator<Step<ApFrame>> {
	const t = cmText[lang];
	const { stream, width, depth } = input;
	const table = Array.from({ length: depth }, () => Array<number>(width).fill(0));
	const f = exactCounts(stream);
	const distinct = [...f.keys()].sort((a, b) => a - b);
	const bound = (n: number) => (Math.E * n / width).toFixed(1);
	const legend = [
		{ mark: 'active' as Mark, label: t.now },
		{ mark: 'done' as Mark, label: t.min },
	];
	const frame = (i: number, hot: (number | undefined)[], minRow = -1, chips: { text: string; sub: string; mark?: Mark }[] = []): ApFrame => ({
		rows: [
			{ title: t.stream, values: [...stream], marks: Object.fromEntries(stream.map((_, j) => [j, j < i ? 'muted' : j === i ? 'active' : undefined])) },
			...table.map((row, r) => ({
				title: `${t.row} ${r}: h(x) = ((${CM_AB[r][0]}x + ${CM_AB[r][1]}) mod ${CM_P}) mod ${width}`,
				values: [...row],
				marks: hot[r] === undefined ? {} : { [hot[r]!]: r === minRow ? ('done' as Mark) : ('active' as Mark) },
			})),
		],
		panels: chips.length ? [{ title: t.est, items: chips }] : undefined,
		stats: [
			{ label: t.n, value: Math.min(i + 1, stream.length) },
			{ label: t.bound, value: bound(Math.min(i + 1, stream.length)) },
		],
		legend: i < stream.length ? legend.slice(0, 1) : legend,
	});
	yield { state: frame(-1, []), msg: 'init', vars: { width, depth }, args: { width, depth, n: stream.length } };
	for (let i = 0; i < stream.length; i++) {
		const x = stream[i];
		const cells = Array.from({ length: depth }, (_, r) => cmHash(r, x, width));
		cells.forEach((c, r) => table[r][c]++);
		yield { state: frame(i, cells), line: CM.add, msg: 'add', vars: { x }, args: { x, cells: cells.join(', ') } };
	}
	const chips: { text: string; sub: string; mark?: Mark }[] = [];
	for (const x of distinct) {
		const cells = Array.from({ length: depth }, (_, r) => cmHash(r, x, width));
		const vals = cells.map((c, r) => table[r][c]);
		const est = Math.min(...vals);
		const minRow = vals.indexOf(est);
		const exact = f.get(x)!;
		chips.push({ text: `${x}: ${est}`, sub: `(${exact})`, mark: est === exact ? 'done' : 'bad' });
		yield {
			state: frame(stream.length, cells, minRow, [...chips]),
			line: CM.est,
			msg: est === exact ? 'exact' : 'over',
			vars: { x, est },
			args: { x, vals: vals.join(', '), est, f: exact, extra: est - exact },
		};
	}
	yield { state: frame(stream.length, [], -1, chips), msg: 'done', args: { bound: bound(stream.length) } };
}
export const cmMessages: Messages = {
	en: {
		init: '{depth} rows of {width} counters, all 0. Each row has its own hash; {n} items will arrive.',
		add: 'x = {x}: add 1 to one cell in every row (columns {cells}).',
		exact: 'Query {x}: its cells hold {vals}; the minimum {est} equals the true count {f} (no collision survived the min).',
		over: 'Query {x}: its cells hold {vals}; the minimum is {est}, the true count is {f}: {extra} too many, from items that collide with {x} in every row.',
		done: 'Every estimate is ≥ the true count. With width ⌈e/ε⌉ and depth ⌈ln 1/δ⌉ the excess stays ≤ εn (here e·n / width = {bound}) with probability ≥ 1 − δ.',
	},
	vi: {
		init: '{depth} hàng, mỗi hàng {width} bộ đếm, tất cả bằng 0. Mỗi hàng có hàm băm riêng; sẽ có {n} phần tử đến.',
		add: 'x = {x}: cộng 1 vào một ô ở mỗi hàng (cột {cells}).',
		exact: 'Truy vấn {x}: các ô của nó chứa {vals}; nhỏ nhất là {est}, đúng bằng số đếm thật {f} (không va chạm nào lọt qua phép min).',
		over: 'Truy vấn {x}: các ô của nó chứa {vals}; nhỏ nhất là {est}, số đếm thật là {f}: thừa {extra}, do các phần tử va chạm với {x} ở mọi hàng.',
		done: 'Mọi ước lượng đều ≥ số đếm thật. Với width ⌈e/ε⌉ và depth ⌈ln 1/δ⌉, phần thừa ≤ εn (ở đây e·n / width = {bound}) với xác suất ≥ 1 − δ.',
	},
};

export const CM_EXAMPLE: CmInput = { stream: [3, 7, 3, 12, 5, 3, 7, 20, 9], width: 4, depth: 3 };

export const cmDemo: EngineDemo<CmInput, ApFrame> = {
	id: 'count-min',
	code: CM_CODE,
	messages: cmMessages,
	errors,
	fields: [
		{ key: 's', label: { en: 'Stream', vi: 'Luồng' }, hint: { en: '1–12 integers in 0..99', vi: '1–12 số nguyên trong 0..99' } },
		{ key: 'w', label: { en: 'Width', vi: 'Độ rộng' }, hint: { en: '2..8', vi: '2..8' }, size: 'narrow' },
		{ key: 'd', label: { en: 'Depth', vi: 'Độ sâu' }, hint: { en: '1..4', vi: '1..4' }, size: 'narrow' },
	],
	example: CM_EXAMPLE,
	random: (rnd) => ({ stream: Array.from({ length: randInt(rnd, 5, 12) }, () => randInt(rnd, 0, 30)), width: randInt(rnd, 3, 6), depth: randInt(rnd, 1, 4) }),
	format: ({ stream, width, depth }) => ({ s: stream.join(' '), w: String(width), d: String(depth) }),
	parse: (raw): ParseResult<CmInput> => {
		const s = parseIntList(raw.s ?? '', { min: 0, max: 99, maxCount: 12 });
		if (!s.ok) return s;
		const width = parseSmall(raw.w, 2, 8);
		if (width === null) return { ok: false, error: 'w' };
		const depth = parseSmall(raw.d, 1, 4);
		if (depth === null) return { ok: false, error: 'd' };
		return { ok: true, value: { stream: s.value, width, depth } };
	},
	run: (input, lang) => cmSteps(input, lang),
};
