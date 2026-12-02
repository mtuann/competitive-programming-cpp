/** Demo: recursive build of a sum tree (build + pull of templates/data-structures/segment-tree-lazy-range-add-sum.cpp). */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { stErrors, stLabels } from '../labels';
import { SegCanvas, shapeOf, type Chip, type StFrame, type StStep } from '../types';
import { ARRAY_HINT, buildCode, legendOf, parseArray, randomArray, seg } from './common';

export const BUILD_CODE = buildCode();
const line = lineFinder(BUILD_CODE);
export const BUILD_LINES = {
	leafTest: line('if (rx - lx == 1)'),
	leaf: line('sum[v] = a[lx];'),
	mid: line('int mx = (lx + rx) / 2;'),
	pull: line('sum[v] = sum[v * 2] + sum[v * 2 + 1];'),
};

export function* buildRun(a: number[], lang: Lang): Generator<StStep> {
	const t = stLabels[lang];
	const n = a.length;
	const c = new SegCanvas(shapeOf(n, 'recursive'), {
		title: t.sumTree,
		legend: legendOf(lang, [
			['active', 'visit'],
			['visited', 'onStack'],
			['done', 'built'],
		]),
	});
	const stack: Chip[] = [];
	const frame = (arrayMarks: Record<number, 'active' | 'done' | undefined> = {}, bracket?: [number, number]): StFrame =>
		c.frame({
			array: { title: t.array, values: a, marks: arrayMarks, bracket: bracket ? { from: bracket[0], to: bracket[1] - 1, label: seg(bracket[0], bracket[1]) } : null },
			stack: { title: t.stack, items: stack },
			result: { values: { ...c.values } },
		});

	yield { state: frame(), line: BUILD_LINES.leafTest, msg: 'start', args: { n } };
	let calls = 0;
	function* rec(v: number, lx: number, rx: number): Generator<StStep> {
		calls += 1;
		stack.push({ text: String(v), sub: seg(lx, rx), mark: 'active' });
		if (rx - lx === 1) {
			c.values[v] = a[lx];
			c.mark(v, 'active');
			yield { state: frame({ [lx]: 'active' }), line: BUILD_LINES.leaf, msg: 'leaf', vars: { v, lx, rx }, args: { v, i: lx, val: a[lx] } };
			c.mark(v, 'done');
			stack.pop();
			return;
		}
		const mx = Math.floor((lx + rx) / 2);
		c.mark(v, 'active');
		yield { state: frame({}, [lx, rx]), line: BUILD_LINES.mid, msg: 'split', vars: { v, lx, rx, mx }, args: { v, seg: seg(lx, rx), left: seg(lx, mx), right: seg(mx, rx), l: 2 * v, r: 2 * v + 1 } };
		c.mark(v, 'visited');
		stack[stack.length - 1].mark = 'candidate';
		yield* rec(2 * v, lx, mx);
		yield* rec(2 * v + 1, mx, rx);
		stack[stack.length - 1].mark = 'active';
		c.values[v] = Number(c.values[2 * v]) + Number(c.values[2 * v + 1]);
		c.mark(v, 'active');
		yield {
			state: frame({}, [lx, rx]),
			line: BUILD_LINES.pull,
			msg: 'pull',
			vars: { v, 'sum[v]': c.values[v] },
			args: { v, seg: seg(lx, rx), a: c.values[2 * v], b: c.values[2 * v + 1], s: c.values[v] },
		};
		c.mark(v, 'done');
		stack.pop();
	}
	yield* rec(1, 0, n);
	yield { state: frame(), msg: 'done', args: { nodes: calls, n, total: c.values[1] } };
}

export const buildMessages: Messages = {
	en: {
		start: 'Build a sum tree over n = {n} values. Node 1 owns [0, n); node v splits its range at the middle and gives the halves to 2v and 2v + 1.',
		leaf: 'Node {v} is a leaf (one element): sum[{v}] = a[{i}] = {val}.',
		split: 'Node {v} owns {seg}: not a leaf, so build the left half {left} into node {l} first, then the right half {right} into node {r}.',
		pull: 'Both children of node {v} are ready: pull sets sum[{v}] = {a} + {b} = {s}, the sum of {seg}.',
		done: 'Done: {nodes} nodes (2n − 1 for n = {n}), each computed once, so build is O(n). The root holds the total {total}.',
	},
	vi: {
		start: 'Dựng cây tổng trên n = {n} giá trị. Nút 1 quản lý [0, n); nút v chia đoạn của nó ở giữa và giao hai nửa cho 2v và 2v + 1.',
		leaf: 'Nút {v} là lá (một phần tử): sum[{v}] = a[{i}] = {val}.',
		split: 'Nút {v} quản lý {seg}: không phải lá, nên dựng nửa trái {left} vào nút {l} trước, rồi nửa phải {right} vào nút {r}.',
		pull: 'Hai con của nút {v} đã xong: pull gán sum[{v}] = {a} + {b} = {s}, là tổng của {seg}.',
		done: 'Xong: {nodes} nút (2n − 1 với n = {n}), mỗi nút tính đúng một lần, nên build là O(n). Gốc giữ tổng {total}.',
	},
};

export const buildDemo: EngineDemo<number[], StFrame> = {
	id: 'st-build',
	code: BUILD_CODE,
	messages: buildMessages,
	errors: stErrors,
	fields: [{ key: 'a', label: { en: 'Array a', vi: 'Mảng a' }, hint: ARRAY_HINT }],
	example: [5, 3, 7, 2, 6, 1, 4, 8],
	random: (rnd) => randomArray(rnd, 5, 9),
	format: (a) => ({ a: a.join(' ') }),
	parse: (raw) => parseArray(raw.a),
	run: buildRun,
};
