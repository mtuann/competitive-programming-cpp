/**
 * Slope Trick page: the SlopeTrick struct of templates/dp/slope-trick-basic.cpp on the geometry engine.
 *
 * `Slope` copies the template exactly (two heaps stored without their lazy offsets, `min_f`, the offsets);
 * the demo runs a list of operations typed by the reader and draws f(x) = min_f + Σ_L max(0, l − x) +
 * Σ_R max(0, x − r) on the plane, the heaps as chips, and one step per heap comparison and per move.
 * `start a` seeds (hinge operations after it + 1) copies of a, the template's encoding of "f = 0 at a,
 * +inf elsewhere" (the walls are slopes of that size; they leave the view).
 */
import template from '../../../../../templates/dp/slope-trick-basic.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type EngineDemo, type Chip } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt, LegendItem } from '../engines/geometry/types';

export const SLOPE_CODE = extractBlock(template, '// f(x) += max(0, x - a)', 'long long min_value()');

/* ------------------------------------------------------------------ the template, in TypeScript */

export class Slope {
	minF = 0;
	addL = 0;
	addR = 0;
	L: number[] = []; // stored values (without addL)
	R: number[] = [];
	topL() {
		return Math.max(...this.L) + this.addL;
	}
	topR() {
		return Math.min(...this.R) + this.addR;
	}
	popL() {
		const t = Math.max(...this.L);
		this.L.splice(this.L.indexOf(t), 1);
		return t + this.addL;
	}
	popR() {
		const t = Math.min(...this.R);
		this.R.splice(this.R.indexOf(t), 1);
		return t + this.addR;
	}
	pushL(x: number) {
		this.L.push(x - this.addL);
	}
	pushR(x: number) {
		this.R.push(x - this.addR);
	}
	addXMinusA(a: number) {
		if (this.L.length) this.minF += Math.max(0, this.topL() - a);
		this.pushL(a);
		this.pushR(this.popL());
	}
	addAMinusX(a: number) {
		if (this.R.length) this.minF += Math.max(0, a - this.topR());
		this.pushR(a);
		this.pushL(this.popR());
	}
	prefixMin() {
		this.R = [];
	}
	suffixMin() {
		this.L = [];
	}
	shift(dl: number, dr: number) {
		this.addL += dl;
		this.addR += dr;
	}
	seed(a: number, copies: number) {
		for (let i = 0; i < copies; i++) this.pushL(a), this.pushR(a);
	}
	left() {
		return this.L.map((v) => v + this.addL).sort((x, y) => y - x);
	}
	right() {
		return this.R.map((v) => v + this.addR).sort((x, y) => x - y);
	}
	valueAt(x: number) {
		let v = this.minF;
		for (const l of this.L) v += Math.max(0, l + this.addL - x);
		for (const r of this.R) v += Math.max(0, x - (r + this.addR));
		return v;
	}
	argmin(): [number, number] {
		return [this.L.length ? this.topL() : -Infinity, this.R.length ? this.topR() : Infinity];
	}
	clone() {
		const s = new Slope();
		Object.assign(s, { minF: this.minF, addL: this.addL, addR: this.addR, L: [...this.L], R: [...this.R] });
		return s;
	}
}

/* ------------------------------------------------------------------ operations */

export type Op =
	| { k: 'start'; a: number }
	| { k: 'xa'; a: number }
	| { k: 'ax'; a: number }
	| { k: 'abs'; a: number }
	| { k: 'widen'; d: number }
	| { k: 'shift'; dl: number; dr: number }
	| { k: 'pmin' }
	| { k: 'smin' };

/** Snuketoon sample 1: start at 0; t = 1: shot D = 0, X = 3; t = 3: D = 1, X = 0; t = 4: D = 0, X = 6. */
export const EXAMPLE: Op[] = [
	{ k: 'start', a: 0 },
	{ k: 'widen', d: 1 },
	{ k: 'ax', a: 3 },
	{ k: 'widen', d: 2 },
	{ k: 'xa', a: 0 },
	{ k: 'widen', d: 1 },
	{ k: 'ax', a: 6 },
];

