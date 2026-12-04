/**
 * Sweep Line page, Angular Sweep section: one pivot of solutions/geometry/sweep-line/oil.cpp (ICPC WF 2016 Oil), one
 * event per step, on the geometry engine. The pivot is the left endpoint of one deposit; deposits below it are folded
 * (reflected through the pivot) so that every direction points up; events are sorted by cross products, and at equal
 * directions additions run before removals (closed intervals: touching an endpoint counts).
 */
import source from '../../../../../solutions/geometry/sweep-line/oil.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GRay, GSegment, Pt } from '../engines/geometry/types';

export const OIL_CODE = extractBlock(source, 'for (int p = 0; p < n; ++p) {');

/** A deposit "x0 x1 y" (any order of x0, x1). */
export type Dep = [number, number, number];
export interface OilInput {
	deps: Dep[];
	/** 0-based index of the pivot deposit; the pivot point is its left endpoint. */
	pivot: number;
}

/** Sample 1 of the problem with every coordinate divided by 10 (same lines hit, answer 200 / 10 = 20). */
export const OIL_SAMPLE: Dep[] = [
	[10, 18, 2],
	[3, 6, 3],
	[7, 11, 4],
	[1, 4, 5],
	[0, 8, 7],
];
export const OIL_EXAMPLE: OilInput = { deps: OIL_SAMPLE, pivot: 2 };

type V = [number, number];
const cross = (u: V, v: V) => u[0] * v[1] - u[1] * v[0];
const lo = (d: Dep) => Math.min(d[0], d[1]);
const hi = (d: Dep) => Math.max(d[0], d[1]);
const width = (d: Dep) => hi(d) - lo(d);

export interface OilEvent {
	d: V;
	w: number;
	dep: number;
}

/** The events of one pivot in the solution's order: by direction (cross > 0 first), then additions before removals. */
export function oilEvents(deps: Dep[], p: number): OilEvent[] {
	const px = lo(deps[p]);
	const py = deps[p][2];
	const ev: OilEvent[] = [];
	deps.forEach((q, j) => {
		if (q[2] === py) return;
		let a: V = [lo(q) - px, q[2] - py];
		let b: V = [hi(q) - px, q[2] - py];
		if (a[1] < 0) (a = [-a[0], -a[1]]), (b = [-b[0], -b[1]]);
		if (cross(a, b) < 0) [a, b] = [b, a];
		ev.push({ d: a, w: width(q), dep: j }, { d: b, w: -width(q), dep: j });
	});
	return ev
		.map((e, k) => [e, k] as const)
		.sort(([e, i], [f, j]) => {
			const c = cross(e.d, f.d);
			if (c !== 0) return c > 0 ? -1 : 1;
			return f.w - e.w || i - j;
		})
		.map(([e]) => e);
}

/** Best total over the lines through the pivot (the solution's inner loop). */
export function pivotBest(deps: Dep[], p: number): number {
	let cur = width(deps[p]);
	let best = cur;
	for (const e of oilEvents(deps, p)) best = Math.max(best, (cur += e.w));
	return best;
}

/** The whole solution: the best pivot. */
export const oilAnswer = (deps: Dep[]) => Math.max(...deps.map((_, p) => pivotBest(deps, p)));

/**
 * Brute force (as oil.brute.cpp): every line through two endpoints at different heights, and every vertical line
 * through an endpoint; sum of the widths of the deposits it touches.
 */
export function oilBrute(deps: Dep[]): number {
	const pts: V[] = deps.flatMap((d) => [[lo(d), d[2]] as V, [hi(d), d[2]] as V]);
	const evalLine = (a: V, dx: number, dy: number) =>
		deps.reduce((s, d) => {
			const num = a[0] * dy + (d[2] - a[1]) * dx;
			return lo(d) * dy <= num && num <= hi(d) * dy ? s + width(d) : s;
		}, 0);
	let best = 0;
	for (const a of pts) {
		best = Math.max(best, evalLine(a, 0, 1));
		for (const b of pts) if (b[1] > a[1]) best = Math.max(best, evalLine(a, b[0] - a[0], b[1] - a[1]));
	}
	return best;
}

export const depName = (j: number) => `D${j + 1}`;
const fmtN = (x: number) => (x < 0 ? `−${-x}` : `${x}`);
const fmtV = (v: V) => `(${fmtN(v[0])}, ${fmtN(v[1])})`;

