/**
 * The annealing of scheduling.cpp on the page's small instance (8 days, 3 types) for the array-pointers engine:
 * one step per iteration, showing the move, delta, the temperature, the chance exp(delta / T) and the decision.
 * The code panel is cut from the kit's solution, so the highlighted lines are the solution's own.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/advanced/heuristic-optimization/scheduling.cpp?raw';
import { extractBlock, lineFinder, parseIntList, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';
import { MINI, anneal, bruteOptimum, greedy, score, type Instance, type SaIter, type SaOptions } from './model';

export const SA_CODE = extractBlock(solution, 'State st(greedy());', 'for (int d = 1; d <= D; ++d) printf', true);

/** The example run of the page: the local optimum 29 at iteration 1, stuck until a worse swap is kept at iteration 16, the optimum 37 at iteration 27. */
export const SA_EXAMPLE: SaOptions = { seed: 25, t0: 10, t1: 0.5, iters: 40 };

const text = {
	en: {
		sched: 'schedule: type held each day',
		sRow: (i: number, c: number) => `s, type ${i + 1} (c = ${c})`,
		best: 'best schedule so far',
		held: 'type held that day',
		keep: 'move kept (not worse)',
		worse: 'move kept although worse',
		undo: 'move rejected (undone)',
		S: 'S',
		bestS: 'best',
		T: 'T',
		delta: 'Δ',
		p: 'e^(Δ/T)',
		u: 'u',
	},
	vi: {
		sched: 'lịch: loại tổ chức mỗi ngày',
		sRow: (i: number, c: number) => `s, loại ${i + 1} (c = ${c})`,
		best: 'lịch tốt nhất đến giờ',
		held: 'loại được tổ chức ngày đó',
		keep: 'giữ bước đi (không tệ hơn)',
		worse: 'giữ bước đi dù tệ hơn',
		undo: 'bỏ bước đi (hoàn tác)',
		S: 'S',
		bestS: 'best',
		T: 'T',
		delta: 'Δ',
		p: 'e^(Δ/T)',
		u: 'u',
	},
};

export const saMessages: Messages = {
	en: {
		start: 'Start from the greedy schedule: S = {S}. The temperature falls from T = {t0} to {t1} over {iters} iterations.',
		up: 'Iteration {k}: day {d} changes from type {p} to type {q}. Δ = {delta} ≥ 0, so the move is kept: S = {S}.',
		upBest: 'Iteration {k}: day {d} changes from type {p} to type {q}. Δ = {delta} ≥ 0, so the move is kept: S = {S}, a new best.',
		upSwap: 'Iteration {k}: days {d1} and {d2} swap types. Δ = {delta} ≥ 0, so the move is kept: S = {S}.',
		upSwapBest: 'Iteration {k}: days {d1} and {d2} swap types. Δ = {delta} ≥ 0, so the move is kept: S = {S}, a new best.',
		worse: 'Iteration {k}: day {d} changes from type {p} to type {q}. Δ = {delta} < 0. At T = {T} the chance to keep it is e^(Δ/T) = {prob}; the random u = {u} is smaller, so the worse schedule is kept: S = {S}.',
		worseSwap: 'Iteration {k}: days {d1} and {d2} swap types. Δ = {delta} < 0. At T = {T} the chance to keep it is e^(Δ/T) = {prob}; the random u = {u} is smaller, so the worse schedule is kept: S = {S}.',
		reject: 'Iteration {k}: day {d} would change from type {p} to type {q}. Δ = {delta} < 0. At T = {T} the chance to keep it is e^(Δ/T) = {prob}, but u = {u} is not smaller: undo it.',
		rejectSwap: 'Iteration {k}: days {d1} and {d2} would swap types. Δ = {delta} < 0. At T = {T} the chance to keep it is e^(Δ/T) = {prob}, but u = {u} is not smaller: undo it.',
		same: 'Iteration {k}: days {d1} and {d2} hold the same type, so there is nothing to swap.',
		done: 'Budget spent. The current schedule has S = {S}; the best one seen has S = {best}, and that is the one to print. (The optimum of this instance is {opt}.)',
	},
	vi: {
		start: 'Bắt đầu từ lịch tham lam: S = {S}. Nhiệt độ giảm từ T = {t0} xuống {t1} trong {iters} vòng lặp.',
		up: 'Vòng {k}: ngày {d} đổi từ loại {p} sang loại {q}. Δ = {delta} ≥ 0 nên giữ bước đi: S = {S}.',
		upBest: 'Vòng {k}: ngày {d} đổi từ loại {p} sang loại {q}. Δ = {delta} ≥ 0 nên giữ bước đi: S = {S}, tốt nhất mới.',
		upSwap: 'Vòng {k}: ngày {d1} và ngày {d2} đổi loại cho nhau. Δ = {delta} ≥ 0 nên giữ bước đi: S = {S}.',
		upSwapBest: 'Vòng {k}: ngày {d1} và ngày {d2} đổi loại cho nhau. Δ = {delta} ≥ 0 nên giữ bước đi: S = {S}, tốt nhất mới.',
		worse: 'Vòng {k}: ngày {d} đổi từ loại {p} sang loại {q}. Δ = {delta} < 0. Ở T = {T}, xác suất giữ là e^(Δ/T) = {prob}; số ngẫu nhiên u = {u} nhỏ hơn nên giữ lịch tệ hơn: S = {S}.',
		worseSwap: 'Vòng {k}: ngày {d1} và ngày {d2} đổi loại cho nhau. Δ = {delta} < 0. Ở T = {T}, xác suất giữ là e^(Δ/T) = {prob}; số ngẫu nhiên u = {u} nhỏ hơn nên giữ lịch tệ hơn: S = {S}.',
		reject: 'Vòng {k}: ngày {d} định đổi từ loại {p} sang loại {q}. Δ = {delta} < 0. Ở T = {T}, xác suất giữ là e^(Δ/T) = {prob}, nhưng u = {u} không nhỏ hơn: hoàn tác.',
		rejectSwap: 'Vòng {k}: ngày {d1} và ngày {d2} định đổi loại cho nhau. Δ = {delta} < 0. Ở T = {T}, xác suất giữ là e^(Δ/T) = {prob}, nhưng u = {u} không nhỏ hơn: hoàn tác.',
		same: 'Vòng {k}: ngày {d1} và ngày {d2} cùng một loại nên không có gì để đổi.',
		done: 'Hết ngân sách. Lịch hiện tại có S = {S}; lịch tốt nhất đã gặp có S = {best}, và đó là lịch cần in ra. (Tối ưu của bộ dữ liệu này là {opt}.)',
	},
};

