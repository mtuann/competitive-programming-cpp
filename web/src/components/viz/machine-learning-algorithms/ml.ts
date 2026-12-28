/**
 * Machine Learning Algorithms page model (geometry engine), two demos:
 *  - `perceptronDemo` runs `train_perceptron` of templates/advanced/perceptron-linear-separable.cpp on 2D points
 *    (the + points first, then the - points, pass after pass) and draws the line w . x + b = 0 with its + side;
 *  - `kmeansDemo` runs `lloyd` of templates/advanced/kmeans-lloyd.cpp on 2D points, starting from the first k input
 *    points as centers, and draws the clusters and the centers.
 * Colors (viz/GUIDE.md): the example being checked `active`, a mistake `bad`, the + class `visited`, the - class
 * `candidate`, the + side of the line `range`; clusters 1, 2, 3 are `visited`, `candidate`, `done`.
 */
import ptemplate from '../../../../../templates/advanced/perceptron-linear-separable.cpp?raw';
import ktemplate from '../../../../../templates/advanced/kmeans-lloyd.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { extractBlock, lineFinder, parseNumbers, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import { geoErrors } from '../engines/geometry/labels';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { fmtPts, parsePoints } from '../engines/geometry/demos/points';

export const PERCEPTRON_CODE = extractBlock(ptemplate, 'bool train_perceptron(');
export const LLOYD_CODE = extractBlock(ktemplate, 'KMeansResult lloyd(');

export const r3 = (v: number) => String(Math.round(v * 1000) / 1000);

/* ------------------------------------------------------------------ perceptron */

export interface PInput {
	pos: Pt[];
	neg: Pt[];
	maxUpdates: number;
}

export interface PEvent {
	pass: number;
	i: number;
	score: number;
	mistake: boolean;
	w: Pt;
	b: number;
}

/** The template's training loop, recording every check: examples are the + points, then the - points. */
export function perceptronRun(inp: PInput) {
	const xs: Pt[] = [...inp.pos, ...inp.neg];
	const ys = [...inp.pos.map(() => 1), ...inp.neg.map(() => -1)];
	let w: Pt = [0, 0];
	let b = 0;
	let updates = 0;
	const events: PEvent[] = [];
	for (let pass = 1; ; pass++) {
		let clean = true;
		for (let i = 0; i < xs.length; i++) {
			const score = w[0] * xs[i][0] + w[1] * xs[i][1] + b;
			if (ys[i] * score > 0) {
				events.push({ pass, i, score, mistake: false, w, b });
				continue;
			}
			if (updates === inp.maxUpdates) return { xs, ys, events, w, b, updates, passes: pass, stopped: false };
			w = [w[0] + ys[i] * xs[i][0], w[1] + ys[i] * xs[i][1]];
			b += ys[i];
			updates++;
			clean = false;
			events.push({ pass, i, score, mistake: true, w, b });
		}
		if (clean) return { xs, ys, events, w, b, updates, passes: pass, stopped: true };
	}
}

/** Novikoff's bound (R / gamma)^2 for a separator (u, c) (any scale): R^2 = max |(x, 1)|^2, gamma = min y (u.x + c) / |(u, c)|. */
export function novikoff(inp: PInput, u: Pt, c: number) {
	const xs = [...inp.pos, ...inp.neg];
	const ys = [...inp.pos.map(() => 1), ...inp.neg.map(() => -1)];
	const R2 = Math.max(...xs.map(([x, y]) => x * x + y * y + 1));
	const norm = Math.hypot(u[0], u[1], c);
	const gamma = Math.min(...xs.map(([x, y], i) => (ys[i] * (u[0] * x + u[1] * y + c)) / norm));
	return { R2, gamma, bound: R2 / (gamma * gamma) };
}

const pText = {
	en: { pos: '+ class', neg: '− class', cur: 'example being checked', bad: 'mistake (y · score ≤ 0)', side: '+ side of w · x + b = 0', pass: 'pass', upd: 'updates' },
	vi: { pos: 'lớp +', neg: 'lớp −', cur: 'ví dụ đang xét', bad: 'sai (y · score ≤ 0)', side: 'phía + của w · x + b = 0', pass: 'lượt', upd: 'số lần cập nhật' },
} satisfies Record<Lang, Record<string, string>>;

