/** Demo: interval scheduling, earliest finish first (half-open [a, b), compatible when a ≥ last_finish). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import { lineOf, type EngineDemo } from '../../../kit/stepper/demo';
import { tlErrors } from '../labels';
import type { TlFrame } from '../types';
import { formatIntervals, nameOf, parseIntervals, randomIntervals, type Interval } from './intervals';

export const SCHED_CODE = `int max_activities(vector<pair<int,int>> v) {   // half-open [a, b)
    sort(v.begin(), v.end(), [](auto& x, auto& y) {
        return x.second < y.second;              // earliest finish first
    });
    int count = 0, last_finish = INT_MIN;
    for (auto [a, b] : v) {
        if (a >= last_finish) {                  // compatible with the last pick
            ++count;
            last_finish = b;
        }
    }
    return count;
}`;

/** Exhaustive optimum (n ≤ 10). */
export function bruteSchedule(v: Interval[]): number {
	let best = 0;
	for (let m = 0; m < 1 << v.length; m++) {
		const pick = v.filter((_, i) => m & (1 << i)).sort((x, y) => x[0] - y[0]);
		if (pick.every((p, i) => i === 0 || pick[i - 1][1] <= p[0])) best = Math.max(best, pick.length);
	}
	return best;
}

const text = {
	en: { input: 'input order', sorted: 'sorted by end b', cur: 'being examined', taken: 'taken', rejected: 'overlaps the last pick', key: 'b' },
	vi: { input: 'thứ tự nhập', sorted: 'đã sắp theo b (kết thúc)', cur: 'đang xét', taken: 'được chọn', rejected: 'chồng với đoạn vừa chọn', key: 'b' },
} satisfies Record<Lang, Record<string, string>>;

export function* scheduling(v: Interval[], lang: Lang): Generator<Step<TlFrame>> {
	const t = text[lang];
	const L = { sort: lineOf(SCHED_CODE, 'return x.second < y.second'), test: lineOf(SCHED_CODE, 'if (a >= last_finish)'), take: lineOf(SCHED_CODE, 'last_finish = b'), ret: lineOf(SCHED_CODE, 'return count') };
	const order = v.map((_, i) => i).sort((x, y) => v[x][1] - v[y][1] || x - y);
	const verdict = v.map(() => '' as '' | 'taken' | 'rejected');
	let last: number | null = null;
	let count = 0;

	const frame = (sorted: boolean, cur: number, done = false): TlFrame => {
		const ids = sorted ? order : v.map((_, i) => i);
		return {
			title: sorted ? t.sorted : t.input,
			noteTitle: sorted && cur < 0 && !done ? t.key : undefined,
			items: ids.map((i) => {
				let mark: Mark | undefined = verdict[i] === 'taken' ? 'done' : verdict[i] === 'rejected' ? 'bad' : undefined;
				if (i === cur) mark = 'active';
				if (done && verdict[i] === 'rejected') mark = 'muted';
				return {
					id: nameOf(i),
					from: v[i][0],
					to: v[i][1],
					mark,
					note: verdict[i] === 'taken' ? '✓' : verdict[i] === 'rejected' ? '✗' : sorted && cur < 0 && !done ? String(v[i][1]) : undefined,
					noteMark: verdict[i] === 'taken' ? 'done' : verdict[i] === 'rejected' ? 'bad' : undefined,
				};
			}),
			markers: last !== null ? [{ at: last, label: `last_finish = ${last}` }] : [],
			stats: [
				{ label: 'count', value: count, mark: 'done' },
				{ label: 'last_finish', value: last ?? '−∞' },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'done', label: t.taken },
				{ mark: 'bad', label: t.rejected },
			],
		};
	};

	yield { state: frame(false, -1), line: 1, msg: 'input', vars: { n: v.length } };
	yield { state: frame(true, -1), line: L.sort, msg: 'sorted', vars: { n: v.length } };
	for (const i of order) {
		const [a, b] = v[i];
		const ok = last === null || a >= last;
		const before = last;
		if (ok) {
			verdict[i] = 'taken';
			count++;
			last = b;
		} else verdict[i] = 'rejected';
		yield {
			state: frame(true, i),
			line: ok ? L.take : L.test,
			msg: ok ? (before === null ? 'take.first' : 'take') : 'reject',
			vars: { a, b, last_finish: last ?? '−∞', count },
			args: { name: nameOf(i), before: before ?? '−∞' },
		};
	}
	const picked = order.filter((i) => verdict[i] === 'taken').map(nameOf);
	yield { state: frame(true, -1, true), line: L.ret, msg: 'done', vars: { count }, args: { names: picked.join(', ') } };
}

export const schedMessages: Messages = {
	en: {
		input: '{n} intervals [a, b). Goal: pick as many as possible with no two overlapping.',
		sorted: 'Sort by end b. Finishing as early as possible leaves the most room for the rest (exchange argument).',
		'take.first': '{name} = [{a}, {b}) ends first: take it. last_finish = {b}.',
		take: '{name}: a = {a} ≥ last_finish = {before}, compatible. Take it, last_finish = {b}.',
		reject: '{name}: a = {a} < last_finish = {before}, it overlaps the last pick. Skip it.',
		done: 'Done: {count} intervals ({names}). Any optimal answer can be rewritten to start with the earliest finisher, so greedy is optimal.',
	},
	vi: {
		input: '{n} đoạn [a, b). Mục tiêu: chọn được nhiều đoạn nhất sao cho không có hai đoạn nào chồng nhau.',
		sorted: 'Sắp theo b (thời điểm kết thúc). Kết thúc càng sớm thì càng chừa nhiều chỗ cho các đoạn còn lại (lập luận hoán đổi).',
		'take.first': '{name} = [{a}, {b}) kết thúc sớm nhất: chọn nó. last_finish = {b}.',
		take: '{name}: a = {a} ≥ last_finish = {before}, không chồng. Chọn nó, last_finish = {b}.',
		reject: '{name}: a = {a} < last_finish = {before}, chồng với đoạn vừa chọn. Bỏ qua.',
		done: 'Xong: {count} đoạn ({names}). Mọi lời giải tối ưu đều đổi được thành lời giải bắt đầu bằng đoạn kết thúc sớm nhất, nên tham lam là tối ưu.',
	},
};

export const schedulingDemo: EngineDemo<Interval[], TlFrame> = {
	id: 'schedule',
	code: SCHED_CODE,
	messages: schedMessages,
	errors: tlErrors,
	fields: [{ key: 'v', label: { en: 'Intervals [a, b)', vi: 'Các đoạn [a, b)' }, hint: { en: 'pairs "a b", up to 10, 0 ≤ a < b ≤ 30', vi: 'các cặp "a b", tối đa 10, 0 ≤ a < b ≤ 30' } }],
	example: [
		[1, 4],
		[3, 5],
		[0, 6],
		[5, 7],
		[3, 9],
		[5, 9],
		[6, 10],
		[8, 11],
	],
	random: (rnd) => randomIntervals(rnd),
	format: (v) => ({ v: formatIntervals(v) }),
	parse: (raw) => parseIntervals(raw.v ?? ''),
	run: (v, lang) => scheduling(v, lang),
};
