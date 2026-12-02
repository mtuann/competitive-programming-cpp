/**
 * Static figures of the Monotonic Stack / Queue page (EN and VI), computed from the same generators as the
 * visualizers (nearest-smaller.ts runs the template's function; the deque figures pick steps of the
 * array-pointers engine's sliding-min demo, which runs monotonic-deque-min.cpp). Nothing is typed by hand:
 * the page renders these frames and figures.test.ts asserts every number the text prints. The stack part is
 * 1-based (a[1..n], 0 = none) like its template; the deque part is 0-based like monotonic-deque-min.cpp.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import { slidingMinDemo } from '../engines/array-pointers/demos/sliding-min';
import type { ApFrame } from '../engines/array-pointers/types';
import { NSV_EXAMPLE, nsvDemo, nsvFacts } from './nearest-smaller';

const T = {
	en: {
		a: 'array a',
		prev: 'prev[i]: nearest smaller on the left',
		poppedBy: 'popped by index',
		stays: 'stays',
		answer: 'answer (an index, 0 = none)',
		pop: 'popped once, by a later value ≤ it',
		never: 'never popped: still on the stack at the end',
		ceA: 'a[1..3] = [1, 5, 3], then a[3] is deleted and 6 is appended',
		ceSt: 'stack after the scan, minus the deleted index',
		deleted: 'deleted',
		lost: 'popped by 3 earlier: the true answer for 6',
		wrong: 'what the stack answers',
	},
	vi: {
		a: 'mảng a',
		prev: 'prev[i]: giá trị nhỏ hơn gần nhất bên trái',
		poppedBy: 'bị lấy ra bởi chỉ số',
		stays: 'ở lại',
		answer: 'đáp án (một chỉ số, 0 = không có)',
		pop: 'bị lấy ra đúng một lần, bởi một giá trị sau ≤ nó',
		never: 'không bao giờ bị lấy ra: còn trong ngăn xếp lúc kết thúc',
		ceA: 'a[1..3] = [1, 5, 3], rồi xóa a[3] và thêm 6 vào cuối',
		ceSt: 'ngăn xếp sau lượt duyệt, bỏ chỉ số đã xóa',
		deleted: 'đã xóa',
		lost: 'bị 3 lấy ra từ trước: đáp án đúng của 6',
		wrong: 'đáp án ngăn xếp đưa ra',
	},
} as const;

/** F1: the whole mechanism on the worked example: every answer, and who popped each index. */
export function overview(lang: Lang): ApFrame {
	const t = T[lang];
	const a = NSV_EXAMPLE;
	const f = nsvFacts(a);
	const popMarks: Record<number, Mark> = {};
	f.poppedBy.forEach((j, k) => (popMarks[k] = j === 0 ? 'candidate' : 'muted'));
	return {
		rows: [
			{ title: t.a, values: [...a], indexBase: 1 },
			{ title: t.prev, values: [...f.prev], indexBase: 1, marks: Object.fromEntries(a.map((_, k) => [k, 'done' as Mark])) },
			{ title: t.poppedBy, values: f.poppedBy.map((j) => (j === 0 ? t.stays : j)), indexBase: 1, marks: popMarks },
		],
		legend: [
			{ mark: 'done', label: t.answer },
			{ mark: 'muted', label: t.pop },
			{ mark: 'candidate', label: t.never },
		],
	};
}

type Pred = (s: Step<ApFrame>) => boolean;
const at = (steps: Step<ApFrame>[], pred: Pred, last = false) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (!idx.length) throw new Error('figure step not found');
	return last ? idx[idx.length - 1] : idx[0];
};
const isI = (i: number) => (s: Step<ApFrame>) => s.vars?.i === i;

/** Step numbers (into the demo's steps on its example) shown by the worked example; i is 1-based. */
export function nsvFigureSteps() {
	const s = collect(nsvDemo.run(nsvDemo.example, 'en'));
	return {
		total: s.length,
		answer2: at(s, (x) => x.msg === 'answer' && isI(2)(x)),
		pop3: at(s, (x) => x.msg === 'pop' && isI(3)(x), true),
		answer3: at(s, (x) => x.msg === 'answer.none' && isI(3)(x)),
		pop6: at(s, (x) => x.msg === 'pop' && isI(6)(x), true),
		answer6: at(s, (x) => x.msg === 'answer' && isI(6)(x)),
		done: s.length - 1,
	};
}

/** Step numbers of the deque figures (sliding-min demo on its example 1 3 -1 -3 5 3 6 7, k = 3). */
export function dequeFigureSteps() {
	const s = collect(slidingMinDemo.run(slidingMinDemo.example, 'en'));
	return {
		total: s.length,
		pushPop3: at(s, (x) => x.msg === 'push.pop' && isI(3)(x)),
		expire6: at(s, (x) => x.msg === 'expire' && isI(6)(x)),
		emit6: at(s, (x) => x.msg === 'emit' && isI(6)(x)),
		done: s.length - 1,
	};
}

/** F4: deleting an element would need a candidate the stack already threw away. */
export function counterexample(lang: Lang): ApFrame {
	const t = T[lang];
	return {
		rows: [
			{ title: t.ceA, values: [1, 5, 3, 6], indexBase: 1, marks: { 1: 'done', 2: 'muted', 3: 'active' }, subs: [undefined, undefined, '✕', undefined], arcs: [{ from: 3, to: 0, mark: 'bad' }] },
			{ title: t.ceSt, values: [1], subs: ['#1'], indexBase: null, marks: { 0: 'bad' } },
		],
		legend: [
			{ mark: 'active', label: '6' },
			{ mark: 'muted', label: t.deleted },
			{ mark: 'done', label: t.lost },
			{ mark: 'bad', label: t.wrong },
		],
	};
}
