/**
 * Demo: the monotone convex hull trick (MonotoneCht of templates/dp/cht-monotone.cpp) on the geometry engine.
 * Lines y = m x + b arrive with non-increasing slopes; after each add_line comes one query at a non-decreasing x.
 * Every line is drawn on a fixed small plane; the deque is the chip panel (front on the left).
 */
import template from '../../../../../templates/dp/cht-monotone.cpp?raw';
import type { Mark } from '../kit/marks';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages, Step } from '../kit/types';
import { clipLine, type GeoFrame, type GPoint, type GSegment, type Pt } from '../engines/geometry/types';

export interface DequeInput {
	/** Lines [m, b] in add order (slopes non-increasing). */
	lines: [number, number][];
	/** Query x after each add (non-decreasing), same count as lines. */
	xs: number[];
}

export const DEQUE_CODE = [
	extractBlock(template, 'static bool useless(const Line'),
	'',
	extractBlock(template, 'void add_line(long long m, long long b)'),
	'',
	extractBlock(template, 'long long query(long long x)'),
].join('\n');

const line = lineFinder(DEQUE_CODE);
export const DEQUE_LINES = {
	cross: line('return (__int128)(c.b - a.b)'),
	add: line('void add_line(long long m'),
	same: line('if (!hull.empty() && hull.back().m == m)'),
	sameKeep: line('if (hull.back().b <= b) return;'),
	sameDrop: line('hull.pop_back();'),
	back: line('while (hull.size() >= 2 && useless'),
	push: line('hull.push_back(l);'),
	front: line('while (hull.size() >= 2 && hull[1].eval(x)'),
	ret: line('return hull.front().eval(x);'),
};

export const EXAMPLE: DequeInput = {
	lines: [
		[3, -2],
		[2, 1],
		[1, 0],
		[0, 7],
		[-1, 5],
	],
	xs: [1, 2, 3, 5, 6],
};

export const VIEW = { x: [-1, 8] as [number, number], y: [-3, 9] as [number, number] };

/** Plain O(n) answers: min over the lines added so far, for every query. */
export function bruteAnswers({ lines, xs }: DequeInput): number[] {
	return xs.map((x, i) => Math.min(...lines.slice(0, i + 1).map(([m, b]) => m * x + b)));
}

const fmt = (m: number, b: number) => {
	const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
	if (!mx) return `${b}`;
	return b === 0 ? mx : `${mx}${b > 0 ? '+' : '-'}${Math.abs(b)}`;
};
const r2 = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

const text = {
	en: { deque: 'deque (front → back)', front: 'front', back: 'back', cur: 'line being added / tested', hull: 'in the deque', popped: 'popped now', gone: 'removed earlier', q: 'query point', size: 'deque size', ans: 'answer' },
	vi: { deque: 'deque (đầu → cuối)', front: 'đầu', back: 'cuối', cur: 'đường đang thêm / đang xét', hull: 'trong deque', popped: 'vừa bị loại', gone: 'đã bị loại trước đó', q: 'điểm truy vấn', size: 'kích thước deque', ans: 'kết quả' },
} satisfies Record<Lang, Record<string, string>>;

