/**
 * Ternary search page model (array-pointers engine): two demos that run the template's own functions
 * `ternary_min` and `slope_min` (templates/foundations/ternary-search.cpp) on a function given by its values
 * f(1..n), plus the cost function of the motivating problem (Codeforces 439D Devu and his Brother).
 * Colours follow viz/GUIDE.md: the window [lo, hi] is `range`, the probes are `active`, discarded points `muted`,
 * the answer `done`; a true minimum that the search threw away is `bad`.
 */
import template from '../../../../../templates/foundations/ternary-search.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const TERNARY_CODE = extractBlock(template, 'long long ternary_min(');
export const SLOPE_CODE = extractBlock(template, 'long long slope_min(');

/* ------------------------------------------------------------------ the motivating problem */

/** Operations so that min(a) >= x >= max(b): raise every a_i below x, lower every b_i above x. */
export function devuCost(a: number[], b: number[], x: number): number {
	let cost = 0;
	for (const v of a) if (v < x) cost += x - v;
	for (const v of b) if (v > x) cost += v - x;
	return cost;
}

/** The answer by brute force over every x in [1, max value]. */
export function devuBrute(a: number[], b: number[]): number {
	const hi = Math.max(1, ...a, ...b);
	let best = Infinity;
	for (let x = 1; x <= hi; x++) best = Math.min(best, devuCost(a, b, x));
	return best;
}

export const EXAMPLE_A = [2, 9, 10];
export const EXAMPLE_B = [5, 6, 12];
/** f(1..12) of the worked example. */
export const EXAMPLE_F = Array.from({ length: 12 }, (_, i) => devuCost(EXAMPLE_A, EXAMPLE_B, i + 1));
/** The plateau counterexample: unimodal (never rises then falls) but not convex. */
export const PLATEAU_F = [1, 3, 3, 3, 3, 3, 3, 5];

/* ------------------------------------------------------------------ plain runs (for tests and tables) */

export interface Probe {
	lo: number;
	hi: number;
	m1: number;
	m2: number;
	f1: number;
	f2: number;
	/** which side was cut: 'right' (hi = m2 - 1) or 'left' (lo = m1 + 1) */
	cut: 'right' | 'left';
}

/** ternary_min on x in [lo, hi] exactly as the template runs it; returns probes, the answer and the number of f calls. */
export function ternaryRun(lo: number, hi: number, f: (x: number) => number) {
	const probes: Probe[] = [];
	let calls = 0;
	const F = (x: number) => (calls++, f(x));
	while (hi - lo > 2) {
		const m1 = lo + Math.floor((hi - lo) / 3);
		const m2 = hi - Math.floor((hi - lo) / 3);
		const f1 = F(m1);
		const f2 = F(m2);
		const cut = f1 < f2 ? 'right' : 'left';
		probes.push({ lo, hi, m1, m2, f1, f2, cut });
		if (cut === 'right') hi = m2 - 1;
		else lo = m1 + 1;
	}
	const window: [number, number] = [lo, hi];
	let best = lo;
	for (let x = lo + 1; x <= hi; x++) if (F(x) < F(best)) best = x;
	return { probes, window, best, calls };
}

/** slope_min on [lo, hi] exactly as the template runs it. */
export function slopeRun(lo: number, hi: number, f: (x: number) => number) {
	let l = lo - 1;
	let r = hi;
	let calls = 0;
	const F = (x: number) => (calls++, f(x));
	const mids: number[] = [];
	while (r - l > 1) {
		const mid = l + Math.floor((r - l) / 2);
		mids.push(mid);
		if (F(mid) <= F(mid + 1)) r = mid;
		else l = mid;
	}
	return { mids, best: r, calls };
}

/** Worst-case number of f calls of ternary_min / slope_min on a range of R integers (BigInt: R may be 1e18). */
export function worstCalls(R: bigint) {
	// The state of ternary_min is only the window length L = hi - lo + 1; take the worse branch, memoised on L.
	const memo = new Map<bigint, { it: number; calls: number }>();
	const go = (L: bigint): { it: number; calls: number } => {
		if (L <= 3n) return { it: 0, calls: 2 * Number(L - 1n) };
		const hit = memo.get(L);
		if (hit) return hit;
		const k = (L - 1n) / 3n; // (hi - lo) / 3
		const right = L - k - 1n; // hi = m2 - 1 keeps [lo, m2 - 1]; lo = m1 + 1 keeps [m1 + 1, hi]: both have L - k - 1 points
		const sub = go(right);
		const out = { it: sub.it + 1, calls: sub.calls + 2 };
		memo.set(L, out);
		return out;
	};
	const t = go(R);
	let slopeIt = 0;
	for (let d = R; d > 1n; d = (d + 1n) / 2n) slopeIt++; // r - l = R; the larger half has ceil(d / 2)
	return { ternaryIterations: t.it, ternary: t.calls, slopeIterations: slopeIt, slope: 2 * slopeIt };
}

/* ------------------------------------------------------------------ shared frame pieces */

const T = {
	en: {
		row: 'f(x), x = 1..{n}',
		window: 'window [lo, hi]: a minimum is inside',
		probe: 'probe, being compared',
		dropped: 'discarded',
		best: 'returned minimum',
		lost: 'true minimum, wrongly discarded',
		calls: 'calls of f',
		slope: 'f(x) ≤ f(x+1) ?',
	},
	vi: {
		row: 'f(x), x = 1..{n}',
		window: 'cửa sổ [lo, hi]: có một điểm nhỏ nhất bên trong',
		probe: 'điểm thử, đang được so sánh',
		dropped: 'đã loại',
		best: 'điểm nhỏ nhất được trả về',
		lost: 'điểm nhỏ nhất thật, bị loại nhầm',
		calls: 'số lần gọi f',
		slope: 'f(x) ≤ f(x+1) ?',
	},
} satisfies Record<Lang, Record<string, string>>;

const put = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k]));

