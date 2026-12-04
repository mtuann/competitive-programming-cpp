/**
 * Gradient Descent page model (geometry engine), two demos:
 *  - `gdDemo` runs `train_linear_regression_1d_batch_gd` of templates/advanced/gradient-descent-linear-regression-1d.cpp
 *    epoch by epoch and draws the iterates (w, b) over level curves of the loss J(w, b);
 *  - `bcDemo` runs `minimax_center` of templates/advanced/gradient-descent.cpp (the Badoiu-Clarkson iteration) on 2D
 *    points and draws the current center, its farthest point and the optimal circle.
 * Colors (viz/GUIDE.md): the current iterate `active`, the path so far `visited`, the optimum `done`, the farthest
 * point `bad` (it pulls the center), level curves `muted`.
 */
import template1d from '../../../../../templates/advanced/gradient-descent-linear-regression-1d.cpp?raw';
import template from '../../../../../templates/advanced/gradient-descent.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GCircle, GeoFrame, GPoint, GPolygon, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const GD_CODE = extractBlock(template1d, 'LinearRegression1DState train_linear_regression_1d_batch_gd(');
export const BC_CODE = extractBlock(template, 'Vec minimax_center(');

export const r3 = (v: number) => String(Math.round(v * 1000) / 1000);

/* ------------------------------------------------------------------ linear regression: the loss and its constants */

export interface GdInput {
	pts: Pt[];
	alpha: number;
	epochs: number;
}

/** A = (1/n)[[sum x^2, sum x], [sum x, n]], c = (1/n)[sum xy, sum y], J(w, b) = 1/2 theta^T A theta - c^T theta + const. */
export function lossModel(pts: Pt[]) {
	const n = pts.length;
	let sx = 0;
	let sxx = 0;
	let sy = 0;
	let sxy = 0;
	let syy = 0;
	for (const [x, y] of pts) (sx += x), (sxx += x * x), (sy += y), (sxy += x * y), (syy += y * y);
	const a = sxx / n;
	const b = sx / n;
	const tr = a + 1;
	const det = a - b * b;
	const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
	const L = tr / 2 + disc;
	const mu = Math.max(0, tr / 2 - disc);
	const J = (w: number, bb: number) => pts.reduce((s, [x, y]) => s + (w * x + bb - y) ** 2, 0) / (2 * n);
	const opt: Pt | null = det > 1e-12 ? [(sxy / n - (b * sy) / n) / det, sy / n - ((sxy / n - (b * sy) / n) / det) * b] : null;
	return { A: [a, b, 1] as const, c: [sxy / n, sy / n] as const, L, mu, det, J, opt, syy };
}

/** The template's batch update, epoch by epoch: theta_0 = (0, 0), then theta_k. */
export function gdRun(pts: Pt[], alpha: number, epochs: number): Pt[] {
	const n = pts.length;
	const out: Pt[] = [[0, 0]];
	let w = 0;
	let b = 0;
	for (let e = 0; e < epochs; e++) {
		let dw = 0;
		let db = 0;
		for (const [x, y] of pts) {
			const err = w * x + b - y;
			dw += err * x;
			db += err;
		}
		w -= (alpha * dw) / n;
		b -= (alpha * db) / n;
		out.push([w, b]);
	}
	return out;
}

/** Level curve J = level around the optimum (an ellipse), as a closed polygon. */
function ellipse(m: ReturnType<typeof lossModel>, level: number, steps = 48): Pt[] {
	const [a, b] = m.A;
	const opt = m.opt!;
	const Jstar = m.J(opt[0], opt[1]);
	const delta = level - Jstar;
	// eigenvectors of [[a, b], [b, 1]]
	const v1: Pt = Math.abs(b) > 1e-12 ? [m.L - 1, b] : a >= 1 ? [1, 0] : [0, 1];
	const n1 = Math.hypot(v1[0], v1[1]);
	const u: Pt = [v1[0] / n1, v1[1] / n1];
	const v: Pt = [-u[1], u[0]];
	const r1 = Math.sqrt((2 * delta) / m.L);
	const r2 = Math.sqrt((2 * delta) / m.mu);
	const pts: Pt[] = [];
	for (let i = 0; i < steps; i++) {
		const t = (2 * Math.PI * i) / steps;
		pts.push([opt[0] + r1 * Math.cos(t) * u[0] + r2 * Math.sin(t) * v[0], opt[1] + r1 * Math.cos(t) * u[1] + r2 * Math.sin(t) * v[1]]);
	}
	return pts;
}

const gdText = {
	en: { path: 'iterates (w, b)', cur: 'current (w, b)', opt: 'minimum of J', level: 'level curves of J', line: 'every point is a minimum', epoch: 'epoch', ratio: 'alpha * L' },
	vi: { path: 'các bước lặp (w, b)', cur: '(w, b) hiện tại', opt: 'điểm nhỏ nhất của J', level: 'đường mức của J', line: 'mọi điểm đều là cực tiểu', epoch: 'epoch', ratio: 'alpha * L' },
} satisfies Record<Lang, Record<string, string>>;

export const gdMessages: Messages = {
	en: {
		init: 'Start at (w, b) = (0, 0), J = {J}. The loss is a quadratic bowl with curvatures μ = {mu} and L = {L}; the step alpha = {alpha} is {ratio} / L (stable below 2 / L = {two}).',
		'init.flat': 'Start at (w, b) = (0, 0), J = {J}. All x are equal, so μ = 0: a whole line of (w, b) is optimal. L = {L}; the step alpha = {alpha} is {ratio} / L (stable below 2 / L = {two}).',
		step: 'Epoch {k}: the gradient is ({gw}, {gb}); step against it: (w, b) = ({w}, {b}), J = {J}.',
		'step.zig': 'Epoch {k}: the gradient is ({gw}, {gb}); the step overshoots the valley and lands on the other side: (w, b) = ({w}, {b}), J = {J}.',
		done: 'After {k} epochs: (w, b) = ({w}, {b}), J = {J}; the optimum is ({ow}, {ob}) with J* = {Js}.',
		'done.flat': 'After {k} epochs: (w, b) = ({w}, {b}), J = {J}, which equals the optimal J* = {Js} up to {gap}.',
		diverge: 'alpha * L = {ratio} > 2: every epoch multiplies the error along the steep direction by |1 - alpha L| = {f} > 1. The iterates run away (stopped at epoch {k}).',
	},
	vi: {
		init: 'Bắt đầu tại (w, b) = (0, 0), J = {J}. Hàm mất mát là một cái bát bậc hai với độ cong μ = {mu} và L = {L}; bước alpha = {alpha} bằng {ratio} / L (ổn định khi nhỏ hơn 2 / L = {two}).',
		'init.flat': 'Bắt đầu tại (w, b) = (0, 0), J = {J}. Mọi x bằng nhau nên μ = 0: cả một đường thẳng các (w, b) đều tối ưu. L = {L}; bước alpha = {alpha} bằng {ratio} / L (ổn định khi nhỏ hơn 2 / L = {two}).',
		step: 'Epoch {k}: gradient là ({gw}, {gb}); bước ngược hướng gradient: (w, b) = ({w}, {b}), J = {J}.',
		'step.zig': 'Epoch {k}: gradient là ({gw}, {gb}); bước nhảy vượt qua đáy thung lũng sang phía bên kia: (w, b) = ({w}, {b}), J = {J}.',
		done: 'Sau {k} epoch: (w, b) = ({w}, {b}), J = {J}; điểm tối ưu là ({ow}, {ob}) với J* = {Js}.',
		'done.flat': 'Sau {k} epoch: (w, b) = ({w}, {b}), J = {J}, bằng J* = {Js} tối ưu sai khác {gap}.',
		diverge: 'alpha * L = {ratio} > 2: mỗi epoch nhân sai số theo hướng dốc nhất với |1 - alpha L| = {f} > 1. Các bước lặp chạy ra xa (dừng ở epoch {k}).',
	},
};

export const gdErrors: Messages = {
	en: { ...geoErrors.en, alpha: 'The step alpha must be a number in (0, 2].', epochs: 'Epochs must be a whole number from 1 to 40.' },
	vi: { ...geoErrors.vi, alpha: 'Bước alpha phải là một số trong (0, 2].', epochs: 'Số epoch phải là số nguyên từ 1 đến 40.' },
};

export const GD_EXAMPLE: GdInput = {
	pts: [
		[0, 1],
		[1, 3],
		[2, 5],
		[3, 7],
	],
	alpha: 0.2,
	epochs: 30,
};

export function* gdSteps(inp: GdInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = gdText[lang];
	const line = lineFinder(GD_CODE);
	const L = { init: line('LinearRegression1DState state;'), grad: line('dw += err * xs[i]'), upd: line('state.w -= alpha * dw'), ret: line('return state;') };
	const m = lossModel(inp.pts);
	const ratio = inp.alpha * m.L;
	const path = gdRun(inp.pts, inp.alpha, inp.epochs);
	const Jstar = m.opt ? m.J(m.opt[0], m.opt[1]) : Math.min(...path.map(([w, b]) => m.J(w, b)));
	const J0 = m.J(0, 0);
	// level curves through the start and a few lower levels
	const polygons: GPolygon[] = [];
	if (m.opt && m.mu > 1e-9) for (const f of [1, 0.4, 0.12, 0.02]) polygons.push({ pts: ellipse(m, Jstar + f * (J0 - Jstar)), mark: 'muted', fill: false });
	const bound = 4 * Math.max(1, Math.hypot(...(m.opt ?? [1, 1])));
	const shown = path.filter(([w, b]) => Math.hypot(w, b) <= bound);
	const xs = [0, ...(m.opt ? [m.opt[0]] : []), ...shown.map((p) => p[0])];
	const ys = [0, ...(m.opt ? [m.opt[1]] : []), ...shown.map((p) => p[1])];
	const pad = 0.5;
	const view = { x: [Math.floor(Math.min(...xs) - pad), Math.ceil(Math.max(...xs) + pad)] as [number, number], y: [Math.floor(Math.min(...ys) - pad), Math.ceil(Math.max(...ys) + pad)] as [number, number] };
	const rays = m.opt
		? []
		: (() => {
				// all x equal to x0 (or n = 1): minimizers are the line w * x0 + b = mean(y)
				const x0 = inp.pts[0][0];
				const my = inp.pts.reduce((s, p) => s + p[1], 0) / inp.pts.length;
				const p0: Pt = [0, my];
				return [
					{ from: p0, through: [1, my - x0] as Pt, mark: 'done' as const, label: t.line },
					{ from: p0, through: [-1, my + x0] as Pt, mark: 'done' as const },
				];
			})();
	const frame = (k: number): GeoFrame => {
		const segs: GSegment[] = [];
		for (let i = 1; i <= k; i++) segs.push({ a: path[i - 1], b: path[i], mark: i === k ? 'active' : 'visited', arrow: i === k });
		const points: GPoint[] = [];
		if (m.opt) points.push({ at: m.opt, mark: 'done', label: 'θ*', dir: 'se' });
		for (let i = 0; i < k; i++) points.push({ at: path[i], mark: 'visited' });
		points.push({ at: path[k], mark: 'active', label: `θ${k}`, dir: 'nw' });
		const [w, b] = path[k];
		return {
			scene: { points, segments: segs, polygons, rays, view, title: `J(w, b)` },
			stats: [
				{ label: t.epoch, value: k },
				{ label: 'w', value: r3(w) },
				{ label: 'b', value: r3(b) },
				{ label: 'J', value: r3(m.J(w, b)) },
				{ label: t.ratio, value: r3(ratio) },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'visited', label: t.path },
				{ mark: 'done', label: m.opt ? t.opt : t.line },
				...(polygons.length ? [{ mark: 'muted' as const, label: t.level }] : []),
			],
		};
	};
	yield {
		state: frame(0),
		line: L.init,
		msg: m.opt && m.mu > 1e-9 ? 'init' : 'init.flat',
		vars: { w: 0, b: 0 },
		args: { J: r3(J0), mu: r3(m.mu), L: r3(m.L), alpha: inp.alpha, ratio: r3(ratio), two: r3(2 / m.L) },
	};
	const n = inp.pts.length;
	for (let k = 1; k <= inp.epochs; k++) {
		const [w0, b0] = path[k - 1];
		const [w, b] = path[k];
		if (Math.hypot(w, b) > bound) {
			yield { state: frame(k - 1), line: L.upd, msg: 'diverge', vars: { w: r3(w0), b: r3(b0) }, args: { ratio: r3(ratio), f: r3(Math.abs(1 - ratio)), k: k - 1 } };
			return;
		}
		let gw = 0;
		let gb = 0;
		for (const [x, y] of inp.pts) (gw += ((w0 * x + b0 - y) * x) / n), (gb += (w0 * x + b0 - y) / n);
		// overshoot: the new gradient points (roughly) opposite to the old one
		let gw2 = 0;
		let gb2 = 0;
		for (const [x, y] of inp.pts) (gw2 += ((w * x + b - y) * x) / n), (gb2 += (w * x + b - y) / n);
		const zig = gw * gw2 + gb * gb2 < 0;
		yield {
			state: frame(k),
			line: L.upd,
			msg: zig ? 'step.zig' : 'step',
			vars: { epoch: k, w: r3(w), b: r3(b), dw: r3(gw), db: r3(gb) },
			args: { k, gw: r3(gw), gb: r3(gb), w: r3(w), b: r3(b), J: r3(m.J(w, b)) },
		};
	}
	const [w, b] = path[inp.epochs];
	if (ratio > 2) {
		yield { state: frame(inp.epochs), line: L.ret, msg: 'diverge', vars: { w: r3(w), b: r3(b) }, args: { ratio: r3(ratio), f: r3(Math.abs(1 - ratio)), k: inp.epochs } };
		return;
	}
	yield {
		state: frame(inp.epochs),
		line: L.ret,
		msg: m.opt ? 'done' : 'done.flat',
		vars: { w: r3(w), b: r3(b) },
		args: { k: inp.epochs, w: r3(w), b: r3(b), J: r3(m.J(w, b)), ow: r3(m.opt?.[0] ?? 0), ob: r3(m.opt?.[1] ?? 0), Js: r3(Jstar), gap: (m.J(w, b) - Jstar).toExponential(1) },
	};
}

