/** Demo: recursive build of a sum tree (build of templates/data-structures/segment-tree-recursive-sum.cpp, 1-based [1, n]). */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, type Chip, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, buildCode, cseg, legendOf, parseArray, randomArray, recShape } from './common';

export const BUILD_CODE = buildCode();
const line = lineFinder(BUILD_CODE);
export const BUILD_LINES = {
	leafTest: line('if (tl == tr)'),
	leaf: line('t[v] = a[tl];'),
	mid: line('int tm = (tl + tr) / 2;'),
	pull: line('t[v] = t[2 * v] + t[2 * v + 1];'),
};

/** `a` holds a[1..n] in order (a[0] of the template is not part of the input). */
export function* buildRun(a: number[], lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const c = new SegCanvas(recShape(n), {
		title: t.sumTree,
		interval: 'closed',
		legend: legendOf(lang, [
			['active', 'visit'],
			['visited', 'onStack'],
			['done', 'built'],
		]),
	});
	const stack: Chip[] = [];
	const frame = (arrayMarks: Record<number, 'active' | 'done' | undefined> = {}, bracket?: [number, number]): StFrame =>
		c.frame({
			array: { title: t.array, values: a, marks: arrayMarks, bracket: bracket ? { from: bracket[0] - 1, to: bracket[1] - 1, label: cseg(bracket[0], bracket[1]) } : null },
			stack: { title: t.stack, items: stack },
			result: { values: { ...c.values } },
		});

	yield { state: frame(), line: BUILD_LINES.leafTest, msg: 'start', args: { n } };
	let calls = 0;
	function* rec(v: number, tl: number, tr: number): Generator<StStep> {
		calls += 1;
		stack.push({ text: String(v), sub: cseg(tl, tr), mark: 'active' });
		if (tl === tr) {
			c.values[v] = a[tl - 1];
			c.mark(v, 'active');
			yield { state: frame({ [tl - 1]: 'active' }), line: BUILD_LINES.leaf, msg: 'leaf', vars: { v, tl, tr }, args: { v, i: tl, val: a[tl - 1] } };
			c.mark(v, 'done');
			stack.pop();
			return;
		}
		const tm = Math.floor((tl + tr) / 2);
		c.mark(v, 'active');
		yield { state: frame({}, [tl, tr]), line: BUILD_LINES.mid, msg: 'split', vars: { v, tl, tr, tm }, args: { v, seg: cseg(tl, tr), left: cseg(tl, tm), right: cseg(tm + 1, tr), l: 2 * v, r: 2 * v + 1 } };
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		yield* rec(2 * v, tl, tm);
		yield* rec(2 * v + 1, tm + 1, tr);
		stack[stack.length - 1].mark = 'active';
		c.values[v] = Number(c.values[2 * v]) + Number(c.values[2 * v + 1]);
		c.mark(v, 'active');
		yield {
			state: frame({}, [tl, tr]),
			line: BUILD_LINES.pull,
			msg: 'pull',
			vars: { v, 't[v]': c.values[v] },
			args: { v, seg: cseg(tl, tr), a: c.values[2 * v], b: c.values[2 * v + 1], s: c.values[v] },
		};
		c.mark(v, 'done');
		stack.pop();
	}
	yield* rec(1, 1, n);
	yield { state: frame(), msg: 'done', args: { nodes: calls, n, total: c.values[1] } };
}

export const buildMessages: Messages = {
	en: {
		start: 'Build a sum tree over a[1..n], n = {n}. Node 1 owns [1, n]; node v splits [tl, tr] at tm = (tl + tr) / 2 and gives [tl, tm] to 2v and [tm + 1, tr] to 2v + 1.',
		leaf: 'Node {v} is a leaf (one element): t[{v}] = a[{i}] = {val}.',
		split: 'Node {v} owns {seg}: not a leaf, so build the left half {left} into node {l} first, then the right half {right} into node {r}.',
		pull: 'Both children of node {v} are ready: t[{v}] = {a} + {b} = {s}, the sum of {seg}.',
		done: 'Done: {nodes} nodes (2n − 1 for n = {n}), each computed once, so build is O(n). The root holds the total {total}.',
	},
	vi: {
		start: 'Dựng cây tổng trên a[1..n], n = {n}. Nút 1 quản lý [1, n]; nút v chia [tl, tr] tại tm = (tl + tr) / 2, giao [tl, tm] cho 2v và [tm + 1, tr] cho 2v + 1.',
		leaf: 'Nút {v} là lá (một phần tử): t[{v}] = a[{i}] = {val}.',
		split: 'Nút {v} quản lý {seg}: không phải lá, nên dựng nửa trái {left} vào nút {l} trước, rồi nửa phải {right} vào nút {r}.',
		pull: 'Hai con của nút {v} đã xong: t[{v}] = {a} + {b} = {s}, là tổng của {seg}.',
		done: 'Xong: {nodes} nút (2n − 1 với n = {n}), mỗi nút tính đúng một lần, nên build là O(n). Gốc giữ tổng {total}.',
	},
};

export const buildDemo: EngineDemo<number[], StFrame> = {
	id: 'st-build',
	code: BUILD_CODE,
	messages: buildMessages,
	errors: stErrors,
	fields: [{ key: 'a', label: { en: 'Array a[1..n]', vi: 'Mảng a[1..n]' }, hint: ARRAY_HINT }],
	example: [5, 3, 7, 2, 6, 1],
	random: (rnd) => randomArray(rnd, 5, 9),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseArray(raw.a),
	run: buildRun,
};