function trueMinima(f: number[]): number[] {
	const m = Math.min(...f);
	return f.map((v, i) => (v === m ? i + 1 : -1)).filter((x) => x > 0);
}

interface FrameOpts {
	lo: number;
	hi: number;
	probes?: number[];
	best?: number;
	final?: boolean;
	pointers: { at: number; label: string; mark?: Mark }[];
	subs?: (string | undefined)[];
	calls: number;
	extraStats?: { label: string; value: string | number }[];
}

function frameOf(f: number[], lang: Lang, o: FrameOpts): ApFrame {
	const t = T[lang];
	const marks: Record<number, Mark | undefined> = {};
	const minima = trueMinima(f);
	for (let x = 1; x <= f.length; x++) marks[x - 1] = x >= o.lo && x <= o.hi ? 'range' : 'muted';
	for (const x of o.probes ?? []) marks[x - 1] = 'active';
	let lost = false;
	if (o.final && o.best !== undefined) {
		for (let x = 1; x <= f.length; x++) marks[x - 1] = 'muted';
		marks[o.best - 1] = 'done';
		if (f[o.best - 1] !== Math.min(...f)) {
			lost = true;
			for (const x of minima) marks[x - 1] = 'bad';
		}
	}
	const legend: ApFrame['legend'] = o.final
		? [{ mark: 'done', label: t.best }, ...(lost ? [{ mark: 'bad' as Mark, label: t.lost }] : []), { mark: 'muted', label: t.dropped }]
		: [
				{ mark: 'range', label: t.window },
				{ mark: 'active', label: t.probe },
				{ mark: 'muted', label: t.dropped },
			];
	return {
		rows: [
			{
				title: put(t.row, { n: f.length }),
				values: [...f],
				marks,
				indexBase: 1,
				subs: o.subs,
				pointers: o.pointers.map((p) => ({ ...p, at: p.at - 1 })),
			},
		],
		stats: [{ label: 'lo', value: o.lo }, { label: 'hi', value: o.hi }, ...(o.extraStats ?? []), { label: t.calls, value: o.calls }],
		legend,
	};
}

const F_FIELD = {
	key: 'f',
	label: { en: 'f(1), f(2), …', vi: 'f(1), f(2), …' },
	hint: { en: '1–16 integers in -999..999', vi: '1–16 số nguyên trong -999..999' },
};

function parseF(raw: Record<string, string>) {
	return parseIntList(raw.f ?? '', { min: -999, max: 999, maxCount: 16 });
}

