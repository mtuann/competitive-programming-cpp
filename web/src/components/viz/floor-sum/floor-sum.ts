/**
 * Model and visualizer of the Floor Sum page (geometry engine): floor_sum_unsigned exactly as in
 * templates/math/floor-sum.cpp, drawn as the lattice points it counts. The instance f(n, m, a, b) counts the
 * points (x, y) with 0 <= x < n and 1 <= y <= (a x + b) / m. Each round: "reduce a" removes the points
 * y <= (a/m) x, "reduce b" removes the band y <= b/m, "swap" counts the rest by rows from the far end, which is
 * the instance f(y_max / m, a, m, y_max % m) with y_max = a n + b.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/math/floor-sum.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GPolygon, GSegment, Pt } from '../engines/geometry/types';

export const FLOOR_SUM_CODE = extractBlock(template, 'ull floor_sum_unsigned(');

export interface Inst {
	n: number;
	m: number;
	a: number;
	b: number;
}
/** Worked example: sample case 2, sum of floor((4i + 3)/5) for i = 0..5 = 0+1+2+3+3+4 = 13. */
export const EXAMPLE: Inst = { n: 6, m: 5, a: 4, b: 3 };
/** Counterexample: the swap with b >= m counts points at negative x. */
export const COUNTER: Inst = { n: 2, m: 2, a: 1, b: 5 };
export const MAX_N = 12;
export const MAX_M = 12;
export const MAX_AB = 40;
export const MAX_H = 14;

export const fl = (x: number, m: number) => Math.floor(x / m);
export const heights = (q: Inst) => Array.from({ length: q.n }, (_, i) => fl(q.a * i + q.b, q.m));
export const brute = (q: Inst) => heights(q).reduce((s, h) => s + h, 0);

/** One event of the loop, in order. */
export type Event =
	| { kind: 'reduceA'; inst: Inst; q: number; add: number; ans: number }
	| { kind: 'reduceB'; inst: Inst; q: number; add: number; ans: number }
	| { kind: 'swap'; inst: Inst; ymax: number; next: Inst; ans: number }
	| { kind: 'stop'; inst: Inst; ymax: number; ans: number };

/** The loop of floor_sum_unsigned, recording every event (exact for the small inputs of the page). */
export function trace(start: Inst): { events: Event[]; answer: number; rounds: number } {
	let { n, m, a, b } = start;
	let ans = 0;
	let rounds = 0;
	const events: Event[] = [];
	for (;;) {
		rounds++;
		if (a >= m) {
			const q = fl(a, m);
			const add = ((n * (n - 1)) / 2) * q;
			ans += add;
			events.push({ kind: 'reduceA', inst: { n, m, a, b }, q, add, ans });
			a %= m;
		}
		if (b >= m) {
			const q = fl(b, m);
			const add = n * q;
			ans += add;
			events.push({ kind: 'reduceB', inst: { n, m, a, b }, q, add, ans });
			b %= m;
		}
		const ymax = a * n + b;
		if (ymax < m) {
			events.push({ kind: 'stop', inst: { n, m, a, b }, ymax, ans });
			break;
		}
		const next = { n: fl(ymax, m), m: a, a: m, b: ymax % m };
		events.push({ kind: 'swap', inst: { n, m, a, b }, ymax, next, ans });
		({ n, m, a, b } = next);
	}
	return { events, answer: ans, rounds };
}

const text = {
	en: {
		left: 'points still to count',
		removedA: 'added by the formula (y ≤ q·x)',
		removedB: 'added by the formula (y ≤ q)',
		row: 'row j, counted from the top',
		line: 'y = (a x + b) / m',
		inst: 'instances (n, m, a, b)',
		adds: 'ans +=',
		none: 'none yet',
	},
	vi: {
		left: 'điểm còn phải đếm',
		removedA: 'cộng bằng công thức (y ≤ q·x)',
		removedB: 'cộng bằng công thức (y ≤ q)',
		row: 'hàng j, đếm từ trên xuống',
		line: 'y = (a x + b) / m',
		inst: 'các bộ (n, m, a, b)',
		adds: 'ans +=',
		none: 'chưa có',
	},
} satisfies Record<Lang, Record<string, string>>;

