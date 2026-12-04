/**
 * Model and visualizers of the Numerical Methods page (geometry engine).
 * - newtonDemo runs newton_safe of templates/math/numerical-methods.cpp on f(x) = x^2 - c over the bracket [0, hi]:
 *   each step draws the tangent at x, the bracket, and whether the Newton point was kept or replaced by the midpoint.
 * - simpsonDemo runs adaptive_simpson (adaptive_rec) of the same template on sqrt(x) over [0, 4], sin(x) over [0, pi]
 *   or 1 / (1 + 100 x^2) over [-1, 1]: each step is one call, accepted (|S2 - S1| <= 15 eps) or split.
 * Both follow the C++ line by line; numerical-methods.test.ts asserts every number the page prints.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/math/numerical-methods.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GPolygon, GSegment, Pt } from '../engines/geometry/types';

export const NEWTON_CODE = extractBlock(template, 'double newton_safe(');
export const SIMPSON_CODE = extractBlock(template, 'static double adaptive_rec(');

export const fix = (v: number, d = 6) => Number(v.toFixed(d));
const show = (v: number, d = 6) => String(fix(v, d));

// ---- Newton's method with a bracket ------------------------------------------------------------------------

export interface NewtonInput {
	c: number;
	hi: number;
}
export const NEWTON_EXAMPLE: NewtonInput = { c: 2, hi: 2 };
/** The bracket is too wide on the left of the root, so the first Newton point leaves it. */
export const NEWTON_FALLBACK: NewtonInput = { c: 2, hi: 1.5 };

export type NewtonEvent =
	| { kind: 'newton' | 'bisect'; x: number; fx: number; lo: number; hi: number; next: number; tangentTo: number }
	| { kind: 'done'; x: number; fx: number; lo: number; hi: number; iters: number };

/** newton_safe(f, df, 0, hi) for f(x) = x^2 - c, recording each iteration (same tests and order as the C++). */
export function newtonTrace(q: NewtonInput, iters = 100): NewtonEvent[] {
	const f = (x: number) => x * x - q.c;
	const df = (x: number) => 2 * x;
	let lo = 0;
	let hi = q.hi;
	let flo = f(lo);
	const ev: NewtonEvent[] = [];
	if (flo === 0) return [{ kind: 'done', x: lo, fx: 0, lo, hi, iters: 0 }];
	if (f(hi) === 0) return [{ kind: 'done', x: hi, fx: 0, lo, hi, iters: 0 }];
	let x = (lo + hi) / 2;
	for (let i = 0; i < iters; i++) {
		const fx = f(x);
		if (fx === 0) {
			ev.push({ kind: 'done', x, fx, lo, hi, iters: i });
			return ev;
		}
		if (fx < 0 === flo < 0) (lo = x), (flo = fx);
		else hi = x;
		const d = df(x);
		let next = lo - 1;
		let tangentTo = x;
		if (d !== 0) {
			const step = fx / d;
			if (Math.abs(step) <= 1e-15 * Math.max(1, Math.abs(x))) {
				ev.push({ kind: 'done', x: x - step, fx, lo, hi, iters: i + 1 });
				return ev;
			}
			next = x - step;
			tangentTo = next;
		}
		const inside = next > lo && next < hi;
		if (!inside) next = (lo + hi) / 2;
		ev.push({ kind: inside ? 'newton' : 'bisect', x, fx, lo, hi, next, tangentTo });
		if (hi - lo <= 1e-15 * Math.max(1, Math.abs(x))) {
			ev.push({ kind: 'done', x: next, fx: f(next), lo, hi, iters: i + 1 });
			return ev;
		}
		x = next;
	}
	ev.push({ kind: 'done', x, fx: f(x), lo, hi, iters });
	return ev;
}

const nText = {
	en: { curve: 'y = x² − c', tangent: 'tangent at x: its zero is the Newton point', bracket: 'bracket [lo, hi]: the root is inside', point: 'current x', root: 'root √c', title: 'Newton on x² − c' },
	vi: { curve: 'y = x² − c', tangent: 'tiếp tuyến tại x: nghiệm của nó là điểm Newton', bracket: 'khoảng kẹp [lo, hi]: nghiệm nằm bên trong', point: 'x hiện tại', root: 'nghiệm √c', title: 'Newton trên x² − c' },
} satisfies Record<Lang, Record<string, string>>;

function curve(f: (x: number) => number, a: number, b: number, n = 64): Pt[] {
	return Array.from({ length: n + 1 }, (_, i) => {
		const x = a + ((b - a) * i) / n;
		return [x, f(x)] as Pt;
	});
}