const fix = (v: number, k: number) => Number(v.toFixed(k));
/** A probability for the text: three decimals, or two significant digits when it is below 0.001. */
export const prob = (p: number) => (p >= 0.001 ? String(fix(p, 3)) : p.toExponential(1));

/** The message key of one iteration. */
export function iterMsg(r: SaIter): string {
	if (r.kind === 'same') return 'same';
	const swap = r.kind === 'swap' ? 'Swap' : '';
	if (r.delta >= 0) return `up${swap}${r.newBest ? 'Best' : ''}`;
	return r.accepted ? `worse${swap}` : `reject${swap}`;
}

/** One frame: the schedule after the decision, the s table, the best schedule; touched days marked by verdict. */
export function saFrame(x: Instance, lang: Lang, t: number[], best: number[], r: SaIter | null, stats: { S: number; best: number }): ApFrame {
	const tx = text[lang];
	const verdict: Mark | undefined = r === null || r.kind === 'same' ? undefined : !r.accepted ? 'bad' : r.delta < 0 ? 'candidate' : 'done';
	const touched = r === null ? [] : r.at.map((d) => d - 1);
	const schedMarks: Record<number, Mark | undefined> = {};
	const subs: (string | undefined)[] = t.map(() => undefined);
	if (r && r.kind === 'change') subs[touched[0]] = r.accepted ? undefined : `→${r.to[0] + 1}`;
	if (r && r.kind === 'swap' && !r.accepted) (subs[touched[0]] = `→${r.to[0] + 1}`), (subs[touched[1]] = `→${r.to[1] + 1}`);
	if (verdict) for (const i of touched) schedMarks[i] = verdict;
	if (r && r.kind === 'same') for (const i of touched) schedMarks[i] = 'muted';
	const rows: ApRow[] = [
		{ title: tx.sched, values: t.map((v) => v + 1), marks: schedMarks, subs, indexBase: 1 },
		...x.c.map((c, i) => ({
			title: tx.sRow(i, c),
			values: x.s.map((row) => row[i]),
			marks: Object.fromEntries(t.map((v, d) => [d, v === i ? ('visited' as Mark) : undefined])),
			indexBase: null,
		})),
		{ title: tx.best, values: best.map((v) => v + 1), indexBase: null, marks: r?.newBest ? Object.fromEntries(best.map((_, d) => [d, 'done' as Mark])) : {} },
	];
	const out: ApFrame = {
		rows,
		stats: [
			{ label: tx.S, value: stats.S },
			{ label: tx.bestS, value: stats.best, mark: r?.newBest ? 'done' : undefined },
		],
		legend: [
			{ mark: 'visited', label: tx.held },
			{ mark: 'done', label: tx.keep },
			{ mark: 'candidate', label: tx.worse },
			{ mark: 'bad', label: tx.undo },
		],
	};
	if (r && r.kind !== 'same') {
		out.stats!.push({ label: tx.T, value: fix(r.temp, 2) }, { label: tx.delta, value: r.delta });
		if (r.delta < 0) out.stats!.push({ label: tx.p, value: prob(r.prob) }, { label: tx.u, value: fix(r.u, 3) });
	}
	return out;
}