const fmtInst = (q: Inst) => `(${q.n}, ${q.m}, ${q.a}, ${q.b})`;

/** Lattice points of an instance; `cut(x, y)` true = the point is added by the formula in this step. */
function points(q: Inst, cut?: (x: number, y: number) => boolean): GPoint[] {
	const out: GPoint[] = [];
	heights(q).forEach((h, x) => {
		for (let y = 1; y <= h; y++) out.push({ at: [x, y], mark: cut?.(x, y) ? 'done' : 'candidate' });
	});
	return out;
}
const lineOfInst = (q: Inst): GSegment => ({ a: [0, q.b / q.m], b: [q.n, (q.a * q.n + q.b) / q.m], dashed: true });
const view = (q: Inst, extraLeft = 0) => {
	const top = Math.max(1, (q.a * q.n + q.b) / q.m);
	return { x: [-0.6 - extraLeft, q.n + 0.4] as [number, number], y: [-0.6, Math.ceil(top) + 0.4] as [number, number] };
};

export function* floorSum(start: Inst, lang: Lang, code = FLOOR_SUM_CODE): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const L = {
		redA: lineOf(code, 'ans += n * (n - 1) / 2'),
		redB: lineOf(code, 'ans += n * (b / m)'),
		ymax: lineOf(code, 'ull y_max'),
		brk: lineOf(code, 'if (y_max < m) break'),
		swap: lineOf(code, 'swap(m, a)'),
		ret: lineOf(code, 'return ans'),
	};
	const { events, answer } = trace(start);
	const seen: Inst[] = [start];
	const adds: string[] = [];
	const panels = () => [
		{ title: t.inst, items: seen.map((q, k) => ({ text: fmtInst(q), sub: `${k + 1}`, mark: (k === seen.length - 1 ? 'active' : undefined) as Mark | undefined })) },
		{ title: t.adds, items: adds.map((s) => ({ text: s, mark: 'done' as Mark })), empty: t.none },
	];
	const stats = (q: Inst, ans: number) => [
		{ label: 'n', value: q.n },
		{ label: 'm', value: q.m },
		{ label: 'a', value: q.a },
		{ label: 'b', value: q.b },
		{ label: 'ans', value: ans, mark: 'done' as Mark },
	];
	const legendLeft = { mark: 'candidate' as Mark, label: t.left };

	const q0 = start;
	yield {
		state: {
			scene: { points: points(q0), segments: [lineOfInst(q0)], view: view(q0) },
			panels: panels(),
			stats: stats(q0, 0),
			legend: [legendLeft],
		},
		line: L.ymax,
		msg: 'start',
		vars: { n: q0.n, m: q0.m, a: q0.a, b: q0.b, ans: 0 },
		args: { total: brute(q0), cols: heights(q0).join(' + ') || '0' },
	};

	for (const e of events) {
		const q = e.inst;
		if (e.kind === 'reduceA') {
			const poly: GPolygon = { pts: [[-0.35, 0.5], [q.n - 0.65, 0.5], [q.n - 0.65, e.q * (q.n - 1) + 0.35]], mark: 'done', label: `${e.q}·x` };
			adds.push(`${e.add}`);
			yield {
				state: {
					scene: { points: points(q, (x, y) => y <= e.q * x), segments: [lineOfInst(q)], polygons: q.n > 1 ? [poly] : [], view: view(q) },
					panels: panels(),
					stats: stats({ ...q, a: q.a % q.m }, e.ans),
					legend: [{ mark: 'done', label: t.removedA }, legendLeft],
				},
				line: L.redA,
				msg: 'reduceA',
				vars: { n: q.n, m: q.m, a: q.a % q.m, b: q.b, ans: e.ans },
				args: { q: e.q, add: e.add, olda: q.a, newa: q.a % q.m },
			};
		} else if (e.kind === 'reduceB') {
			const poly: GPolygon = { pts: [[-0.35, 0.5], [q.n - 0.65, 0.5], [q.n - 0.65, e.q + 0.35], [-0.35, e.q + 0.35]], mark: 'done', label: `y ≤ ${e.q}` };
			adds.push(`${e.add}`);
			yield {
				state: {
					scene: { points: points(q, (_, y) => y <= e.q), segments: [lineOfInst(q)], polygons: [poly], view: view(q) },
					panels: panels(),
					stats: stats({ ...q, b: q.b % q.m }, e.ans),
					legend: [{ mark: 'done', label: t.removedB }, legendLeft],
				},
				line: L.redB,
				msg: 'reduceB',
				vars: { n: q.n, m: q.m, a: q.a, b: q.b % q.m, ans: e.ans },
				args: { q: e.q, add: e.add, oldb: q.b, newb: q.b % q.m },
			};
		} else if (e.kind === 'swap') {
			const nn = e.next.n;
			const rows: GSegment[] = [];
			for (let y = 1; y <= nn; y++) {
				const j = nn - y;
				const cnt = fl(q.m * j + e.next.b, q.a);
				if (cnt > 0) rows.push({ a: [q.n - cnt - 0.3, y], b: [q.n - 1 + 0.3, y], mark: 'range', label: `j=${j}: ${cnt}` });
			}
			const counts = Array.from({ length: nn }, (_, j) => fl(q.m * j + e.next.b, q.a));
			seen.push(e.next);
			yield {
				state: {
					scene: { points: points(q), segments: [lineOfInst(q), ...rows], view: view(q) },
					panels: panels(),
					stats: stats(e.next, e.ans),
					legend: [{ mark: 'range', label: t.row }, legendLeft],
				},
				line: L.swap,
				msg: 'swap',
				vars: { n: e.next.n, m: e.next.m, a: e.next.a, b: e.next.b, ans: e.ans },
				args: { ymax: e.ymax, oldm: q.m, olda: q.a, oldn: q.n, rows: counts.join(' + '), sum: counts.reduce((s, c) => s + c, 0) },
			};
		} else {
			yield {
				state: {
					scene: { points: points(q), segments: [lineOfInst(q)], view: view(q) },
					panels: panels(),
					stats: stats(q, e.ans),
					legend: [legendLeft],
				},
				line: L.brk,
				msg: 'stop',
				vars: { n: q.n, m: q.m, a: q.a, b: q.b, ans: e.ans },
				args: { ymax: e.ymax },
			};
		}
	}
	yield {
		state: {
			scene: { points: points(start, () => true), segments: [lineOfInst(start)], view: view(start) },
			panels: panels(),
			stats: [{ label: 'ans', value: answer, mark: 'done' }],
			legend: [{ mark: 'done', label: lang === 'en' ? 'all counted' : 'đã đếm hết' }],
		},
		line: L.ret,
		msg: 'done',
		vars: { ans: answer },
		args: { total: brute(start), rounds: seen.length },
	};
}