export const pMessages: Messages = {
	en: {
		init: 'Start with w = (0, 0), b = 0: every score is 0, so every example counts as a mistake until the first update.',
		ok: 'Pass {pass}, example {name} (y = {y}): score w · x + b = {score}, y · score = {m} > 0. Correct, nothing changes.',
		update: 'Pass {pass}, example {name} (y = {y}): score {score}, y · score = {m} ≤ 0, a mistake. Update w += y x, b += y: w = ({w0}, {w1}), b = {b}.',
		done: 'Pass {pass} made no mistake: stop after {u} updates. Every example is strictly on its side of {w0} x + {w1} y + {b} = 0.',
		cap: 'The cap of {u} updates is reached and example {name} is still wrong. On separable data this cannot happen beyond (R / γ)²; here the classes may not be separable.',
	},
	vi: {
		init: 'Bắt đầu với w = (0, 0), b = 0: mọi score bằng 0, nên mọi ví dụ đều tính là sai cho đến lần cập nhật đầu tiên.',
		ok: 'Lượt {pass}, ví dụ {name} (y = {y}): score w · x + b = {score}, y · score = {m} > 0. Đúng, không đổi gì.',
		update: 'Lượt {pass}, ví dụ {name} (y = {y}): score {score}, y · score = {m} ≤ 0, sai. Cập nhật w += y x, b += y: w = ({w0}, {w1}), b = {b}.',
		done: 'Lượt {pass} không sai ví dụ nào: dừng sau {u} lần cập nhật. Mọi ví dụ nằm hẳn về phía của mình so với {w0} x + {w1} y + {b} = 0.',
		cap: 'Đã đạt giới hạn {u} lần cập nhật mà ví dụ {name} vẫn sai. Trên dữ liệu tách được điều này không xảy ra quá (R / γ)² lần; ở đây hai lớp có thể không tách được.',
	},
};

export const pErrors: Messages = {
	en: { ...geoErrors.en, updates: 'The cap must be a whole number from 1 to 60.', both: 'Enter at least one + point and one − point.' },
	vi: { ...geoErrors.vi, updates: 'Giới hạn phải là số nguyên từ 1 đến 60.', both: 'Bạn cần nhập ít nhất một điểm + và một điểm −.' },
};

export const P_EXAMPLE: PInput = {
	pos: [
		[1, 2],
		[-2, -1],
		[-5, 4],
	],
	neg: [
		[2, 1],
		[4, -2],
		[-1, -4],
	],
	maxUpdates: 30,
};

/** Name of example i: P1.. for + points, N1.. for - points. */
export const exName = (inp: PInput, i: number) => (i < inp.pos.length ? `P${i + 1}` : `N${i - inp.pos.length + 1}`);

