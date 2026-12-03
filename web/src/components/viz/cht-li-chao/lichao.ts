/**
 * Demo: Li Chao tree (LiChaoMin of templates/dp/li-chao-tree.cpp) on the segment-tree engine, domain x in [1, 8].
 * The template creates children lazily; here node ids are heap ids (root 1, children 2v and 2v + 1) of the
 * same split mid = l + (r - l) / 2, and a node not created yet is drawn empty. Node value = the line it stores.
 * The array strip under the tree shows the current minimum at every x (∞ before the first line).
 */
import template from '../../../../../templates/dp/li-chao-tree.cpp?raw';
import { shapeOf, SegCanvas, type Chip, type StFrame, type StStep } from '../engines/segment-tree/types';
import { extractBlock, lineFinder, parseNumbers, type EngineDemo, type ParseResult, randInt } from '../kit/stepper/demo';
import type { Lang, Messages } from '../kit/types';

export interface LcInput {
	lines: [number, number][];
	/** Query points (1..8), answered after every line is added. */
	xs: number[];
}

export const LO = 1;
export const HI = 8;
const N = HI - LO + 1;

export const LC_CODE = [extractBlock(template, 'void add_line(int idx, long long l'), '', extractBlock(template, '__int128 query(int idx, long long l')].join('\n');
const line = lineFinder(LC_CODE);
export const LC_LINES = {
	head: line('void add_line(int idx'),
	store: line('node.line = line;'),
	mid: line('bool mid_better'),
	swap: line('swap(line, node.line);'),
	leaf: line('if (l == r || line.empty)'),
	left: line('add_line(node.left, l, mid, line);'),
	right: line('add_line(node.right, mid + 1, r, line);'),
	qhead: line('__int128 query(int idx'),
	qnone: line('if (idx == -1)'),
	qeval: line('__int128 ans = node.line.empty'),
	qleaf: line('if (l == r) {'),
	qleft: line('return min(ans, query(node.left'),
	qright: line('return min(ans, query(node.right'),
};

export const EXAMPLE: LcInput = {
	lines: [
		[-1, 9],
		[1, 0],
		[0, 5],
		[-2, 14],
		[2, -3],
	],
	xs: [3, 6],
};

export const fmtLine = (m: number, b: number) => {
	const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : `${m}x`;
	if (!mx) return `${b}`;
	return b === 0 ? mx : `${mx}${b > 0 ? '+' : '-'}${Math.abs(b)}`;
};

/** Minimum over the lines at every x of the domain (brute force). */
export function envelope(lines: [number, number][]): number[] {
	return Array.from({ length: N }, (_, i) => (lines.length ? Math.min(...lines.map(([m, b]) => m * (LO + i) + b)) : Infinity));
}

const text = {
	en: { title: 'Li Chao tree on x ∈ [1, 8] (node = the line it keeps)', strip: 'min at x = 1..8', visit: 'being visited', keep: 'kept here (winner at mid)', down: 'path of the descending line', made: 'stored in an empty node', path: 'checked by the query', carry: 'line carried down', ans: 'answer' },
	vi: { title: 'Cây Li Chao trên x ∈ [1, 8] (nút = đường nó giữ)', strip: 'min tại x = 1..8', visit: 'đang xét', keep: 'giữ ở đây (thắng tại mid)', down: 'đường đi của đường thẳng đang xuống', made: 'đặt vào nút rỗng', path: 'được truy vấn kiểm tra', carry: 'đường đang mang xuống', ans: 'kết quả' },
} satisfies Record<Lang, Record<string, string>>;