export const hinges = (ops: Op[]) => ops.reduce((s, o) => s + (o.k === 'abs' ? 2 : o.k === 'xa' || o.k === 'ax' ? 1 : 0), 0);

export function formatOps(ops: Op[]): string {
	return ops
		.map((o) => (o.k === 'widen' ? `widen ${o.d}` : o.k === 'shift' ? `shift ${o.dl} ${o.dr}` : o.k === 'pmin' || o.k === 'smin' ? o.k : `${o.k} ${o.a}`))
		.join('; ');
}

export function parseOps(raw: string): { ok: true; value: Op[] } | { ok: false; error: string } {
	const parts = raw.split(/[;\n]+/).map((p) => p.trim()).filter(Boolean);
	if (!parts.length) return { ok: false, error: 'empty' };
	if (parts.length > 10) return { ok: false, error: 'count' };
	const ops: Op[] = [];
	for (const p of parts) {
		const [name, ...rest] = p.split(/[\s,]+/);
		const nums = rest.map(Number);
		if (nums.some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
		const k = name.toLowerCase();
		if (k === 'pmin' || k === 'smin') {
			if (nums.length) return { ok: false, error: 'syntax' };
			ops.push({ k });
		} else if (k === 'start' || k === 'xa' || k === 'ax' || k === 'abs') {
			if (nums.length !== 1) return { ok: false, error: 'syntax' };
			if (Math.abs(nums[0]) > 9) return { ok: false, error: 'range' };
			ops.push({ k, a: nums[0] });
		} else if (k === 'widen') {
			if (nums.length !== 1) return { ok: false, error: 'syntax' };
			if (nums[0] < 0 || nums[0] > 6) return { ok: false, error: 'range' };
			ops.push({ k, d: nums[0] });
		} else if (k === 'shift') {
			if (nums.length !== 2) return { ok: false, error: 'syntax' };
			if (nums[0] > nums[1]) return { ok: false, error: 'order' };
			if (Math.abs(nums[0]) > 6 || Math.abs(nums[1]) > 6) return { ok: false, error: 'range' };
			ops.push({ k, dl: nums[0], dr: nums[1] });
		} else return { ok: false, error: 'syntax' };
	}
	if (ops.slice(1).some((o) => o.k === 'start')) return { ok: false, error: 'start' };
	return { ok: true, value: ops };
}

/** Runs the first `upto` operations (default all) on the model, with the seed count of the whole list. */
export function runOps(ops: Op[], upto = ops.length): Slope {
	const s = new Slope();
	ops.slice(0, upto).forEach((o, i) => apply(s, o, hinges(ops.slice(i + 1)) + 1));
	return s;
}

function apply(s: Slope, o: Op, copies: number) {
	if (o.k === 'start') s.seed(o.a, copies);
	else if (o.k === 'xa') s.addXMinusA(o.a);
	else if (o.k === 'ax') s.addAMinusX(o.a);
	else if (o.k === 'abs') s.addXMinusA(o.a), s.addAMinusX(o.a);
	else if (o.k === 'widen') s.shift(-o.d, o.d);
	else if (o.k === 'shift') s.shift(o.dl, o.dr);
	else if (o.k === 'pmin') s.prefixMin();
	else s.suffixMin();
}

/** f on integers by an explicit table (the brute force of the tests): +inf outside a start point's reach. */
export function bruteValues(ops: Op[], xs: number[]): number[] {
	const W = 60;
	const INF = Number.POSITIVE_INFINITY;
	let f = Array.from({ length: 2 * W + 1 }, () => 0);
	const at = (g: number[], x: number) => (x < -W || x > W ? INF : g[x + W]);
	for (const o of ops) {
		if (o.k === 'start') f = f.map((_, i) => (i - W === o.a ? 0 : INF));
		else if (o.k === 'xa' || o.k === 'ax' || o.k === 'abs')
			f = f.map((v, i) => {
				const x = i - W;
				const h = o.k === 'xa' ? Math.max(0, x - o.a) : o.k === 'ax' ? Math.max(0, o.a - x) : Math.abs(x - o.a);
				return v + h;
			});
		else if (o.k === 'widen' || o.k === 'shift') {
			const dl = o.k === 'widen' ? -o.d : o.dl;
			const dr = o.k === 'widen' ? o.d : o.dr;
			f = f.map((_, i) => {
				let best = INF;
				for (let y = i - W - dr; y <= i - W - dl; y++) best = Math.min(best, at(f, y));
				return best;
			});
		} else if (o.k === 'pmin') for (let i = 1; i < f.length; i++) f[i] = Math.min(f[i], f[i - 1]);
		else for (let i = f.length - 2; i >= 0; i--) f[i] = Math.min(f[i], f[i + 1]);
	}
	return xs.map((x) => at(f, x));
}

/* ------------------------------------------------------------------ demo */

export const messages: Messages = {
	en: {
		init: 'f(x) = 0 for every x: both heaps are empty, min_f = 0, every x is a minimizer.',
		seed: 'start {a}: push {copies} copies of {a} into L and into R. f = 0 at x = {a} and has slopes ±{copies} around it: a wall that no later hinge can tip over, so it acts as +∞.',
		widen: 'widen {d}: a minimizer may move by up to {d} in each direction. Only the lazy offsets change: add_left −= {d}, add_right += {d}. min_f stays {min}; the flat bottom is now [{l}, {r}].',
		shift: 'shift {dl} {dr}: add_left += {dl}, add_right += {dr}. Every breakpoint of L moves by {dl}, every breakpoint of R by {dr}; the flat bottom is now [{l}, {r}].',
		xaCut: 'add max(0, x − {a}): the hinge starts at {a}, left of the bottom\'s left end {top} (top of L). The minimum rises by {top} − {a} = {rise}: min_f = {min}.',
		xaFlat: 'add max(0, x − {a}): the hinge starts at {a}, not left of the bottom\'s left end {top} (top of L). It is 0 at x = {top}, so that point stays a minimizer: min_f stays {min}.',
		xaEmpty: 'add max(0, x − {a}): L is empty, so the bottom reaches −∞ and the hinge is 0 on part of it: min_f stays {min}.',
		xaMove: 'push {a} into L, then move the top of L ({moved}) to R. The bottom is now [{l}, {r}].',
		axCut: 'add max(0, {a} − x): the hinge ends at {a}, right of the bottom\'s right end {top} (top of R). The minimum rises by {a} − {top} = {rise}: min_f = {min}.',
		axFlat: 'add max(0, {a} − x): the hinge ends at {a}, not right of the bottom\'s right end {top} (top of R). It is 0 at x = {top}, so that point stays a minimizer: min_f stays {min}.',
		axEmpty: 'add max(0, {a} − x): R is empty, so the bottom reaches +∞ and the hinge is 0 on part of it: min_f stays {min}.',
		axMove: 'push {a} into R, then move the top of R ({moved}) to L. The bottom is now [{l}, {r}].',
		pmin: 'prefix min: f(x) ← min over y ≤ x of f(y). Everything right of the bottom becomes flat: clear R. min_f stays {min}.',
		smin: 'suffix min: f(x) ← min over y ≥ x of f(y). Everything left of the bottom becomes flat: clear L. min_f stays {min}.',
		done: 'Done: min_f = {min}, reached on [{l}, {r}]. {ops} operations, {moves} heap moves; the table of f was never built.',
	},
	vi: {
		init: 'f(x) = 0 với mọi x: hai heap đều rỗng, min_f = 0, mọi x đều là điểm cực tiểu.',
		seed: 'start {a}: đẩy {copies} bản sao của {a} vào L và vào R. f = 0 tại x = {a} và có hệ số góc ±{copies} quanh đó: một bức tường mà không phép cộng bản lề nào về sau làm nghiêng được, nên nó đóng vai +∞.',
		widen: 'widen {d}: điểm cực tiểu được dịch tối đa {d} về mỗi phía. Chỉ hai độ dời lười thay đổi: add_left −= {d}, add_right += {d}. min_f vẫn là {min}; đáy phẳng giờ là [{l}, {r}].',
		shift: 'shift {dl} {dr}: add_left += {dl}, add_right += {dr}. Mọi điểm gãy của L dời {dl}, mọi điểm gãy của R dời {dr}; đáy phẳng giờ là [{l}, {r}].',
		xaCut: 'cộng max(0, x − {a}): bản lề bắt đầu tại {a}, nằm bên trái đầu trái của đáy là {top} (đỉnh của L). Giá trị nhỏ nhất tăng {top} − {a} = {rise}: min_f = {min}.',
		xaFlat: 'cộng max(0, x − {a}): bản lề bắt đầu tại {a}, không nằm bên trái đầu trái của đáy là {top} (đỉnh của L). Nó bằng 0 tại x = {top}, nên điểm đó vẫn là điểm cực tiểu: min_f vẫn là {min}.',
		xaEmpty: 'cộng max(0, x − {a}): L rỗng nên đáy kéo tới −∞ và bản lề bằng 0 trên một phần đáy: min_f vẫn là {min}.',
		xaMove: 'đẩy {a} vào L, rồi chuyển đỉnh của L ({moved}) sang R. Đáy giờ là [{l}, {r}].',
		axCut: 'cộng max(0, {a} − x): bản lề kết thúc tại {a}, nằm bên phải đầu phải của đáy là {top} (đỉnh của R). Giá trị nhỏ nhất tăng {a} − {top} = {rise}: min_f = {min}.',
		axFlat: 'cộng max(0, {a} − x): bản lề kết thúc tại {a}, không nằm bên phải đầu phải của đáy là {top} (đỉnh của R). Nó bằng 0 tại x = {top}, nên điểm đó vẫn là điểm cực tiểu: min_f vẫn là {min}.',
		axEmpty: 'cộng max(0, {a} − x): R rỗng nên đáy kéo tới +∞ và bản lề bằng 0 trên một phần đáy: min_f vẫn là {min}.',
		axMove: 'đẩy {a} vào R, rồi chuyển đỉnh của R ({moved}) sang L. Đáy giờ là [{l}, {r}].',
		pmin: 'min tiền tố: f(x) ← min của f(y) với y ≤ x. Mọi thứ bên phải đáy trở thành phẳng: xóa R. min_f vẫn là {min}.',
		smin: 'min hậu tố: f(x) ← min của f(y) với y ≥ x. Mọi thứ bên trái đáy trở thành phẳng: xóa L. min_f vẫn là {min}.',
		done: 'Xong: min_f = {min}, đạt trên [{l}, {r}]. {ops} thao tác, {moves} lần chuyển giữa hai heap; bảng giá trị của f chưa bao giờ được dựng.',
	},
};

export const slopeErrors: Messages = {
	en: {
		empty: 'Enter at least one operation.',
		count: 'Use at most 10 operations.',
		integer: 'Numbers must be whole numbers.',
		syntax: 'Unknown operation. Use start a, xa a, ax a, abs a, widen d, shift dl dr, pmin, smin, separated by semicolons.',
		range: 'Keep |a| ≤ 9 and shifts between −6 and 6 (widen 0 to 6).',
		order: 'shift dl dr needs dl ≤ dr.',
		start: 'start may only be the first operation.',
	},
	vi: {
		empty: 'Bạn cần nhập ít nhất một thao tác.',
		count: 'Bạn dùng tối đa 10 thao tác.',
		integer: 'Các số phải là số nguyên.',
		syntax: 'Thao tác không hợp lệ. Bạn dùng start a, xa a, ax a, abs a, widen d, shift dl dr, pmin, smin, cách nhau bởi dấu chấm phẩy.',
		range: 'Bạn giữ |a| ≤ 9 và độ dời trong khoảng −6 đến 6 (widen từ 0 đến 6).',
		order: 'shift dl dr cần dl ≤ dr.',
		start: 'start chỉ được là thao tác đầu tiên.',
	},
};

const UI = {
	en: { L: 'L (max-heap, top first)', R: 'R (min-heap, top first)', f: 'f(x)', prev: 'f before this step', hinge: 'the hinge being added', bottom: 'minimizers [max L, min R]', top: 'heap top compared', ops: 'Operations' },
	vi: { L: 'L (max-heap, đỉnh trước)', R: 'R (min-heap, đỉnh trước)', f: 'f(x)', prev: 'f trước bước này', hinge: 'bản lề đang được cộng', bottom: 'các điểm cực tiểu [max L, min R]', top: 'đỉnh heap đang so sánh', ops: 'Thao tác' },
} satisfies Record<Lang, Record<string, string>>;

const line = lineFinder(SLOPE_CODE);
export const LN = {
	xaCmp: line('if (!left.empty()) min_f += max(0LL, top_left() - a);'),
	xaMove: line('push_right(pop_left());'),
	axCmp: line('if (!right.empty()) min_f += max(0LL, a - top_right());'),
	axMove: line('push_left(pop_right());'),
	pmin: line('while (!right.empty()) right.pop();'),
	smin: line('while (!left.empty()) left.pop();'),
	shift: line('add_left += dl;'),
	widen: line('void expand_argmin_by(long long d)'),
	seed: line('void seed_argmin_point'),
};

const fmt = (v: number) => (v === Infinity ? '+∞' : v === -Infinity ? '−∞' : String(v));

function chips(values: number[], hl: number | null): Chip[] {
	const out: Chip[] = [];
	for (const v of values) {
		const last = out[out.length - 1];
		if (last && last.text === String(v)) {
			const c = Number(last.sub?.slice(1) ?? 1) + 1;
			last.sub = `×${c}`;
		} else out.push({ text: String(v), sub: undefined, mark: hl === v && !out.length ? 'active' : undefined });
	}
	return out;
}

/** The view: all breakpoints that ever occur, with a margin; y from the smallest to the largest min_f. */
function viewFor(ops: Op[]) {
	const s = new Slope();
	const xs = [0];
	const ys = [0];
	ops.forEach((o, i) => {
		apply(s, o, hinges(ops.slice(i + 1)) + 1);
		xs.push(...s.left(), ...s.right());
		if (o.k === 'xa' || o.k === 'ax' || o.k === 'abs') xs.push(o.a);
		ys.push(s.minF);
	});
	const lo = Math.max(-14, Math.min(...xs) - 2);
	const hi = Math.min(14, Math.max(...xs) + 2);
	const y0 = Math.min(...ys) - 1;
	return { x: [lo, hi] as [number, number], y: [y0, Math.max(...ys) + 7] as [number, number] };
}

function curve(s: Slope, x: [number, number], yTop: number): Pt[] {
	const pts: Pt[] = [];
	for (let v = x[0]; v <= x[1]; v++) pts.push([v, Math.min(s.valueAt(v), yTop + 50)]);
	return pts;
}

export function frame(s: Slope, view: { x: [number, number]; y: [number, number] }, lang: Lang, extra: { prev?: Slope; hinge?: { a: number; dir: 'xa' | 'ax' }; top?: number | null; side?: 'L' | 'R' }): GeoFrame {
	const t = UI[lang];
	const segments: GSegment[] = [];
	if (extra.prev) {
		const p = curve(extra.prev, view.x, view.y[1]);
		for (let i = 0; i + 1 < p.length; i++) segments.push({ a: p[i], b: p[i + 1], mark: 'muted', dashed: true });
	}
	if (extra.hinge) {
		const { a, dir } = extra.hinge;
		const [x0, x1] = view.x;
		const y = view.y[0] + 0.5;
		if (dir === 'xa') segments.push({ a: [x0, y], b: [a, y], mark: 'candidate', dashed: true }, { a: [a, y], b: [x1, y + x1 - a], mark: 'candidate', dashed: true });
		else segments.push({ a: [x0, y + a - x0], b: [a, y], mark: 'candidate', dashed: true }, { a: [a, y], b: [x1, y], mark: 'candidate', dashed: true });
	}
	const [l, r] = s.argmin();
	const bl = Math.max(l, view.x[0] - 1);
	const br = Math.min(r, view.x[1] + 1);
	segments.push({ a: [bl, s.minF], b: [br, s.minF], mark: 'done' });
	const points: GPoint[] = [];
	if (extra.top !== undefined && extra.top !== null) points.push({ at: [extra.top, s.valueAt(extra.top)], mark: 'active', label: extra.side === 'L' ? 'top L' : 'top R', dir: 'n' });
	const legend: LegendItem[] = [{ mark: 'visited', label: t.f }, { mark: 'done', label: t.bottom }];
	if (extra.prev) legend.push({ mark: 'muted', label: t.prev });
	if (extra.hinge) legend.push({ mark: 'candidate', label: t.hinge });
	if (points.length) legend.push({ mark: 'active', label: t.top });
	return {
		scene: { polygons: [{ pts: curve(s, view.x, view.y[1]), open: true, mark: 'visited' }], segments, points, view },
		panels: [
			{ title: t.L, items: chips(s.left(), extra.side === 'L' ? (extra.top ?? null) : null), empty: '∅' },
			{ title: t.R, items: chips(s.right(), extra.side === 'R' ? (extra.top ?? null) : null), empty: '∅' },
		],
		stats: [
			{ label: 'min_f', value: s.minF, mark: 'done' },
			{ label: 'argmin', value: `[${fmt(l)}, ${fmt(r)}]` },
			{ label: 'add_left', value: s.addL },
			{ label: 'add_right', value: s.addR },
		],
		legend,
	};
}

export function* slopeSteps(ops: Op[], lang: Lang): Generator<Step<GeoFrame>> {
	const view = viewFor(ops);
	const s = new Slope();
	let moves = 0;
	const lr = () => {
		const [l, r] = s.argmin();
		return { l: fmt(l), r: fmt(r) };
	};
	yield { state: frame(s, view, lang, {}), msg: 'init', vars: { min_f: 0 } };
	for (let i = 0; i < ops.length; i++) {
		const o = ops[i];
		const prev = s.clone();
		if (o.k === 'start') {
			const copies = hinges(ops.slice(i + 1)) + 1;
			s.seed(o.a, copies);
			yield { state: frame(s, view, lang, { prev }), line: LN.seed, msg: 'seed', args: { a: o.a, copies } };
		} else if (o.k === 'widen' || o.k === 'shift') {
			const dl = o.k === 'widen' ? -o.d : o.dl;
			const dr = o.k === 'widen' ? o.d : o.dr;
			s.shift(dl, dr);
			if (o.k === 'widen') yield { state: frame(s, view, lang, { prev }), line: LN.widen, msg: 'widen', vars: { add_left: s.addL, add_right: s.addR }, args: { d: o.d, min: s.minF, ...lr() } };
			else yield { state: frame(s, view, lang, { prev }), line: LN.shift, msg: 'shift', vars: { add_left: s.addL, add_right: s.addR }, args: { dl, dr, min: s.minF, ...lr() } };
		} else if (o.k === 'pmin' || o.k === 'smin') {
			if (o.k === 'pmin') s.prefixMin();
			else s.suffixMin();
			yield { state: frame(s, view, lang, { prev }), line: o.k === 'pmin' ? LN.pmin : LN.smin, msg: o.k, args: { min: s.minF } };
		} else {
			const parts: ('xa' | 'ax')[] = o.k === 'abs' ? ['xa', 'ax'] : [o.k];
			for (const dir of parts) {
				const before = s.clone();
				const a = o.a;
				if (dir === 'xa') {
					const empty = !s.L.length;
					const top = empty ? null : s.topL();
					const rise = empty ? 0 : Math.max(0, (top as number) - a);
					s.minF += rise;
					const msg = empty ? 'xaEmpty' : rise > 0 ? 'xaCut' : 'xaFlat';
					// the comparison step draws f before the hinge, the hinge itself and the heap top it is compared with
					yield { state: frame(before, view, lang, { hinge: { a, dir }, top, side: 'L' }), line: LN.xaCmp, msg, vars: { a, min_f: s.minF }, args: { a, top: top ?? '', rise, min: s.minF } };
					s.pushL(a);
					const moved = s.popL();
					s.pushR(moved);
					moves++;
					yield { state: frame(s, view, lang, { prev: before, hinge: { a, dir } }), line: LN.xaMove, msg: 'xaMove', vars: { a, min_f: s.minF }, args: { a, moved, ...lr() } };
				} else {
					const empty = !s.R.length;
					const top = empty ? null : s.topR();
					const rise = empty ? 0 : Math.max(0, a - (top as number));
					s.minF += rise;
					const msg = empty ? 'axEmpty' : rise > 0 ? 'axCut' : 'axFlat';
					yield { state: frame(before, view, lang, { hinge: { a, dir }, top, side: 'R' }), line: LN.axCmp, msg, vars: { a, min_f: s.minF }, args: { a, top: top ?? '', rise, min: s.minF } };
					s.pushR(a);
					const moved = s.popR();
					s.pushL(moved);
					moves++;
					yield { state: frame(s, view, lang, { prev: before, hinge: { a, dir } }), line: LN.axMove, msg: 'axMove', vars: { a, min_f: s.minF }, args: { a, moved, ...lr() } };
				}
			}
		}
	}
	yield { state: frame(s, view, lang, {}), msg: 'done', vars: { min_f: s.minF }, args: { min: s.minF, ops: ops.length, moves, ...lr() } };
}

export const slopeDemo: EngineDemo<Op[], GeoFrame> = {
	id: 'slope',
	code: SLOPE_CODE,
	messages,
	errors: slopeErrors,
	fields: [
		{
			key: 'ops',
			label: { en: 'Operations', vi: 'Thao tác' },
			hint: { en: 'start a; xa a; ax a; abs a; widen d; shift dl dr; pmin; smin', vi: 'start a; xa a; ax a; abs a; widen d; shift dl dr; pmin; smin' },
		},
	],
	example: EXAMPLE,
	random: (rnd) => {
		const r = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
		const ops: Op[] = [];
		if (rnd() < 0.5) ops.push({ k: 'start', a: r(-3, 3) });
		const n = r(3, 6);
		for (let i = 0; i < n; i++) {
			const k = r(0, 5);
			if (k <= 1) ops.push({ k: k === 0 ? 'xa' : 'ax', a: r(-6, 6) });
			else if (k === 2) ops.push({ k: 'abs', a: r(-6, 6) });
			else if (k === 3) ops.push({ k: 'widen', d: r(1, 3) });
			else if (k === 4) ops.push({ k: rnd() < 0.5 ? 'pmin' : 'smin' });
			else ops.push({ k: 'xa', a: r(-6, 6) });
		}
		return ops;
	},
	format: (ops) => ({ ops: formatOps(ops) }),
	parse: (raw) => parseOps(raw.ops ?? ''),
	run: (ops, lang) => slopeSteps(ops, lang),
};