/** A random convex sequence: sorted random slopes (plateaus allowed), 8–14 values. */
function randomConvex(rnd: () => number): number[] {
	const n = randInt(rnd, 8, 14);
	const slopes = Array.from({ length: n - 1 }, () => randInt(rnd, -5, 5)).sort((x, y) => x - y);
	const f = [randInt(rnd, 10, 40)];
	for (const d of slopes) f.push(f[f.length - 1] + d);
	return f;
}

/* ------------------------------------------------------------------ demo 1: ternary_min */

export const ternaryMessages: Messages = {
	en: {
		init: 'Find the smallest f(x) for x in [{lo}, {hi}]. Invariant: some minimum point always stays inside [lo, hi].',
		probe: 'The window [{lo}, {hi}] has {len} points, so cut it in thirds: m1 = {m1}, m2 = {m2}. Compare f(m1) = {f1} with f(m2) = {f2}.',
		'cut.right': 'f(m1) = {f1} < f(m2) = {f2}: from m2 on, f never comes back down, so every x ≥ {m2} is worse than m1. hi = m2 - 1 = {hi}.',
		'cut.left': 'f(m1) = {f1} > f(m2) = {f2}: up to m1, f only falls, so every x ≤ {m1} is worse than m2. lo = m1 + 1 = {lo}.',
		'cut.equal': 'f(m1) = f(m2) = {f1}: for a convex f a minimum lies in [m1, m2], and m2 is as good as m1, so dropping every x ≤ {m1} is safe. lo = m1 + 1 = {lo}.',
		scan: 'Only {len} points are left (hi - lo ≤ 2): stop cutting and compare them one by one. Start with best = lo = {lo}.',
		'scan.better': 'x = {x}: f(x) = {fx} < f(best) = {fb}, so best = {x}.',
		'scan.keep': 'x = {x}: f(x) = {fx} is not smaller than f(best) = {fb}; best stays {best}.',
		done: 'Done: f({best}) = {fb} after {calls} calls of f.',
		'done.wrong': 'Returned f({best}) = {fb}, but the true minimum is {fmin} at x = {where}: f has a plateau away from its minimum, and an equal comparison threw the minimum away.',
	},
	vi: {
		init: 'Tìm f(x) nhỏ nhất với x trong [{lo}, {hi}]. Bất biến: luôn có một điểm nhỏ nhất nằm trong [lo, hi].',
		probe: 'Cửa sổ [{lo}, {hi}] có {len} điểm, nên chia làm ba: m1 = {m1}, m2 = {m2}. So sánh f(m1) = {f1} với f(m2) = {f2}.',
		'cut.right': 'f(m1) = {f1} < f(m2) = {f2}: từ m2 trở đi f không bao giờ giảm lại, nên mọi x ≥ {m2} đều tệ hơn m1. hi = m2 - 1 = {hi}.',
		'cut.left': 'f(m1) = {f1} > f(m2) = {f2}: tới m1 f chỉ giảm, nên mọi x ≤ {m1} đều tệ hơn m2. lo = m1 + 1 = {lo}.',
		'cut.equal': 'f(m1) = f(m2) = {f1}: với f lồi, có một điểm nhỏ nhất trong [m1, m2], và m2 tốt bằng m1, nên bỏ mọi x ≤ {m1} là an toàn. lo = m1 + 1 = {lo}.',
		scan: 'Chỉ còn {len} điểm (hi - lo ≤ 2): dừng chia và so sánh lần lượt. Bắt đầu với best = lo = {lo}.',
		'scan.better': 'x = {x}: f(x) = {fx} < f(best) = {fb}, nên best = {x}.',
		'scan.keep': 'x = {x}: f(x) = {fx} không nhỏ hơn f(best) = {fb}; best vẫn là {best}.',
		done: 'Xong: f({best}) = {fb} sau {calls} lần gọi f.',
		'done.wrong': 'Trả về f({best}) = {fb}, nhưng giá trị nhỏ nhất thật là {fmin} tại x = {where}: f có một đoạn phẳng nằm xa điểm nhỏ nhất, và một phép so sánh bằng nhau đã loại nhầm điểm nhỏ nhất.',
	},
};