export function* lichaoRun({ lines, xs }: LcInput, lang: Lang): Generator<StStep> {
	const t = text[lang];
	const shape = shapeOf(N, 'recursive', 'closed', LO);
	const c = new SegCanvas(shape, {
		title: t.title,
		interval: 'closed',
		legend: [
			{ mark: 'active', label: t.visit },
			{ mark: 'visited', label: t.down },
			{ mark: 'done', label: t.made },
			{ mark: 'range', label: t.path },
		],
	});
	const stored: Record<number, [number, number]> = {};
	const added: [number, number][] = [];
	let carry: Chip[] = [];
	const frame = (focusX?: number, rest: Partial<StFrame> = {}): StFrame =>
		c.frame({
			array: {
				title: t.strip,
				values: envelope(added).map((v) => (v === Infinity ? '∞' : v)),
				marks: focusX !== undefined ? { [focusX - LO]: 'active' } : {},
			},
			stack: { title: t.carry, items: carry },
			result: { stored: { ...stored } },
			...rest,
		});
	const ev = (L: [number, number], x: number) => L[0] * x + L[1];
	const name = (L: [number, number]) => fmtLine(L[0], L[1]);

	yield { state: frame(), line: LC_LINES.head, msg: 'start', args: { n: lines.length } };
	for (const L0 of lines) {
		let L = L0;
		c.clearMarks();
		carry = [{ text: name(L), mark: 'active' }];
		yield { state: frame(), line: LC_LINES.head, msg: 'add', args: { line: name(L) } };
		let v = 1;
		let [l, r] = [LO, HI];
		for (;;) {
			c.mark(v, 'active');
			if (!stored[v]) {
				stored[v] = L;
				c.values[v] = name(L);
				c.mark(v, 'done');
				added.push(L0);
				carry = [];
				yield { state: frame(), line: LC_LINES.store, msg: 'store', vars: { l, r }, args: { line: name(L), v } };
				break;
			}
			const mid = l + Math.floor((r - l) / 2);
			const old = stored[v];
			const leftBetter = ev(L, l) < ev(old, l);
			const midBetter = ev(L, mid) < ev(old, mid);
			yield {
				state: frame(mid),
				line: LC_LINES.mid,
				msg: midBetter ? 'cmpSwap' : 'cmpKeep',
				vars: { l, r, mid },
				args: { line: name(L), old: name(old), nl: ev(L, l), ol: ev(old, l), nm: ev(L, mid), om: ev(old, mid) },
			};
			if (midBetter) {
				stored[v] = L;
				c.values[v] = name(L);
				L = old;
				carry = [{ text: name(L), mark: 'active' }];
				yield { state: frame(mid), line: LC_LINES.swap, msg: 'swap', vars: { l, r, mid }, args: { keep: name(stored[v]), loser: name(L) } };
			}
			if (l === r) {
				c.mark(v, 'visited');
				added.push(L0);
				carry = [];
				yield { state: frame(), line: LC_LINES.leaf, msg: 'leafDrop', vars: { l, r }, args: { loser: name(L), keep: name(stored[v]) } };
				break;
			}
			c.mark(v, 'visited');
			const goLeft = leftBetter !== midBetter;
			const child = goLeft ? 2 * v : 2 * v + 1;
			const [cl, cr] = goLeft ? [l, mid] : [mid + 1, r];
			yield {
				state: frame(),
				line: goLeft ? LC_LINES.left : LC_LINES.right,
				msg: goLeft ? 'goLeft' : 'goRight',
				vars: { l, r, mid },
				args: { loser: name(L), keep: name(stored[v]), cl, cr, side: leftBetter === midBetter ? 'same' : 'diff' },
			};
			v = child;
			[l, r] = [cl, cr];
		}
	}
	for (const x of xs) {
		c.clearMarks();
		carry = [];
		let v = 1;
		let [l, r] = [LO, HI];
		let best = Infinity;
		const used: Chip[] = [];
		for (;;) {
			if (!stored[v]) {
				yield { state: frame(x, { acc: { title: `${t.ans} = ${best}`, items: used } }), line: LC_LINES.qnone, msg: 'qNone', vars: { x, l, r }, args: { best } };
				break;
			}
			const val = ev(stored[v], x);
			best = Math.min(best, val);
			used.push({ text: String(val), sub: name(stored[v]), mark: val === best ? 'done' : 'muted' });
			c.mark(v, 'range');
			yield { state: frame(x, { acc: { title: `${t.ans} = ${best}`, items: used } }), line: LC_LINES.qeval, msg: 'qEval', vars: { x, l, r }, args: { line: name(stored[v]), val, best } };
			if (l === r) break;
			const mid = l + Math.floor((r - l) / 2);
			if (x <= mid) {
				v = 2 * v;
				r = mid;
			} else {
				v = 2 * v + 1;
				l = mid + 1;
			}
		}
		const truth = envelope(added)[x - LO];
		yield { state: frame(x, { acc: { title: `${t.ans} = ${best}`, items: used }, result: { stored: { ...stored }, x, best } }), line: LC_LINES.qhead, msg: 'qDone', vars: { x }, args: { best, truth } };
	}
}