function newtonView(q: NewtonInput) {
	const xs = [0, q.hi, ...newtonTrace(q).flatMap((e) => (e.kind === 'done' ? [e.x] : [e.x, e.tangentTo]))];
	const x0 = Math.min(...xs) - 0.25;
	const x1 = Math.max(...xs) + 0.25;
	return { x: [x0, x1] as [number, number], y: [-q.c - 0.4, Math.min(q.hi * q.hi - q.c, 4) + 0.4] as [number, number] };
}

function* newtonRun(q: NewtonInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = nText[lang];
	const f = (x: number) => x * x - q.c;
	const L = {
		mid: lineOf(NEWTON_CODE, 'double x = (lo + hi) / 2'),
		keep: lineOf(NEWTON_CODE, 'if ((fx < 0) == (flo < 0))'),
		step: lineOf(NEWTON_CODE, 'next = x - step'),
		bis: lineOf(NEWTON_CODE, 'if (!(next > lo && next < hi))'),
		conv: lineOf(NEWTON_CODE, 'return x - step'),
	};
	const view = newtonView(q);
	const top = view.y[1];
	const xmax = Math.sqrt(q.c + top);
	const base = (): { polygons: GPolygon[]; segments: GSegment[] } => ({
		polygons: [{ pts: curve(f, Math.max(view.x[0], 0), Math.min(view.x[1], xmax)), open: true, mark: 'visited' }],
		segments: [],
	});
	const root = Math.sqrt(q.c);
	const history: string[] = [];
	const panels = () => [{ title: 'x', items: history.map((s, k) => ({ text: s, sub: `${k}`, mark: (k === history.length - 1 ? 'active' : undefined) as Mark | undefined })) }];
	const legend = [
		{ mark: 'active' as Mark, label: t.point },
		{ mark: 'candidate' as Mark, label: t.tangent },
		{ mark: 'range' as Mark, label: t.bracket },
	];
	const x0 = q.hi / 2;
	history.push(show(x0));
	yield {
		state: {
			scene: { ...base(), points: [{ at: [x0, f(x0)], label: 'x₀', mark: 'active' }], segments: [{ a: [0, 0], b: [q.hi, 0], mark: 'range', label: '[0, hi]' }], view },
			panels: panels(),
			stats: [{ label: 'x₀', value: show(x0) }],
			legend: [legend[0], legend[2]],
		},
		line: L.mid,
		msg: 'start',
		vars: { c: q.c, hi: q.hi },
		args: { x0: show(x0), root: show(root, 9) },
	};
	let k = 0;
	for (const e of newtonTrace(q)) {
		if (e.kind === 'done') {
			yield {
				state: {
					scene: { ...base(), points: [{ at: [e.x, 0], label: '√c', mark: 'done' }], view },
					panels: panels(),
					stats: [
						{ label: 'x', value: show(e.x, 12), mark: 'done' },
						{ label: lang === 'en' ? 'iterations' : 'số vòng', value: e.iters },
					],
					legend: [{ mark: 'done', label: t.root }],
				},
				line: L.conv,
				msg: 'done',
				vars: {},
				args: { x: show(e.x, 12), iters: e.iters, err: (Math.abs(e.x - root)).toExponential(1) },
			};
			return;
		}
		k++;
		history.push(show(e.next));
		const segs: GSegment[] = [
			{ a: [e.lo, 0], b: [e.hi, 0], mark: 'range', label: `[${show(e.lo, 4)}, ${show(e.hi, 4)}]` },
			{ a: [e.x, e.fx], b: [e.tangentTo, 0], mark: 'candidate', dashed: e.kind === 'bisect' },
		];
		const pts: GPoint[] = [
			{ at: [e.x, e.fx], label: `x${sub(k - 1)}`, mark: 'active' },
			{ at: [e.next, 0], label: `x${sub(k)}`, mark: e.kind === 'bisect' ? 'bad' : 'done', dir: 's' },
		];
		if (e.kind === 'bisect') pts.push({ at: [e.tangentTo, 0], label: '×', mark: 'bad', dir: 'n' });
		yield {
			state: {
				scene: { ...base(), points: pts, segments: segs, view },
				panels: panels(),
				stats: [
					{ label: 'x', value: show(e.x) },
					{ label: 'f(x)', value: show(e.fx) },
					{ label: lang === 'en' ? 'next' : 'tiếp', value: show(e.next), mark: e.kind === 'bisect' ? 'bad' : 'done' },
				],
				legend: e.kind === 'bisect' ? [...legend, { mark: 'bad', label: lang === 'en' ? 'Newton point outside the bracket: midpoint instead' : 'điểm Newton ra ngoài khoảng kẹp: lấy trung điểm' }] : legend,
			},
			line: e.kind === 'bisect' ? L.bis : L.step,
			msg: e.kind,
			vars: { k },
			args: { x: show(e.x), fx: show(e.fx), lo: show(e.lo), hi: show(e.hi), next: show(e.next), newton: show(e.tangentTo), err: Math.abs(e.next - root).toExponential(1) },
		};
	}
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUBS[Number(d)]).join('');