export function* perceptronSteps(inp: PInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = pText[lang];
	const line = lineFinder(PERCEPTRON_CODE);
	const L = { check: line('if (ys[i] * m.score(xs[i]) > 0) continue;'), cap: line('if (m.updates == max_updates) return false;'), upd: line('m.b += ys[i];'), done: line('if (clean) return true;') };
	const run = perceptronRun(inp);
	const all = run.xs;
	const xsAll = all.map((p) => p[0]);
	const ysAll = all.map((p) => p[1]);
	const view = { x: [Math.min(...xsAll, 0) - 2, Math.max(...xsAll, 0) + 2] as [number, number], y: [Math.min(...ysAll, 0) - 2, Math.max(...ysAll, 0) + 2] as [number, number] };
	const frame = (w: Pt, b: number, pass: number, updates: number, cur?: number, mistake?: boolean): GeoFrame => {
		const points: GPoint[] = all.map((at, i) => ({
			at,
			label: exName(inp, i),
			mark: i === cur ? (mistake ? 'bad' : 'active') : run.ys[i] > 0 ? 'visited' : 'candidate',
			dir: 'ne',
		}));
		const n2 = w[0] * w[0] + w[1] * w[1];
		const scene: GeoFrame['scene'] = { points, view };
		if (n2 > 0) {
			const a: Pt = [(-b * w[0]) / n2, (-b * w[1]) / n2];
			const dir: Pt = [w[1], -w[0]];
			scene.halfPlanes = [{ a, b: [a[0] + dir[0], a[1] + dir[1]], mark: 'range' }];
			scene.rays = [
				{ from: a, through: [a[0] + dir[0], a[1] + dir[1]], mark: 'active' },
				{ from: a, through: [a[0] - dir[0], a[1] - dir[1]], mark: 'active' },
			];
		}
		return {
			scene,
			stats: [
				{ label: t.pass, value: pass },
				{ label: t.upd, value: updates },
				{ label: 'w', value: `(${w[0]}, ${w[1]})` },
				{ label: 'b', value: b },
			],
			legend: [
				{ mark: 'visited', label: t.pos },
				{ mark: 'candidate', label: t.neg },
				{ mark: 'active', label: t.cur },
				{ mark: 'bad', label: t.bad },
				{ mark: 'range', label: t.side },
			],
		};
	};
	yield { state: frame([0, 0], 0, 1, 0), line: L.check, msg: 'init', vars: { w: '(0, 0)', b: 0, updates: 0 } };
	let updates = 0;
	let prevW: Pt = [0, 0];
	let prevB = 0;
	for (const e of run.events) {
		const y = run.ys[e.i];
		const common = { pass: e.pass, name: exName(inp, e.i), y: y > 0 ? '+1' : '−1', score: e.score, m: y * e.score };
		if (!e.mistake) {
			yield { state: frame(prevW, prevB, e.pass, updates, e.i, false), line: L.check, msg: 'ok', vars: { pass: e.pass, i: exName(inp, e.i), score: e.score }, args: common };
			continue;
		}
		updates++;
		prevW = e.w;
		prevB = e.b;
		yield {
			state: frame(e.w, e.b, e.pass, updates, e.i, true),
			line: L.upd,
			msg: 'update',
			vars: { pass: e.pass, i: exName(inp, e.i), score: e.score, updates },
			args: { ...common, w0: e.w[0], w1: e.w[1], b: e.b },
		};
	}
	if (run.stopped) {
		yield { state: frame(run.w, run.b, run.passes, run.updates), line: L.done, msg: 'done', vars: { updates: run.updates, passes: run.passes }, args: { pass: run.passes, u: run.updates, w0: run.w[0], w1: run.w[1], b: run.b } };
	} else {
		// the example that would need one more update
		const xs = run.xs;
		let bad = 0;
		for (let i = 0; i < xs.length; i++)
			if (run.ys[i] * (run.w[0] * xs[i][0] + run.w[1] * xs[i][1] + run.b) <= 0) {
				bad = i;
				break;
			}
		yield { state: frame(run.w, run.b, run.passes, run.updates, bad, true), line: L.cap, msg: 'cap', vars: { updates: run.updates }, args: { u: run.updates, name: exName(inp, bad) } };
	}
}

function parsePerceptron(raw: Record<string, string>): ParseResult<PInput> {
	if (!(raw.p ?? '').trim() || !(raw.q ?? '').trim()) return { ok: false, error: 'both' };
	const p = parsePoints(raw.p ?? '', 1, 6);
	if (!p.ok) return p;
	const q = parsePoints(raw.q ?? '', 1, 6);
	if (!q.ok) return q;
	const u = parseNumbers(raw.k ?? '');
	if (!u || u.length !== 1 || !Number.isInteger(u[0]) || u[0] < 1 || u[0] > 60) return { ok: false, error: 'updates' };
	return { ok: true, value: { pos: p.value, neg: q.value, maxUpdates: u[0] } };
}

export const perceptronDemo: EngineDemo<PInput, GeoFrame> = {
	id: 'perceptron',
	code: PERCEPTRON_CODE,
	messages: pMessages,
	errors: pErrors,
	fields: [
		{ key: 'p', label: { en: '+ points (P1, P2, …)', vi: 'Các điểm + (P1, P2, …)' }, hint: { en: 'pairs "x y", 1–6 points, -9..9', vi: 'các cặp "x y", 1–6 điểm, -9..9' } },
		{ key: 'q', label: { en: '− points (N1, N2, …)', vi: 'Các điểm − (N1, N2, …)' }, hint: { en: 'pairs "x y", 1–6 points, -9..9', vi: 'các cặp "x y", 1–6 điểm, -9..9' } },
		{ key: 'k', label: { en: 'Max updates', vi: 'Số lần cập nhật tối đa' }, hint: { en: '1–60', vi: '1–60' }, size: 'narrow' },
	],
	example: P_EXAMPLE,
	random: (rnd) => {
		// a random line u . x + c = 0 with small integers; points labeled by their side
		for (;;) {
			const u: Pt = [randInt(rnd, -3, 3), randInt(rnd, -3, 3)];
			if (!u[0] && !u[1]) continue;
			const c = randInt(rnd, -4, 4);
			const pos: Pt[] = [];
			const neg: Pt[] = [];
			const seen = new Set<string>();
			for (let t = 0; t < 40 && pos.length + neg.length < 7; t++) {
				const p: Pt = [randInt(rnd, -6, 6), randInt(rnd, -6, 6)];
				const s = u[0] * p[0] + u[1] * p[1] + c;
				if (!s || seen.has(`${p}`)) continue;
				seen.add(`${p}`);
				if (s > 0 && pos.length < 4) pos.push(p);
				else if (s < 0 && neg.length < 4) neg.push(p);
			}
			if (pos.length && neg.length) return { pos, neg, maxUpdates: 30 };
		}
	},
	format: (v) => ({ p: fmtPts(v.pos), q: fmtPts(v.neg), k: String(v.maxUpdates) }),
	parse: parsePerceptron,
	run: (v, lang) => perceptronSteps(v, lang),
};