export function* dequeRun({ lines, xs }: DequeInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = text[lang];
	const hull: number[] = [];
	const gone = new Set<number>();
	const added = new Set<number>();
	const name = (i: number) => `L${i + 1}`;
	const seg = (i: number, mark?: Mark, dashed = false): GSegment | null => {
		const [m, b] = lines[i];
		const c = clipLine([0, b], [1, m], VIEW);
		if (!c) return null;
		return { a: [c[0], b + m * c[0]], b: [c[1], b + m * c[1]], mark, dashed, label: name(i) };
	};
	const frame = (o: { cur?: number; popped?: number; q?: { x: number; y: number }; ans?: number } = {}): GeoFrame => {
		const segments: GSegment[] = [];
		for (const i of added) {
			let mark: Mark | undefined = hull.includes(i) ? 'candidate' : 'muted';
			if (i === o.popped) mark = 'bad';
			if (i === o.cur) mark = 'active';
			const s = seg(i, mark, mark === 'muted');
			if (s) segments.push(s);
		}
		const points: GPoint[] = [];
		if (o.q) {
			segments.push({ a: [o.q.x, VIEW.y[0]], b: [o.q.x, VIEW.y[1]], mark: 'range', dashed: true });
			if (o.q.y >= VIEW.y[0] && o.q.y <= VIEW.y[1]) points.push({ at: [o.q.x, o.q.y], mark: 'done', label: `${o.q.y}`, dir: 'e' });
		}
		return {
			scene: { segments, points, view: VIEW },
			panels: [
				{
					title: t.deque,
					items: hull.map((i) => ({ text: name(i), sub: fmt(...lines[i]), mark: (i === o.popped ? 'bad' : i === o.cur ? 'active' : 'candidate') as Mark })),
					ends: [t.front, t.back],
				},
			],
			stats: [
				{ label: t.size, value: hull.length },
				{ label: t.ans, value: o.ans ?? '—', mark: o.ans !== undefined ? 'done' : undefined },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'candidate', label: t.hull },
				{ mark: 'bad', label: t.popped },
				{ mark: 'muted', label: t.gone },
				...(o.q ? [{ mark: 'done' as Mark, label: t.q }] : []),
			],
		};
	};
	const ev = (i: number, x: number) => lines[i][0] * x + lines[i][1];

	yield { state: frame(), line: DEQUE_LINES.add, msg: 'start', vars: { n: lines.length } };
	for (let i = 0; i < lines.length; i++) {
		const [m, b] = lines[i];
		added.add(i);
		let skip = false;
		if (hull.length) {
			const last = hull[hull.length - 1];
			if (lines[last][0] === m) {
				if (lines[last][1] <= b) {
					gone.add(i);
					skip = true;
					yield { state: frame({ cur: i }), line: DEQUE_LINES.sameKeep, msg: 'sameKeep', vars: { m, b }, args: { l: name(i), last: name(last), lb: lines[last][1] } };
				} else {
					hull.pop();
					gone.add(last);
					yield { state: frame({ cur: i, popped: last }), line: DEQUE_LINES.sameDrop, msg: 'sameDrop', vars: { m, b }, args: { l: name(i), last: name(last), lb: lines[last][1] } };
				}
			}
		}
		if (!skip) {
			while (hull.length >= 2) {
				const [a, bb, c] = [hull[hull.length - 2], hull[hull.length - 1], i];
				const [A, B, C] = [lines[a], lines[bb], lines[c]];
				const lhs = (C[1] - A[1]) * (A[0] - B[0]);
				const rhs = (B[1] - A[1]) * (A[0] - C[0]);
				const xac = (C[1] - A[1]) / (A[0] - C[0]);
				const xab = (B[1] - A[1]) / (A[0] - B[0]);
				if (lhs > rhs) {
					yield { state: frame({ cur: i }), line: DEQUE_LINES.back, msg: 'keep', vars: { m, b }, args: { a: name(a), b: name(bb), c: name(c), lhs, rhs, xac: r2(xac), xab: r2(xab) } };
					break;
				}
				hull.pop();
				gone.add(bb);
				yield { state: frame({ cur: i, popped: bb }), line: DEQUE_LINES.cross, msg: 'popBack', vars: { m, b }, args: { a: name(a), b: name(bb), c: name(c), lhs, rhs, xac: r2(xac), xab: r2(xab) } };
			}
			hull.push(i);
			yield { state: frame({ cur: i }), line: DEQUE_LINES.push, msg: hull.length === 1 ? 'pushFirst' : 'push', vars: { m, b, 'hull.size()': hull.length }, args: { l: name(i) } };
		}
		const x = xs[i];
		while (hull.length >= 2 && ev(hull[1], x) <= ev(hull[0], x)) {
			const f = hull.shift()!;
			gone.add(f);
			yield { state: frame({ popped: f, q: { x, y: ev(hull[0], x) } }), line: DEQUE_LINES.front, msg: 'popFront', vars: { x }, args: { f: name(f), g: name(hull[0]), vf: ev(f, x), vg: ev(hull[0], x) } };
		}
		const ans = ev(hull[0], x);
		yield { state: frame({ q: { x, y: ans }, ans }), line: DEQUE_LINES.ret, msg: hull.length >= 2 ? 'answer' : 'answerOne', vars: { x, ans }, args: { f: name(hull[0]), next: hull.length >= 2 ? name(hull[1]) : '', vn: hull.length >= 2 ? ev(hull[1], x) : 0 } };
	}
	yield { state: frame(), line: DEQUE_LINES.ret, msg: 'done', vars: { 'hull.size()': hull.length }, args: { n: lines.length, popped: gone.size } };
}

