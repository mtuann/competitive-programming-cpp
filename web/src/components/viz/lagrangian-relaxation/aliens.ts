/**
 * Lagrangian Relaxation page: aliens_max + relaxed_nonadjacent of templates/dp/aliens-trick-nonadjacent-max.cpp
 * on the geometry engine.
 *
 * The reader types weights and k. The demo draws the points (k, f(k)) (computed by the O(nk) DP for the
 * picture only; the algorithm never sees them), then one step per binary-search probe: the line of slope λ
 * through the best point(s) of f(k) − λk, the count the relaxed DP returns (ties: the larger count), and how
 * lo / hi move. The last step adds λ·k back. k is drawn stretched by `sx` (the grid is off, labels give numbers).
 */
import template from '../../../../../templates/dp/aliens-trick-nonadjacent-max.cpp?raw';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseIntList, type EngineDemo, type Chip } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt, LegendItem, Stat } from '../engines/geometry/types';

export const ALIENS_CODE = extractBlock(template, '// Largest lambda in [lo, hi)', '// Every item taken');

export interface Input {
	w: number[];
	k: number;
}

/* ------------------------------------------------------------------ the template, in TypeScript */

export interface Relaxed {
	value: number;
	count: number;
}

export const better = (a: Relaxed, b: Relaxed) => (a.value !== b.value ? a.value > b.value : a.count > b.count);

/** relaxed_nonadjacent: max of (sum of taken) − λ·(number taken), no two adjacent; the larger count on ties. */
export function relaxed(w: number[], lam: number): Relaxed {
	let skip: Relaxed = { value: 0, count: 0 };
	let take: Relaxed = { value: -Infinity, count: 0 };
	for (const x of w) {
		const t = { value: skip.value + x - lam, count: skip.count + 1 };
		skip = better(skip, take) ? skip : take;
		take = t;
	}
	return better(skip, take) ? skip : take;
}

/** The (skip, take) pairs after every item: the trace printed on the page. */
export function relaxedTrace(w: number[], lam: number): { skip: Relaxed; take: Relaxed }[] {
	let skip: Relaxed = { value: 0, count: 0 };
	let take: Relaxed = { value: -Infinity, count: 0 };
	const out: { skip: Relaxed; take: Relaxed }[] = [];
	for (const x of w) {
		const t = { value: skip.value + x - lam, count: skip.count + 1 };
		skip = better(skip, take) ? skip : take;
		take = t;
		out.push({ skip: { ...skip }, take: { ...take } });
	}
	return out;
}

/** f(0..M): exactly k non-adjacent items, O(nk) (the brute force; for the picture and the tests). */
export function exactAll(w: number[]): number[] {
	const n = w.length;
	const M = Math.ceil(n / 2);
	const NEG = -Infinity;
	let skip = Array<number>(M + 1).fill(NEG);
	let take = Array<number>(M + 1).fill(NEG);
	skip[0] = 0;
	for (let i = 0; i < n; i++) {
		const ns = skip.map((v, j) => Math.max(v, take[j]));
		const nt = skip.map((_, j) => (j > 0 && skip[j - 1] > NEG ? skip[j - 1] + w[i] : NEG));
		skip = ns;
		take = nt;
	}
	return skip.map((v, j) => Math.max(v, take[j]));
}

export const searchRange = (w: number[]) => {
	const s = w.reduce((a, x) => a + Math.abs(x), 0);
	return { lo: -2 * s - 1, hi: s + 1 };
};

export interface Probe {
	lam: number;
	g: number;
	count: number;
	up: boolean; // count >= k: lo = mid
	lo: number;
	hi: number;
}

/** aliens_max on the instance: every probe and the answer. */
export function search(inp: Input): { probes: Probe[]; lam: number; g: number; answer: number } {
	let { lo, hi } = searchRange(inp.w);
	const probes: Probe[] = [];
	while (lo + 1 < hi) {
		const mid = lo + Math.floor((hi - lo) / 2);
		const r = relaxed(inp.w, mid);
		const up = r.count >= inp.k;
		if (up) lo = mid;
		else hi = mid;
		probes.push({ lam: mid, g: r.value, count: r.count, up, lo, hi });
	}
	const r = relaxed(inp.w, lo);
	return { probes, lam: lo, g: r.value, answer: r.value + lo * inp.k };
}