export function* ternarySteps(f: number[], lang: Lang, code = TERNARY_CODE): Generator<Step<ApFrame>> {
	const line = lineFinder(code);
	const L = {
		loop: line('while (hi - lo > 2)'),
		cmp: line('if (f(m1) < f(m2))'),
		right: line('hi = m2 - 1'),
		left: line('lo = m1 + 1'),
		best: line('long long best = lo'),
		scan: line('if (f(x) < f(best))'),
		ret: line('return best'),
	};
	let lo = 1;
	let hi = f.length;
	let calls = 0;
	const F = (x: number) => (calls++, f[x - 1]);
	const ptr = (extra: { at: number; label: string; mark?: Mark }[] = []) => [{ at: lo, label: 'lo' }, ...extra, { at: hi, label: 'hi' }];

	yield { state: frameOf(f, lang, { lo, hi, pointers: ptr(), calls }), line: L.loop, msg: 'init', vars: { lo, hi } };
	while (hi - lo > 2) {
		const m1 = lo + Math.floor((hi - lo) / 3);
		const m2 = hi - Math.floor((hi - lo) / 3);
		const f1 = F(m1);
		const f2 = F(m2);
		const before = { lo, hi };
		yield {
			state: frameOf(f, lang, { lo, hi, probes: [m1, m2], pointers: ptr([{ at: m1, label: 'm1', mark: 'active' }, { at: m2, label: 'm2', mark: 'active' }]), calls }),
			line: L.cmp,
			msg: 'probe',
			vars: { lo, hi, m1, m2, 'f(m1)': f1, 'f(m2)': f2 },
			args: { len: hi - lo + 1, f1, f2 },
		};
		let msg: string;
		if (f1 < f2) (hi = m2 - 1), (msg = 'cut.right');
		else (lo = m1 + 1), (msg = f1 === f2 ? 'cut.equal' : 'cut.left');
		yield {
			state: frameOf(f, lang, { lo, hi, pointers: ptr(), calls }),
			line: msg === 'cut.right' ? L.right : L.left,
			msg,
			vars: { lo, hi, m1, m2 },
			args: { f1, f2, from: before.lo, to: before.hi },
		};
	}
	let best = lo;
	yield {
		state: frameOf(f, lang, { lo, hi, probes: [best], pointers: ptr([{ at: best, label: 'best', mark: 'active' }]), calls }),
		line: L.best,
		msg: 'scan',
		vars: { lo, hi, best },
		args: { len: hi - lo + 1 },
	};
	for (let x = lo + 1; x <= hi; x++) {
		const fx = F(x);
		const fb = F(best);
		const better = fx < fb;
		if (better) best = x;
		yield {
			state: frameOf(f, lang, { lo, hi, probes: [x], pointers: ptr([{ at: x, label: 'x', mark: 'active' }, { at: best, label: 'best' }]), calls }),
			line: L.scan,
			msg: better ? 'scan.better' : 'scan.keep',
			vars: { x, best, 'f(x)': fx },
			args: { fx, fb },
		};
	}
	const fb = f[best - 1];
	const fmin = Math.min(...f);
	const wrong = fb !== fmin;
	yield {
		state: frameOf(f, lang, { lo, hi, best, final: true, pointers: [{ at: best, label: 'best', mark: 'done' }], calls }),
		line: L.ret,
		msg: wrong ? 'done.wrong' : 'done',
		vars: { best, 'f(best)': fb },
		args: { fb, calls, fmin, where: trueMinima(f).join(', ') },
	};
}

export const ternaryDemo: EngineDemo<number[], ApFrame> = {
	id: 'ternary',
	code: TERNARY_CODE,
	messages: ternaryMessages,
	errors: apErrors,
	fields: [F_FIELD],
	example: EXAMPLE_F,
	random: randomConvex,
	format: (f) => ({ f: f.join(' ') }),
	parse: parseF,
	run: (f, lang) => ternarySteps(f, lang),
};

/* ------------------------------------------------------------------ demo 2: slope_min */