/* ------------------------------------------------------------------ k-means (Lloyd) */

export interface KInput {
	pts: Pt[];
	k: number;
	maxRounds: number;
}

const d2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const kmeansCost = (pts: Pt[], centers: Pt[], assign: number[]) => pts.reduce((s, p, i) => s + d2(p, centers[assign[i]]), 0);

export interface KState {
	round: number;
	centers: Pt[];
	assign: number[];
	moved: number[];
	cost: number;
	phase: 'assign' | 'update';
}

/** The template's lloyd, recording the state after round 0's assignment and after each update and reassignment. */
export function lloydRun(inp: KInput) {
	const { pts, k } = inp;
	let centers: Pt[] = pts.slice(0, k).map((p) => [...p] as Pt);
	const assign = pts.map(() => 0);
	pts.forEach((p, i) => {
		for (let c = 1; c < k; c++) if (d2(p, centers[c]) < d2(p, centers[assign[i]])) assign[i] = c;
	});
	const states: KState[] = [{ round: 0, centers, assign: [...assign], moved: [], cost: kmeansCost(pts, centers, assign), phase: 'assign' }];
	let rounds = 0;
	let converged = false;
	while (rounds < inp.maxRounds) {
		rounds++;
		const sum: Pt[] = centers.map(() => [0, 0]);
		const cnt = centers.map(() => 0);
		pts.forEach((p, i) => {
			cnt[assign[i]]++;
			sum[assign[i]] = [sum[assign[i]][0] + p[0], sum[assign[i]][1] + p[1]];
		});
		centers = centers.map((c, j) => (cnt[j] ? [sum[j][0] / cnt[j], sum[j][1] / cnt[j]] : c));
		states.push({ round: rounds, centers, assign: [...assign], moved: [], cost: kmeansCost(pts, centers, assign), phase: 'update' });
		const moved: number[] = [];
		pts.forEach((p, i) => {
			let changed = false;
			for (let c = 0; c < k; c++)
				if (d2(p, centers[c]) < d2(p, centers[assign[i]])) {
					assign[i] = c;
					changed = true;
				}
			if (changed) moved.push(i);
		});
		states.push({ round: rounds, centers, assign: [...assign], moved, cost: kmeansCost(pts, centers, assign), phase: 'assign' });
		if (!moved.length) {
			converged = true;
			break;
		}
	}
	return { states, rounds, converged };
}

/** The best k-means cost over every assignment (k^n), for small inputs: the optimum the page compares with. */
export function kmeansOptimum(pts: Pt[], k: number): number {
	const n = pts.length;
	let best = Infinity;
	const a = new Array(n).fill(0);
	for (;;) {
		const sx = new Array(k).fill(0);
		const sy = new Array(k).fill(0);
		const c = new Array(k).fill(0);
		const s2 = new Array(k).fill(0);
		pts.forEach((p, i) => {
			sx[a[i]] += p[0];
			sy[a[i]] += p[1];
			s2[a[i]] += p[0] * p[0] + p[1] * p[1];
			c[a[i]]++;
		});
		let cost = 0;
		for (let g = 0; g < k; g++) if (c[g]) cost += s2[g] - (sx[g] * sx[g] + sy[g] * sy[g]) / c[g];
		best = Math.min(best, cost);
		let i = 0;
		while (i < n && a[i] === k - 1) a[i++] = 0;
		if (i === n) break;
		a[i]++;
	}
	return best;
}

const CLUSTER: Mark[] = ['visited', 'candidate', 'done'];

