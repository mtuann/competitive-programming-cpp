/**
 * List scheduling and LPT on the timeline engine, running the template's schedule_in_order / lpt_schedule
 * (templates/advanced/approximation-classics.cpp). Each row is one job drawn where it runs on its machine
 * ([start, finish)); rows are grouped by machine, so a machine's jobs sit on consecutive rows and its load is
 * where its last bar ends. Markers: the lower bound LB = max(p_max, ceil(sum / m)) and the current makespan.
 */
import template from '../../../../../templates/advanced/approximation-classics.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import type { TlFrame } from '../engines/timeline/types';

export const LS_CODE = `${extractBlock(template, 'vector<int> schedule_in_order(')}\n\n${extractBlock(template, 'vector<int> list_schedule(')}`;
export const LPT_CODE = `${extractBlock(template, 'vector<int> schedule_in_order(')}\n\n${extractBlock(template, 'vector<int> lpt_schedule(')}`;

export interface Inst {
	m: number;
	p: number[];
}
export const MAX_M = 4;
export const MAX_JOBS = 10;
export const MAX_P = 9;
export const MAX_T = 30;

/** The page's LPT example (Graham's tight family for m = 3): OPT 9, LPT 11. */
export const LPT_EXAMPLE: Inst = { m: 3, p: [3, 5, 4, 3, 5, 3, 4] };
/** The bad order for list scheduling: six unit jobs, then the long one. OPT 3, list scheduling 5. */
export const LS_EXAMPLE: Inst = { m: 3, p: [1, 1, 1, 1, 1, 1, 3] };

export const jobName = (i: number) => String.fromCharCode(65 + i);

/** Port of schedule_in_order: machine of each job, jobs in `order` to a least loaded machine (ties: lowest index). */
export function scheduleInOrder(p: number[], m: number, order: number[]) {
	const load = Array(m).fill(0);
	const machine = Array(p.length).fill(-1);
	const start = Array(p.length).fill(0);
	for (const j of order) {
		let k = 0;
		for (let q = 1; q < m; q++) if (load[q] < load[k]) k = q;
		machine[j] = k;
		start[j] = load[k];
		load[k] += p[j];
	}
	return { machine, start, load, makespan: p.length ? Math.max(...load) : 0 };
}
/** LPT order: longest first, ties by input index (stable_sort in the template). */
export const lptOrder = (p: number[]) => p.map((_, i) => i).sort((a, b) => p[b] - p[a] || a - b);
export const inputOrder = (p: number[]) => p.map((_, i) => i);

export const lowerBound = (p: number[], m: number) => Math.max(0, ...p, Math.ceil(p.reduce((s, x) => s + x, 0) / m));