export const lichaoMessages: Messages = {
	en: {
		start: '{n} lines go into a Li Chao tree over the integer domain [1, 8]. Each node keeps one line: the one that is lower at the node\'s midpoint among those that reached it.',
		add: 'Add {line}. It starts at the root [1, 8].',
		store: 'Node [{l}, {r}] is empty: store {line} here and stop.',
		cmpKeep: 'Node [{l}, {r}], mid = {mid}: new {line} gives {nm} at mid, the kept {old} gives {om}. The kept line stays the winner at mid (left end: {nl} vs {ol}).',
		cmpSwap: 'Node [{l}, {r}], mid = {mid}: new {line} gives {nm} < {om} of {old} at mid, so they swap (left end: {nl} vs {ol}).',
		swap: '{keep} now lives in this node; the loser {loser} goes on down.',
		leafDrop: 'Leaf [{l}, {r}]: {keep} is the better one here and {loser} is dropped.',
		goLeft: 'The loser {loser} is at least as low at the left end but higher at mid: the two lines cross in [{l}, {mid}], so {loser} can only be useful in the left child [{cl}, {cr}].',
		goRight: 'The loser {loser} is not lower at the left end nor at mid: if it is ever lower, that happens right of mid, so it goes into the right child [{cl}, {cr}].',
		qEval: 'Query x = {x}: node [{l}, {r}] keeps {line}, value {val}; best so far {best}.',
		qNone: 'Query x = {x}: the child for [{l}, {r}] was never created; no more lines below. Stop.',
		qDone: 'Query x = {x}: answer {best} (the true minimum over all lines is {truth}). One root-to-leaf path: O(log C).',
	},
	vi: {
		start: '{n} đường thẳng được thêm vào cây Li Chao trên miền nguyên [1, 8]. Mỗi nút giữ một đường: đường thấp hơn tại trung điểm của nút trong số các đường đã đi tới nút đó.',
		add: 'Thêm {line}. Bắt đầu từ gốc [1, 8].',
		store: 'Nút [{l}, {r}] đang rỗng: đặt {line} vào đây rồi dừng.',
		cmpKeep: 'Nút [{l}, {r}], mid = {mid}: đường mới {line} cho {nm} tại mid, đường đang giữ {old} cho {om}. Đường đang giữ vẫn thắng tại mid (đầu trái: {nl} so với {ol}).',
		cmpSwap: 'Nút [{l}, {r}], mid = {mid}: đường mới {line} cho {nm} < {om} của {old} tại mid, nên hai đường đổi chỗ (đầu trái: {nl} so với {ol}).',
		swap: '{keep} giờ nằm ở nút này; đường thua {loser} tiếp tục đi xuống.',
		leafDrop: 'Lá [{l}, {r}]: {keep} tốt hơn ở đây và {loser} bị bỏ.',
		goLeft: 'Đường thua {loser} thấp hơn hoặc bằng ở đầu trái nhưng cao hơn tại mid: hai đường cắt nhau trong [{l}, {mid}], nên {loser} chỉ có thể có ích ở con trái [{cl}, {cr}].',
		goRight: 'Đường thua {loser} không thấp hơn ở đầu trái lẫn tại mid: nếu nó thấp hơn ở đâu đó thì chỉ có thể ở bên phải mid, nên nó đi vào con phải [{cl}, {cr}].',
		qEval: 'Truy vấn x = {x}: nút [{l}, {r}] giữ {line}, giá trị {val}; tốt nhất đến giờ là {best}.',
		qNone: 'Truy vấn x = {x}: con ứng với [{l}, {r}] chưa từng được tạo; bên dưới không còn đường nào. Dừng.',
		qDone: 'Truy vấn x = {x}: kết quả {best} (min thật trên mọi đường là {truth}). Một đường đi từ gốc đến lá: O(log C).',
	},
};

export const lichaoErrors: Messages = {
	en: {
		integer: 'Use whole numbers only.',
		odd: 'Lines are pairs "m b" separated by commas.',
		count: 'Use 1 to 6 lines and 1 to 3 query points.',
		range: 'Slopes m in -5..5, intercepts b in -20..20, query x in 1..8.',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên.',
		odd: 'Mỗi đường thẳng là một cặp "m b", cách nhau bởi dấu phẩy.',
		count: 'Bạn dùng từ 1 đến 6 đường thẳng và từ 1 đến 3 điểm truy vấn.',
		range: 'Hệ số góc m trong -5..5, hệ số tự do b trong -20..20, truy vấn x trong 1..8.',
	},
};

export function parseLiChao(raw: Record<string, string>): ParseResult<LcInput> {
	const nums = parseNumbers(raw.lines ?? '');
	const xs = parseNumbers(raw.xs ?? '');
	if (nums === null || xs === null || [...nums, ...xs].some((v) => !Number.isInteger(v))) return { ok: false, error: 'integer' };
	if (nums.length % 2) return { ok: false, error: 'odd' };
	const k = nums.length / 2;
	if (k < 1 || k > 6 || xs.length < 1 || xs.length > 3) return { ok: false, error: 'count' };
	const lines: [number, number][] = [];
	for (let i = 0; i < nums.length; i += 2) lines.push([nums[i], nums[i + 1]]);
	if (lines.some(([m, b]) => Math.abs(m) > 5 || Math.abs(b) > 20) || xs.some((x) => x < LO || x > HI)) return { ok: false, error: 'range' };
	return { ok: true, value: { lines, xs } };
}

export const lichaoDemo: EngineDemo<LcInput, StFrame> = {
	id: 'li-chao',
	code: LC_CODE,
	messages: lichaoMessages,
	errors: lichaoErrors,
	fields: [
		{ key: 'lines', label: { en: 'Lines m b', vi: 'Đường thẳng m b' }, hint: { en: '1–6 pairs, any order', vi: '1–6 cặp, thứ tự bất kỳ' } },
		{ key: 'xs', label: { en: 'Queries x', vi: 'Truy vấn x' }, hint: { en: '1–3 points in 1..8', vi: '1–3 điểm trong 1..8' } },
	],
	example: EXAMPLE,
	random: (rnd) => ({
		lines: Array.from({ length: randInt(rnd, 3, 5) }, () => [randInt(rnd, -3, 3), randInt(rnd, -5, 15)] as [number, number]),
		xs: [randInt(rnd, 1, 8), randInt(rnd, 1, 8)],
	}),
	format: ({ lines, xs }) => ({ lines: lines.map(([m, b]) => `${m} ${b}`).join(', '), xs: xs.join(' ') }),
	parse: parseLiChao,
	run: lichaoRun,
};
