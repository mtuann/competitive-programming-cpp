/**
 * Static figures and printed numbers of the Scheduling And Exchange Arguments page (EN and VI), computed
 * from the same code as the visualizers. sched.test.ts asserts every number the text prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { TlFrame } from '../engines/timeline/types';
import type { EngineDemo } from '../kit/stepper/demo';
import { edfDemo } from './edf';
import { mooreDemo } from './moore';
import { edfOrder, formatJobs, jobErrors, jobName, parseJobs, schedule, type Job } from './jobs';

type S = Step<TlFrame>;
const at = (steps: S[], pred: (s: S) => boolean) => {
	const k = steps.findIndex(pred);
	if (k < 0) throw new Error('figure step not found');
	return k;
};

/** Step numbers of the EDF demo on its example (Megalomania sample 1). */
export function edfFigureSteps() {
	const s = collect(edfDemo.run(edfDemo.example, 'en'));
	return {
		total: s.length,
		input: 0,
		sorted: 1,
		job: (name: string) => at(s, (x) => x.args?.name === name),
		done: s.length - 1,
	};
}

/** Step numbers of the Moore-Hodgson demo on its example. */
export function mooreFigureSteps() {
	const s = collect(mooreDemo.run(mooreDemo.example, 'en'));
	return { total: s.length, late: at(s, (x) => x.msg === 'add.late'), drop: at(s, (x) => x.msg === 'drop'), done: s.length - 1 };
}

const T = {
	en: { inv: 'X before Y (an inversion: d_X > d_Y)', swp: 'swapped: Y before X', note: 'L', same: 'the pair finishes at the same time', late: 'late' },
	vi: { inv: 'X trước Y (một nghịch thế: d_X > d_Y)', swp: 'sau khi đổi: Y trước X', note: 'L', same: 'cặp này xong cùng thời điểm', late: 'bị trễ' },
} as const;

/** The adjacent exchange: X = (4, 9) then Y = (3, 5), and the swapped order. */
export const EXCHANGE: Job[] = [
	[4, 9],
	[3, 5],
];
export function exchangeFrame(lang: Lang, swapped: boolean): TlFrame {
	const t = T[lang];
	const ids = ['X', 'Y'];
	const sc = schedule(EXCHANGE, swapped ? [1, 0] : [0, 1]);
	const sign = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');
	return {
		title: swapped ? t.swp : t.inv,
		noteTitle: t.note,
		domain: [0, 10],
		items: sc.rows.map((r) => ({ id: ids[r.i], from: r.start, to: r.finish, mark: (r.late > 0 ? 'bad' : 'done') as Mark, note: sign(r.late), noteMark: (r.late > 0 ? 'bad' : 'done') as Mark })),
		markers: [{ at: sc.total, label: `t = ${sc.total}`, mark: 'candidate' }],
		stats: [{ label: 'max lateness', value: sign(sc.maxLate), mark: sc.maxLate > 0 ? 'bad' : 'done' }],
		legend: [
			{ mark: 'candidate', label: t.same },
			{ mark: 'bad', label: t.late },
		],
	};
}

/**
 * The two exchange frames as a 2-step demo, so pages draw them with TimelineFrame (step 0 = inversion,
 * step 1 = swapped) and get a caption. Not an interactive visualizer.
 */
export const exchangeDemo: EngineDemo<Job[], TlFrame> = {
	id: 'exchange',
	code: '',
	messages: {
		en: {
			inv: 'X (deadline 9) runs before Y (deadline 5): an inversion. The pair ends at t = 7, and that end time is charged to Y: lateness +2.',
			swp: 'Swapped: Y finishes earlier, and the shared end t = 7 is now charged to X, whose deadline is later: lateness −2 ≤ +2. Nothing outside the pair moves.',
		},
		vi: {
			inv: 'X (hạn 9) chạy trước Y (hạn 5): một nghịch thế. Cặp này xong lúc t = 7, và thời điểm đó tính cho Y: độ trễ +2.',
			swp: 'Sau khi đổi: Y xong sớm hơn, và thời điểm chung t = 7 giờ tính cho X, việc có hạn muộn hơn: độ trễ −2 ≤ +2. Không việc nào ngoài cặp bị dịch chuyển.',
		},
	},
	errors: jobErrors,
	fields: [{ key: 'v', label: { en: 'Jobs', vi: 'Công việc' } }],
	example: EXCHANGE,
	random: () => EXCHANGE,
	format: (v) => ({ v: formatJobs(v) }),
	parse: (raw) => parseJobs(raw.v ?? ''),
	*run(_v, lang) {
		yield { state: exchangeFrame(lang, false), line: 0, msg: 'inv' };
		yield { state: exchangeFrame(lang, true), line: 0, msg: 'swp' };
	},
};

/** Wrong orders against EDF (Brute Force section and Check Yourself). */
export const SPT_CE: Job[] = [
	[1, 10],
	[5, 5],
];
export const SLACK_CE: Job[] = [
	[3, 4],
	[1, 3],
];
export function orderLateness(v: Job[], key: (j: Job) => number) {
	const ord = v.map((_, i) => i).sort((x, y) => key(v[x]) - key(v[y]) || x - y);
	return { order: ord.map(jobName).join(' '), maxLate: schedule(v, ord).maxLate };
}
export const edfLateness = (v: Job[]) => schedule(v, edfOrder(v)).maxLate;

/** Interval partitioning example (half-open intervals) for the max-overlap figure. */
export const ROOMS: [number, number][] = [
	[1, 4],
	[2, 5],
	[4, 7],
	[5, 6],
	[0, 2],
];

// ---- memory at the real limits (How Far It Scales) -----------------------------------------------------

/** Bytes of the largest structures for n = 2e5 (int 4, long long 8, pair<long long, long long> 16, pair<long long, int> 16 with padding). */
export function memoryAtLimits(n = 200000) {
	return {
		megalomania: 16 * n, // vector<pair<long long, long long>> job(n)
		template: 16 * n + 4 * n, // vector<Job> + edf_order's vector<int>
		moore: 16 * n + 4 * n + 16 * n + 4 * n, // jobs, order, heap of pair<long long, int>, on_time
		rooms: 16 * 2 * n, // events: 2n pair<long long, int>
		limit: 256 * 1024 * 1024,
	};
}
