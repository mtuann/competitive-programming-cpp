/**
 * Circular Barn (USACO 616) for the array-pointers engine: every door is a candidate, each candidate is one walk
 * around the ring, the smallest total wins. The code panel is cut from the repository solution with ?raw, so the
 * highlighted lines are the solution's own. Rooms are 0-based, as in the solution.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import solution from '../../../../../solutions/foundations/simulation-complete-search/circularbarn.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';
import { BARN_SAMPLE } from './model';

export const BARN_CODE = extractBlock(solution, 'long long best = -1;', "cout << best << '\\n';", true);

const text = {
	en: { rooms: 'r: cows per room', dist: 'd: doors from the open door', contrib: 'd × r', totals: 'total of each door', door: 'door s', total: 'total', best: 'best', none: '—', cur: 'room being added', counted: 'already added', open: 'open door', winner: 'best door so far', wrap: '% n' },
	vi: { rooms: 'r: số bò mỗi phòng', dist: 'd: số cửa tính từ cửa mở', contrib: 'd × r', totals: 'tổng của từng cửa', door: 'cửa s', total: 'tổng', best: 'tốt nhất', none: '—', cur: 'phòng đang cộng', counted: 'đã cộng', open: 'cửa đang mở', winner: 'cửa tốt nhất đến lúc này', wrap: '% n' },
} satisfies Record<Lang, Record<string, string>>;

export const barnMessages: Messages = {
	en: {
		start: 'Complete search: every door is a candidate. For each one, simulate the walk and keep the smallest total. No candidate yet, so best = -1.',
		door: 'Candidate: unlock the door of room {s}. Reset total = 0 for this candidate.',
		add: 'Room {room} is {d} door(s) clockwise from room {s}: its {c} cows each pass {d} door(s), + {add}. total = {total}.',
		wrap: '({s} + {d}) % {n} = {room}: past the last room the ring wraps around to room {room}. Its {c} cows each pass {d} door(s), + {add}. total = {total}.',
		better: 'Door {s} costs {total}, less than the best so far: best = {total}.',
		first: 'Door {s} costs {total}. It is the first candidate, so best = {total}.',
		worse: 'Door {s} costs {total}, not less than best = {best}: keep the best.',
		done: 'All {n} doors tried, {n} × {n} = {steps} additions. The answer is {best} (door of room {door}).',
	},
	vi: {
		start: 'Duyệt toàn bộ: mỗi cửa là một ứng viên. Với từng cửa, mô phỏng đường đi rồi giữ tổng nhỏ nhất. Chưa có ứng viên nào, nên best = -1.',
		door: 'Ứng viên: mở cửa của phòng {s}. Đặt lại total = 0 cho ứng viên này.',
		add: 'Phòng {room} cách phòng {s} {d} cửa theo chiều kim đồng hồ: {c} con bò của nó mỗi con đi qua {d} cửa, + {add}. total = {total}.',
		wrap: '({s} + {d}) % {n} = {room}: qua phòng cuối, vòng tròn quay lại phòng {room}. {c} con bò của nó mỗi con đi qua {d} cửa, + {add}. total = {total}.',
		better: 'Cửa {s} tốn {total}, nhỏ hơn kết quả tốt nhất hiện có: best = {total}.',
		first: 'Cửa {s} tốn {total}. Đây là ứng viên đầu tiên, nên best = {total}.',
		worse: 'Cửa {s} tốn {total}, không nhỏ hơn best = {best}: giữ nguyên best.',
		done: 'Đã thử cả {n} cửa, {n} × {n} = {steps} phép cộng. Đáp án là {best} (cửa của phòng {door}).',
	},
};

export function* barnSteps(r: number[], lang: Lang, code = BARN_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const n = r.length;
	const line = lineFinder(code);
	const L = {
		start: line('long long best = -1;'),
		door: line('long long total = 0;'),
		add: line('total += d * r'),
		cmp: line('if (best < 0 || total < best)'),
		done: line("cout << best"),
	};
	const totals: (number | string)[] = Array.from({ length: n }, () => '');
	let best = -1;
	let bestDoor = -1;
	const frame = (s: number, upto: number, opts: { wrap?: boolean; total?: number } = {}): ApFrame => {
		// upto = the last distance already added for door s (-1: none yet); s = -1 before the first door
		const roomMarks: Record<number, Mark | undefined> = {};
		const dist: (number | string)[] = Array.from({ length: n }, () => '');
		const contrib: (number | string)[] = Array.from({ length: n }, () => '');
		if (s >= 0) {
			for (let d = 0; d <= upto; d++) {
				const room = (s + d) % n;
				dist[room] = d;
				contrib[room] = d * r[room];
				roomMarks[room] = d === upto ? 'active' : 'visited';
			}
		}
		const pointers = [];
		if (s >= 0) pointers.push({ at: s, label: 's', mark: 'candidate' as Mark });
		if (s >= 0 && upto >= 1) pointers.push({ at: (s + upto) % n, label: 'room', mark: 'active' as Mark });
		const totalMarks: Record<number, Mark | undefined> = {};
		if (bestDoor >= 0) totalMarks[bestDoor] = 'done';
		if (s >= 0 && upto >= n - 1 && s !== bestDoor) totalMarks[s] = 'candidate';
		return {
			rows: [
				{
					title: t.rooms,
					values: [...r],
					marks: roomMarks,
					pointers,
					arcs: opts.wrap ? [{ from: n - 1, to: 0, label: t.wrap, mark: 'active' as Mark }] : [],
				},
				{ title: t.dist, values: dist, marks: { ...roomMarks } },
				{ title: t.contrib, values: contrib, marks: { ...roomMarks } },
				{ title: t.totals, values: [...totals], marks: totalMarks },
			],
			stats: [
				{ label: t.door, value: s >= 0 ? s : t.none },
				{ label: t.total, value: opts.total ?? t.none },
				{ label: t.best, value: best >= 0 ? best : t.none },
			],
			legend: [
				{ mark: 'candidate', label: t.open },
				{ mark: 'active', label: t.cur },
				{ mark: 'visited', label: t.counted },
				{ mark: 'done', label: t.winner },
			],
		};
	};
	yield { state: frame(-1, -1), line: L.start, msg: 'start', vars: { best } };
	for (let s = 0; s < n; s++) {
		let total = 0;
		yield { state: frame(s, -1, { total }), line: L.door, msg: 'door', vars: { s, total } };
		for (let d = 0; d < n; d++) {
			const room = (s + d) % n;
			total += d * r[room];
			const wrap = s + d === n; // the first room reached through the wrap-around
			yield {
				state: frame(s, d, { wrap, total }),
				line: L.add,
				msg: wrap ? 'wrap' : 'add',
				vars: { s, d, total },
				args: { room, c: r[room], add: d * r[room], n },
			};
		}
		totals[s] = total;
		const old = best;
		let msg = 'worse';
		if (best < 0 || total < best) {
			msg = best < 0 ? 'first' : 'better';
			best = total;
			bestDoor = s;
		}
		yield { state: frame(s, n - 1, { total }), line: L.cmp, msg, vars: { s, total, best }, args: { old } };
	}
	yield { state: frame(-1, -1), line: L.done, msg: 'done', vars: { best }, args: { n, steps: n * n, door: bestDoor } };
}

export const barnDemo: EngineDemo<number[], ApFrame> = {
	id: 'circular-barn',
	code: BARN_CODE,
	messages: barnMessages,
	errors: { en: { ...apErrors.en }, vi: { ...apErrors.vi } },
	fields: [{ key: 'r', label: { en: 'Cows per room r', vi: 'Số bò mỗi phòng r' }, hint: { en: '3–7 integers in 1..100', vi: '3–7 số nguyên trong 1..100' } }],
	example: BARN_SAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 3, 7) }, () => randInt(rnd, 1, 9)),
	format: (r) => ({ r: r.join(' ') }),
	parse: (raw) => parseIntList(raw.r ?? '', { min: 1, max: 100, minCount: 3, maxCount: 7 }),
	run: (r, lang) => barnSteps(r, lang),
};
