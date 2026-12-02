/**
 * Earliest deadline first on the timeline engine, running the template's edf_order + max_lateness
 * (templates/greedy/scheduling.cpp). Each row is one job drawn where it runs ([start, finish)); the note
 * column shows its deadline and lateness; the dashed marker is the current job's deadline.
 */
import template from '../../../../../templates/greedy/scheduling.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import type { TlFrame } from '../engines/timeline/types';
import { edfOrder, formatJobs, jobErrors, jobName, parseJobs, randomJobs, schedule, type Job } from './jobs';

export const EDF_CODE = `${extractBlock(template, 'vector<int> edf_order')}\n\n${extractBlock(template, 'long long max_lateness')}`;

/** The jobs of ABC131 D sample 1 (Megalomania) listed in reverse, so that the input order is late. */
export const EDF_EXAMPLE: Job[] = [
	[3, 12],
	[4, 9],
	[1, 8],
	[1, 9],
	[2, 4],
];

const text = {
	en: { input: 'input order, run back to back', sorted: 'sorted by deadline d (EDF)', cur: 'just scheduled', ok: 'on time (lateness L ≤ 0)', late: 'late', note: 'L', wait: 'not yet run' },
	vi: { input: 'thứ tự nhập, chạy liền nhau', sorted: 'đã sắp theo hạn chót d (EDF)', cur: 'vừa xếp lịch', ok: 'đúng hạn (độ trễ L ≤ 0)', late: 'bị trễ', note: 'L', wait: 'chưa chạy' },
} satisfies Record<Lang, Record<string, string>>;

const sign = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');

export function* edfSteps(v: Job[], lang: Lang = 'en', code = EDF_CODE): Generator<Step<TlFrame>> {
	const t = text[lang];
	const line = lineFinder(code);
	const L = { sort: line('return jobs[x].d < jobs[y].d'), add: line('t += jobs[i].p'), worst: line('worst = max(worst'), ret: line('return worst') };
	const span = Math.max(schedule(v, edfOrder(v)).total, ...v.map(([, d]) => d));
	const domain: [number, number] = [0, span];
	const legend = [
		{ mark: 'active' as Mark, label: t.cur },
		{ mark: 'done' as Mark, label: t.ok },
		{ mark: 'bad' as Mark, label: t.late },
	];
	const row = (r: { i: number; start: number; finish: number; late: number }, mark?: Mark) => ({
		id: jobName(r.i),
		from: r.start,
		to: r.finish,
		mark: mark ?? (r.late <= 0 ? 'done' : 'bad'),
		note: sign(r.late),
		noteMark: (r.late <= 0 ? 'done' : 'bad') as Mark,
	});

	// 1. input order, fully evaluated (what happens without sorting)
	const inp = schedule(v, v.map((_, i) => i));
	yield {
		state: { title: t.input, noteTitle: t.note, domain, items: inp.rows.map((r) => row(r)), stats: [{ label: 'max lateness', value: sign(inp.maxLate), mark: inp.maxLate <= 0 ? 'done' : 'bad' }], legend: legend.slice(1) },
		line: 1,
		msg: inp.maxLate <= 0 ? 'input.ok' : 'input.late',
		vars: { n: v.length },
		args: { m: sign(inp.maxLate) },
	};
	// 2. EDF order, nothing run yet
	const order = edfOrder(v);
	const edf = schedule(v, order);
	yield {
		state: {
			title: t.sorted,
			noteTitle: 'd',
			domain,
			items: edf.rows.map((r) => ({ id: jobName(r.i), from: r.start, to: r.finish, mark: 'muted' as Mark, note: String(v[r.i][1]) })),
			legend: [{ mark: 'muted', label: t.wait }],
		},
		line: L.sort,
		msg: 'sorted',
		vars: { n: v.length },
		args: { order: order.map(jobName).join(' ') },
	};
	// 3. one step per job
	let worst = -Infinity;
	for (let k = 0; k < edf.rows.length; k++) {
		const r = edf.rows[k];
		worst = Math.max(worst, r.late);
		yield {
			state: {
				title: t.sorted,
				noteTitle: t.note,
				domain,
				items: edf.rows.map((q, j) => (j < k ? row(q) : j === k ? row(q, 'active') : { id: jobName(q.i), from: q.start, to: q.finish, mark: 'muted' as Mark })),
				sweep: { at: r.finish, label: `t = ${r.finish}` },
				markers: [{ at: v[r.i][1], label: `d${jobName(r.i)} = ${v[r.i][1]}`, mark: r.late <= 0 ? 'done' : 'bad' }],
				stats: [
					{ label: 't', value: r.finish },
					{ label: 'worst', value: sign(worst), mark: worst <= 0 ? 'done' : 'bad' },
				],
				legend,
			},
			line: L.worst,
			msg: r.late <= 0 ? 'job.ok' : 'job.late',
			vars: { t: r.finish, worst: sign(worst) },
			args: { name: jobName(r.i), p: v[r.i][0], s: r.start, f: r.finish, d: v[r.i][1], l: sign(r.late), w: sign(worst) },
		};
	}
	yield {
		state: { title: t.sorted, noteTitle: t.note, domain, items: edf.rows.map((r) => row(r)), stats: [{ label: 'max lateness', value: sign(edf.maxLate), mark: edf.maxLate <= 0 ? 'done' : 'bad' }], legend: legend.slice(1) },
		line: L.ret,
		msg: edf.maxLate <= 0 ? 'done.yes' : 'done.no',
		vars: { worst: sign(edf.maxLate) },
		args: { m: sign(edf.maxLate), before: sign(inp.maxLate) },
	};
}

