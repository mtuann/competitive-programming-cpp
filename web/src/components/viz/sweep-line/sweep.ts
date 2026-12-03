/**
 * Sweep Line page: `count_hv_intersections` of templates/geometry/sweep-line-events.cpp, one event per step, on the
 * geometry engine. Events at equal x run in the template's order: insert, then query, then remove (closed segments).
 */
import template from '../../../../../templates/geometry/sweep-line-events.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';

export const HV_CODE = extractBlock(template, 'long long count_hv_intersections(');

/** A segment x1 y1 x2 y2 with x1 <= x2, y1 <= y2; horizontal when y1 == y2. */
export type Seg = [number, number, number, number];
export const isH = (s: Seg) => s[1] === s[3];

/** The worked example: 4 horizontals (H1..H4) and 4 verticals (V1..V4), 8 crossings, 3 of them at an endpoint. */
export const EXAMPLE: Seg[] = [
	[-8, 2, 4, 2],
	[-5, -3, 7, -3],
	[-2, 6, 2, 6],
	[1, -6, 8, -6],
	[-6, -4, -6, 3],
	[-2, -7, -2, 7],
	[4, -5, 4, 5],
	[7, -8, 7, -3],
];

export type Ev = { x: number; type: 0 | 1 | 2; seg: number };

/** Names H1.. and V1.. in input order of each kind. */
export function names(segs: Seg[]): string[] {
	let h = 0;
	let v = 0;
	return segs.map((s) => (isH(s) ? `H${++h}` : `V${++v}`));
}

/** The events in the template's order: by x, then insert (0) < query (1) < remove (2); stable otherwise. */
export function events(segs: Seg[]): Ev[] {
	const ev: Ev[] = [];
	segs.forEach((s, i) => {
		if (isH(s)) ev.push({ x: s[0], type: 0, seg: i }, { x: s[2], type: 2, seg: i });
		else ev.push({ x: s[0], type: 1, seg: i });
	});
	return ev.map((e, k) => [e, k] as const).sort(([p, a], [q, b]) => p.x - q.x || p.type - q.type || a - b).map(([e]) => e);
}

/** O(h * v) definition (closed segments). */
export function bruteCount(segs: Seg[]): number {
	let c = 0;
	for (const h of segs.filter(isH)) for (const v of segs.filter((s) => !isH(s))) if (h[0] <= v[0] && v[0] <= h[2] && v[1] <= h[1] && h[1] <= v[3]) c++;
	return c;
}

const VIEW_PAD = 1;

const text = {
	en: { active: 'active horizontals (by y)', queue: 'events (x)', line: 'sweep line', on: 'active horizontal', cur: 'current segment', hit: 'counted crossing', gone: 'removed', kinds: ['insert', 'query', 'remove'] },
	vi: { active: 'đoạn ngang đang hoạt động (theo y)', queue: 'sự kiện (x)', line: 'đường quét', on: 'đoạn ngang đang hoạt động', cur: 'đoạn đang xử lý', hit: 'giao điểm đã đếm', gone: 'đã xóa', kinds: ['thêm', 'hỏi', 'xóa'] },
} satisfies Record<Lang, Record<string, string | string[]>>;

export const sweepMessages: Messages = {
	en: {
		input: '{h} horizontal and {v} vertical segments. Brute force would test all {pairs} horizontal-vertical pairs.',
		sorted: '{e} events sorted by x; at equal x: insert, then query, then remove. That order makes segments closed: touching counts.',
		insert: 'x = {x}: {s} starts. Insert its y = {y} into the active set (Fenwick +1).',
		remove: 'x = {x}: {s} ends. Remove y = {y} from the active set (Fenwick −1).',
		query: 'x = {x}: {s} spans y in [{lo}, {hi}]. Active horizontals with y in that range: {k}. count = {count}.',
		'query.none': 'x = {x}: {s} spans y in [{lo}, {hi}]. No active horizontal has y in that range. count = {count}.',
		done: 'All events processed: {count} crossing(s), with {ops} Fenwick operations instead of {pairs} pair tests.',
	},
	vi: {
		input: '{h} đoạn ngang và {v} đoạn dọc. Vét cạn sẽ thử cả {pairs} cặp ngang–dọc.',
		sorted: '{e} sự kiện sắp theo x; cùng x thì: thêm, rồi hỏi, rồi xóa. Thứ tự đó làm các đoạn là đoạn đóng: chạm nhau cũng tính.',
		insert: 'x = {x}: {s} bắt đầu. Thêm y = {y} của nó vào tập đang hoạt động (Fenwick +1).',
		remove: 'x = {x}: {s} kết thúc. Xóa y = {y} khỏi tập đang hoạt động (Fenwick −1).',
		query: 'x = {x}: {s} phủ y trong [{lo}, {hi}]. Số đoạn ngang đang hoạt động có y trong khoảng đó: {k}. count = {count}.',
		'query.none': 'x = {x}: {s} phủ y trong [{lo}, {hi}]. Không đoạn ngang nào đang hoạt động có y trong khoảng đó. count = {count}.',
		done: 'Đã xử lý mọi sự kiện: {count} giao điểm, với {ops} thao tác Fenwick thay vì {pairs} phép thử cặp.',
	},
};

