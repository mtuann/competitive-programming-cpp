/**
 * tree-ops definition: the Euler tour (DFS entry order) of templates/graphs/euler-tour-subtree.cpp, then a
 * subtree sum, a point update and the same subtree sum again. The DFS is the template's explicit-stack loop;
 * neighbours are read in increasing id order (an adjacency list built from sorted edges, as in the template's
 * sample test). The template's vertices are 1..n, so the definition sets `base: 1`: the generator works on the
 * engine's 0-based ids and prints every vertex as id + 1. Entry times are 1..n (tin of the root = 1) and the
 * subtree of u is the inclusive interval [tin[u], tout[u]]. The value of vertex v is the v-th digit of pi.
 */
import template from '../../../../../templates/graphs/euler-tour-subtree.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { TreeCanvas, neighboursOf, type Mark, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { EXAMPLE } from '../trees/rooting';
import { randomRelabelled } from '../trees/rooting';

export { EXAMPLE };

export const tourCode = extractBlock(template, 'EulerTour euler_tour(', 'int main()');
export const tourLines = lineTable(tourCode, {
	start: 'e.tin[root] = ++timer;',
	enter: 'e.tin[v] = ++timer;  // enter v',
	leave: 'e.tout[u] = timer;  // leave u',
	fill: 'for (int v = 1; v < static_cast<int>(value.size()); ++v) fw.add(e.tin[v], value[v]);',
	update: ['void point_add(int u, long long delta)', 'fw.add(e.tin[u], delta);'],
	query: 'long long subtree_sum(int u) const { return fw.sum_range(e.tin[u], e.tout[u]); }',
});
const L = tourLines;

/** Value of vertex v (1-based): the v-th digit of pi. */
export const PI_DIGITS = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9];
export const valueOf = (v: number) => PI_DIGITS[v - 1];

export const tourMessages = {
	en: {
		start: 'Start at the root {r}: tin[{r}] = 1, order[1] = {r}. The stack holds the path from the root to the current vertex.',
		enter: 'From {u}, the next unread neighbour {v} is a child: enter it, tin[{v}] = {t}, order[{t}] = {v}, push {v}.',
		leave: '{u} has no unread neighbour left: its subtree got the times {a}..{b}, so tout[{u}] = {b}. Subtree of {u} = positions [{a}, {b}], {size} vertices.',
		fill: 'The tour is complete. Each value goes to position tin[v] of the Fenwick tree: flat = {flat}.',
		query: 'subtree_sum({s}) = sum of flat[{a}..{b}] = {sum}: the vertices {list}, one interval.',
		update: 'point_set({w}, {x}): value[{w}] goes from {old} to {x}, so delta = {d} is added at the single position tin[{w}] = {p}.',
		requeryIn: 'subtree_sum({s}) again = {sum}: position {p} lies inside [{a}, {b}], so the sum changed by the delta.',
		requeryOut: 'subtree_sum({s}) again = {sum}: position {p} lies outside [{a}, {b}], so the sum did not change.',
	},
	vi: {
		start: 'Bắt đầu ở gốc {r}: tin[{r}] = 1, order[1] = {r}. Ngăn xếp giữ đường đi từ gốc tới đỉnh hiện tại.',
		enter: 'Từ {u}, đỉnh kề chưa đọc tiếp theo là {v}, một đỉnh con: vào {v}, tin[{v}] = {t}, order[{t}] = {v}, đẩy {v} vào ngăn xếp.',
		leave: '{u} không còn đỉnh kề nào chưa đọc: cây con của nó nhận các thời điểm {a}..{b}, nên tout[{u}] = {b}. Cây con của {u} = các vị trí [{a}, {b}], {size} đỉnh.',
		fill: 'Đường đi Euler đã xong. Mỗi giá trị đặt vào vị trí tin[v] của cây Fenwick: flat = {flat}.',
		query: 'subtree_sum({s}) = tổng flat[{a}..{b}] = {sum}: các đỉnh {list}, một đoạn liên tiếp.',
		update: 'point_set({w}, {x}): value[{w}] đổi từ {old} thành {x}, nên delta = {d} được cộng vào đúng một vị trí tin[{w}] = {p}.',
		requeryIn: 'subtree_sum({s}) lần nữa = {sum}: vị trí {p} nằm trong [{a}, {b}], nên tổng thay đổi đúng bằng delta.',
		requeryOut: 'subtree_sum({s}) lần nữa = {sum}: vị trí {p} nằm ngoài [{a}, {b}], nên tổng không đổi.',
	},
};