export const slopeMessages: Messages = {
	en: {
		init: 'Binary search on the slope. good(x) = "f(x) ≤ f(x+1)" (f stops falling at x). It is false, then true, for a convex f. l = {l} is a virtual bad point, r = {r} a virtual good point.',
		good: 'mid = {mid}: f({mid}) = {f1} ≤ f({mid1}) = {f2}, so f has stopped falling: a minimum is at mid or left of it. r = {mid}.',
		bad: 'mid = {mid}: f({mid}) = {f1} > f({mid1}) = {f2}, so f still falls after mid: the minimum is right of mid. l = {mid}.',
		done: 'r - l = 1: r = {r} is the first x where f stops falling, the leftmost minimum f({r}) = {fr}, after {calls} calls of f.',
		'done.wrong': 'r = {r} with f({r}) = {fr}, but the true minimum is {fmin} at x = {where}: good(x) was not monotone here (f is not convex).',
	},
	vi: {
		init: 'Tìm kiếm nhị phân trên độ dốc. good(x) = "f(x) ≤ f(x+1)" (f thôi giảm tại x). Với f lồi, good sai rồi đúng. l = {l} là điểm sai ảo, r = {r} là điểm đúng ảo.',
		good: 'mid = {mid}: f({mid}) = {f1} ≤ f({mid1}) = {f2}, nên f đã thôi giảm: có một điểm nhỏ nhất tại mid hoặc bên trái. r = {mid}.',
		bad: 'mid = {mid}: f({mid}) = {f1} > f({mid1}) = {f2}, nên sau mid f vẫn giảm: điểm nhỏ nhất ở bên phải mid. l = {mid}.',
		done: 'r - l = 1: r = {r} là x đầu tiên mà f thôi giảm, tức điểm nhỏ nhất trái nhất f({r}) = {fr}, sau {calls} lần gọi f.',
		'done.wrong': 'r = {r} với f({r}) = {fr}, nhưng giá trị nhỏ nhất thật là {fmin} tại x = {where}: ở đây good(x) không đơn điệu (f không lồi).',
	},
};

export function* slopeSteps(f: number[], lang: Lang, code = SLOPE_CODE): Generator<Step<ApFrame>> {
	const line = lineFinder(code);
	const L = { init: line('long long l = lo - 1'), r: line('r = mid;'), l: line('l = mid;'), ret: line('return r;') };
	const t = T[lang];
	const n = f.length;
	let l = 0;
	let r = n;
	let calls = 0;
	const known: (string | undefined)[] = Array(n).fill(undefined);
	const frame = (probe?: number, final = false) => {
		const fr = frameOf(f, lang, {
			lo: l + 1,
			hi: r,
			probes: probe ? [probe, probe + 1] : [],
			best: final ? r : undefined,
			final,
			subs: [...known],
			pointers: final ? [{ at: r, label: 'r', mark: 'done' }] : [...(l >= 1 ? [{ at: l, label: 'l' }] : []), ...(probe ? [{ at: probe, label: 'mid', mark: 'active' as Mark }] : []), { at: r, label: 'r' }],
			calls,
		});
		fr.rows[0].title = `${put(t.row, { n })}; ✓/✗ = ${t.slope}`;
		fr.stats = [{ label: 'l', value: l }, { label: 'r', value: r }, { label: t.calls, value: calls }];
		return fr;
	};
	yield { state: frame(), line: L.init, msg: 'init', vars: { l, r } };
	while (r - l > 1) {
		const mid = l + Math.floor((r - l) / 2);
		const f1 = f[mid - 1];
		const f2 = f[mid];
		calls += 2;
		const good = f1 <= f2;
		known[mid - 1] = good ? '✓' : '✗';
		if (good) r = mid;
		else l = mid;
		yield { state: frame(mid), line: good ? L.r : L.l, msg: good ? 'good' : 'bad', vars: { l, r, mid }, args: { f1, f2, mid1: mid + 1 } };
	}
	const fr = f[r - 1];
	const fmin = Math.min(...f);
	yield {
		state: frame(undefined, true),
		line: L.ret,
		msg: fr === fmin ? 'done' : 'done.wrong',
		vars: { l, r },
		args: { fr, calls, fmin, where: trueMinima(f).join(', ') },
	};
}

export const slopeDemo: EngineDemo<number[], ApFrame> = {
	id: 'slope',
	code: SLOPE_CODE,
	messages: slopeMessages,
	errors: apErrors,
	fields: [F_FIELD],
	example: EXAMPLE_F,
	random: randomConvex,
	format: (f) => ({ f: f.join(' ') }),
	parse: parseF,
	run: (f, lang) => slopeSteps(f, lang),
};