export const dequeMessages: Messages = {
	en: {
		start: '{n} lines arrive with non-increasing slopes; after each one, a query at a non-decreasing x asks for the smallest value. The deque keeps only the lines of the lower envelope.',
		sameKeep: '{l} has the same slope as {last} at the back and b = {b} ≥ {lb}: it is never lower, so it is not added.',
		sameDrop: '{l} has the same slope as {last} at the back and a smaller b: {last} is never lower again. Pop it.',
		keep: 'Test {b} between {a} and {c}: {c} overtakes {a} at x = {xac}, after {b} does at x = {xab} (cross products {lhs} > {rhs}). {b} still owns a piece of the envelope, so it stays.',
		popBack: '{b} is useless: {c} overtakes {a} at x = {xac}, no later than {b} does at x = {xab} (cross products {lhs} ≤ {rhs}). Pop {b} from the back.',
		pushFirst: 'Push {l} = {m}x + ({b}): the deque was empty.',
		push: 'Push {l} at the back. Its slope is the smallest, so it wins for the largest x.',
		popFront: 'Query x = {x}: {g} gives {vg} ≤ {vf} from {f}. Queries only move right and {g} has the smaller slope, so {f} never wins again. Pop it from the front.',
		answer: 'Query x = {x}: the front line {f} gives {ans}; the next one {next} gives {vn}, not better. Answer {ans}.',
		answerOne: 'Query x = {x}: {f} is the only line in the deque. Answer {ans}.',
		done: 'All {n} lines added and queried; {popped} line(s) were popped or skipped. Every line enters and leaves the deque at most once: O(n) in total.',
	},
	vi: {
		start: '{n} đường thẳng đến theo hệ số góc không tăng; sau mỗi đường có một truy vấn tại x không giảm, hỏi giá trị nhỏ nhất. Deque chỉ giữ các đường nằm trên bao dưới.',
		sameKeep: '{l} có cùng hệ số góc với {last} ở cuối và b = {b} ≥ {lb}: nó không bao giờ thấp hơn, nên không thêm vào.',
		sameDrop: '{l} có cùng hệ số góc với {last} ở cuối và b nhỏ hơn: {last} không bao giờ thấp hơn nữa. Lấy nó ra.',
		keep: 'Xét {b} nằm giữa {a} và {c}: {c} vượt {a} tại x = {xac}, sau khi {b} vượt tại x = {xab} (tích có hướng {lhs} > {rhs}). {b} vẫn giữ một đoạn của bao, nên ở lại.',
		popBack: '{b} vô dụng: {c} vượt {a} tại x = {xac}, không muộn hơn lúc {b} vượt tại x = {xab} (tích có hướng {lhs} ≤ {rhs}). Lấy {b} ra khỏi cuối.',
		pushFirst: 'Đẩy {l} = {m}x + ({b}) vào: deque đang rỗng.',
		push: 'Đẩy {l} vào cuối. Hệ số góc của nó nhỏ nhất, nên nó thắng ở các x lớn nhất.',
		popFront: 'Truy vấn x = {x}: {g} cho {vg} ≤ {vf} của {f}. Truy vấn chỉ đi sang phải và {g} có hệ số góc nhỏ hơn, nên {f} không bao giờ thắng lại. Lấy nó ra khỏi đầu.',
		answer: 'Truy vấn x = {x}: đường đầu {f} cho {ans}; đường kế tiếp {next} cho {vn}, không tốt hơn. Kết quả {ans}.',
		answerOne: 'Truy vấn x = {x}: trong deque chỉ có {f}. Kết quả {ans}.',
		done: 'Đã thêm và truy vấn đủ {n} đường; {popped} đường bị loại hoặc bỏ qua. Mỗi đường vào và ra khỏi deque nhiều nhất một lần: tổng O(n).',
	},
};