export const newtonMessages: Messages = {
	en: {
		start: 'Solve x² = {c} inside the bracket [0, {hi}]: f(0) < 0 ≤ f({hi}). Start at the midpoint x₀ = {x0}. The root is √{c} = {root}.',
		newton: 'x = {x}, f(x) = {fx}. The bracket shrinks to [{lo}, {hi}]. The tangent meets the axis at {next}, inside the bracket: keep it. Error now {err}.',
		bisect: 'x = {x}, f(x) = {fx}; bracket [{lo}, {hi}]. The tangent meets the axis at {newton}, OUTSIDE the bracket, so take the midpoint {next} instead (one bisection step).',
		done: 'The Newton step is below 10⁻¹⁵·x: stop at x = {x} after {iters} iterations (error {err}).',
	},
	vi: {
		start: 'Giải x² = {c} trong khoảng kẹp [0, {hi}]: f(0) < 0 ≤ f({hi}). Bắt đầu tại trung điểm x₀ = {x0}. Nghiệm là √{c} = {root}.',
		newton: 'x = {x}, f(x) = {fx}. Khoảng kẹp co lại thành [{lo}, {hi}]. Tiếp tuyến cắt trục tại {next}, nằm trong khoảng kẹp: giữ điểm này. Sai số bây giờ {err}.',
		bisect: 'x = {x}, f(x) = {fx}; khoảng kẹp [{lo}, {hi}]. Tiếp tuyến cắt trục tại {newton}, NẰM NGOÀI khoảng kẹp, nên lấy trung điểm {next} thay thế (một bước chia đôi).',
		done: 'Bước Newton nhỏ hơn 10⁻¹⁵·x: dừng tại x = {x} sau {iters} vòng (sai số {err}).',
	},
};

export const newtonErrors: Messages = {
	en: { number: 'Enter two numbers: c and hi.', range: 'Use 0.5 ≤ c ≤ 9 and √c < hi ≤ 10 (the root must be inside [0, hi]).' },
	vi: { number: 'Bạn nhập hai số: c và hi.', range: 'Dùng 0,5 ≤ c ≤ 9 và √c < hi ≤ 10 (nghiệm phải nằm trong [0, hi]).' },
};

export function parseNewton(raw: string): ParseResult<NewtonInput> {
	const tok = raw.trim().split(/[\s,;]+/).filter(Boolean);
	if (tok.length !== 2) return { ok: false, error: 'number' };
	const [c, hi] = tok.map(Number);
	if (!Number.isFinite(c) || !Number.isFinite(hi)) return { ok: false, error: 'number' };
	if (c < 0.5 || c > 9 || hi > 10 || hi <= Math.sqrt(c)) return { ok: false, error: 'range' };
	return { ok: true, value: { c, hi } };
}

export const newtonDemo: EngineDemo<NewtonInput, GeoFrame> = {
	id: 'newton',
	code: NEWTON_CODE,
	messages: newtonMessages,
	errors: newtonErrors,
	fields: [{ key: 'q', label: { en: 'c hi', vi: 'c hi' }, hint: { en: 'solve x² = c in [0, hi]', vi: 'giải x² = c trong [0, hi]' } }],
	example: NEWTON_EXAMPLE,
	random: (rnd) => {
		const c = randInt(rnd, 1, 9);
		const hi = fix(Math.sqrt(c) + randInt(rnd, 1, 40) / 10, 1);
		return { c, hi: Math.min(hi, 10) };
	},
	format: (q) => ({ q: `${q.c} ${q.hi}` }),
	parse: (raw) => parseNewton(raw.q ?? ''),
	run: (q, lang) => newtonRun(q, lang),
};

// ---- adaptive Simpson --------------------------------------------------------------------------------------

export type FnName = 'sqrt' | 'sin' | 'peak';
export interface SimpsonInput {
	fn: FnName;
	k: number; // eps = 10^-k
}
export const SIMPSON_EXAMPLE: SimpsonInput = { fn: 'sqrt', k: 2 };