/* ------------------------------------------------------------------ input */

export const EXAMPLE: Input = { w: [3, 4, 5, 5, 6, 5], k: 2 };

export function parseInput(raw: Record<string, string>): { ok: true; value: Input } | { ok: false; error: string } {
	const w = parseIntList(raw.w ?? '', { min: 0, max: 9, maxCount: 10 });
	if (!w.ok) return w;
	const ks = (raw.k ?? '').trim();
	if (!/^-?\d+$/.test(ks)) return { ok: false, error: 'k' };
	const k = Number(ks);
	if (k < 0 || k > Math.ceil(w.value.length / 2)) return { ok: false, error: 'k' };
	return { ok: true, value: { w: w.value, k } };
}

export const formatInput = (inp: Input) => ({ w: inp.w.join(' '), k: String(inp.k) });

/* ------------------------------------------------------------------ demo */

export const messages: Messages = {
	en: {
		table: 'The points (k, f(k)) for k = 0..{M}: f = {f}, slopes {d}. The slopes never grow, so f is concave. They are drawn only to watch the search: the algorithm never computes them (that is the O(nk) DP it avoids). Search the largest λ with count ≥ {k} in [{lo}, {hi}).',
		up: 'λ = {lam}: the relaxed DP returns g = {g} with count {cnt} (the line of slope {lam} touches f at k = {opt}). count ≥ {k}, so the penalty can still grow: lo = {lam}. Now [{lo}, {hi}).',
		upTie: 'λ = {lam}: several k tie (k = {opt}); the DP keeps the larger count {cnt} with g = {g}. count ≥ {k}: lo = {lam}. Now [{lo}, {hi}).',
		down: 'λ = {lam}: the relaxed DP returns g = {g} with count {cnt} (the line touches at k = {opt}). count < {k}: the penalty is too high, hi = {lam}. Now [{lo}, {hi}).',
		downTie: 'λ = {lam}: several k tie (k = {opt}); even the larger count {cnt} is below {k}: hi = {lam}. Now [{lo}, {hi}).',
		answer: 'lo + 1 = hi: λ = {lam} = d_{k}, the largest penalty with count ≥ {k}. k = {k} is among the optima (k = {opt}), so f({k}) = g + λ·k = {g} + {lam}·{k} = {ans}. {probes} probes of an O(n) DP instead of the O(nk) table.',
	},
	vi: {
		table: 'Các điểm (k, f(k)) với k = 0..{M}: f = {f}, hệ số góc {d}. Hệ số góc không bao giờ tăng, nên f lõm. Chúng được vẽ chỉ để quan sát việc tìm kiếm: thuật toán không bao giờ tính chúng (đó là QHĐ O(nk) mà nó tránh). Tìm λ lớn nhất có count ≥ {k} trong [{lo}, {hi}).',
		up: 'λ = {lam}: QHĐ nới lỏng trả về g = {g} với count {cnt} (đường thẳng hệ số góc {lam} chạm f tại k = {opt}). count ≥ {k}, nên còn tăng phạt được: lo = {lam}. Giờ là [{lo}, {hi}).',
		upTie: 'λ = {lam}: nhiều k cùng tối ưu (k = {opt}); QHĐ giữ count lớn hơn là {cnt} với g = {g}. count ≥ {k}: lo = {lam}. Giờ là [{lo}, {hi}).',
		down: 'λ = {lam}: QHĐ nới lỏng trả về g = {g} với count {cnt} (đường thẳng chạm tại k = {opt}). count < {k}: phạt quá cao, hi = {lam}. Giờ là [{lo}, {hi}).',
		downTie: 'λ = {lam}: nhiều k cùng tối ưu (k = {opt}); ngay cả count lớn hơn là {cnt} cũng nhỏ hơn {k}: hi = {lam}. Giờ là [{lo}, {hi}).',
		answer: 'lo + 1 = hi: λ = {lam} = d_{k}, mức phạt lớn nhất có count ≥ {k}. k = {k} nằm trong các điểm tối ưu (k = {opt}), nên f({k}) = g + λ·k = {g} + {lam}·{k} = {ans}. {probes} lần thử một QHĐ O(n) thay cho bảng O(nk).',
	},
};

