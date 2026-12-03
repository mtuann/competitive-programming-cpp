/**
 * Demo of the Offline Tricks page: parallel binary search on CSES 2101 New Roads Queries
 * (templates/data-structures/parallel-binary-search.cpp). Roads are built on days 1..T; query j asks for the first
 * day after which a_j and b_j are connected. Every query keeps (lo, hi] (first_true idiom: lo is a false day, hi a
 * true day, T + 1 a virtual "never" day). Each round buckets the open queries by mid, resets the DSU, adds the roads
 * day by day and checks each query at its mid. Convention: cities 1..n, days 0..T (day 0 = no road), query ids
 * q0, q1, ... in input order.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/parallel-binary-search.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const PBS_CODE = extractBlock(template, 'vector<int> lo(q, -1), hi(q, T + 1);', 'struct DSU');
const line = lineFinder(PBS_CODE);
export const PBS_LINES = {
	init: line('vector<int> lo(q, -1), hi(q, T + 1);'),
	bucket: line('if (hi[j] - lo[j] > 1) order[pos'),
	stop: line('if (open == 0) break;'),
	reset: line('reset();'),
	apply: line('if (t > 0) apply(t);'),
	yes: line('if (check(j)) hi[j] = t;'),
	no: line('else lo[j] = t;'),
	ret: line('return hi;'),
};

export interface PbsInput {
	/** Roads [a, b] built on days 1..T (cities 1..n). */
	roads: [number, number][];
	/** Queries [a, b] in input order. */
	qs: [number, number][];
}
export const PBS_EXAMPLE: PbsInput = { roads: [[1, 2], [2, 3], [1, 3], [2, 5]], qs: [[1, 3], [3, 4], [3, 5]] };

const citiesOf = ({ roads, qs }: PbsInput) => Math.max(1, ...roads.flat(), ...qs.flat());

/** Brute force: the first day t in 0..T after which a and b are connected, T + 1 if never. */
export function bruteFirstDay({ roads }: PbsInput, n: number, a: number, b: number): number {
	const parent = Array.from({ length: n + 1 }, (_, i) => i);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	if (a === b) return 0;
	for (let t = 1; t <= roads.length; t += 1) {
		parent[find(roads[t - 1][0])] = find(roads[t - 1][1]);
		if (find(a) === find(b)) return t;
	}
	return roads.length + 1;
}

/** Plain model of the template: answers (T + 1 = never) and the (lo, hi] of every query after each round. */
export function pbsRounds({ roads, qs }: PbsInput) {
	const T = roads.length;
	const n = citiesOf({ roads, qs });
	const lo = qs.map(() => -1);
	const hi = qs.map(() => T + 1);
	const history: { mid: (number | null)[]; lo: number[]; hi: number[] }[] = [];
	while (qs.some((_, j) => hi[j] - lo[j] > 1)) {
		const mid = qs.map((_, j) => (hi[j] - lo[j] > 1 ? Math.trunc((lo[j] + hi[j]) / 2) : null));
		const parent = Array.from({ length: n + 1 }, (_, i) => i);
		const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
		for (let t = 0; t <= T; t += 1) {
			if (t > 0) parent[find(roads[t - 1][0])] = find(roads[t - 1][1]);
			qs.forEach(([a, b], j) => {
				if (mid[j] !== t) return;
				if (find(a) === find(b)) hi[j] = t;
				else lo[j] = t;
			});
		}
		history.push({ mid, lo: [...lo], hi: [...hi] });
	}
	return { ans: [...hi], rounds: history.length, history };
}

const T_ = {
	en: { day: 'day t (road built that day)', find: 'find(v) for cities v', queries: 'queries: (lo, hi], mid', cur: 'day being added', added: 'road already added', check: 'query checked now', same: 'connected', apart: 'not connected', never: 'never' },
	vi: { day: 'ngày t (con đường xây hôm đó)', find: 'find(v) của các thành phố v', queries: 'truy vấn: (lo, hi], mid', cur: 'ngày đang thêm', added: 'đường đã thêm', check: 'truy vấn đang kiểm tra', same: 'đã liên thông', apart: 'chưa liên thông', never: 'không bao giờ' },
} satisfies Record<Lang, Record<string, string>>;

const show = (x: number, T: number) => (x === T + 1 ? '∞' : String(x));