export const FUNCS: Record<FnName, { f: (x: number) => number; a: number; b: number; exact: number; label: string }> = {
	sqrt: { f: Math.sqrt, a: 0, b: 4, exact: 16 / 3, label: '√x on [0, 4]' },
	sin: { f: Math.sin, a: 0, b: Math.PI, exact: 2, label: 'sin x on [0, π]' },
	peak: { f: (x) => 1 / (1 + 100 * x * x), a: -1, b: 1, exact: 0.2 * Math.atan(10), label: '1/(1 + 100x²) on [−1, 1]' },
};

export interface SimpsonCall {
	a: number;
	b: number;
	eps: number;
	whole: number;
	left: number;
	right: number;
	delta: number;
	accepted: boolean;
	value?: number; // left + right + delta / 15 when accepted
	depth: number;
}

const simpsonRule = (a: number, b: number, fa: number, fm: number, fb: number) => ((b - a) / 6) * (fa + 4 * fm + fb);

/** adaptive_simpson(f, a, b, eps, maxDepth) with every call recorded in order (left subtree first), and the evaluation count. */
export function simpsonTrace(q: SimpsonInput, maxDepth = 50) {
	const { f, a, b } = FUNCS[q.fn];
	let evals = 0;
	const F = (x: number) => (evals++, f(x));
	const calls: SimpsonCall[] = [];
	const rec = (a: number, b: number, eps: number, whole: number, fa: number, fm: number, fb: number, depth: number): number => {
		const m = (a + b) / 2;
		const lm = (a + m) / 2;
		const rm = (m + b) / 2;
		const flm = F(lm);
		const frm = F(rm);
		const left = simpsonRule(a, m, fa, flm, fm);
		const right = simpsonRule(m, b, fm, frm, fb);
		const delta = left + right - whole;
		const call: SimpsonCall = { a, b, eps, whole, left, right, delta, accepted: false, depth: maxDepth - depth };
		calls.push(call);
		if (depth <= 0 || Math.abs(delta) <= 15 * eps) {
			call.accepted = true;
			call.value = left + right + delta / 15;
			return call.value;
		}
		return rec(a, m, eps / 2, left, fa, flm, fm, depth - 1) + rec(m, b, eps / 2, right, fm, frm, fb, depth - 1);
	};
	const fa = F(a);
	const fb = F(b);
	const fm = F((a + b) / 2);
	const total = rec(a, b, 10 ** -q.k, simpsonRule(a, b, fa, fm, fb), fa, fm, fb, maxDepth);
	return { calls, total, evals, exact: FUNCS[q.fn].exact };
}

const sText = {
	en: { curve: 'the integrand', done: 'accepted pieces', active: 'piece being checked', pending: 'still to check' },
	vi: { curve: 'hàm dưới dấu tích phân', done: 'các mảnh đã chấp nhận', active: 'mảnh đang kiểm', pending: 'còn phải kiểm' },
} satisfies Record<Lang, Record<string, string>>;

function* simpsonRun(q: SimpsonInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = sText[lang];
	const { f, a, b } = FUNCS[q.fn];
	const { calls, total, evals, exact } = simpsonTrace(q);
	const ymax = Math.max(...curve(f, a, b).map((p) => p[1]));
	const view = { x: [a - 0.15, b + 0.15] as [number, number], y: [-0.25, ymax + 0.3] as [number, number] };
	const area = (l: number, r: number, mark: Mark): GPolygon => ({ pts: [[l, 0], ...curve(f, l, r, 12), [r, 0]], mark });
	const L = {
		check: lineOf(SIMPSON_CODE, 'double delta = left + right - whole'),
		accept: lineOf(SIMPSON_CODE, 'return left + right + delta / 15'),
		split: lineOf(SIMPSON_CODE, 'return adaptive_rec(f, a, m'),
	};
	const done: [number, number][] = [];
	let sum = 0;
	for (const c of calls) {
		const pending = !c.accepted;
		if (c.accepted) {
			done.push([c.a, c.b]);
			sum += c.value!;
		}
		const m = (c.a + c.b) / 2;
		const samples: GPoint[] = [c.a, (c.a + m) / 2, m, (m + c.b) / 2, c.b].map((x) => ({ at: [x, f(x)] as Pt, mark: 'active' as Mark }));
		yield {
			state: {
				scene: {
					polygons: [
						{ pts: curve(f, a, b), open: true },
						...done.map(([l, r]) => area(l, r, 'done')),
						...(pending ? [area(c.a, c.b, 'active')] : []),
					],
					points: samples,
					segments: [{ a: [c.a, -0.12], b: [c.b, -0.12], mark: c.accepted ? 'done' : 'active' }],
					view,
				},
				stats: [
					{ label: '[a, b]', value: `[${show(c.a, 4)}, ${show(c.b, 4)}]` },
					{ label: '|S₂ − S₁|', value: Math.abs(c.delta).toExponential(2), mark: c.accepted ? 'done' : 'bad' },
					{ label: '15·eps', value: (15 * c.eps).toExponential(2) },
					{ label: 'Σ', value: show(sum, 6), mark: 'done' },
				],
				legend: [
					{ mark: 'done', label: t.done },
					{ mark: 'active', label: t.active },
				],
			},
			line: c.accepted ? L.accept : L.split,
			msg: c.accepted ? 'accept' : 'split',
			vars: {},
			args: {
				a: show(c.a, 4),
				b: show(c.b, 4),
				whole: show(c.whole),
				two: show(c.left + c.right),
				delta: Math.abs(c.delta).toExponential(2),
				tol: (15 * c.eps).toExponential(2),
				value: show(c.value ?? 0),
			},
		};
	}
	yield {
		state: {
			scene: { polygons: [{ pts: curve(f, a, b), open: true }, ...done.map(([l, r]) => area(l, r, 'done'))], view },
			stats: [
				{ label: lang === 'en' ? 'integral' : 'tích phân', value: show(total, 9), mark: 'done' },
				{ label: lang === 'en' ? 'exact' : 'chính xác', value: show(exact, 9) },
				{ label: lang === 'en' ? 'evaluations' : 'số lần gọi f', value: evals },
			],
			legend: [{ mark: 'done', label: t.done }],
		},
		line: L.accept,
		msg: 'done',
		vars: {},
		args: { total: show(total, 9), exact: show(exact, 9), err: Math.abs(total - exact).toExponential(1), evals, pieces: done.length, eps: `1e-${q.k}` },
	};
}