function parseGd(raw: Record<string, string>): ParseResult<GdInput> {
	const p = parsePoints(raw.p ?? '', 1, 8);
	if (!p.ok) return p;
	const a = parseNumbers(raw.a ?? '');
	if (!a || a.length !== 1 || !(a[0] > 0 && a[0] <= 2)) return { ok: false, error: 'alpha' };
	const e = parseNumbers(raw.k ?? '');
	if (!e || e.length !== 1 || !Number.isInteger(e[0]) || e[0] < 1 || e[0] > 40) return { ok: false, error: 'epochs' };
	return { ok: true, value: { pts: p.value, alpha: a[0], epochs: e[0] } };
}

export const gdDemo: EngineDemo<GdInput, GeoFrame> = {
	id: 'gd',
	code: GD_CODE,
	messages: gdMessages,
	errors: gdErrors,
	fields: [
		{ key: 'p', label: { en: 'Data points (x, y)', vi: 'Các điểm dữ liệu (x, y)' }, hint: { en: 'pairs "x y", 1–8 points, -9..9', vi: 'các cặp "x y", 1–8 điểm, -9..9' } },
		{ key: 'a', label: { en: 'Step alpha', vi: 'Bước alpha' }, hint: { en: '(0, 2]', vi: '(0, 2]' }, size: 'narrow' },
		{ key: 'k', label: { en: 'Epochs', vi: 'Số epoch' }, hint: { en: '1–40', vi: '1–40' }, size: 'narrow' },
	],
	example: GD_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 3, 6);
		const w = randInt(rnd, -2, 2);
		const b = randInt(rnd, -3, 3);
		const pts: Pt[] = [];
		const used = new Set<number>();
		while (pts.length < n) {
			const x = randInt(rnd, -3, 3);
			if (used.has(x)) continue;
			used.add(x);
			pts.push([x, Math.max(-9, Math.min(9, w * x + b + randInt(rnd, -1, 1)))]);
		}
		const L = lossModel(pts).L;
		return { pts, alpha: Math.round((randInt(rnd, 30, 95) / 100 / L) * 1000) / 1000, epochs: 20 };
	},
	format: (v) => ({ p: fmtPts(v.pts), a: String(v.alpha), k: String(v.epochs) }),
	parse: parseGd,
	run: (v, lang) => gdSteps(v, lang),
};