const text = {
	en: { hit: 'deposits hit (width)', queue: 'events (direction)', line: 'line through P', pivot: 'pivot P and its deposit', cur: 'current event', on: 'hit by the line', fold: 'folded copy (dashed)', best: 'best line', aria: 'Plane, pivot on' },
	vi: { hit: 'mỏ bị cắt (độ rộng)', queue: 'sự kiện (hướng)', line: 'đường thẳng qua P', pivot: 'điểm chốt P và mỏ của nó', cur: 'sự kiện đang xét', on: 'bị đường thẳng cắt', fold: 'bản phản chiếu (nét đứt)', best: 'đường tốt nhất', aria: 'Mặt phẳng, điểm chốt trên' },
} satisfies Record<Lang, Record<string, string>>;

export const oilMessages: Messages = {
	en: {
		input: '{n} deposits. Pivot P = {P}, the left end of {s} (width {w}). Every line through P hits {s}; which other deposits can it hit at the same time?',
		fold: 'Deposits below P: {k}. A line through P has two opposite directions, so reflect them through P (dashed copies): now every direction points up, into one half-plane. Deposits at the height of P, skipped: {z}.',
		'fold.none': 'No deposit lies below P, so nothing is folded: every direction already points up. Deposits at the height of P, skipped: {z}.',
		sorted: '{e} events: each other deposit is hit for one closed interval of directions. Sorted by cross product (no atan2); at equal directions additions come first.',
		add: 'Direction {d}: the line starts hitting {s}. sum = {sum} (best so far {best}).',
		remove: 'Direction {d}: the line stops hitting {s}. sum = {sum} (best so far {best}).',
		done: 'Swept every direction around P: the best line through P collects {best}, along {d}. The answer is the best over all pivots: {answer}.',
		'done.alone': 'Swept every direction around P: no line through P hits more than {s} alone ({best}); a vertical line will do. The answer is the best over all pivots: {answer}.',
	},
	vi: {
		input: '{n} mỏ dầu. Điểm chốt P = {P}, đầu trái của {s} (độ rộng {w}). Mọi đường thẳng qua P đều cắt {s}; nó có thể cắt thêm những mỏ nào cùng lúc?',
		fold: 'Có {k} mỏ nằm dưới P. Một đường thẳng qua P có hai hướng ngược nhau, nên bạn phản chiếu các mỏ đó qua P (bản sao nét đứt): giờ mọi hướng đều chỉ lên, vào một nửa mặt phẳng. Bỏ qua {z} mỏ cùng độ cao với P.',
		'fold.none': 'Không có mỏ nào dưới P nên không cần phản chiếu: mọi hướng đã chỉ lên. Bỏ qua {z} mỏ cùng độ cao với P.',
		sorted: '{e} sự kiện: mỗi mỏ khác bị cắt trong một khoảng hướng đóng. Sắp theo tích có hướng (không dùng atan2); cùng hướng thì sự kiện thêm đứng trước.',
		add: 'Hướng {d}: đường thẳng bắt đầu cắt {s}. sum = {sum} (tốt nhất đến giờ {best}).',
		remove: 'Hướng {d}: đường thẳng thôi cắt {s}. sum = {sum} (tốt nhất đến giờ {best}).',
		done: 'Đã quét mọi hướng quanh P: đường tốt nhất qua P thu được {best}, theo hướng {d}. Đáp án là giá trị tốt nhất trên mọi điểm chốt: {answer}.',
		'done.alone': 'Đã quét mọi hướng quanh P: không đường nào qua P cắt được nhiều hơn riêng {s} ({best}); một đường thẳng đứng là đủ. Đáp án là giá trị tốt nhất trên mọi điểm chốt: {answer}.',
	},
};

