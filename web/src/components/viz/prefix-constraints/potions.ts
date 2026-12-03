/**
 * Model of the Prefix Constraints page: the template's `keep_nonneg_prefix` (templates/greedy/prefix-heap-repair.cpp)
 * on Potions. Each potion is taken; when the health drops below 0, the smallest kept value (top of the min-heap,
 * ties by smaller index) is given back. Drawn by the array-pointers engine: the potions, the health after each
 * prefix, the heap as chips.
 */
import template from '../../../../../templates/greedy/prefix-heap-repair.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors, apLabels } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';

export const POTIONS_CODE = extractBlock(template, 'vector<char> keep_nonneg_prefix');
export const L = lineTable(POTIONS_CODE, {
	init: 'long long sum = start;',
	take: 'kept[i] = 1;  // take it',
	check: 'if (sum < 0) {',
	drop: 'kept[j] = 0;',
	ret: 'return kept;',
});

/** What happened at each potion: the run as data (used by the demo, the figures and the tests). */
export interface PotionEvent {
	i: number;
	/** health after taking a[i], before any repair */
	tentative: number;
	/** index given back (may be i itself), or -1 */
	dropped: number;
	/** health after the step */
	health: number;
	kept: boolean[];
}

export function keepNonnegPrefix(a: number[], start = 0): PotionEvent[] {
	const kept = a.map(() => false);
	const heap: number[] = [];
	let sum = start;
	const out: PotionEvent[] = [];
	for (let i = 0; i < a.length; i++) {
		kept[i] = true;
		sum += a[i];
		heap.push(i);
		const tentative = sum;
		let dropped = -1;
		if (sum < 0) {
			heap.sort((x, y) => a[x] - a[y] || x - y);
			dropped = heap.shift()!;
			kept[dropped] = false;
			sum -= a[dropped];
		}
		out.push({ i, tentative, dropped, health: sum, kept: [...kept] });
	}
	return out;
}

/** "Drink a potion only if the health stays >= 0": the tempting wrong rule. */
export function skipIfBreaks(a: number[]): boolean[] {
	let h = 0;
	return a.map((x) => (h + x >= 0 ? ((h += x), true) : false));
}

/** Every subset: the largest number of potions with all prefix healths >= 0. */
export function bruteMaxKept(a: number[]): number {
	let best = 0;
	for (let m = 0; m < 1 << a.length; m++) {
		let h = 0;
		let ok = true;
		let c = 0;
		for (let i = 0; i < a.length && ok; i++)
			if ((m >> i) & 1) {
				h += a[i];
				c++;
				ok = h >= 0;
			}
		if (ok) best = Math.max(best, c);
	}
	return best;
}

const text = {
	en: { a: 'potions a[i] (fixed order)', h: 'health after the first i + 1', heap: 'min-heap of the kept values', kept: 'kept (in the heap)', cur: 'potion i being taken', back: 'given back', ok: 'kept at the end', neg: 'health < 0: the prefix broke', count: 'kept', health: 'health' },
	vi: { a: 'bình thuốc a[i] (thứ tự cố định)', h: 'máu sau i + 1 bình đầu', heap: 'min-heap các giá trị đang giữ', kept: 'đang giữ (trong heap)', cur: 'bình i đang uống', back: 'đã trả lại', ok: 'được giữ đến cuối', neg: 'máu < 0: tiền tố bị vỡ', count: 'số bình', health: 'máu' },
} satisfies Record<Lang, Record<string, string>>;