export interface TourResult {
	tin: number[];
	tout: number[];
	order: number[];
	sum: number;
	sumAfter: number;
	x: number;
}

const lab = (v: number) => v + 1;

/** One run: tour, Fenwick fill, subtree_sum(s), point_set(w, value + 6), subtree_sum(s). Engine ids in, labels out. */
export function* tourSteps(t: TreeInput, sel: Record<string, number>): Generator<TOStep> {
	const n = t.n;
	const nb = neighboursOf(t);
	const value = Array.from({ length: n }, (_, v) => valueOf(lab(v)));
	const tin = Array(n).fill(0);
	const tout = Array(n).fill(0);
	const order: number[] = [];
	const parent = Array(n).fill(-1);
	const next = Array(n).fill(0);
	const c = new TreeCanvas(t);
	for (let v = 0; v < n; v += 1) (c.mark[v] = 'muted'), (c.sub[v] = `val=${value[v]}`);
	let flatShown = false;
	const flat = () => order.map((v) => (flatShown ? value[v] : ''));
	const panels = (opt: { stack?: number[]; flatMarks?: Record<number, Mark | undefined>; } = {}): Panel[] => [
		...(opt.stack ? [{ kind: 'stack' as const, title: { en: 'Stack', vi: 'Ngăn xếp' }, items: opt.stack.map(lab) }] : []),
		{
			kind: 'array',
			title: { en: 'flat[t] = value of order[t] (vertex under the cell)', vi: 'flat[t] = giá trị của order[t] (đỉnh ghi dưới ô)' },
			values: flatShown ? flat() : order.map(() => '·'),
			subs: order.map(lab),
			indexBase: 1,
			marks: opt.flatMarks ?? {},
		},
		{
			kind: 'table',
			title: { en: 'Entry and exit times (column = vertex)', vi: 'Thời điểm vào và ra (cột = đỉnh)' },
			rows: [tin.map((x) => x || ''), tout.map((x) => x || '')],
			rowHeaders: ['tin', 'tout'],
			colHeaders: Array.from({ length: n }, (_, v) => lab(v)),
		},
	];
	const stack = [t.root];
	let timer = 0;
	tin[t.root] = ++timer;
	order.push(t.root);
	parent[t.root] = -2;
	c.mark[t.root] = 'active';
	c.badge[t.root] = '1';
	yield c.step('start', { line: L.start, vars: { root: lab(t.root), timer }, args: { r: lab(t.root) }, panels: panels({ stack, flatMarks: { 0: 'active' } }) });
	while (stack.length) {
		const u = stack[stack.length - 1];
		if (next[u] < nb[u].length) {
			const v = nb[u][next[u]++];
			if (v === parent[u]) continue;
			parent[v] = u;
			tin[v] = ++timer;
			order.push(v);
			stack.push(v);
			c.mark[u] = 'visited';
			c.mark[v] = 'active';
			c.edgeMark[v] = 'visited';
			c.badge[v] = `${tin[v]}`;
			yield c.step('enter', { line: L.enter, vars: { u: lab(u), v: lab(v), timer }, args: { u: lab(u), v: lab(v), t: timer }, panels: panels({ stack, flatMarks: { [timer - 1]: 'active' } }) });
		} else {
			tout[u] = timer;
			c.badge[u] = `${tin[u]}..${tout[u]}`;
			c.mark[u] = 'done';
			if (parent[u] >= 0) c.edgeMark[u] = 'done';
			const fm: Record<number, Mark> = {};
			for (let i = tin[u]; i <= tout[u]; i += 1) fm[i - 1] = 'range';
			yield c.step('leave', {
				line: L.leave,
				vars: { u: lab(u), timer },
				args: { u: lab(u), a: tin[u], b: tout[u], size: tout[u] - tin[u] + 1 },
				nodeMarks: { [u]: 'active' },
				panels: panels({ stack, flatMarks: fm }),
			});
			stack.pop();
			if (stack.length) c.mark[stack[stack.length - 1]] = 'active';
		}
	}
	for (let v = 0; v < n; v += 1) c.mark[v] = undefined;
	for (let v = 0; v < n; v += 1) c.edgeMark[v] = undefined;
	flatShown = true;
	yield c.step('fill', { line: L.fill, args: { flat: flat().join(' ') }, panels: panels() });

	const s = Math.min(sel.s ?? 0, n - 1);
	const w = Math.min(sel.w ?? 0, n - 1);
	const inSub = (v: number) => tin[s] <= tin[v] && tin[v] <= tout[s];
	const sumNow = () => order.slice(tin[s] - 1, tout[s]).reduce((acc, v) => acc + value[v], 0);
	const queryMarks = (extra: Record<number, Mark> = {}) => {
		const fm: Record<number, Mark | undefined> = {};
		for (let i = tin[s]; i <= tout[s]; i += 1) fm[i - 1] = 'range';
		return { ...fm, ...extra };
	};
	const subNodes = () => {
		for (let v = 0; v < n; v += 1) c.mark[v] = inSub(v) ? 'done' : undefined;
		for (let v = 0; v < n; v += 1) c.edgeMark[v] = inSub(v) && v !== s ? 'done' : undefined;
		c.mark[s] = 'active';
	};
	const sum = sumNow();
	subNodes();
	const list = order.slice(tin[s] - 1, tout[s]).map(lab).join(', ');
	yield c.step('query', { line: L.query, vars: { u: lab(s) }, args: { s: lab(s), a: tin[s], b: tout[s], sum, list }, panels: panels({ flatMarks: queryMarks() }) });

	const old = value[w];
	const x = old + 6;
	value[w] = x;
	c.sub[w] = `val=${x}`;
	for (let v = 0; v < n; v += 1) (c.mark[v] = undefined), (c.edgeMark[v] = undefined);
	c.mark[w] = 'candidate';
	yield c.step('update', {
		line: L.update,
		vars: { u: lab(w), delta: x - old },
		args: { w: lab(w), x, old, d: x - old, p: tin[w] },
		panels: panels({ flatMarks: { [tin[w] - 1]: 'candidate' } }),
	});
	const sumAfter = sumNow();
	subNodes();
	if (w !== s) c.mark[w] = inSub(w) ? 'candidate' : 'bad';
	const result: TourResult = { tin: [...tin], tout: [...tout], order: order.map(lab), sum, sumAfter, x };
	yield c.step(inSub(w) ? 'requeryIn' : 'requeryOut', {
		line: L.query,
		vars: { u: lab(s) },
		args: { s: lab(s), sum: sumAfter, p: tin[w], a: tin[s], b: tout[s] },
		panels: panels({ flatMarks: queryMarks({ [tin[w] - 1]: inSub(w) ? 'candidate' : 'bad' }) }),
		result: result as unknown as Record<string, unknown>,
	});
}