export function* oilSweep(input: OilInput, lang: Lang): Generator<Step<GeoFrame>> {
	const { deps, pivot } = input;
	const t = text[lang];
	const L = lineFinder(OIL_CODE);
	const line = { start: L('const long long px'), fold: L('if (a.y < 0)'), sort: L('sort(ev.begin()'), step: L('cur += e.w;'), best: L('best = max(best, here);') };
	const P: Pt = [lo(deps[pivot]), deps[pivot][2]];
	const below = deps.map((d, j) => (d[2] < P[1] ? j : -1)).filter((j) => j >= 0);
	const same = deps.filter((d, j) => j !== pivot && d[2] === P[1]).length;
	const ev = oilEvents(deps, pivot);
	const xs = deps.flatMap((d) => [d[0], d[1]]).concat(below.flatMap((j) => [2 * P[0] - deps[j][0], 2 * P[0] - deps[j][1]]));
	const ys = deps.map((d) => d[2]).concat(below.map((j) => 2 * P[1] - deps[j][2]), [0]);
	const view = { x: [Math.min(...xs) - 1, Math.max(...xs) + 1] as [number, number], y: [Math.min(...ys), Math.max(...ys) + 1] as [number, number] };
	const hit = new Set<number>();
	let sum = width(deps[pivot]);
	let best = sum;
	let bestDir: V | null = null;

	const frame = (o: { k?: number; dir?: V; folded?: boolean; input?: boolean; final?: boolean }): GeoFrame => {
		const segments: GSegment[] = deps.map((d, j) => {
			let mark: Mark | undefined;
			if (j === pivot) mark = 'done';
			else if (o.k !== undefined && ev[o.k].dep === j) mark = 'active';
			else if (hit.has(j)) mark = 'visited';
			else if (!o.input && d[2] === P[1]) mark = 'muted';
			return { a: [d[0], d[2]] as Pt, b: [d[1], d[2]] as Pt, mark, label: depName(j) };
		});
		if (o.folded)
			for (const j of below) {
				const d = deps[j];
				segments.push({ a: [2 * P[0] - d[0], 2 * P[1] - d[2]], b: [2 * P[0] - d[1], 2 * P[1] - d[2]], mark: 'candidate', dashed: true, label: `${depName(j)}′` });
			}
		const rays: GRay[] = [];
		if (o.dir) {
			const m: Mark = o.final ? 'done' : 'range';
			rays.push({ from: P, through: [P[0] + o.dir[0], P[1] + o.dir[1]], mark: m, dashed: !o.final }, { from: P, through: [P[0] - o.dir[0], P[1] - o.dir[1]], mark: m, dashed: !o.final });
		}
		const points: GPoint[] = [{ at: P, label: 'P', mark: 'active', dir: 'nw' }];
		const chips = [pivot, ...[...hit].sort((a, b) => a - b)].map((j) => ({ text: depName(j), sub: `${width(deps[j])}`, mark: (j === pivot ? 'done' : 'visited') as Mark }));
		const queue = ev.map((e, j) => ({ text: fmtV(e.d), sub: `${e.w >= 0 ? '+' : '−'}${Math.abs(e.w)} ${depName(e.dep)}`, mark: (j === o.k ? 'active' : (o.k !== undefined && j < o.k) || o.final ? 'muted' : 'candidate') as Mark }));
		return {
			scene: { title: `${t.aria} ${depName(pivot)}`, segments, rays, points, view }, // aria-label: names the pivot deposit
			panels: o.input ? [] : [{ title: t.hit, items: chips }, { title: t.queue, items: queue }],
			stats: [
				{ label: 'sum', value: sum },
				{ label: 'best', value: best, mark: 'done' },
			],
			legend: o.input
				? [{ mark: 'done', label: t.pivot }]
				: [
						{ mark: o.final ? 'done' : 'range', label: o.final ? t.best : t.line },
						{ mark: 'done', label: t.pivot },
						{ mark: 'active', label: t.cur },
						{ mark: 'visited', label: t.on },
						...(below.length ? [{ mark: 'candidate' as Mark, label: t.fold }] : []),
					],
		};
	};

	yield { state: frame({ input: true }), line: line.start, msg: 'input', vars: { px: P[0], py: P[1] }, args: { n: deps.length, P: fmtV(P), s: depName(pivot), w: width(deps[pivot]) } };
	yield { state: frame({ folded: true }), line: line.fold, msg: below.length ? 'fold' : 'fold.none', vars: { cur: sum }, args: { k: below.length, z: same } };
	yield { state: frame({ folded: true }), line: line.sort, msg: 'sorted', vars: { 'ev.size()': ev.length }, args: { e: ev.length } };
	for (let k = 0; k < ev.length; k++) {
		const e = ev[k];
		sum += e.w;
		if (e.w >= 0) hit.add(e.dep);
		if (sum > best) (best = sum), (bestDir = e.d);
		yield { state: frame({ k, dir: e.d, folded: true }), line: line.step, msg: e.w >= 0 ? 'add' : 'remove', vars: { cur: sum, here: best }, args: { d: fmtV(e.d), s: depName(e.dep), sum, best } };
		if (e.w < 0) hit.delete(e.dep);
	}
	const answer = oilAnswer(deps);
	yield {
		state: frame({ dir: bestDir ?? [0, 1], folded: true, final: true }),
		line: line.best,
		msg: bestDir ? 'done' : 'done.alone',
		vars: { here: best, best: answer },
		args: { best, d: fmtV(bestDir ?? [0, 1]), s: depName(pivot), answer },
	};
}