function* pbsSteps(input: PbsInput, lang: Lang): Generator<Step<ApFrame>> {
	const { roads, qs } = input;
	const T = roads.length;
	const n = citiesOf(input);
	const t_ = T_[lang];
	const lo = qs.map(() => -1);
	const hi = qs.map(() => T + 1);
	let parent = Array.from({ length: n + 1 }, (_, i) => i);
	const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
	const peek = (x: number): number => (parent[x] === x ? x : peek(parent[x]));
	let mid: (number | null)[] = qs.map(() => null);
	let round = 0;

	const frame = (t: number | null, check?: { j: number; ok: boolean }, final = false): ApFrame => {
		const dayMarks: Record<number, Mark | undefined> = {};
		if (t !== null) for (let d = 1; d <= T; d += 1) dayMarks[d] = d < t ? 'visited' : d === t ? 'active' : 'muted';
		const brackets = qs
			.map((_, j) => j)
			.filter((j) => final || hi[j] - lo[j] > 1 || check?.j === j)
			.map((j) => ({ from: lo[j] + 1, to: hi[j], label: `q${j}`, mark: (check?.j === j ? 'active' : final ? 'done' : 'range') as Mark }));
		const findMarks: Record<number, Mark | undefined> = {};
		if (check) {
			const [a, b] = qs[check.j];
			findMarks[a - 1] = check.ok ? 'done' : 'bad';
			findMarks[b - 1] = check.ok ? 'done' : 'bad';
		}
		const pointers = [];
		if (t !== null) pointers.push({ at: t, label: 't', mark: 'active' as Mark });
		return {
			rows: [
				{ title: t_.day, values: ['–', ...roads.map(([a, b]) => `${a}-${b}`), '∞'], marks: dayMarks, indexBase: 0, pointers, brackets },
				{ title: t_.find, values: Array.from({ length: n }, (_, v) => peek(v + 1)), marks: findMarks, indexBase: 1 },
			],
			stats: [
				{ label: lang === 'en' ? 'round' : 'vòng', value: round },
				{ label: 't', value: t === null ? '—' : t },
			],
			panels: [
				{
					title: t_.queries,
					items: qs.map(([a, b], j) => ({
						text: `q${j} (${a}, ${b})`,
						sub: hi[j] - lo[j] > 1 ? `(${lo[j]}, ${show(hi[j], T)}] mid ${mid[j] ?? '–'}` : `= ${hi[j] === T + 1 ? -1 : hi[j]}`,
						mark: (check?.j === j ? 'active' : hi[j] - lo[j] > 1 ? 'candidate' : 'done') as Mark,
					})),
				},
			],
			legend: [
				{ mark: 'active', label: t_.cur },
				{ mark: 'visited', label: t_.added },
				{ mark: 'range', label: '(lo, hi]' },
				{ mark: 'done', label: t_.same },
				{ mark: 'bad', label: t_.apart },
			],
		};
	};

	yield { state: frame(null), line: PBS_LINES.init, msg: 'init', vars: { q: qs.length, T }, args: { q: qs.length, T, T1: T + 1 } };
	while (true) {
		const open = qs.map((_, j) => j).filter((j) => hi[j] - lo[j] > 1);
		if (open.length === 0) break;
		round += 1;
		mid = qs.map((_, j) => (hi[j] - lo[j] > 1 ? Math.trunc((lo[j] + hi[j]) / 2) : null));
		parent = Array.from({ length: n + 1 }, (_, i) => i);
		yield {
			state: frame(0),
			line: PBS_LINES.reset,
			msg: 'round',
			vars: { round },
			args: { round, mids: open.map((j) => `q${j}→${mid[j]}`).join(', ') },
		};
		for (let t = 0; t <= T; t += 1) {
			if (t > 0) {
				const [a, b] = roads[t - 1];
				const merged = find(a) !== find(b);
				parent[find(a)] = find(b);
				yield { state: frame(t), line: PBS_LINES.apply, msg: merged ? 'apply' : 'apply.same', vars: { t, round }, args: { t, a, b } };
			}
			for (const j of open) {
				if (mid[j] !== t) continue;
				const [a, b] = qs[j];
				const ok = find(a) === find(b);
				if (ok) hi[j] = t;
				else lo[j] = t;
				yield {
					state: frame(t, { j, ok }),
					line: ok ? PBS_LINES.yes : PBS_LINES.no,
					msg: ok ? 'yes' : 'no',
					vars: { j, [`lo[${j}]`]: lo[j], [`hi[${j}]`]: show(hi[j], T) },
					args: { j, a, b, t, lo: lo[j], hi: show(hi[j], T) },
				};
			}
		}
	}
	yield {
		state: frame(null, undefined, true),
		line: PBS_LINES.ret,
		msg: 'done',
		vars: { round },
		args: { round, out: qs.map((_, j) => `q${j} = ${hi[j] === T + 1 ? -1 : hi[j]}`).join(', ') },
	};
}