export const messages: Messages = {
	en: {
		start: 'f({n}, {m}, {a}, {b}) counts the lattice points with 0 ≤ x < {n} and 1 ≤ y ≤ ({a}x + {b})/{m}: the columns have {cols} = {total} points.',
		reduceA: 'a = {olda} ≥ m = {m}: q = {q}. The points with y ≤ {q}·x are {q}·(0 + 1 + … + (n − 1)) = {add}; add them and keep a = {newa}. ans = {ans}.',
		reduceB: 'b = {oldb} ≥ m = {m}: q = {q}. The band y ≤ {q} holds n·{q} = {add} points; add them and keep b = {newb}. ans = {ans}.',
		swap: 'a < m and b < m. Count the same points by rows from the top: y_max = {olda}·{oldn} + b = {ymax}, so there are {n} rows, with {rows} = {sum} points. That is the new instance f({n}, {m}, {a}, {b}): m and a swapped.',
		stop: 'y_max = a·n + b = {ymax} < m = {m}: every term is 0, no point is left. ans = {ans}.',
		done: 'The answer is {ans} after {rounds} instances: the same as the column count {total}.',
	},
	vi: {
		start: 'f({n}, {m}, {a}, {b}) đếm các điểm nguyên với 0 ≤ x < {n} và 1 ≤ y ≤ ({a}x + {b})/{m}: các cột có {cols} = {total} điểm.',
		reduceA: 'a = {olda} ≥ m = {m}: q = {q}. Các điểm có y ≤ {q}·x là {q}·(0 + 1 + … + (n − 1)) = {add}; cộng chúng và giữ a = {newa}. ans = {ans}.',
		reduceB: 'b = {oldb} ≥ m = {m}: q = {q}. Dải y ≤ {q} có n·{q} = {add} điểm; cộng chúng và giữ b = {newb}. ans = {ans}.',
		swap: 'a < m và b < m. Đếm lại chính các điểm đó theo hàng, từ trên xuống: y_max = {olda}·{oldn} + b = {ymax}, nên có {n} hàng, với {rows} = {sum} điểm. Đó là bộ mới f({n}, {m}, {a}, {b}): m và a đổi chỗ.',
		stop: 'y_max = a·n + b = {ymax} < m = {m}: mọi số hạng bằng 0, không còn điểm nào. ans = {ans}.',
		done: 'Đáp án là {ans} sau {rounds} bộ: bằng đúng tổng theo cột {total}.',
	},
};