export const oilErrors: Messages = {
	en: {
		integer: 'Use whole numbers only: three per deposit, "x0 x1 y", deposits separated by commas.',
		empty: 'Enter at least one deposit.',
		three: 'Each deposit needs exactly three numbers: x0 x1 y.',
		count: 'Use 1 to 8 deposits.',
		range: 'x0 and x1 must be integers from -20 to 20, and y from 1 to 9.',
		overlap: 'Two deposits at the same height share a point; the problem forbids it.',
		pivot: 'The pivot must be the number of a deposit (1 to n).',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên: ba số cho mỗi mỏ, "x0 x1 y", các mỏ cách nhau bởi dấu phẩy.',
		empty: 'Bạn cần nhập ít nhất một mỏ.',
		three: 'Mỗi mỏ cần đúng ba số: x0 x1 y.',
		count: 'Bạn dùng từ 1 đến 8 mỏ.',
		range: 'x0 và x1 phải là số nguyên từ -20 đến 20, còn y từ 1 đến 9.',
		overlap: 'Hai mỏ cùng độ cao có điểm chung; đề bài không cho phép.',
		pivot: 'Điểm chốt phải là số thứ tự của một mỏ (1 đến n).',
	},
};

const clash = (a: Dep, b: Dep) => a[2] === b[2] && Math.max(lo(a), lo(b)) <= Math.min(hi(a), hi(b));

export function parseOil(raw: Record<string, string>): ParseResult<OilInput> {
	const groups = (raw.d ?? '').split(/[,;]/).map((g) => g.trim()).filter(Boolean);
	if (!groups.length) return { ok: false, error: 'empty' };
	if (groups.length > 8) return { ok: false, error: 'count' };
	const deps: Dep[] = [];
	for (const g of groups) {
		const nums = parseNumbers(g);
		if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
		if (nums.length !== 3) return { ok: false, error: 'three' };
		const [a, b, y] = nums;
		if (Math.abs(a) > 20 || Math.abs(b) > 20 || y < 1 || y > 9) return { ok: false, error: 'range' };
		deps.push([a, b, y]);
	}
	for (let i = 0; i < deps.length; i++) for (let j = i + 1; j < deps.length; j++) if (clash(deps[i], deps[j])) return { ok: false, error: 'overlap' };
	const pv = parseNumbers(raw.p ?? '');
	if (pv === null || pv.length !== 1 || !Number.isInteger(pv[0]) || pv[0] < 1 || pv[0] > deps.length) return { ok: false, error: 'pivot' };
	return { ok: true, value: { deps, pivot: pv[0] - 1 } };
}

export const fmtOil = (i: OilInput) => ({ d: i.deps.map((q) => q.join(' ')).join(', '), p: String(i.pivot + 1) });

function randomOil(rnd: () => number): OilInput {
	const n = randInt(rnd, 3, 6);
	const deps: Dep[] = [];
	for (let t = 0; deps.length < n && t < 200; t++) {
		const a = randInt(rnd, -9, 9);
		const q: Dep = [a, Math.min(20, a + randInt(rnd, 0, 7)), randInt(rnd, 1, 8)];
		if (!deps.some((d) => clash(d, q))) deps.push(q);
	}
	return { deps, pivot: randInt(rnd, 0, deps.length - 1) };
}

export const oilDemo: EngineDemo<OilInput, GeoFrame> = {
	id: 'oilsweep',
	code: OIL_CODE,
	messages: oilMessages,
	errors: oilErrors,
	fields: [
		{ key: 'd', label: { en: 'Deposits', vi: 'Các mỏ' }, hint: { en: '"x0 x1 y", 1–8 deposits, x in -20..20, y in 1..9', vi: '"x0 x1 y", 1–8 mỏ, x trong -20..20, y trong 1..9' } },
		{ key: 'p', label: { en: 'Pivot deposit', vi: 'Mỏ làm điểm chốt' }, hint: { en: 'its number, 1..n', vi: 'số thứ tự, 1..n' } },
	],
	example: OIL_EXAMPLE,
	random: randomOil,
	format: fmtOil,
	parse: parseOil,
	run: (i, lang) => oilSweep(i, lang),
};