export const tourDef: TreeOpsDef = {
	key: 'euler-tour',
	base: 1,
	code: tourCode,
	messages: tourMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	selectors: [
		{ id: 's', label: { en: 'query s', vi: 'truy vấn s' }, default: 4 },
		{ id: 'w', label: { en: 'update w', vi: 'cập nhật w' }, default: 3 },
	],
	legend: [
		{ mark: 'muted', label: { en: 'not entered yet', vi: 'chưa vào' } },
		{ mark: 'active', label: { en: 'current vertex / queried root s', vi: 'đỉnh hiện tại / gốc s được hỏi' } },
		{ mark: 'visited', label: { en: 'on the stack (entered, not left)', vi: 'trên ngăn xếp (đã vào, chưa ra)' } },
		{ mark: 'done', label: { en: 'left: subtree closed (badge = tin..tout) / in the subtree of s', vi: 'đã ra: cây con đã đóng (nhãn = tin..tout) / thuộc cây con của s' } },
		{ mark: 'range', label: { en: 'subtree interval in flat', vi: 'đoạn của cây con trong flat' } },
		{ mark: 'candidate', label: { en: 'updated vertex w (red: outside the interval)', vi: 'đỉnh w vừa cập nhật (đỏ: ngoài đoạn)' } },
	],
	run: tourSteps,
};