/** Exact optimum by trying every assignment (empty machines are interchangeable). */
export function optMakespan(p: number[], m: number): number {
	const load = Array(m).fill(0);
	let best = Infinity;
	const go = (j: number, t: number) => {
		if (t >= best) return;
		if (j === p.length) { best = t; return; }
		for (let k = 0; k < m; k++) {
			load[k] += p[j];
			go(j + 1, Math.max(t, load[k]));
			load[k] -= p[j];
			if (load[k] === 0) break;
		}
	};
	go(0, 0);
	return p.length ? best : 0;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** a / b as "q" or "a/b" in lowest terms. */
export function frac(a: number, b: number) {
	const g = gcd(Math.abs(a), Math.abs(b)) || 1;
	return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`;
}
/** The guarantee times OPT: (4m - 1) OPT / (3m) for LPT, (2m - 1) OPT / m for list scheduling. */
export const guarantee = (sorted: boolean, m: number, opt: number) => (sorted ? frac((4 * m - 1) * opt, 3 * m) : frac((2 * m - 1) * opt, m));
export const guaranteeOk = (sorted: boolean, m: number, opt: number, t: number) => (sorted ? 3 * m * t <= (4 * m - 1) * opt : m * t <= (2 * m - 1) * opt);

const text = {
	en: { input: 'the jobs (not yet placed)', ls: 'list scheduling, input order', lpt: 'LPT: longest first', cur: 'just placed', placed: 'placed', wait: 'not yet placed', note: 'M', lb: 'LB', t: 'makespan', opt: 'OPT', bound: 'guarantee' },
	vi: { input: 'các công việc (chưa xếp)', ls: 'xếp lịch theo danh sách, thứ tự nhập', lpt: 'LPT: việc dài trước', cur: 'vừa xếp', placed: 'đã xếp', wait: 'chưa xếp', note: 'M', lb: 'LB', t: 'makespan', opt: 'OPT', bound: 'bảo đảm' },
} satisfies Record<Lang, Record<string, string>>;

export function* scheduleSteps(v: Inst, sorted: boolean, lang: Lang = 'en'): Generator<Step<TlFrame>> {
	const t = text[lang];
	const code = sorted ? LPT_CODE : LS_CODE;
	const line = lineFinder(code);
	const L = { sort: sorted ? line('stable_sort(order.begin()') : line('iota(order.begin()'), pick: line('machine[j] = k;'), ret: line('return machine;') };
	const { m, p } = v;
	const n = p.length;
	const order = sorted ? lptOrder(p) : inputOrder(p);
	const res = scheduleInOrder(p, m, order);
	const lb = lowerBound(p, m);
	const domain: [number, number] = [0, Math.max(res.makespan, lb) + 1]; // +1: room between the last tick and the note column
	const lbMarker = { at: lb, label: `LB = ${lb}`, mark: 'candidate' as Mark };
	const title = sorted ? t.lpt : t.ls;

	yield {
		state: {
			title: t.input,
			noteTitle: 'p',
			domain,
			items: order.map((j) => ({ id: jobName(j), from: 0, to: p[j], mark: 'muted' as Mark, note: String(p[j]) })),
			markers: [lbMarker],
			legend: [{ mark: 'muted', label: t.wait }, { mark: 'candidate', label: 'LB = max(p_max, ⌈Σp / m⌉)' }],
		},
		line: L.sort,
		msg: sorted ? 'sorted' : 'input',
		vars: { n, m },
		args: { order: order.map(jobName).join(' '), lb, sum: p.reduce((s, x) => s + x, 0), pmax: Math.max(...p) },
	};

	const placed: number[] = [];
	const load = Array(m).fill(0);
	for (const j of order) {
		placed.push(j);
		const k = res.machine[j];
		const before = load[k];
		load[k] += p[j];
		const rows = [...placed].sort((a, b) => res.machine[a] - res.machine[b] || res.start[a] - res.start[b]);
		const cur = Math.max(...load);
		yield {
			state: {
				title,
				noteTitle: t.note,
				domain,
				items: rows.map((i) => ({ id: jobName(i), from: res.start[i], to: res.start[i] + p[i], mark: (i === j ? 'active' : 'done') as Mark, note: `M${res.machine[i] + 1}` })),
				markers: [lbMarker, { at: cur, label: `T = ${cur}`, mark: 'bad' }],
				stats: load.map((x, q) => ({ label: `M${q + 1}`, value: x, mark: q === k ? 'active' : undefined })),
				legend: [{ mark: 'active', label: t.cur }, { mark: 'done', label: t.placed }],
			},
			line: L.pick,
			msg: 'place',
			vars: { k: k + 1 },
			args: { name: jobName(j), p: p[j], from: before, to: load[k] },
		};
	}

	const opt = optMakespan(p, m);
	const ok = guaranteeOk(sorted, m, opt, res.makespan);
	yield {
		state: {
			title,
			noteTitle: t.note,
			domain,
			items: [...placed].sort((a, b) => res.machine[a] - res.machine[b] || res.start[a] - res.start[b]).map((i) => ({ id: jobName(i), from: res.start[i], to: res.start[i] + p[i], mark: 'done' as Mark, note: `M${res.machine[i] + 1}` })),
			markers: [lbMarker, { at: res.makespan, label: `T = ${res.makespan}`, mark: res.makespan === opt ? 'done' : 'bad' }],
			stats: [
				{ label: t.t, value: res.makespan, mark: res.makespan === opt ? 'done' : 'bad' },
				{ label: t.opt, value: opt },
				{ label: t.bound, value: guarantee(sorted, m, opt), mark: ok ? 'done' : 'bad' },
			],
			legend: [{ mark: 'done', label: t.placed }],
		},
		line: L.ret,
		msg: res.makespan === opt ? (sorted ? 'done.opt' : 'done.opt.ls') : sorted ? 'done.lpt' : 'done.ls',
		vars: { t: res.makespan },
		args: { opt, bound: guarantee(sorted, m, opt), m },
	};
}

export const scheduleMessages: Messages = {
	en: {
		input: '{n} jobs on {m} machines, taken in input order: {order}. No schedule beats LB = max(p_max, ⌈Σp / m⌉) = max({pmax}, ⌈{sum} / {m}⌉) = {lb}.',
		sorted: '{n} jobs on {m} machines. LPT sorts them longest first: {order}. No schedule beats LB = max(p_max, ⌈Σp / m⌉) = max({pmax}, ⌈{sum} / {m}⌉) = {lb}.',
		place: 'Job {name} (p = {p}) goes to M{k}, a least loaded machine: its load goes from {from} to {to}.',
		'done.opt': 'Makespan {t} = OPT: on this input LPT is optimal.',
		'done.opt.ls': 'Makespan {t} = OPT: on this input the input order is already optimal.',
		'done.lpt': 'Makespan {t}, while OPT = {opt} (found by trying every assignment). Graham: LPT ≤ (4/3 − 1/(3m))·OPT = {bound}.',
		'done.ls': 'Makespan {t}, while OPT = {opt} (found by trying every assignment). Graham: list scheduling ≤ (2 − 1/m)·OPT = {bound}.',
	},
	vi: {
		input: '{n} công việc trên {m} máy, lấy theo thứ tự nhập: {order}. Không lịch nào tốt hơn LB = max(p_max, ⌈Σp / m⌉) = max({pmax}, ⌈{sum} / {m}⌉) = {lb}.',
		sorted: '{n} công việc trên {m} máy. LPT sắp chúng theo thời gian giảm dần: {order}. Không lịch nào tốt hơn LB = max(p_max, ⌈Σp / m⌉) = max({pmax}, ⌈{sum} / {m}⌉) = {lb}.',
		place: 'Việc {name} (p = {p}) vào M{k}, một máy có tải nhỏ nhất: tải của nó tăng từ {from} lên {to}.',
		'done.opt': 'Makespan {t} = OPT: trên dữ liệu này LPT tối ưu.',
		'done.opt.ls': 'Makespan {t} = OPT: trên dữ liệu này thứ tự nhập đã tối ưu.',
		'done.lpt': 'Makespan {t}, trong khi OPT = {opt} (tìm bằng cách thử mọi cách gán). Graham: LPT ≤ (4/3 − 1/(3m))·OPT = {bound}.',
		'done.ls': 'Makespan {t}, trong khi OPT = {opt} (tìm bằng cách thử mọi cách gán). Graham: xếp theo danh sách ≤ (2 − 1/m)·OPT = {bound}.',
	},
};

export const scheduleErrors: Messages = {
	en: {
		integer: 'Use whole numbers only.',
		empty: 'Enter at least one job.',
		count: `Enter between 1 and ${MAX_JOBS} jobs.`,
		range: `Each job length must be 1 to ${MAX_P}.`,
		machines: `The number of machines must be 1 to ${MAX_M}.`,
		total: `The lengths must add up to at most ${MAX_T} so the schedule fits on the axis.`,
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên.',
		empty: 'Bạn cần nhập ít nhất một công việc.',
		count: `Bạn cần nhập từ 1 đến ${MAX_JOBS} công việc.`,
		range: `Mỗi thời gian xử lý phải từ 1 đến ${MAX_P}.`,
		machines: `Số máy phải từ 1 đến ${MAX_M}.`,
		total: `Tổng thời gian xử lý tối đa ${MAX_T} để lịch vừa trục.`,
	},
};

export function parseInst(raw: Record<string, string>) {
	const m = Number((raw.m ?? '').trim());
	if (!Number.isInteger(m) || m < 1 || m > MAX_M) return { ok: false as const, error: 'machines' };
	const r = parseIntList(raw.p ?? '', { min: 1, max: MAX_P, maxCount: MAX_JOBS });
	if (!r.ok) return r;
	if (r.value.reduce((s, x) => s + x, 0) > MAX_T) return { ok: false as const, error: 'total' };
	return { ok: true as const, value: { m, p: r.value } };
}

export function randomInst(rnd: () => number): Inst {
	const m = randInt(rnd, 2, 3);
	const n = randInt(rnd, 5, 6); // total at most 30 = MAX_T
	return { m, p: Array.from({ length: n }, () => randInt(rnd, 1, 5)) };
}

const fields = [
	{ key: 'm', label: { en: 'Machines m', vi: 'Số máy m' }, size: 'narrow' as const, hint: { en: `1 to ${MAX_M}`, vi: `1 đến ${MAX_M}` } },
	{ key: 'p', label: { en: 'Job lengths', vi: 'Thời gian các việc' }, hint: { en: `up to ${MAX_JOBS}, each ≤ ${MAX_P}, total ≤ ${MAX_T}`, vi: `tối đa ${MAX_JOBS}, mỗi số ≤ ${MAX_P}, tổng ≤ ${MAX_T}` } },
];

function makeDemo(sorted: boolean, example: Inst): EngineDemo<Inst, TlFrame> {
	return {
		id: sorted ? 'lpt' : 'ls',
		code: sorted ? LPT_CODE : LS_CODE,
		messages: scheduleMessages,
		errors: scheduleErrors,
		fields,
		example,
		random: randomInst,
		format: (v) => ({ m: String(v.m), p: v.p.join(' ') }),
		parse: parseInst,
		run: (v, lang) => scheduleSteps(v, sorted, lang),
	};
}
export const lptDemo = makeDemo(true, LPT_EXAMPLE);
export const lsDemo = makeDemo(false, LS_EXAMPLE);
