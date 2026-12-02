/**
 * Demo: next greater element with a monotonic stack (array-pointers engine).
 * The code panel is a short teaching snippet (the repository template solves the mirrored
 * "nearest smaller on the left" problem with the same stack discipline).
 */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import { lineOf, parseIntList, randInt, type EngineDemo } from '../../../kit/stepper/demo';
import { apErrors, apLabels } from '../labels';
import type { ApArc, ApFrame } from '../types';

export const NGE_CODE = `vector<int> next_greater(const vector<int>& a) {
    int n = a.size();
    vector<int> ans(n, -1);   // index of the next greater element
    vector<int> st;           // indices still waiting; a[] decreasing
    for (int i = 0; i < n; ++i) {
        while (!st.empty() && a[st.back()] < a[i]) {
            ans[st.back()] = i;
            st.pop_back();
        }
        st.push_back(i);
    }
    return ans;               // -1: nothing greater on the right
}`;

export function bruteNextGreater(a: number[]): number[] {
	return a.map((v, i) => {
		for (let j = i + 1; j < a.length; j++) if (a[j] > v) return j;
		return -1;
	});
}

const text = {
	en: { a: 'array a', st: 'stack st (a[] decreasing upward)', ans: 'ans[i] = index of next greater', waiting: 'waiting on the stack', current: 'a[i] being processed', answered: 'answer found', none: 'no greater element' },
	vi: { a: 'mảng a', st: 'ngăn xếp st (a[] giảm dần lên đỉnh)', ans: 'ans[i] = chỉ số lớn hơn kế tiếp', waiting: 'đang chờ trong ngăn xếp', current: 'a[i] đang xét', answered: 'đã có đáp án', none: 'không có phần tử lớn hơn' },
} satisfies Record<Lang, Record<string, string>>;

export function* nextGreater(a: number[], lang: Lang): Generator<Step<ApFrame>> {
	const n = a.length;
	const t = text[lang];
	const L = { init: lineOf(NGE_CODE, 'vector<int> st;'), test: lineOf(NGE_CODE, 'while (!st.empty()'), pop: lineOf(NGE_CODE, 'ans[st.back()] = i'), push: lineOf(NGE_CODE, 'st.push_back(i)'), ret: lineOf(NGE_CODE, 'return ans') };
	const ans = new Array<number>(n).fill(-2); // -2 = not decided yet
	const st: number[] = [];
	let pops = 0;

	const frame = (i: number, extra: { justSet?: number[]; arcs?: ApArc[]; final?: boolean } = {}): ApFrame => {
		const marks: Record<number, Mark | undefined> = {};
		for (let k = 0; k < n; k++) if (ans[k] >= 0) marks[k] = 'visited';
		for (const k of st) marks[k] = 'candidate';
		for (const k of extra.justSet ?? []) marks[k] = 'done';
		if (i >= 0 && i < n) marks[i] = 'active';
		const ansMarks: Record<number, Mark | undefined> = {};
		for (const k of extra.justSet ?? []) ansMarks[k] = 'done';
		if (extra.final) for (let k = 0; k < n; k++) ansMarks[k] = ans[k] === -1 ? 'muted' : 'done';
		return {
			rows: [
				{ title: t.a, values: [...a], marks, pointers: i >= 0 && i < n ? [{ at: i, label: 'i', mark: 'active' }] : [], arcs: extra.arcs },
				{
					title: t.st,
					values: st.map((k) => a[k]),
					subs: st.map((k) => `#${k}`),
					indexBase: null,
					marks: Object.fromEntries(st.map((_, p) => [p, 'candidate' as Mark])),
					pointers: st.length ? [{ at: st.length - 1, label: apLabels[lang].top }] : [],
				},
				{ title: t.ans, values: ans.map((v) => (v === -2 ? '·' : v)), marks: ansMarks },
			],
			stats: [
				{ label: 'i', value: i >= 0 && i < n ? i : '—' },
				{ label: 'st.size()', value: st.length },
				{ label: 'pops', value: pops },
			],
			legend: [
				{ mark: 'active', label: t.current },
				{ mark: 'candidate', label: t.waiting },
				{ mark: 'done', label: t.answered },
				{ mark: 'visited', label: lang === 'vi' ? 'đã xong' : 'settled' },
			],
		};
	};

	yield { state: frame(-1), line: L.init, msg: 'init', vars: { n } };
	for (let i = 0; i < n; i++) {
		while (st.length && a[st[st.length - 1]] < a[i]) {
			const top = st[st.length - 1];
			ans[top] = i;
			st.pop();
			pops++;
			yield {
				state: frame(i, { justSet: [top], arcs: [{ from: top, to: i, mark: 'done' }] }),
				line: L.pop,
				msg: 'pop',
				vars: { i, 'a[i]': a[i], top, 'ans[top]': i },
				args: { atop: a[top], ai: a[i] },
			};
		}
		const top = st.length ? st[st.length - 1] : -1;
		st.push(i);
		yield {
			state: frame(i),
			line: L.push,
			msg: top < 0 ? 'push.empty' : 'push.block',
			vars: { i, 'a[i]': a[i], 'st.size()': st.length },
			args: { top, atop: top >= 0 ? a[top] : 0, ai: a[i] },
		};
	}
	for (const k of st) ans[k] = -1;
	const left = st.length;
	st.length = 0;
	yield { state: frame(n, { final: true }), line: L.ret, msg: 'done', vars: { pops }, args: { left, n } };
}