export const aliensErrors: Messages = {
	en: {
		empty: 'Enter at least one weight.',
		count: 'Use at most 10 weights.',
		integer: 'Weights must be whole numbers.',
		range: 'Keep every weight between 0 and 9.',
		k: 'k must be a whole number from 0 to ⌈n / 2⌉.',
	},
	vi: {
		empty: 'Bạn cần nhập ít nhất một trọng số.',
		count: 'Bạn dùng tối đa 10 trọng số.',
		integer: 'Trọng số phải là số nguyên.',
		range: 'Bạn giữ mỗi trọng số trong khoảng 0 đến 9.',
		k: 'k phải là số nguyên từ 0 đến ⌈n / 2⌉.',
	},
};

const UI = {
	en: { f: 'f(k): best sum of exactly k picks', line: 'line of slope λ through the best points', opt: 'optima of f(k) − λk', kept: 'count returned (larger on ties)', d: 'slopes d_k = f(k) − f(k−1)', ans: 'f(k) for the asked k' },
	vi: { f: 'f(k): tổng lớn nhất của đúng k phần tử', line: 'đường thẳng hệ số góc λ qua các điểm tốt nhất', opt: 'các điểm tối ưu của f(k) − λk', kept: 'count được trả về (lớn hơn khi hòa)', d: 'hệ số góc d_k = f(k) − f(k−1)', ans: 'f(k) với k cần tìm' },
} satisfies Record<Lang, Record<string, string>>;

const line = lineFinder(ALIENS_CODE);
export const LN = {
	mid: line('long long mid = lo + (hi - lo) / 2;'),
	up: line('if (solve(mid).count >= k) lo = mid;'),
	down: line('else hi = mid;'),
	ret: line('return solve(lo).value'),
};

/** The ks reaching max of f(k) − λk. */
export function optima(f: number[], lam: number): number[] {
	const vals = f.map((v, k) => v - lam * k);
	const best = Math.max(...vals);
	return vals.flatMap((v, k) => (v === best ? [k] : []));
}

function geometry(f: number[]) {
	const M = f.length - 1;
	const lo = Math.min(...f);
	const hi = Math.max(...f);
	const sx = Math.max(1, (hi - lo) / Math.max(M, 1));
	return { M, sx, view: { x: [-0.6 * sx, (M + 0.6) * sx] as [number, number], y: [lo - 0.25 * (hi - lo) - 1, hi + 0.25 * (hi - lo) + 1] as [number, number] } };
}