export function* saSteps(x: Instance, o: SaOptions, lang: Lang, code = SA_CODE): Generator<Step<ApFrame>> {
	const line = lineFinder(code);
	const L = {
		start: line('Annealer sa('),
		change: line('st.change(d, q);'),
		undo: line('st.change(d, old);'),
		swap: line('st.change(d1, b), st.change(d2, a);'),
		undoSwap: line('st.change(d1, a), st.change(d2, b);'),
		same: line('if (a == b) continue;'),
		best: line('if (st.score > best)'),
		done: line('printf'),
	};
	const start = greedy(x);
	const S0 = score(x, start);
	yield { state: saFrame(x, lang, start, start, null, { S: S0, best: S0 }), line: L.start, msg: 'start', vars: { S: S0, best: S0 }, args: { t0: o.t0, t1: o.t1, iters: o.iters } };
	let last: SaIter | null = null;
	let prevT = start;
	for (const r of anneal(x, start, o)) {
		const msg = iterMsg(r);
		const lineNo = r.kind === 'same' ? L.same : r.newBest ? L.best : !r.accepted ? (r.kind === 'swap' ? L.undoSwap : L.undo) : r.kind === 'swap' ? L.swap : L.change;
		const args: Record<string, string | number> = { k: r.k + 1, delta: r.delta, T: fix(r.temp, 2), prob: prob(r.prob), u: fix(r.u, 3) };
		if (r.kind === 'change') Object.assign(args, { d: r.at[0], p: prevT[r.at[0] - 1] + 1, q: r.to[0] + 1 });
		else Object.assign(args, { d1: r.at[0], d2: r.at[1] });
		yield { state: saFrame(x, lang, r.t, r.bestT, r, { S: r.score, best: r.best }), line: lineNo, msg, vars: { S: r.score, best: r.best }, args };
		prevT = r.t;
		last = r;
	}
	const S = last ? last.score : S0;
	const best = last ? last.best : S0;
	const bestT = last ? last.bestT : start;
	const tNow = last ? last.t : start;
	yield { state: saFrame(x, lang, tNow, bestT, null, { S, best }), line: L.done, msg: 'done', vars: { S, best }, args: { opt: bruteOptimum(x).score } };
}

const errors: Messages = {
	en: { ...apErrors.en, seed: 'The seed is a whole number from 1 to 99999.', temps: 'Enter two temperatures T0 ≥ T1 > 0 (at most 1000).', iters: 'Iterations: a whole number from 8 to 60.' },
	vi: { ...apErrors.vi, seed: 'Hạt giống (seed) là số nguyên từ 1 đến 99999.', temps: 'Nhập hai nhiệt độ T0 ≥ T1 > 0 (không quá 1000).', iters: 'Số vòng lặp: số nguyên từ 8 đến 60.' },
};

export const saDemo: EngineDemo<SaOptions, ApFrame> = {
	id: 'annealing',
	code: SA_CODE,
	messages: saMessages,
	errors,
	fields: [
		{ key: 'seed', label: { en: 'Seed', vi: 'Seed' }, hint: { en: '1..99999', vi: '1..99999' }, size: 'narrow' },
		{ key: 'temps', label: { en: 'T0 T1', vi: 'T0 T1' }, hint: { en: 'start and end temperature', vi: 'nhiệt độ đầu và cuối' }, size: 'narrow' },
		{ key: 'iters', label: { en: 'Iterations', vi: 'Số vòng lặp' }, hint: { en: '8..60', vi: '8..60' }, size: 'narrow' },
	],
	example: SA_EXAMPLE,
	random: (rnd) => ({ seed: randInt(rnd, 1, 99999), t0: SA_EXAMPLE.t0, t1: SA_EXAMPLE.t1, iters: SA_EXAMPLE.iters }),
	format: (o) => ({ seed: String(o.seed), temps: `${o.t0} ${o.t1}`, iters: String(o.iters) }),
	parse: (raw) => {
		const seed = parseIntList(raw.seed ?? '', { min: 1, max: 99999, minCount: 1, maxCount: 1 });
		if (!seed.ok) return { ok: false, error: 'seed' };
		const temps = parseNumbers(raw.temps ?? '');
		if (!temps || temps.length !== 2 || !(temps[1] > 0) || temps[0] < temps[1] || temps[0] > 1000) return { ok: false, error: 'temps' };
		const iters = parseIntList(raw.iters ?? '', { min: 8, max: 60, minCount: 1, maxCount: 1 });
		if (!iters.ok) return { ok: false, error: 'iters' };
		return { ok: true, value: { seed: seed.value[0], t0: temps[0], t1: temps[1], iters: iters.value[0] } };
	},
	run: (o, lang) => saSteps(MINI, o, lang),
};