const kText = {
	en: { cluster: 'cluster', center: 'centers c1, c2, c3', moved: 'point that changed cluster', round: 'round', cost: 'cost' },
	vi: { cluster: 'cụm', center: 'các tâm c1, c2, c3', moved: 'điểm vừa đổi cụm', round: 'vòng', cost: 'chi phí' },
} satisfies Record<Lang, Record<string, string>>;

export const kMessages: Messages = {
	en: {
		init: 'The centers start at the first {k} points. Every point joins its nearest center (the lowest index on a tie). Cost = sum of squared distances = {cost}.',
		update: 'Round {r}, update: every center moves to the mean of its cluster. The cost cannot go up: {cost}.',
		assign: 'Round {r}, assign: {m} point(s) found a strictly closer center and switched. Cost {cost}.',
		'assign.none': 'Round {r}, assign: no point has a strictly closer center. Lloyd stops after {r} round(s) with cost {cost}.',
		done: 'Final cost {cost}; the best partition of these points costs {opt}. {verdict}',
		cap: 'The cap of {r} rounds is reached with cost {cost} (the best partition costs {opt}).',
	},
	vi: {
		init: 'Các tâm bắt đầu tại {k} điểm đầu tiên. Mỗi điểm vào cụm của tâm gần nhất (chỉ số nhỏ nhất nếu hòa). Chi phí = tổng bình phương khoảng cách = {cost}.',
		update: 'Vòng {r}, cập nhật: mỗi tâm dời về trung bình của cụm mình. Chi phí không thể tăng: {cost}.',
		assign: 'Vòng {r}, gán lại: {m} điểm tìm được tâm gần hơn ngặt và đổi cụm. Chi phí {cost}.',
		'assign.none': 'Vòng {r}, gán lại: không điểm nào có tâm gần hơn ngặt. Lloyd dừng sau {r} vòng với chi phí {cost}.',
		done: 'Chi phí cuối {cost}; cách chia tốt nhất của các điểm này có chi phí {opt}. {verdict}',
		cap: 'Đã đạt giới hạn {r} vòng với chi phí {cost} (cách chia tốt nhất có chi phí {opt}).',
	},
};

const verdicts = {
	en: { opt: 'Here Lloyd found an optimum.', local: 'Lloyd stopped at a local optimum, not the best partition.' },
	vi: { opt: 'Lần này Lloyd tìm được tối ưu.', local: 'Lloyd dừng ở một tối ưu cục bộ, không phải cách chia tốt nhất.' },
};

export const kErrors: Messages = {
	en: { ...geoErrors.en, k: 'k must be 1, 2 or 3, and at most the number of points.', rounds: 'Rounds must be a whole number from 1 to 10.' },
	vi: { ...geoErrors.vi, k: 'k phải là 1, 2 hoặc 3 và không vượt quá số điểm.', rounds: 'Số vòng phải là số nguyên từ 1 đến 10.' },
};

export const K_EXAMPLE: KInput = {
	pts: [
		[-7, 4],
		[-6, 5],
		[5, -4],
		[-5, 3],
		[-4, 5],
		[4, -5],
		[6, -3],
		[1, 6],
		[2, 7],
		[3, 5],
	],
	k: 3,
	maxRounds: 10,
};

/** The stuck rectangle: the first two points are the left corners, so the split is top / bottom. */
export const K_STUCK: KInput = {
	pts: [
		[-6, 1],
		[-6, -1],
		[6, 1],
		[6, -1],
	],
	k: 2,
	maxRounds: 10,
};

