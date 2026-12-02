/**
 * Demo: maximum number of overlapping half-open intervals by sweeping events.
 * Tie rule: at equal times an end (-1) is processed before a start (+1), so [1,3) and [3,5) do not overlap.
 * The code panel is a teaching snippet (no repository template for this exact routine).
 */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import { lineOf, type EngineDemo } from '../../../kit/stepper/demo';
import { tlErrors, tlLabels } from '../labels';
import type { TlEvent, TlFrame } from '../types';
import { formatIntervals, nameOf, parseIntervals, randomIntervals, type Interval } from './intervals';

export const OVERLAP_CODE = `int max_overlap(const vector<pair<int,int>>& seg) {  // half-open [s, e)
    vector<pair<int,int>> ev;                            // (time, +1 or -1)
    for (auto [s, e] : seg) {
        ev.push_back({s, +1});
        ev.push_back({e, -1});
    }
    sort(ev.begin(), ev.end());   // equal time: -1 (end) before +1 (start)
    int cur = 0, best = 0;
    for (auto [t, d] : ev) {
        cur += d;
        best = max(best, cur);
    }
    return best;
}`;

export function bruteMaxOverlap(seg: Interval[]): number {
	let best = 0;
	for (let t = 0; t <= 30; t++) best = Math.max(best, seg.filter(([s, e]) => s <= t && t < e).length);
	return best;
}

const text = {
	en: { title: 'intervals [s, e)', open: 'open (in the active set)', closedL: 'already closed', cur: 'current event', best: 'open at the best moment' },
	vi: { title: 'các đoạn [s, e)', open: 'đang mở (trong tập đang mở)', closedL: 'đã đóng', cur: 'sự kiện đang xét', best: 'đang mở tại thời điểm tốt nhất' },
} satisfies Record<Lang, Record<string, string>>;

export function* maxOverlap(seg: Interval[], lang: Lang): Generator<Step<TlFrame>> {
	const t = text[lang];
	const L = { build: lineOf(OVERLAP_CODE, 'ev.push_back({s, +1})'), sort: lineOf(OVERLAP_CODE, 'sort(ev.begin()'), add: lineOf(OVERLAP_CODE, 'cur += d'), best: lineOf(OVERLAP_CODE, 'best = max'), ret: lineOf(OVERLAP_CODE, 'return best') };
	const ev = seg.flatMap(([s, e], i) => [
		{ at: s, d: 1, i },
		{ at: e, d: -1, i },
	]);
	const sorted = [...ev].sort((x, y) => x.at - y.at || x.d - y.d || x.i - y.i);
	const state = seg.map(() => 'idle' as 'idle' | 'open' | 'closed');
	let cur = 0;
	let best = 0;
	let bestAt = -1;
	let bestSet: number[] = [];

	const frame = (k: number, phase: 'input' | 'sorted' | 'event' | 'done'): TlFrame => {
		const events: TlEvent[] = (phase === 'input' ? ev : sorted).map((e, j) => ({
			at: e.at,
			kind: e.d > 0 ? 'start' : 'end',
			item: nameOf(e.i),
			mark: phase === 'event' && j === k ? 'active' : phase === 'event' && j < k ? 'muted' : phase === 'done' ? 'muted' : undefined,
		}));
		const items = seg.map(([s, e], i) => {
			let mark: Mark | undefined = state[i] === 'open' ? 'candidate' : state[i] === 'closed' ? 'muted' : undefined;
			if (phase === 'event' && sorted[k].i === i) mark = 'active';
			if (phase === 'done') mark = bestSet.includes(i) ? 'done' : 'muted';
			return { id: nameOf(i), from: s, to: e, mark };
		});
		const open = seg.map((_, i) => i).filter((i) => state[i] === 'open');
		return {
			title: t.title,
			items,
			events: phase === 'input' ? undefined : events,
			sweep: phase === 'event' ? { at: sorted[k].at, label: `t = ${sorted[k].at}` } : null,
			markers: bestAt >= 0 && phase !== 'input' ? [{ at: bestAt, label: `best @ ${bestAt}`, mark: 'done' }] : [],
			panels: phase === 'event' || phase === 'done' ? [{ title: tlLabels[lang].active, items: (phase === 'done' ? bestSet : open).map((i) => ({ text: nameOf(i), sub: `${seg[i][0]}–${seg[i][1]}`, mark: phase === 'done' ? 'done' : 'candidate' })) }] : [],
			stats: [
				{ label: 'cur', value: cur, mark: phase === 'event' ? 'active' : undefined },
				{ label: 'best', value: best, mark: 'done' },
			],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'candidate', label: t.open },
				{ mark: 'muted', label: t.closedL },
				{ mark: 'done', label: t.best },
			],
		};
	};

	yield { state: frame(-1, 'input'), line: L.build, msg: 'input', vars: { n: seg.length }, args: { m: 2 * seg.length } };
	yield { state: frame(-1, 'sorted'), line: L.sort, msg: 'sorted', vars: { 'ev.size()': ev.length } };
	for (let k = 0; k < sorted.length; k++) {
		const e = sorted[k];
		cur += e.d;
		state[e.i] = e.d > 0 ? 'open' : 'closed';
		const improved = cur > best;
		if (improved) {
			best = cur;
			bestAt = e.at;
			bestSet = state.map((s, i) => (s === 'open' ? i : -1)).filter((i) => i >= 0);
		}
		const tie = sorted.some((o, j) => j !== k && o.at === e.at && o.d !== e.d);
		yield {
			state: frame(k, 'event'),
			line: improved ? L.best : L.add,
			msg: e.d > 0 ? (improved ? 'start.best' : 'start') : tie ? 'end.tie' : 'end',
			vars: { t: e.at, d: e.d > 0 ? '+1' : '-1', cur, best },
			args: { name: nameOf(e.i) },
		};
	}
	yield { state: frame(-1, 'done'), line: L.ret, msg: 'done', vars: { best }, args: { at: bestAt, names: bestSet.map(nameOf).join(', ') } };
}