export const simpsonMessages: Messages = {
	en: {
		split: 'On [{a}, {b}]: one parabola gives {whole}, two half parabolas give {two}; |S₂ − S₁| = {delta} > 15·eps = {tol}, so split into halves (each with eps / 2).',
		accept: 'On [{a}, {b}]: |S₂ − S₁| = {delta} ≤ 15·eps = {tol}: accept S₂ + (S₂ − S₁)/15 = {value}.',
		done: 'Total {total} from {pieces} pieces and {evals} evaluations of f (eps = {eps}); the exact value is {exact}, error {err}.',
	},
	vi: {
		split: 'Trên [{a}, {b}]: một parabol cho {whole}, hai nửa parabol cho {two}; |S₂ − S₁| = {delta} > 15·eps = {tol}, nên chia đôi (mỗi nửa với eps / 2).',
		accept: 'Trên [{a}, {b}]: |S₂ − S₁| = {delta} ≤ 15·eps = {tol}: chấp nhận S₂ + (S₂ − S₁)/15 = {value}.',
		done: 'Tổng {total} từ {pieces} mảnh và {evals} lần gọi f (eps = {eps}); giá trị chính xác là {exact}, sai số {err}.',
	},
};

export const simpsonErrors: Messages = {
	en: { fn: 'Function: sqrt, sin or peak.', k: 'eps = 10^-k with k a whole number from 1 to 4.' },
	vi: { fn: 'Hàm: sqrt, sin hoặc peak.', k: 'eps = 10^-k với k là số nguyên từ 1 đến 4.' },
};

export const simpsonDemo: EngineDemo<SimpsonInput, GeoFrame> = {
	id: 'simpson',
	code: SIMPSON_CODE,
	messages: simpsonMessages,
	errors: simpsonErrors,
	fields: [
		{ key: 'fn', label: { en: 'function', vi: 'hàm' }, hint: { en: 'sqrt, sin or peak', vi: 'sqrt, sin hoặc peak' }, size: 'narrow' },
		{ key: 'k', label: { en: 'k (eps = 10^-k)', vi: 'k (eps = 10^-k)' }, hint: { en: '1 to 4', vi: '1 đến 4' }, size: 'narrow' },
	],
	example: SIMPSON_EXAMPLE,
	random: (rnd) => ({ fn: (['sqrt', 'sin', 'peak'] as FnName[])[randInt(rnd, 0, 2)], k: randInt(rnd, 1, 3) }),
	format: (q) => ({ fn: q.fn, k: String(q.k) }),
	parse: (raw) => {
		const fn = (raw.fn ?? '').trim() as FnName;
		if (!(fn in FUNCS)) return { ok: false, error: 'fn' };
		const k = Number((raw.k ?? '').trim());
		if (!Number.isInteger(k) || k < 1 || k > 4) return { ok: false, error: 'k' };
		return { ok: true, value: { fn, k } };
	},
	run: (q, lang) => simpsonRun(q, lang),
};