function viewOf(segs: Seg[]) {
	const xs = segs.flatMap((s) => [s[0], s[2]]);
	const ys = segs.flatMap((s) => [s[1], s[3]]);
	return { x: [Math.min(...xs) - VIEW_PAD, Math.max(...xs) + VIEW_PAD] as [number, number], y: [Math.min(...ys) - VIEW_PAD, Math.max(...ys) + VIEW_PAD] as [number, number] };
}

export function* hvSweep(segs: Seg[], lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const L = lineFinder(HV_CODE);
	const line = { sort: L('sort(ev.begin()'), ins: L('if (e.type == 0) add('), rem: L('else if (e.type == 2) add('), query: L('else count += pre('), ret: L('return count;') };
	const nm = names(segs);
	const ev = events(segs);
	const view = viewOf(segs);
	const active = new Set<number>();
	const removed = new Set<number>();
	const hits: Pt[] = [];
	let count = 0;
	let ops = 0;
	const nh = segs.filter(isH).length;
	const nv = segs.length - nh;

	const frame = (o: { k?: number; cur?: number; x?: number; newHits?: Pt[]; input?: boolean; final?: boolean }): GeoFrame => {
		const segments: GSegment[] = segs.map((s, i) => {
			let mark: Mark | undefined;
			if (!o.input) {
				if (isH(s) && active.has(i)) mark = 'visited';
				if (removed.has(i)) mark = 'muted';
				if (i === o.cur) mark = 'active';
			}
			return { a: [s[0], s[1]] as Pt, b: [s[2], s[3]] as Pt, mark, label: nm[i] };
		});
		if (o.x !== undefined) segments.push({ a: [o.x, view.y[0]], b: [o.x, view.y[1]], mark: 'range', dashed: true });
		const points: GPoint[] = hits.map((at) => ({ at, mark: 'done' as Mark }));
		for (const at of o.newHits ?? []) points.push({ at, mark: 'active' });
		const chips = [...active].sort((a, b) => segs[a][1] - segs[b][1] || a - b).map((i) => ({ text: nm[i], sub: `y=${segs[i][1]}`, mark: (o.newHits?.some((p) => p[1] === segs[i][1]) ? 'done' : 'visited') as Mark }));
		const queue = ev.map((e, j) => ({ text: `${e.x}`, sub: `${t.kinds[e.type]} ${nm[e.seg]}`, mark: (j === o.k ? 'active' : o.k !== undefined && j < o.k ? 'muted' : o.final ? 'muted' : 'candidate') as Mark }));
		return {
			scene: { segments, points, view },
			panels: o.input ? [] : [{ title: t.active, items: chips, ends: ['y ↓', 'y ↑'] }, { title: t.queue, items: queue }],
			stats: [
				{ label: 'count', value: count, mark: 'done' },
				{ label: 'active', value: active.size },
			],
			legend: o.input
				? []
				: [
						{ mark: 'range', label: t.line },
						{ mark: 'visited', label: t.on },
						{ mark: 'active', label: t.cur },
						{ mark: 'done', label: t.hit },
						{ mark: 'muted', label: t.gone },
					],
		};
	};

	yield { state: frame({ input: true }), line: 1, msg: 'input', vars: { n: segs.length }, args: { h: nh, v: nv, pairs: nh * nv } };
	yield { state: frame({}), line: line.sort, msg: 'sorted', vars: { 'ev.size()': ev.length }, args: { e: ev.length } };
	for (let k = 0; k < ev.length; k++) {
		const e = ev[k];
		const s = segs[e.seg];
		if (e.type === 0) {
			active.add(e.seg);
			ops++;
			yield { state: frame({ k, cur: e.seg, x: e.x }), line: line.ins, msg: 'insert', vars: { x: e.x, count }, args: { s: nm[e.seg], y: s[1] } };
		} else if (e.type === 2) {
			active.delete(e.seg);
			removed.add(e.seg);
			ops++;
			yield { state: frame({ k, cur: e.seg, x: e.x }), line: line.rem, msg: 'remove', vars: { x: e.x, count }, args: { s: nm[e.seg], y: s[1] } };
		} else {
			const got = [...active].filter((i) => segs[i][1] >= s[1] && segs[i][1] <= s[3]);
			const newHits = got.map((i) => [s[0], segs[i][1]] as Pt);
			count += got.length;
			ops += 2;
			yield { state: frame({ k, cur: e.seg, x: e.x, newHits }), line: line.query, msg: got.length ? 'query' : 'query.none', vars: { x: e.x, count }, args: { s: nm[e.seg], lo: s[1], hi: s[3], k: got.length } };
			hits.push(...newHits);
		}
	}
	yield { state: frame({ final: true }), line: line.ret, msg: 'done', vars: { count }, args: { ops, pairs: nh * nv } };
}