/* ------------------------------------------------------------------ Badoiu-Clarkson on 2D points */

export interface BcInput {
	pts: Pt[];
	rounds: number;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const maxDist = (pts: Pt[], c: Pt) => Math.max(...pts.map((p) => dist(p, c)));

/** The template's minimax_center, recording each round: c_1 = pts[0], c_{i+1} = c_i + (far - c_i) / (i + 1). */
export function bcRun(pts: Pt[], k: number) {
	let c: Pt = [...pts[0]] as Pt;
	const centers: Pt[] = [c];
	const fars: number[] = [];
	for (let i = 1; i < k; i++) {
		let far = 0;
		let best = -1;
		pts.forEach((p, q) => {
			const d = dist(p, c);
			if (d > best) (best = d), (far = q);
		});
		const t = 1 / (i + 1);
		c = [c[0] + t * (pts[far][0] - c[0]), c[1] + t * (pts[far][1] - c[1])];
		fars.push(far);
		centers.push(c);
	}
	return { centers, fars };
}

/** The exact smallest enclosing circle by brute force (every circle through 2 or 3 points). */
export function exactCircle(pts: Pt[]): { c: Pt; r: number } {
	let best = { c: pts[0], r: maxDist(pts, pts[0]) };
	const tryC = (c: Pt) => {
		const r = maxDist(pts, c);
		if (r < best.r - 1e-12) best = { c, r };
	};
	const n = pts.length;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) {
			tryC([(pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2]);
			for (let k = j + 1; k < n; k++) {
				const [ax, ay] = pts[i];
				const [bx, by] = pts[j];
				const [cx, cy] = pts[k];
				const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
				if (Math.abs(d) < 1e-12) continue;
				const a2 = ax * ax + ay * ay;
				const b2 = bx * bx + by * by;
				const c2 = cx * cx + cy * cy;
				tryC([(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d]);
			}
		}
	return best;
}

const bcText = {
	en: { cur: 'center c_i', far: 'farthest point', opt: 'smallest circle (radius r*)', path: 'centers so far', ring: 'circle of radius R(c_i)', round: 'i', bound: '(1 + 1/√i) r*' },
	vi: { cur: 'tâm c_i', far: 'điểm xa nhất', opt: 'đường tròn nhỏ nhất (bán kính r*)', path: 'các tâm trước đó', ring: 'đường tròn bán kính R(c_i)', round: 'i', bound: '(1 + 1/√i) r*' },
} satisfies Record<Lang, Record<string, string>>;

export const bcMessages: Messages = {
	en: {
		init: 'c_1 is the first point {p}. Its farthest point is at distance R = {R}; the best possible radius is r* = {rs}.',
		far: 'Round {i}: the farthest point from c_{i} = ({cx}, {cy}) is point {q}, at R = {R}. It is where the maximum distance grows fastest, so it pulls the center.',
		move: 'Move 1/{t} of the way toward it: c_{i1} = ({cx}, {cy}), now R = {R} (the bound allows {bnd}).',
		done: 'After {k} centers: R = {R}, r* = {rs}, ratio {ratio}; the proof guarantees at most 1 + 1/√{k} = {g}.',
	},
	vi: {
		init: 'c_1 là điểm đầu tiên {p}. Điểm xa nó nhất ở khoảng cách R = {R}; bán kính tốt nhất có thể là r* = {rs}.',
		far: 'Vòng {i}: điểm xa c_{i} = ({cx}, {cy}) nhất là điểm {q}, với R = {R}. Khoảng cách lớn nhất tăng nhanh nhất theo hướng điểm đó, nên nó kéo tâm về phía mình.',
		move: 'Đi 1/{t} quãng đường tới điểm đó: c_{i1} = ({cx}, {cy}), giờ R = {R} (chặn trên cho phép {bnd}).',
		done: 'Sau {k} tâm: R = {R}, r* = {rs}, tỉ số {ratio}; chứng minh bảo đảm không quá 1 + 1/√{k} = {g}.',
	},
};

export const bcErrors: Messages = {
	en: { ...geoErrors.en, rounds: 'Rounds must be a whole number from 2 to 30.' },
	vi: { ...geoErrors.vi, rounds: 'Số vòng phải là số nguyên từ 2 đến 30.' },
};

export const BC_EXAMPLE: BcInput = {
	pts: [
		[-6, -1],
		[-2, 4],
		[3, 5],
		[6, 0],
		[1, -5],
		[0, 1],
		[-3, -3],
	],
	rounds: 12,
};

export function* bcSteps(inp: BcInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = bcText[lang];
	const line = lineFinder(BC_CODE);
	const L = { init: line('Vec c = pts[0];'), far: line('if (dq > best)'), move: line('c[j] += t * (pts[far][j] - c[j])'), ret: line('return c;') };
	const { pts, rounds } = inp;
	const { centers, fars } = bcRun(pts, rounds);
	const opt = exactCircle(pts);
	const frame = (i: number, far?: number): GeoFrame => {
		const c = centers[i - 1];
		const segs: GSegment[] = [];
		for (let j = 1; j < i; j++) segs.push({ a: centers[j - 1], b: centers[j], mark: 'visited', arrow: j === i - 1 });
		if (far !== undefined) segs.push({ a: c, b: pts[far], mark: 'bad', dashed: true });
		const circles: GCircle[] = [
			{ c: opt.c, r: opt.r, mark: 'done', fill: false },
			{ c, r: maxDist(pts, c), mark: 'active', fill: false },
		];
		const points: GPoint[] = pts.map((at, q) => ({ at, label: `${q}`, mark: q === far ? 'bad' : undefined }));
		points.push({ at: c, mark: 'active', label: `c${i}`, dir: 's' });
		return {
			scene: { points, segments: segs, circles },
			stats: [
				{ label: t.round, value: i },
				{ label: 'R(c_i)', value: r3(maxDist(pts, c)) },
				{ label: 'r*', value: r3(opt.r) },
				{ label: t.bound, value: r3((1 + 1 / Math.sqrt(i)) * opt.r) },
			],
			legend: [
				{ mark: 'active', label: t.ring },
				{ mark: 'done', label: t.opt },
				{ mark: 'bad', label: t.far },
				{ mark: 'visited', label: t.path },
			],
		};
	};
	yield { state: frame(1), line: L.init, msg: 'init', vars: { i: 1 }, args: { p: `(${pts[0][0]}, ${pts[0][1]})`, R: r3(maxDist(pts, centers[0])), rs: r3(opt.r) } };
	for (let i = 1; i < rounds; i++) {
		const c = centers[i - 1];
		const far = fars[i - 1];
		yield { state: frame(i, far), line: L.far, msg: 'far', vars: { i, far }, args: { i, cx: r3(c[0]), cy: r3(c[1]), q: far, R: r3(maxDist(pts, c)) } };
		const c2 = centers[i];
		yield {
			state: frame(i + 1),
			line: L.move,
			msg: 'move',
			vars: { i, t: `1/${i + 1}` },
			args: { t: i + 1, i1: i + 1, cx: r3(c2[0]), cy: r3(c2[1]), R: r3(maxDist(pts, c2)), bnd: r3((1 + 1 / Math.sqrt(i + 1)) * opt.r) },
		};
	}
	const R = maxDist(pts, centers[rounds - 1]);
	yield {
		state: frame(rounds),
		line: L.ret,
		msg: 'done',
		vars: { k: rounds },
		args: { k: rounds, R: r3(R), rs: r3(opt.r), ratio: r3(R / opt.r), g: r3(1 + 1 / Math.sqrt(rounds)) },
	};
}

function parseBc(raw: Record<string, string>): ParseResult<BcInput> {
	const p = parsePoints(raw.p ?? '', 2, 10);
	if (!p.ok) return p;
	if (exactCircle(p.value).r === 0) return { ok: false, error: 'count' };
	const k = parseNumbers(raw.k ?? '');
	if (!k || k.length !== 1 || !Number.isInteger(k[0]) || k[0] < 2 || k[0] > 30) return { ok: false, error: 'rounds' };
	return { ok: true, value: { pts: p.value, rounds: k[0] } };
}

export const bcDemo: EngineDemo<BcInput, GeoFrame> = {
	id: 'bc',
	code: BC_CODE,
	messages: bcMessages,
	errors: bcErrors,
	fields: [
		{ key: 'p', label: { en: 'Points (point 0 is c_1)', vi: 'Các điểm (điểm 0 là c_1)' }, hint: { en: 'pairs "x y", 2–10 points, -9..9', vi: 'các cặp "x y", 2–10 điểm, -9..9' } },
		{ key: 'k', label: { en: 'Centers k', vi: 'Số tâm k' }, hint: { en: '2–30', vi: '2–30' }, size: 'narrow' },
	],
	example: BC_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 4, 8);
		const pts: Pt[] = [];
		const seen = new Set<string>();
		while (pts.length < n) {
			const p: Pt = [randInt(rnd, -7, 7), randInt(rnd, -7, 7)];
			if (seen.has(`${p}`)) continue;
			seen.add(`${p}`);
			pts.push(p);
		}
		return { pts, rounds: 12 };
	},
	format: (v) => ({ p: fmtPts(v.pts), k: String(v.rounds) }),
	parse: parseBc,
	run: (v, lang) => bcSteps(v, lang),
};