export function* potionSteps(a: number[], lang: Lang): Generator<Step<ApFrame>> {
	const t = text[lang];
	const ev = keepNonnegPrefix(a);
	const healthRow: (number | string)[] = a.map(() => '');
	const frame = (k: number, phase: 'init' | 'take' | 'drop' | 'done'): ApFrame => {
		const e = k >= 0 ? ev[k] : undefined;
		const kept = e ? e.kept : a.map(() => false);
		const marks: Record<number, Mark | undefined> = {};
		const given = new Set(ev.slice(0, k + 1).filter((x) => x.dropped >= 0).map((x) => x.dropped));
		for (let i = 0; i <= k; i++) marks[i] = phase === 'done' ? (kept[i] ? 'done' : 'bad') : kept[i] || (phase === 'take' && i === k) ? 'candidate' : given.has(i) ? 'bad' : undefined;
		if (phase === 'take' && e) marks[k] = 'active';
		if (phase === 'drop' && e) marks[e.dropped] = 'bad';
		const hMarks: Record<number, Mark | undefined> = {};
		if (e && phase === 'take' && e.tentative < 0) hMarks[k] = 'bad';
		else if (e) hMarks[k] = 'active';
		const heapIdx = kept.map((x, i) => (x || (phase === 'take' && i === k) ? i : -1)).filter((i) => i >= 0 && i <= k);
		if (phase === 'take' && e && e.dropped >= 0 && !heapIdx.includes(e.dropped)) heapIdx.push(e.dropped);
		heapIdx.sort((x, y) => a[x] - a[y] || x - y);
		const chips = heapIdx.map((i, p) => ({ text: String(a[i]), sub: `#${i}`, mark: (phase === 'take' && e && e.tentative < 0 && p === 0 ? 'active' : 'candidate') as Mark }));
		const legend = [
			{ mark: 'active' as Mark, label: t.cur },
			{ mark: 'candidate' as Mark, label: t.kept },
			{ mark: 'bad' as Mark, label: phase === 'take' && e && e.tentative < 0 ? t.neg : t.back },
		];
		if (phase === 'done') legend.splice(0, 2, { mark: 'done', label: t.ok });
		return {
			rows: [
				{ title: t.a, values: [...a], marks, pointers: e && phase !== 'done' ? [{ at: k, label: 'i', mark: 'active' }] : [] },
				{ title: t.h, values: [...healthRow], marks: hMarks },
			],
			stats: [
				{ label: t.health, value: e ? (phase === 'take' ? e.tentative : e.health) : 0, mark: e && phase === 'take' && e.tentative < 0 ? 'bad' : undefined },
				{ label: t.count, value: phase === 'take' && e ? kept.filter(Boolean).length + (e.dropped >= 0 ? 1 : 0) : kept.filter(Boolean).length },
			],
			panels: [{ title: t.heap, items: chips, ends: [apLabels[lang].top, ''], empty: '∅' }],
			legend,
		};
	};
	yield { state: frame(-1, 'init'), line: L.init, msg: 'init', vars: { n: a.length, sum: 0 } };
	for (let k = 0; k < a.length; k++) {
		const e = ev[k];
		healthRow[k] = e.tentative;
		yield {
			state: frame(k, 'take'),
			line: e.tentative < 0 ? L.check : L.take,
			msg: e.tentative < 0 ? 'broke' : 'take',
			vars: { i: k, 'a[i]': a[k], sum: e.tentative },
			args: { ai: a[k], h: e.tentative },
		};
		if (e.dropped >= 0) {
			healthRow[k] = e.health;
			yield {
				state: frame(k, 'drop'),
				line: L.drop,
				msg: e.dropped === k ? 'dropSelf' : 'dropOld',
				vars: { i: k, j: e.dropped, sum: e.health },
				args: { v: a[e.dropped], h: e.health },
			};
		}
	}
	const last = ev[ev.length - 1];
	const kept = last.kept.filter(Boolean).length;
	yield { state: frame(a.length - 1, 'done'), line: L.ret, msg: 'done', vars: { kept }, args: { kept, back: a.length - kept, h: last.health } };
}

export const messages: Messages = {
	en: {
		init: '{n} potions in a fixed order. Take every potion; repair only when the health drops below 0.',
		take: 'Take a[{i}] = {ai} and push it into the heap. Health = {h} ≥ 0: this prefix is fine.',
		broke: 'Take a[{i}] = {ai}: health = {h} < 0, the prefix broke. One potion must go, and the heap top is the most harmful one kept.',
		dropOld: 'Give back a[{j}] = {v} (the smallest kept value, an OLD potion). Health = {h}: the same count as before this step, and as much health as possible.',
		dropSelf: 'The smallest kept value is the current potion a[{j}] = {v} itself, so it is the one given back. Health = {h}.',
		done: 'Done: {kept} potions kept, {back} given back, final health {h}. Every prefix had health ≥ 0 after its repair.',
	},
	vi: {
		init: '{n} bình thuốc theo thứ tự cố định. Uống mọi bình; chỉ sửa khi máu xuống dưới 0.',
		take: 'Uống a[{i}] = {ai} và đẩy vào heap. Máu = {h} ≥ 0: tiền tố này vẫn ổn.',
		broke: 'Uống a[{i}] = {ai}: máu = {h} < 0, tiền tố bị vỡ. Phải bỏ một bình, và đỉnh heap là bình có hại nhất đang giữ.',
		dropOld: 'Trả lại a[{j}] = {v} (giá trị nhỏ nhất đang giữ, một bình CŨ). Máu = {h}: số bình như trước bước này, và máu lớn nhất có thể.',
		dropSelf: 'Giá trị nhỏ nhất đang giữ chính là bình hiện tại a[{j}] = {v}, nên trả lại nó. Máu = {h}.',
		done: 'Xong: giữ {kept} bình, trả lại {back} bình, máu cuối {h}. Sau mỗi lần sửa, mọi tiền tố đều có máu ≥ 0.',
	},
};

/** The worked example: the Potions sample 4 -4 1 -3 1 -3 with one more potion -5 (both kinds of repair). */
export const EXAMPLE = [4, -4, 1, -3, 1, -3, -5];
export const SAMPLE = [4, -4, 1, -3, 1, -3];

export const potionsDemo: EngineDemo<number[], ApFrame> = {
	id: 'potions',
	code: POTIONS_CODE,
	messages,
	errors: apErrors,
	fields: [{ key: 'a', label: { en: 'Potions a', vi: 'Bình thuốc a' }, hint: { en: '1–12 integers in -9..9', vi: '1–12 số nguyên trong -9..9' } }],
	example: EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 6, 10) }, () => randInt(rnd, -6, 5)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: -9, max: 9, maxCount: 12 }),
	run: (a, lang) => potionSteps(a, lang),
};