export const sweepErrors: Messages = {
	en: {
		integer: 'Use whole numbers only: four per segment, "x1 y1 x2 y2", segments separated by commas.',
		empty: 'Enter at least one segment.',
		four: 'Each segment needs exactly four numbers: x1 y1 x2 y2.',
		count: 'Use 1 to 10 segments.',
		range: 'Every coordinate must be an integer from -9 to 9.',
		axis: 'Each segment must be horizontal (y1 = y2) or vertical (x1 = x2), with two different endpoints.',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên: bốn số cho mỗi đoạn, "x1 y1 x2 y2", các đoạn cách nhau bởi dấu phẩy.',
		empty: 'Bạn cần nhập ít nhất một đoạn.',
		four: 'Mỗi đoạn cần đúng bốn số: x1 y1 x2 y2.',
		count: 'Bạn dùng từ 1 đến 10 đoạn.',
		range: 'Mọi tọa độ phải là số nguyên từ -9 đến 9.',
		axis: 'Mỗi đoạn phải nằm ngang (y1 = y2) hoặc thẳng đứng (x1 = x2), với hai đầu mút khác nhau.',
	},
};

export function parseSegs(raw: string): ParseResult<Seg[]> {
	const groups = raw.split(/[,;]/).map((g) => g.trim()).filter(Boolean);
	if (!groups.length) return { ok: false, error: 'empty' };
	if (groups.length > 10) return { ok: false, error: 'count' };
	const out: Seg[] = [];
	for (const g of groups) {
		const nums = parseNumbers(g);
		if (nums === null || nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
		if (nums.length !== 4) return { ok: false, error: 'four' };
		if (nums.some((v) => Math.abs(v) > 9)) return { ok: false, error: 'range' };
		let [x1, y1, x2, y2] = nums;
		if ((x1 !== x2 && y1 !== y2) || (x1 === x2 && y1 === y2)) return { ok: false, error: 'axis' };
		if (x1 > x2) [x1, x2] = [x2, x1];
		if (y1 > y2) [y1, y2] = [y2, y1];
		out.push([x1, y1, x2, y2]);
	}
	return { ok: true, value: out };
}

export const fmtSegs = (s: Seg[]) => s.map((q) => q.join(' ')).join(', ');

function randomSegs(rnd: () => number): Seg[] {
	const n = randInt(rnd, 4, 8);
	const out: Seg[] = [];
	for (let i = 0; i < n; i++) {
		const a = randInt(rnd, -8, 8);
		let b = randInt(rnd, -8, 8);
		let c = randInt(rnd, -8, 8);
		if (b === c) c = b + 1;
		if (b > c) [b, c] = [c, b];
		out.push(i % 2 === 0 ? [b, a, c, a] : [a, b, a, c]);
	}
	return out;
}

export const hvDemo: EngineDemo<Seg[], GeoFrame> = {
	id: 'hvsweep',
	code: HV_CODE,
	messages: sweepMessages,
	errors: sweepErrors,
	fields: [{ key: 's', label: { en: 'Segments', vi: 'Các đoạn' }, hint: { en: '"x1 y1 x2 y2", 1–10 segments, -9..9', vi: '"x1 y1 x2 y2", 1–10 đoạn, -9..9' } }],
	example: EXAMPLE,
	random: randomSegs,
	format: (s) => ({ s: fmtSegs(s) }),
	parse: (raw) => parseSegs(raw.s ?? ''),
	run: (s, lang) => hvSweep(s, lang),
};