export const errors: Messages = {
	en: {
		integer: 'Enter four whole numbers: n m a b.',
		count: 'Enter exactly four numbers: n m a b.',
		range: `Use 1 ≤ n ≤ ${MAX_N}, 1 ≤ m ≤ ${MAX_M}, 0 ≤ a, b ≤ ${MAX_AB}.`,
		tall: `The picture is too tall: keep (a(n − 1) + b)/m at most ${MAX_H}.`,
	},
	vi: {
		integer: 'Bạn nhập bốn số nguyên: n m a b.',
		count: 'Bạn nhập đúng bốn số: n m a b.',
		range: `Dùng 1 ≤ n ≤ ${MAX_N}, 1 ≤ m ≤ ${MAX_M}, 0 ≤ a, b ≤ ${MAX_AB}.`,
		tall: `Hình quá cao: giữ (a(n − 1) + b)/m không quá ${MAX_H}.`,
	},
};

export function parseInst(raw: string): ParseResult<Inst> {
	const tok = raw.trim().split(/[\s,]+/).filter(Boolean);
	if (tok.length !== 4) return { ok: false, error: 'count' };
	const v = tok.map(Number);
	if (v.some((x) => !Number.isInteger(x))) return { ok: false, error: 'integer' };
	const [n, m, a, b] = v;
	if (n < 1 || n > MAX_N || m < 1 || m > MAX_M || a < 0 || a > MAX_AB || b < 0 || b > MAX_AB) return { ok: false, error: 'range' };
	if (fl(a * (n - 1) + b, m) > MAX_H) return { ok: false, error: 'tall' };
	return { ok: true, value: { n, m, a, b } };
}

export const floorSumDemo: EngineDemo<Inst, GeoFrame> = {
	id: 'floor-sum',
	code: FLOOR_SUM_CODE,
	messages,
	errors,
	fields: [{ key: 'q', label: { en: 'n m a b', vi: 'n m a b' }, hint: { en: `n ≤ ${MAX_N}, m ≤ ${MAX_M}, a, b ≤ ${MAX_AB}`, vi: `n ≤ ${MAX_N}, m ≤ ${MAX_M}, a, b ≤ ${MAX_AB}` } }],
	example: EXAMPLE,
	random: (rnd) => {
		for (;;) {
			const n = randInt(rnd, 3, 9);
			const m = randInt(rnd, 2, 9);
			const a = randInt(rnd, 1, 2 * m);
			const b = randInt(rnd, 0, 2 * m);
			if (fl(a * (n - 1) + b, m) <= 9) return { n, m, a, b };
		}
	},
	format: (q) => ({ q: `${q.n} ${q.m} ${q.a} ${q.b}` }),
	parse: (raw) => parseInst(raw.q ?? ''),
	run: (q, lang) => floorSum(q, lang),
};

// ---- static figures ----------------------------------------------------------------------------------------

const ovText = {
	en: { pts: 'counted points (label on top = column height)', line: 'the line y = (4x + 3)/5', title: 'sum of floor((4i + 3)/5), i = 0..5' },
	vi: { pts: 'điểm được đếm (nhãn trên đỉnh = chiều cao cột)', line: 'đường thẳng y = (4x + 3)/5', title: 'tổng floor((4i + 3)/5), i = 0..5' },
} satisfies Record<Lang, Record<string, string>>;