export function* kmeansSteps(inp: KInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = kText[lang];
	const line = lineFinder(LLOYD_CODE);
	const L = { init: line('vector<int> assign(n, 0);'), update: line('for (int j = 0; j < d; ++j) centers[c][j] = sum[c][j] / cnt[c];'), assign: line('assign[i] = c, moved = true;'), stop: line('if (!moved) break;') };
	const run = lloydRun(inp);
	const opt = kmeansOptimum(inp.pts, inp.k);
	const frame = (s: KState, prev?: KState): GeoFrame => {
		const segments: GSegment[] = inp.pts.map((p, i) => ({ a: p, b: s.centers[s.assign[i]], mark: CLUSTER[s.assign[i]], dashed: true }));
		if (prev && s.phase === 'update') prev.centers.forEach((c, j) => segments.push({ a: c, b: s.centers[j], mark: 'active', arrow: true }));
		const points: GPoint[] = inp.pts.map((at, i) => ({ at, mark: s.moved.includes(i) ? 'active' : CLUSTER[s.assign[i]] }));
		s.centers.forEach((c, j) => points.push({ at: c, mark: 'active', label: `c${j + 1}`, dir: 'sw' }));
		return {
			scene: { points, segments },
			stats: [
				{ label: t.round, value: s.round },
				{ label: t.cost, value: r3(s.cost) },
				...s.centers.map((c, j) => ({ label: `c${j + 1}`, value: `(${r3(c[0])}, ${r3(c[1])})` })),
			],
			legend: [...CLUSTER.slice(0, inp.k).map((m, j) => ({ mark: m, label: `${t.cluster} ${j + 1}` })), { mark: 'active', label: t.center }, ...(s.moved.length ? [{ mark: 'active' as const, label: t.moved }] : [])],
		};
	};
	const st = run.states;
	yield { state: frame(st[0]), line: L.init, msg: 'init', vars: { round: 0, cost: r3(st[0].cost) }, args: { k: inp.k, cost: r3(st[0].cost) } };
	for (let i = 1; i < st.length; i++) {
		const s = st[i];
		const args = { r: s.round, cost: r3(s.cost), m: s.moved.length };
		if (s.phase === 'update') yield { state: frame(s, st[i - 1]), line: L.update, msg: 'update', vars: { round: s.round, cost: r3(s.cost) }, args };
		else yield { state: frame(s), line: s.moved.length ? L.assign : L.stop, msg: s.moved.length ? 'assign' : 'assign.none', vars: { round: s.round, cost: r3(s.cost), moved: s.moved.length }, args };
	}
	const last = st[st.length - 1];
	const isOpt = last.cost <= opt + 1e-9;
	if (run.converged)
		yield { state: frame(last), line: L.stop, msg: 'done', vars: { cost: r3(last.cost) }, args: { cost: r3(last.cost), opt: r3(opt), verdict: verdicts[lang][isOpt ? 'opt' : 'local'] } };
	else yield { state: frame(last), line: L.stop, msg: 'cap', vars: { cost: r3(last.cost) }, args: { r: run.rounds, cost: r3(last.cost), opt: r3(opt) } };
}

function parseKmeans(raw: Record<string, string>): ParseResult<KInput> {
	const p = parsePoints(raw.p ?? '', 1, 10);
	if (!p.ok) return p;
	const k = parseNumbers(raw.k ?? '');
	if (!k || k.length !== 1 || !Number.isInteger(k[0]) || k[0] < 1 || k[0] > 3 || k[0] > p.value.length) return { ok: false, error: 'k' };
	const r = parseNumbers(raw.r ?? '');
	if (!r || r.length !== 1 || !Number.isInteger(r[0]) || r[0] < 1 || r[0] > 10) return { ok: false, error: 'rounds' };
	return { ok: true, value: { pts: p.value, k: k[0], maxRounds: r[0] } };
}

export const kmeansDemo: EngineDemo<KInput, GeoFrame> = {
	id: 'kmeans',
	code: LLOYD_CODE,
	messages: kMessages,
	errors: kErrors,
	fields: [
		{ key: 'p', label: { en: 'Points (the first k are the start centers)', vi: 'Các điểm (k điểm đầu là tâm ban đầu)' }, hint: { en: 'pairs "x y", 1–10 points, -9..9', vi: 'các cặp "x y", 1–10 điểm, -9..9' } },
		{ key: 'k', label: { en: 'k', vi: 'k' }, hint: { en: '1–3', vi: '1–3' }, size: 'narrow' },
		{ key: 'r', label: { en: 'Max rounds', vi: 'Số vòng tối đa' }, hint: { en: '1–10', vi: '1–10' }, size: 'narrow' },
	],
	example: K_EXAMPLE,
	random: (rnd) => {
		const k = randInt(rnd, 2, 3);
		const centers: Pt[] = Array.from({ length: k }, () => [randInt(rnd, -6, 6), randInt(rnd, -6, 6)] as Pt);
		const pts: Pt[] = [];
		for (let i = 0; i < 9; i++) {
			const c = centers[randInt(rnd, 0, k - 1)];
			pts.push([Math.max(-9, Math.min(9, c[0] + randInt(rnd, -2, 2))), Math.max(-9, Math.min(9, c[1] + randInt(rnd, -2, 2)))]);
		}
		return { pts, k, maxRounds: 10 };
	},
	format: (v) => ({ p: fmtPts(v.pts), k: String(v.k), r: String(v.maxRounds) }),
	parse: parseKmeans,
	run: (v, lang) => kmeansSteps(v, lang),
};