export const pbsMessages: Messages = {
	en: {
		init: '{q} queries, T = {T} days. Every query starts with (lo, hi] = (-1, {T1}]: day -1 is surely false, day {T1} is a virtual "never" day that counts as true.',
		round: 'Round {round}. Every open query gets mid = (lo + hi) / 2 ({mids}). The DSU is reset to day 0: no roads.',
		apply: 'Day {t}: add road {a}-{b}. The DSU now holds the roads of days 1..{t}.',
		'apply.same': 'Day {t}: road {a}-{b} joins cities that are already connected; nothing changes.',
		yes: 'q{j} = ({a}, {b}) is checked at its mid {t}: connected. The answer is at most {t}: hi = {t}, now (lo, hi] = ({lo}, {hi}].',
		no: 'q{j} = ({a}, {b}) is checked at its mid {t}: not connected. The answer is after day {t}: lo = {t}, now (lo, hi] = ({lo}, {hi}].',
		done: 'Every interval has length 1 after {round} rounds; the answer is hi (∞ prints -1): {out}.',
	},
	vi: {
		init: '{q} truy vấn, T = {T} ngày. Mỗi truy vấn bắt đầu với (lo, hi] = (-1, {T1}]: ngày -1 chắc chắn sai, ngày {T1} là ngày ảo "không bao giờ", coi như đúng.',
		round: 'Vòng {round}. Mỗi truy vấn còn mở nhận mid = (lo + hi) / 2 ({mids}). DSU được đặt lại về ngày 0: chưa có đường nào.',
		apply: 'Ngày {t}: thêm đường {a}-{b}. DSU giờ chứa các đường của ngày 1..{t}.',
		'apply.same': 'Ngày {t}: đường {a}-{b} nối hai thành phố đã liên thông; không có gì thay đổi.',
		yes: 'q{j} = ({a}, {b}) được kiểm tra tại mid {t} của nó: đã liên thông. Đáp án không quá {t}: hi = {t}, giờ (lo, hi] = ({lo}, {hi}].',
		no: 'q{j} = ({a}, {b}) được kiểm tra tại mid {t} của nó: chưa liên thông. Đáp án sau ngày {t}: lo = {t}, giờ (lo, hi] = ({lo}, {hi}].',
		done: 'Sau {round} vòng mọi khoảng đều dài 1; đáp án là hi (∞ in ra -1): {out}.',
	},
};

/** Parses "1-2 2-3" (or "1,2; 2,3") into pairs of cities in 1..8. */
export function parsePairs(raw: string, maxCount: number): [number, number][] | null {
	const parts = raw.trim().split(/[\s;]+/).filter(Boolean);
	if (parts.length < 1 || parts.length > maxCount) return null;
	const out: [number, number][] = [];
	for (const p of parts) {
		const m = p.match(/^(\d+)[-,:](\d+)$/);
		if (!m) return null;
		const a = Number(m[1]), b = Number(m[2]);
		if (a < 1 || b < 1 || a > 8 || b > 8) return null;
		out.push([a, b]);
	}
	return out;
}

export const pbsDemo: EngineDemo<PbsInput, ApFrame> = {
	id: 'pbs',
	code: PBS_CODE,
	messages: pbsMessages,
	errors: {
		en: { ...apErrors.en, roads: 'Roads: 1–7 pairs a-b of cities 1..8, e.g. 1-2 2-3.', qs: 'Queries: 1–4 pairs a-b of cities 1..8, e.g. 1-3 3-4.' },
		vi: { ...apErrors.vi, roads: 'Đường: 1–7 cặp a-b với thành phố 1..8, ví dụ 1-2 2-3.', qs: 'Truy vấn: 1–4 cặp a-b với thành phố 1..8, ví dụ 1-3 3-4.' },
	},
	fields: [
		{ key: 'roads', label: { en: 'Roads by day', vi: 'Đường theo ngày' }, hint: { en: 'a-b, up to 7', vi: 'a-b, tối đa 7' } },
		{ key: 'qs', label: { en: 'Queries a-b', vi: 'Truy vấn a-b' }, hint: { en: 'up to 4', vi: 'tối đa 4' } },
	],
	example: PBS_EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 3, 6);
		const roads: [number, number][] = Array.from({ length: randInt(rnd, 3, 6) }, () => [randInt(rnd, 1, n), randInt(rnd, 1, n)]);
		const qs: [number, number][] = Array.from({ length: randInt(rnd, 2, 4) }, () => [randInt(rnd, 1, n), randInt(rnd, 1, n)]);
		return { roads, qs };
	},
	format: (s) => ({ roads: s.roads.map(([a, b]) => `${a}-${b}`).join(' '), qs: s.qs.map(([a, b]) => `${a}-${b}`).join(' ') }),
	parse: (raw) => {
		const roads = parsePairs(raw.roads ?? '', 7);
		if (!roads) return { ok: false, error: 'roads' };
		const qs = parsePairs(raw.qs ?? '', 4);
		if (!qs) return { ok: false, error: 'qs' };
		return { ok: true, value: { roads, qs } };
	},
	run: (input, lang) => pbsSteps(input, lang),
};