export const edfMessages: Messages = {
	en: {
		'input.ok': '{n} jobs run back to back in input order; the right column is the lateness L = finish − deadline. Max lateness {m}: this order already works.',
		'input.late': '{n} jobs run back to back in input order; the right column is the lateness L = finish − deadline. Max lateness {m}: some job is late. Can another order fix it?',
		sorted: 'Sort by deadline (earliest deadline first): {order}. An earlier deadline never has to wait for a later one.',
		'job.ok': '{name} (p = {p}) runs [{s}, {f}) with deadline {d}: lateness {l}, on time. worst = {w}.',
		'job.late': '{name} (p = {p}) runs [{s}, {f}) with deadline {d}: lateness {l}, LATE. worst = {w}.',
		'done.yes': 'Max lateness in EDF order: {m} ≤ 0, so every job is on time (Megalomania: Yes). Input order had {before}.',
		'done.no': 'Max lateness in EDF order: {m} > 0. EDF minimises the max lateness, so NO order is on time (Megalomania: No). Input order had {before}.',
	},
	vi: {
		'input.ok': '{n} công việc chạy liền nhau theo thứ tự nhập; cột phải là độ trễ L = thời điểm xong − hạn chót. Độ trễ lớn nhất {m}: thứ tự này đã ổn.',
		'input.late': '{n} công việc chạy liền nhau theo thứ tự nhập; cột phải là độ trễ L = thời điểm xong − hạn chót. Độ trễ lớn nhất {m}: có việc bị trễ. Thứ tự khác có sửa được không?',
		sorted: 'Sắp theo hạn chót (hạn sớm nhất trước, EDF): {order}. Việc có hạn sớm hơn không bao giờ phải chờ việc có hạn muộn hơn.',
		'job.ok': '{name} (p = {p}) chạy [{s}, {f}) với hạn {d}: độ trễ {l}, đúng hạn. worst = {w}.',
		'job.late': '{name} (p = {p}) chạy [{s}, {f}) với hạn {d}: độ trễ {l}, BỊ TRỄ. worst = {w}.',
		'done.yes': 'Độ trễ lớn nhất theo thứ tự EDF: {m} ≤ 0, nên mọi việc đều đúng hạn (Megalomania: Yes). Thứ tự nhập cho {before}.',
		'done.no': 'Độ trễ lớn nhất theo thứ tự EDF: {m} > 0. EDF làm độ trễ lớn nhất nhỏ nhất, nên KHÔNG thứ tự nào đúng hạn (Megalomania: No). Thứ tự nhập cho {before}.',
	},
};

export const edfDemo: EngineDemo<Job[], TlFrame> = {
	id: 'edf',
	code: EDF_CODE,
	messages: edfMessages,
	errors: jobErrors,
	fields: [{ key: 'v', label: { en: 'Jobs "p d" (time, deadline)', vi: 'Công việc "p d" (thời gian, hạn chót)' }, hint: { en: 'up to 8 pairs, p ≤ 9, d ≤ 30, total p ≤ 30', vi: 'tối đa 8 cặp, p ≤ 9, d ≤ 30, tổng p ≤ 30' } }],
	example: EDF_EXAMPLE,
	random: (rnd) => randomJobs(rnd),
	format: (v) => ({ v: formatJobs(v) }),
	parse: (raw) => parseJobs(raw.v ?? ''),
	run: (v, lang) => edfSteps(v, lang),
};
