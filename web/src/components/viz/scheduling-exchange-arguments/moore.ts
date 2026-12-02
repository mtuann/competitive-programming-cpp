/**
 * Moore-Hodgson on the timeline engine, running the template's moore_hodgson
 * (templates/greedy/scheduling.cpp): jobs in deadline order; the kept jobs run back to back from 0; when the
 * job just added finishes after its deadline, the longest kept job (heap top) is dropped and runs late at the end.
 */
import template from '../../../../../templates/greedy/scheduling.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder, type EngineDemo } from '../kit/stepper/demo';
import type { TlFrame, TlItem } from '../engines/timeline/types';
import { edfOrder, formatJobs, jobErrors, jobName, mooreRun, parseJobs, randomJobs, type Job } from './jobs';

export const MOORE_CODE = extractBlock(template, 'vector<int> moore_hodgson');

/** The page's example: a long first job that has to go. */
export const MOORE_EXAMPLE: Job[] = [
	[4, 4],
	[2, 5],
	[2, 6],
	[1, 6],
	[3, 9],
];

const text = {
	en: { title: 'deadline order; kept jobs run from 0', cur: 'just added', kept: 'kept (on time)', dropped: 'not read yet / dropped (runs late, ✗)', late: 'over its deadline', heap: 'heap of kept jobs (largest p on top)', note: 'd' },
	vi: { title: 'thứ tự hạn chót; việc được giữ chạy từ 0', cur: 'vừa thêm', kept: 'được giữ (đúng hạn)', dropped: 'chưa đọc / bị bỏ (chạy trễ, ✗)', late: 'quá hạn chót', heap: 'heap các việc được giữ (p lớn nhất ở đỉnh)', note: 'd' },
} satisfies Record<Lang, Record<string, string>>;

export function* mooreSteps(v: Job[], lang: Lang = 'en', code = MOORE_CODE): Generator<Step<TlFrame>> {
	const t = text[lang];
	const line = lineFinder(code);
	const L = { loop: line('for (int i : edf_order(jobs))'), push: line('t += jobs[i].p'), test: line('if (t > jobs[i].d)'), pop: line('kept.pop()'), ret: line('return on_time') };
	const order = edfOrder(v);
	const total = v.reduce((s, [p]) => s + p, 0);
	const domain: [number, number] = [0, Math.max(total, ...v.map(([, d]) => d))];
	const legend = [
		{ mark: 'active' as Mark, label: t.cur },
		{ mark: 'bad' as Mark, label: t.late },
		{ mark: 'done' as Mark, label: t.kept },
		{ mark: 'muted' as Mark, label: t.dropped },
	];
	const kept: number[] = [];
	const dropped: number[] = [];

	/** Kept jobs back to back from 0 in deadline order, then dropped jobs (late) after them. */
	const frame = (seen: number, cur: number | null, over: boolean, extra: Partial<TlFrame> = {}): TlFrame => {
		const pos = new Map<number, [number, number]>();
		let x = 0;
		for (const i of order) if (kept.includes(i)) pos.set(i, [x, (x += v[i][0])]);
		for (const i of order.slice(seen)) pos.set(i, [x, (x += v[i][0])]); // not read yet: would run next
		for (const i of dropped) pos.set(i, [x, (x += v[i][0])]); // dropped: run late at the very end
		const items: TlItem[] = order.map((i, k) => {
			const [from, to] = pos.get(i) ?? [0, v[i][0]];
			if (k >= seen) return { id: jobName(i), from, to, mark: 'muted', note: String(v[i][1]) } as TlItem;
			const mark: Mark = i === cur ? (over ? 'bad' : 'active') : dropped.includes(i) ? 'muted' : 'done';
			return { id: jobName(i), from, to, mark, note: dropped.includes(i) ? `${v[i][1]} ✗` : String(v[i][1]), noteMark: dropped.includes(i) ? 'bad' : undefined } as TlItem;
		});
		const heap = [...kept].sort((a, b) => v[b][0] - v[a][0] || b - a);
		return {
			title: t.title,
			noteTitle: t.note,
			domain,
			items,
			panels: [{ title: t.heap, items: heap.map((i, k) => ({ text: `${jobName(i)}: ${v[i][0]}`, mark: k === 0 ? 'candidate' : undefined })), empty: '∅', ends: lang === 'en' ? ['top', 'bottom'] : ['đỉnh', 'đáy'] }],
			legend,
			...extra,
		};
	};

	yield { state: frame(0, null, false), line: L.loop, msg: 'init', vars: { t: 0 }, args: { order: order.map(jobName).join(' ') } };
	const run = mooreRun(v);
	let tNow = 0;
	for (let k = 0; k < run.events.length; k++) {
		const e = run.events[k];
		kept.push(e.i);
		tNow = e.t;
		const late = e.dropped !== null;
		yield {
			state: frame(k + 1, e.i, late, { sweep: { at: tNow, label: `t = ${tNow}` }, markers: [{ at: v[e.i][1], label: `d${jobName(e.i)} = ${v[e.i][1]}`, mark: late ? 'bad' : 'done' }], stats: [{ label: 't', value: tNow }, { label: 'kept', value: kept.length, mark: 'done' }] }),
			line: late ? L.test : L.push,
			msg: late ? 'add.late' : 'add.ok',
			vars: { t: tNow, kept: kept.length },
			args: { name: jobName(e.i), p: v[e.i][0], d: v[e.i][1], t: tNow },
		};
		if (late) {
			const j = e.dropped as number;
			kept.splice(kept.indexOf(j), 1);
			dropped.push(j);
			tNow = e.tAfter;
			yield {
				state: frame(k + 1, null, false, { sweep: { at: tNow, label: `t = ${tNow}` }, markers: [{ at: v[e.i][1], label: `d${jobName(e.i)} = ${v[e.i][1]}`, mark: 'done' }], stats: [{ label: 't', value: tNow }, { label: 'kept', value: kept.length, mark: 'done' }] }),
				line: L.pop,
				msg: j === e.i ? 'drop.self' : 'drop',
				vars: { t: tNow, kept: kept.length },
				args: { name: jobName(j), p: v[j][0], cur: jobName(e.i), t: tNow, d: v[e.i][1] },
			};
		}
	}
	yield {
		state: frame(order.length, null, false, { stats: [{ label: 'on time', value: kept.length, mark: 'done' }, { label: 'late', value: dropped.length, mark: 'bad' }] }),
		line: L.ret,
		msg: 'done',
		vars: { kept: kept.length },
		args: { k: kept.length, names: run.kept.map(jobName).join(' ') || '∅', late: dropped.map(jobName).join(' ') || '∅' },
	};
}