export function frame(inp: Input, f: number[], lang: Lang, at: { lam?: number; count?: number; final?: boolean; lo: number; hi: number }): GeoFrame {
	const t = UI[lang];
	const { M, sx, view } = geometry(f);
	const P = (k: number): Pt => [k * sx, f[k]];
	const opt = at.lam === undefined ? [] : optima(f, at.lam);
	const points: GPoint[] = f.map((v, k) => {
		let mark: GPoint['mark'] = 'visited';
		if (at.final && k === inp.k) mark = 'done';
		else if (k === at.count) mark = 'active';
		else if (opt.includes(k)) mark = 'candidate';
		return { at: P(k), label: `k=${k}: ${v}`, mark, dir: k === 0 ? 'se' : 'n' };
	});
	const segments: GSegment[] = [];
	for (let k = 0; k + 1 <= M; k++) segments.push({ a: P(k), b: P(k + 1), mark: 'muted' });
	if (at.lam !== undefined) {
		const lam = at.lam;
		const g = f[opt[0]] - lam * opt[0];
		const y = (k: number) => g + lam * k;
		const k0 = -0.6;
		const k1 = M + 0.6;
		segments.push({ a: [k0 * sx, y(k0)], b: [k1 * sx, y(k1)], mark: at.final ? 'done' : 'active', dashed: !at.final, label: `λ = ${lam}` });
	}
	const legend: LegendItem[] = [{ mark: 'visited', label: t.f }];
	if (at.lam !== undefined) legend.push({ mark: at.final ? 'done' : 'active', label: t.line }, { mark: 'candidate', label: t.opt });
	if (at.count !== undefined && !at.final) legend.push({ mark: 'active', label: t.kept });
	if (at.final) legend.push({ mark: 'done', label: t.ans });
	const slopes: Chip[] = f.slice(1).map((v, i) => ({ text: String(v - f[i]), sub: `d${i + 1}`, mark: at.final && i + 1 === inp.k ? 'done' : undefined }));
	const stats: Stat[] = [
		{ label: 'lo', value: at.lo },
		{ label: 'hi', value: at.hi },
	];
	if (at.lam !== undefined) stats.unshift({ label: 'λ', value: at.lam, mark: 'active' }, { label: 'count', value: at.count ?? '' });
	return {
		scene: { polygons: [], segments, points, view, grid: false },
		panels: [{ title: t.d, items: slopes, empty: '∅' }],
		stats,
		legend,
	};
}

export function* aliensSteps(inp: Input, lang: Lang): Generator<Step<GeoFrame>> {
	const f = exactAll(inp.w);
	const r0 = searchRange(inp.w);
	const d = f.slice(1).map((v, i) => v - f[i]);
	yield { state: frame(inp, f, lang, r0), msg: 'table', args: { M: f.length - 1, f: f.join(', '), d: d.length ? d.join(', ') : '∅', k: inp.k, lo: r0.lo, hi: r0.hi } };
	const s = search(inp);
	for (const p of s.probes) {
		const opt = optima(f, p.lam);
		const tie = opt.length > 1;
		const msg = p.up ? (tie ? 'upTie' : 'up') : tie ? 'downTie' : 'down';
		yield {
			state: frame(inp, f, lang, { lam: p.lam, count: p.count, lo: p.lo, hi: p.hi }),
			line: p.up ? LN.up : LN.down,
			msg,
			vars: { lo: p.lo, hi: p.hi, mid: p.lam },
			args: { lam: p.lam, g: p.g, cnt: p.count, opt: opt.join(', '), k: inp.k, lo: p.lo, hi: p.hi },
		};
	}
	const opt = optima(f, s.lam);
	yield {
		state: frame(inp, f, lang, { lam: s.lam, count: relaxed(inp.w, s.lam).count, final: true, lo: s.lam, hi: s.lam + 1 }),
		line: LN.ret,
		msg: 'answer',
		vars: { lo: s.lam },
		args: { lam: s.lam, k: inp.k, opt: opt.join(', '), g: s.g, ans: s.answer, probes: s.probes.length },
	};
}

export const aliensDemo: EngineDemo<Input, GeoFrame> = {
	id: 'aliens',
	code: ALIENS_CODE,
	messages,
	errors: aliensErrors,
	fields: [
		{ key: 'w', label: { en: 'Weights', vi: 'Trọng số' }, hint: { en: 'integers 0–9, up to 10', vi: 'số nguyên 0–9, tối đa 10' } },
		{ key: 'k', label: { en: 'k', vi: 'k' }, size: 'narrow' },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const n = 2 + Math.floor(rnd() * 7);
		const w = Array.from({ length: n }, () => Math.floor(rnd() * 10));
		return { w, k: Math.floor(rnd() * (Math.ceil(n / 2) + 1)) };
	},
	format: formatInput,
	parse: parseInput,
	run: (inp, lang) => aliensSteps(inp, lang),
};