function* overviewRun(q: Inst, lang: Lang): Generator<Step<GeoFrame>> {
	const t = ovText[lang];
	const hs = heights(q);
	const pts: GPoint[] = [];
	hs.forEach((h, x) => {
		for (let y = 1; y <= h; y++) pts.push({ at: [x, y], mark: 'done', label: y === h ? `${h}` : undefined, dir: 'n' });
	});
	yield {
		state: {
			scene: { title: t.title, points: pts, segments: [{ ...lineOfInst(q), mark: 'active' }], view: view(q) },
			stats: [{ label: 'Σ', value: brute(q), mark: 'done' }],
			legend: [
				{ mark: 'done', label: t.pts },
				{ mark: 'active', label: t.line },
			],
		},
		line: 1,
		msg: 'overview',
		vars: {},
		args: { cols: hs.join(' + '), total: brute(q) },
	};
}

const cxText = {
	en: { ok: 'real points of f(2, 2, 1, 5)', bad: 'counted by the wrong swap: x < 0' },
	vi: { ok: 'điểm thật của f(2, 2, 1, 5)', bad: 'phép đổi trục sai đếm thêm: x < 0' },
} satisfies Record<Lang, Record<string, string>>;

/** Rows counted by the swap formula without reducing b: row y runs from x = ceil((m y - b)/a) to n - 1. */
export function counterRows(q: Inst) {
	const ymax = q.a * q.n + q.b;
	const rows = fl(ymax, q.m);
	return Array.from({ length: rows }, (_, k) => {
		const y = k + 1;
		const from = Math.ceil((q.m * y - q.b) / q.a);
		return { y, from, count: Math.max(0, q.n - from) };
	});
}

function* counterRun(q: Inst, lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	const pts: GPoint[] = [];
	for (const r of counterRows(q))
		for (let x = r.from; x < q.n; x++) {
			const real = x >= 0 && r.y <= fl(q.a * x + q.b, q.m);
			pts.push({ at: [x, r.y] as Pt, mark: real ? 'done' : 'bad', label: real ? undefined : '×', dir: 'n' });
		}
	const minX = Math.min(...counterRows(q).map((r) => r.from));
	const wrong = counterRows(q).reduce((s, r) => s + r.count, 0);
	yield {
		state: {
			scene: {
				points: pts,
				segments: [{ a: [minX - 0.3, (q.a * (minX - 0.3) + q.b) / q.m], b: [q.n, (q.a * q.n + q.b) / q.m], dashed: true }, { a: [-0.5, -0.4], b: [-0.5, 4], mark: 'bad', label: 'x < 0 | x ≥ 0' }],
				view: { x: [minX - 0.6, q.n + 0.4], y: [-0.6, fl(q.a * q.n + q.b, q.m) + 0.6] },
			},
			stats: [
				{ label: lang === 'en' ? 'true sum' : 'tổng đúng', value: brute(q), mark: 'done' },
				{ label: lang === 'en' ? 'wrong swap' : 'đổi trục sai', value: wrong, mark: 'bad' },
			],
			legend: [
				{ mark: 'done', label: t.ok },
				{ mark: 'bad', label: t.bad },
			],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: { right: brute(q), wrong },
	};
}

const staticMessages: Messages = {
	en: {
		overview: 'The columns hold {cols} = {total} points.',
		counter: 'Without reducing b the row count also takes points left of x = 0: {wrong} instead of {right}.',
	},
	vi: {
		overview: 'Các cột chứa {cols} = {total} điểm.',
		counter: 'Không rút gọn b thì phép đếm theo hàng lấy cả điểm bên trái x = 0: {wrong} thay vì {right}.',
	},
};

const staticDemo = (id: string, example: Inst, run: (q: Inst, lang: Lang) => Generator<Step<GeoFrame>>): EngineDemo<Inst, GeoFrame> => ({
	...floorSumDemo,
	id,
	code: 'sum of floor((a x + b) / m)',
	messages: staticMessages,
	example,
	random: () => example,
	run,
});

export const overviewDemo = staticDemo('floor-sum-overview', EXAMPLE, overviewRun);
export const counterDemo = staticDemo('floor-sum-counter', COUNTER, counterRun);