export const overlapMessages: Messages = {
	en: {
		input: 'Each interval [s, e) becomes two events: +1 at s (it opens) and −1 at e (it closes). {n} intervals give {m} events.',
		sorted: 'Sort the events by time. At equal times the end (−1) comes first: an interval ending at t and one starting at t never overlap.',
		start: 't = {t}: {name} opens, cur = {cur}. Not more than best = {best}.',
		'start.best': 't = {t}: {name} opens, cur = {cur}: a new maximum, best = {best}.',
		end: 't = {t}: {name} closes, cur = {cur}.',
		'end.tie': 't = {t}: {name} closes before anything that starts at {t} opens (tie rule), cur = {cur}.',
		done: 'All events done. At most {best} intervals overlap, for example just after t = {at}: {names}. Sorting dominates: O(n log n).',
	},
	vi: {
		input: 'Mỗi đoạn [s, e) thành hai sự kiện: +1 tại s (mở) và −1 tại e (đóng). {n} đoạn cho {m} sự kiện.',
		sorted: 'Sắp các sự kiện theo thời gian. Khi bằng thời gian, sự kiện kết thúc (−1) đứng trước: đoạn kết thúc tại t và đoạn bắt đầu tại t không bao giờ chồng nhau.',
		start: 't = {t}: {name} mở, cur = {cur}. Không vượt best = {best}.',
		'start.best': 't = {t}: {name} mở, cur = {cur}: cực đại mới, best = {best}.',
		end: 't = {t}: {name} đóng, cur = {cur}.',
		'end.tie': 't = {t}: {name} đóng trước khi các đoạn bắt đầu tại {t} được mở (quy tắc khi bằng nhau), cur = {cur}.',
		done: 'Đã xử lý hết sự kiện. Nhiều nhất {best} đoạn chồng nhau, ví dụ ngay sau t = {at}: {names}. Bước sắp xếp chiếm ưu thế: O(n log n).',
	},
};

export const maxOverlapDemo: EngineDemo<Interval[], TlFrame> = {
	id: 'overlap',
	code: OVERLAP_CODE,
	messages: overlapMessages,
	errors: tlErrors,
	fields: [{ key: 'seg', label: { en: 'Intervals [s, e)', vi: 'Các đoạn [s, e)' }, hint: { en: 'pairs "s e", up to 10, 0 ≤ s < e ≤ 30', vi: 'các cặp "s e", tối đa 10, 0 ≤ s < e ≤ 30' } }],
	example: [
		[1, 4],
		[2, 6],
		[4, 7],
		[5, 9],
		[6, 8],
		[9, 11],
	],
	random: (rnd) => randomIntervals(rnd),
	format: (v) => ({ seg: formatIntervals(v) }),
	parse: (raw) => parseIntervals(raw.seg ?? ''),
	run: (seg, lang) => maxOverlap(seg, lang),
};