export const dequeErrors: Messages = {
	en: {
		integer: 'Use whole numbers only.',
		odd: 'Lines are pairs "m b" separated by commas.',
		count: 'Use 1 to 6 lines and exactly one query x per line.',
		range: 'Slopes m in -5..5, intercepts b in -9..9, queries x in 0..7.',
		slopes: 'The monotone deque needs slopes in non-increasing order.',
		xs: 'The monotone deque needs the query points in non-decreasing order.',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên.',
		odd: 'Mỗi đường thẳng là một cặp "m b", cách nhau bởi dấu phẩy.',
		count: 'Bạn dùng từ 1 đến 6 đường thẳng và đúng một truy vấn x cho mỗi đường.',
		range: 'Hệ số góc m trong -5..5, hệ số tự do b trong -9..9, truy vấn x trong 0..7.',
		slopes: 'Deque đơn điệu cần hệ số góc theo thứ tự không tăng.',
		xs: 'Deque đơn điệu cần điểm truy vấn theo thứ tự không giảm.',
	},
};

export function parseDeque(raw: Record<string, string>): ParseResult<DequeInput> {
	const nums = parseNumbers(raw.lines ?? '');
	const xs = parseNumbers(raw.xs ?? '');
	if (nums === null || xs === null || [...nums, ...xs].some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length % 2) return { ok: false, error: 'odd' };
	const k = nums.length / 2;
	if (k < 1 || k > 6 || xs.length !== k) return { ok: false, error: 'count' };
	const lines: [number, number][] = [];
	for (let i = 0; i < nums.length; i += 2) lines.push([nums[i], nums[i + 1]]);
	if (lines.some(([m, b]) => Math.abs(m) > 5 || Math.abs(b) > 9) || xs.some((x) => x < 0 || x > 7)) return { ok: false, error: 'range' };
	if (lines.some((l, i) => i > 0 && l[0] > lines[i - 1][0])) return { ok: false, error: 'slopes' };
	if (xs.some((x, i) => i > 0 && x < xs[i - 1])) return { ok: false, error: 'xs' };
	return { ok: true, value: { lines, xs } };
}

export function randomDeque(rnd: () => number): DequeInput {
	const n = randInt(rnd, 4, 6);
	const ms = Array.from({ length: n }, () => randInt(rnd, -3, 3)).sort((a, b) => b - a);
	const xs = Array.from({ length: n }, () => randInt(rnd, 0, 7)).sort((a, b) => a - b);
	return { lines: ms.map((m) => [m, randInt(rnd, -2, 8)] as [number, number]), xs };
}

export const dequeDemo: EngineDemo<DequeInput, GeoFrame> = {
	id: 'cht-deque',
	code: DEQUE_CODE,
	messages: dequeMessages,
	errors: dequeErrors,
	fields: [
		{ key: 'lines', label: { en: 'Lines m b', vi: 'Đường thẳng m b' }, hint: { en: '1–6 pairs, slopes non-increasing', vi: '1–6 cặp, hệ số góc không tăng' } },
		{ key: 'xs', label: { en: 'Query x after each line', vi: 'Truy vấn x sau mỗi đường' }, hint: { en: 'non-decreasing, 0..7', vi: 'không giảm, 0..7' } },
	],
	example: EXAMPLE,
	random: randomDeque,
	format: ({ lines, xs }) => ({ lines: lines.map(([m, b]) => `${m} ${b}`).join(', '), xs: xs.join(' ') }),
	parse: parseDeque,
	run: dequeRun,
};

export type { Pt };
