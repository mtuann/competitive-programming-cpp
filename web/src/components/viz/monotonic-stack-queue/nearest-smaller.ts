/**
 * Demo for the Monotonic Stack / Queue page: nearest strictly smaller value on the left, running the
 * template's own function (templates/data-structures/monotonic-stack-nearest-smaller.cpp) on the
 * array-pointers engine. The page's static figures pick steps of this same generator (figures.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/monotonic-stack-nearest-smaller.cpp?raw';
import { extractBlock, lineOf, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors, apLabels } from '../engines/array-pointers/labels';
import type { ApArc, ApFrame } from '../engines/array-pointers/types';

export const NSV_CODE = extractBlock(template, 'vector<int> nearest_smaller_left');
export const NSV_EXAMPLE = [2, 5, 1, 4, 8, 3, 2, 5];

/** Backward scan: the reference answer (0-based, -1 = none). */
export function bruteNearestSmaller(a: number[]): number[] {
	return a.map((v, i) => {
		for (let j = i - 1; j >= 0; j--) if (a[j] < v) return j;
		return -1;
	});
}

/** Facts of one run, for tests and prose: answers, who popped whom, stack size after each push. */
export function nsvFacts(a: number[]) {
	const prev: number[] = [];
	const poppedBy = new Array<number>(a.length).fill(-1);
	const stackAfter: number[][] = [];
	const st: number[] = [];
	let pops = 0;
	for (let i = 0; i < a.length; i++) {
		while (st.length && a[st[st.length - 1]] >= a[i]) {
			poppedBy[st.pop()!] = i;
			pops++;
		}
		prev.push(st.length ? st[st.length - 1] : -1);
		st.push(i);
		stackAfter.push([...st]);
	}
	return { prev, poppedBy, stackAfter, pops, pushes: a.length };
}

const text = {
	en: { a: 'array a', st: 'stack st (a[] strictly increasing upward)', prev: 'prev[i] (0-based, -1 = none)', current: 'a[i] being processed', waiting: 'on the stack', popped: 'popped now (a[top] ≥ a[i])', gone: 'popped earlier: never an answer again', answer: 'the answer prev[i]' },
	vi: { a: 'mảng a', st: 'ngăn xếp st (a[] tăng ngặt lên đỉnh)', prev: 'prev[i] (từ 0, -1 = không có)', current: 'a[i] đang xét', waiting: 'đang nằm trong ngăn xếp', popped: 'vừa bị lấy ra (a[top] ≥ a[i])', gone: 'đã bị lấy ra: không bao giờ là đáp án nữa', answer: 'đáp án prev[i]' },
} satisfies Record<Lang, Record<string, string>>;