export const mooreMessages: Messages = {
	en: {
		init: 'Jobs in deadline order: {order}. Keep a set that runs on time back to back; the heap holds its jobs by length.',
		'add.ok': 'Add {name} (p = {p}): the kept jobs now finish at t = {t} ≤ d = {d}. Everything kept is still on time.',
		'add.late': 'Add {name} (p = {p}): the kept jobs now finish at t = {t} > d = {d}. One kept job must go.',
		drop: 'Drop the LONGEST kept job, {name} (p = {p}), from the heap top: t = {t} ≤ {d} again, and the kept set is as short as a set of this size can be.',
		'drop.self': 'The longest kept job is {name} itself (p = {p}): drop it, t = {t} again.',
		done: '{k} jobs on time ({names}), run in deadline order; the dropped jobs ({late}) run late at the end. No schedule has more jobs on time.',
	},
	vi: {
		init: 'Các việc theo thứ tự hạn chót: {order}. Giữ một tập chạy liền nhau mà đúng hạn; heap chứa các việc của tập theo độ dài.',
		'add.ok': 'Thêm {name} (p = {p}): các việc được giữ giờ xong lúc t = {t} ≤ d = {d}. Mọi việc được giữ vẫn đúng hạn.',
		'add.late': 'Thêm {name} (p = {p}): các việc được giữ giờ xong lúc t = {t} > d = {d}. Phải bỏ một việc được giữ.',
		drop: 'Bỏ việc được giữ DÀI NHẤT, {name} (p = {p}), ở đỉnh heap: t = {t} ≤ {d} trở lại, và tập được giữ ngắn nhất có thể với kích thước này.',
		'drop.self': 'Việc dài nhất được giữ chính là {name} (p = {p}): bỏ nó, t = {t} trở lại.',
		done: '{k} việc đúng hạn ({names}), chạy theo thứ tự hạn chót; các việc bị bỏ ({late}) chạy trễ ở cuối. Không lịch nào có nhiều việc đúng hạn hơn.',
	},
};

export const mooreDemo: EngineDemo<Job[], TlFrame> = {
	id: 'moore',
	code: MOORE_CODE,
	messages: mooreMessages,
	errors: jobErrors,
	fields: [{ key: 'v', label: { en: 'Jobs "p d" (time, deadline)', vi: 'Công việc "p d" (thời gian, hạn chót)' }, hint: { en: 'up to 8 pairs, p ≤ 9, d ≤ 30, total p ≤ 30', vi: 'tối đa 8 cặp, p ≤ 9, d ≤ 30, tổng p ≤ 30' } }],
	example: MOORE_EXAMPLE,
	random: (rnd) => randomJobs(rnd),
	format: (v) => ({ v: formatJobs(v) }),
	parse: (raw) => parseJobs(raw.v ?? ''),
	run: (v, lang) => mooreSteps(v, lang),
};