export const ngeMessages: Messages = {
	en: {
		init: 'Scan left to right. The stack holds indices still waiting for a greater element; their values decrease from bottom to top.',
		pop: 'a[{top}] = {atop} < a[{i}] = {ai}: index {top} has found its next greater element. ans[{top}] = {i}, pop it.',
		'push.empty': 'The stack is empty, so nothing waits. Push i = {i}: it now waits for something greater than {ai}.',
		'push.block': 'Top a[{top}] = {atop} ≥ a[{i}] = {ai}: stop popping (everything below is even larger). Push i = {i}.',
		done: 'End of the array. The {left} index(es) left on the stack have no greater element: ans = -1. Each index was pushed once and popped at most once: {pops} pops, O(n) total.',
	},
	vi: {
		init: 'Duyệt từ trái sang phải. Ngăn xếp giữ các chỉ số còn đang chờ một phần tử lớn hơn; giá trị của chúng giảm dần từ đáy lên đỉnh.',
		pop: 'a[{top}] = {atop} < a[{i}] = {ai}: chỉ số {top} đã tìm được phần tử lớn hơn kế tiếp. ans[{top}] = {i}, lấy nó ra khỏi ngăn xếp.',
		'push.empty': 'Ngăn xếp rỗng nên không ai phải chờ. Đẩy i = {i} vào: giờ nó chờ một giá trị lớn hơn {ai}.',
		'push.block': 'Đỉnh a[{top}] = {atop} ≥ a[{i}] = {ai}: dừng lấy ra (bên dưới còn lớn hơn nữa). Đẩy i = {i} vào.',
		done: 'Hết mảng. {left} chỉ số còn lại trong ngăn xếp không có phần tử lớn hơn: ans = -1. Mỗi chỉ số được đẩy vào một lần và lấy ra tối đa một lần: {pops} lần lấy ra, tổng O(n).',
	},
};

export const nextGreaterDemo: EngineDemo<number[], ApFrame> = {
	id: 'nge',
	code: NGE_CODE,
	messages: ngeMessages,
	errors: apErrors,
	fields: [{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: { en: '1–16 integers in -99..99', vi: '1–16 số nguyên trong -99..99' } }],
	example: [2, 7, 3, 5, 4, 6, 8, 1],
	random: (rnd) => Array.from({ length: randInt(rnd, 6, 10) }, () => randInt(rnd, 1, 9)),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseIntList(raw.a ?? '', { min: -99, max: 99, maxCount: 16 }),
	run: (a, lang) => nextGreater(a, lang),
};