export function* nearestSmaller(a: number[], lang: Lang, code = NSV_CODE): Generator<Step<ApFrame>> {
	const n = a.length;
	const t = text[lang];
	const L = { init: lineOf(code, 'vector<int> st;'), pop: lineOf(code, 'st.pop_back()'), answer: lineOf(code, 'prev[i] = st.empty()'), ret: lineOf(code, 'return prev;') };
	const prev: (number | null)[] = new Array(n).fill(null);
	const gone = new Set<number>();
	const st: number[] = [];
	let pops = 0;

	const frame = (i: number, extra: { popped?: number; answered?: boolean; final?: boolean } = {}): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (const k of gone) marks[k] = 'muted';
		for (const k of st) marks[k] = 'candidate';
		if (extra.popped !== undefined) marks[extra.popped] = 'bad';
		if (extra.answered && prev[i]! >= 0) marks[prev[i]!] = 'done';
		if (i >= 0 && i < n) marks[i] = 'active';
		const arcs: ApArc[] = extra.answered && prev[i]! >= 0 ? [{ from: i, to: prev[i]!, mark: 'done' }] : [];
		const prevMarks: Record<number, Mark | undefined> = {};
		if (extra.answered) prevMarks[i] = 'done';
		if (extra.final) for (let k = 0; k < n; k++) prevMarks[k] = 'done';
		return {
			rows: [
				{ title: t.a, values: [...a], marks, arcs, pointers: i >= 0 && i < n ? [{ at: i, label: 'i', mark: 'active' }] : [] },
				{
					title: t.st,
					values: st.map((k) => a[k]),
					subs: st.map((k) => `#${k}`),
					indexBase: null,
					marks: Object.fromEntries(st.map((_, p) => [p, 'candidate' as Mark])),
					pointers: st.length ? [{ at: st.length - 1, label: apLabels[lang].top }] : [],
					empty: apLabels[lang].empty,
				},
				{ title: t.prev, values: prev.map((v) => (v === null ? '·' : v)), marks: prevMarks },
			],
			stats: [
				{ label: 'i', value: i >= 0 && i < n ? i : '—' },
				{ label: 'st.size()', value: st.length },
				{ label: 'pops', value: pops },
			],
			legend: [
				{ mark: 'active', label: t.current },
				{ mark: 'candidate', label: t.waiting },
				{ mark: 'bad', label: t.popped },
				{ mark: 'muted', label: t.gone },
				{ mark: 'done', label: t.answer },
			],
		};
	};

	yield { state: frame(-1), line: L.init, msg: 'init', vars: { n } };
	for (let i = 0; i < n; i++) {
		while (st.length && a[st[st.length - 1]] >= a[i]) {
			const top = st.pop()!;
			pops++;
			yield {
				state: frame(i, { popped: top }),
				line: L.pop,
				msg: 'pop',
				vars: { i, 'a[i]': a[i], 'st.size()': st.length },
				args: { top, atop: a[top], ai: a[i] },
			};
			gone.add(top);
		}
		prev[i] = st.length ? st[st.length - 1] : -1;
		const ans = prev[i]!;
		yield {
			state: frame(i, { answered: true }),
			line: L.answer,
			msg: ans < 0 ? 'answer.none' : 'answer',
			vars: { i, 'a[i]': a[i], 'prev[i]': ans },
			args: { ai: a[i], p: ans, ap: ans >= 0 ? a[ans] : 0 },
		};
		st.push(i);
	}
	yield { state: frame(n, { final: true }), line: L.ret, msg: 'done', vars: { pops }, args: { n, left: st.length } };
}

export const nsvMessages: Messages = {
	en: {
		init: 'Scan left to right. The stack holds the indices that can still be "the nearest smaller value" for a later position; their values increase from bottom to top.',
		pop: 'a[{top}] = {atop} ≥ a[{i}] = {ai}: index {top} is not smaller than a[{i}], and a[{i}] is closer to every later position, so {top} can never be an answer again. Pop it.',
		answer: 'The top a[{p}] = {ap} < {ai}: it is the nearest smaller value, prev[{i}] = {p}. Then push {i}.',
		'answer.none': 'The stack is empty: nothing on the left is smaller than {ai}, prev[{i}] = -1. Then push {i}.',
		done: 'Done. Each of the {n} indices was pushed once and popped at most once ({pops} pops, {left} left on the stack), so the scan is O(n).',
	},
	vi: {
		init: 'Duyệt từ trái sang phải. Ngăn xếp giữ các chỉ số còn có thể là "giá trị nhỏ hơn gần nhất" của một vị trí phía sau; giá trị của chúng tăng dần từ đáy lên đỉnh.',
		pop: 'a[{top}] = {atop} ≥ a[{i}] = {ai}: chỉ số {top} không nhỏ hơn a[{i}], mà a[{i}] lại gần mọi vị trí phía sau hơn, nên {top} không bao giờ là đáp án nữa. Lấy nó ra.',
		answer: 'Đỉnh a[{p}] = {ap} < {ai}: đó là giá trị nhỏ hơn gần nhất, prev[{i}] = {p}. Sau đó đẩy {i} vào.',
		'answer.none': 'Ngăn xếp rỗng: bên trái không có giá trị nào nhỏ hơn {ai}, prev[{i}] = -1. Sau đó đẩy {i} vào.',
		done: 'Xong. Mỗi chỉ số trong {n} chỉ số được đẩy vào một lần và lấy ra tối đa một lần ({pops} lần lấy ra, còn {left} chỉ số trong ngăn xếp), nên lượt duyệt là O(n).',
	},
};

export const nsvDemo: EngineDemo<number[], ApFrame> = {
	id: 'nsv',
	code: NSV_CODE,
	messages: nsvMessages,
	errors: apErrors,
	fields: [{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–16 integers in -99..99', vi: '1–16 số nguyên trong -99..99' } }],
	example: NSV_EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 6, 10) }, () => randInt(rnd, 1, 9)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: -99, max: 99, maxCount: 16 }),
	run: (a, lang) => nearestSmaller(a, lang),
};
