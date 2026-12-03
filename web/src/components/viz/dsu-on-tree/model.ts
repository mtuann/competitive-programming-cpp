/**
 * Models of the DSU On Tree page, on a rooted tree with vertices 1..n (root 1) and a color per vertex.
 * - `stlSteps`: `subtree_distinct` of templates/data-structures/small-to-large-subtree-merge.cpp: reverse BFS order,
 *   each vertex inserts its color, then for each child keeps the larger set (swap) and pours the smaller one in.
 * - `sackSteps`: `sack_distinct` of templates/data-structures/dsu-on-tree-sack.cpp: the postorder with the heavy
 *   child last; one global count array (the sack) that holds exactly the heavy child's subtree when a vertex is reached.
 * Both yield the same frame type, drawn by DotView.svelte. Children are in increasing label order, which is the
 * adjacency order of the template when the edges are listed parent first in increasing order (as in the kit).
 */
import stlTemplate from '../../../../../templates/data-structures/small-to-large-subtree-merge.cpp?raw';
import sackTemplate from '../../../../../templates/data-structures/dsu-on-tree-sack.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const STL_CODE = extractBlock(stlTemplate, 'vector<set<int>> bag(n + 1);', 'return ans;');
export const STL = lineTable(STL_CODE, {
	own: 'bag[u].insert(color[u]);',
	swap: 'swap(bag[u], bag[v]);',
	pour: 'for (int c : bag[v]) bag[u].insert(c);',
	answer: 'ans[u] = (int)bag[u].size();',
});
export const SACK_CODE = extractBlock(sackTemplate, 'vector<int> cnt(vals.size(), 0)', 'return ans;');
export const SACK = lineTable(SACK_CODE, {
	add: 'add(u);',
	light: 'for (int j = tin[v]; j < tin[v] + sz[v]; ++j) add(ver[j]);',
	answer: 'ans[u] = distinct;',
	clear: 'for (int j = tin[u]; j < tin[u] + sz[u]; ++j) remove(ver[j]);',
});

export interface DotInput {
	/** parent[1..n], parent[1] = 0 (root 1); index 0 unused. */
	parent: number[];
	/** color[1..n], index 0 unused. */
	color: number[];
}

export interface DotFrame {
	n: number;
	parent: number[];
	color: number[];
	marks: (Mark | undefined)[];
	/** "ans" badges of finished vertices. */
	ans: (number | undefined)[];
	/** Main panel: bag[u] (merge version) or the sack's counts. */
	main: { title: string; items: Chip[] };
	/** Second panel: the set being poured (merge version). */
	second?: { title: string; items: Chip[] };
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { ans: number[]; moves: number; heavy?: number[]; adds?: number; removes?: number };
}

export const children = (parent: number[]) => {
	const ch: number[][] = parent.map(() => []);
	for (let v = 1; v < parent.length; v += 1) if (parent[v] > 0) ch[parent[v]].push(v);
	return ch;
};
export const bfsOrder = (parent: number[]) => {
	const ch = children(parent);
	const order = [1];
	for (let i = 0; i < order.length; i += 1) order.push(...ch[order[i]]);
	return order;
};

const T = {
	en: {
		bag: (u: number) => `bag[${u}] (kept)`,
		poured: (v: number) => `bag[${v}] (poured in)`,
		sack: 'the sack: cnt[color] (nonzero)',
		moves: 'moves so far',
		adds: 'adds',
		removes: 'removes',
		distinct: 'distinct',
		stl: { active: 'u: the vertex being finished', visited: 'colors already in bag[u]', candidate: 'child whose set is poured', done: 'finished (badge = answer)' },
		sackL: { active: 'u: the vertex being finished', visited: 'vertices counted in the sack', candidate: 'light subtree being added', bad: 'subtree removed from the sack', done: 'finished (badge = answer)' },
	},
	vi: {
		bag: (u: number) => `bag[${u}] (giữ lại)`,
		poured: (v: number) => `bag[${v}] (đổ vào)`,
		sack: 'cái túi: cnt[màu] (khác 0)',
		moves: 'số lần chuyển',
		adds: 'số lần thêm',
		removes: 'số lần xóa',
		distinct: 'số màu',
		stl: { active: 'u: đỉnh đang hoàn tất', visited: 'màu đã có trong bag[u]', candidate: 'con có tập đang được đổ vào', done: 'đã xong (nhãn = đáp án)' },
		sackL: { active: 'u: đỉnh đang hoàn tất', visited: 'các đỉnh đang được đếm trong túi', candidate: 'cây con nhẹ đang được thêm', bad: 'cây con bị xóa khỏi túi', done: 'đã xong (nhãn = đáp án)' },
	},
} as const;

export const stlMessages: Messages = {
	en: {
		bfs: 'BFS from the root 1 gives the order {order}. The loop walks it backwards, so every child is finished before its parent.',
		own: 'Vertex {u} (color {c}) starts its own set: bag[{u}] = {set}.',
		swap: 'Child {v}: bag[{u}] has {su} color(s) but bag[{v}] has {sv}. Swap them (O(1)): {u} now owns the larger set {set}, and its old set {old} will be poured.',
		pour: 'Pour bag[{v}] = {small} into bag[{u}]: {moved} move(s), new colors: {fresh}. bag[{u}] = {set}. Moves so far: {moves}.',
		answer: 'All children of {u} are merged: bag[{u}] = {set} holds the colors of the whole subtree, ans[{u}] = {a}.',
		done: 'Done: answers {answers}. {moves} moves in total; each color moved only from a smaller set into a larger one.',
	},
	vi: {
		bfs: 'BFS từ gốc 1 cho thứ tự {order}. Vòng lặp duyệt ngược lại, nên mọi con xong trước cha của nó.',
		own: 'Đỉnh {u} (màu {c}) bắt đầu tập của riêng nó: bag[{u}] = {set}.',
		swap: 'Con {v}: bag[{u}] có {su} màu nhưng bag[{v}] có {sv}. Đổi chỗ (O(1)): {u} giờ giữ tập lớn hơn {set}, còn tập cũ {old} sẽ được đổ vào.',
		pour: 'Đổ bag[{v}] = {small} vào bag[{u}]: {moved} lần chuyển, màu mới: {fresh}. bag[{u}] = {set}. Tổng số lần chuyển: {moves}.',
		answer: 'Mọi con của {u} đã được gộp: bag[{u}] = {set} chứa màu của cả cây con, ans[{u}] = {a}.',
		done: 'Xong: đáp án {answers}. Tổng cộng {moves} lần chuyển; mỗi màu chỉ được chuyển từ tập nhỏ hơn sang tập lớn hơn.',
	},
};

export const sackMessages: Messages = {
	en: {
		order: 'Heavy children (largest subtree): {heavy}. The preorder with the heavy child first is {ver}; it is read backwards, so the heavy child is always finished last.',
		add: 'Vertex {u}: the sack already holds the subtree of its heavy child {h} ({held}). Add {u} itself (color {c}).',
		addLeaf: 'Vertex {u} is a leaf: the sack is empty. Add {u} (color {c}).',
		light: 'Add the light child {v} again with its whole subtree ({list}): {k} add(s). Adds so far: {adds}.',
		answer: 'The sack now holds exactly the subtree of {u}: ans[{u}] = {a} distinct color(s).',
		clear: '{u} is a light child of {p}: remove its whole subtree ({list}) so the sack is empty for the next sibling. Removes so far: {removes}.',
		keep: '{u} is the heavy child of {p}: keep its counts for {p}.',
		done: 'Done: answers {answers}. {adds} adds and {removes} removes for n = {n}: each vertex is re-added once per light edge above it.',
	},
	vi: {
		order: 'Các con nặng (cây con lớn nhất): {heavy}. Thứ tự duyệt trước với con nặng đi đầu là {ver}; đọc ngược lại, nên con nặng luôn xong sau cùng.',
		add: 'Đỉnh {u}: túi đã chứa cây con của con nặng {h} ({held}). Thêm chính {u} (màu {c}).',
		addLeaf: 'Đỉnh {u} là lá: túi đang rỗng. Thêm {u} (màu {c}).',
		light: 'Thêm lại con nhẹ {v} cùng cả cây con của nó ({list}): {k} lần thêm. Tổng số lần thêm: {adds}.',
		answer: 'Túi giờ chứa đúng cây con của {u}: ans[{u}] = {a} màu khác nhau.',
		clear: '{u} là con nhẹ của {p}: xóa cả cây con của nó ({list}) để túi rỗng cho anh em kế tiếp. Tổng số lần xóa: {removes}.',
		keep: '{u} là con nặng của {p}: giữ các số đếm của nó cho {p}.',
		done: 'Xong: đáp án {answers}. {adds} lần thêm và {removes} lần xóa với n = {n}: mỗi đỉnh được thêm lại một lần cho mỗi cạnh nhẹ phía trên nó.',
	},
};

export const errors: Messages = {
	en: {
		tree: 'The tree is a parent array parent[1..n] with parent[1] = 0 (root 1), 2 to 10 vertices, no cycles.',
		color: 'Give one color (an integer from 1 to 9) per vertex.',
	},
	vi: {
		tree: 'Cây là một mảng cha parent[1..n] với parent[1] = 0 (gốc 1), 2 đến 10 đỉnh, không có chu trình.',
		color: 'Cho mỗi đỉnh một màu (số nguyên từ 1 đến 9).',
	},
};

/** "{ 1, 2 }" (spaces inside, so a one-color set never looks like an unfilled {placeholder}). */
const setText = (s: Iterable<number>) => {
	const a = [...s].sort((x, y) => x - y);
	return a.length ? `{ ${a.join(', ')} }` : '∅';
};

function baseFrame(input: DotInput, marks: (Mark | undefined)[], ans: (number | undefined)[]) {
	return { n: input.parent.length - 1, parent: input.parent, color: input.color, marks: [...marks], ans: [...ans] };
}

/** Small-to-large merging, line by line. */
export function* stlSteps(input: DotInput, lang: Lang): Generator<Step<DotFrame>> {
	const t = T[lang];
	const n = input.parent.length - 1;
	const ch = children(input.parent);
	const order = bfsOrder(input.parent);
	const bag: Set<number>[] = Array.from({ length: n + 1 }, () => new Set());
	/** owner[v] = the vertex whose bag currently holds v's color contribution (for the "visited" marks). */
	const holder: number[] = Array(n + 1).fill(0);
	const ans: (number | undefined)[] = Array(n + 1).fill(undefined);
	const done: boolean[] = Array(n + 1).fill(false);
	let moves = 0;
	const legend = (['active', 'visited', 'candidate', 'done'] as const).map((m) => ({ mark: m as Mark, label: t.stl[m] }));
	const frame = (u: number, v: number | null, second?: Set<number>, secondOwner?: number): DotFrame => {
		const marks: (Mark | undefined)[] = Array(n + 1).fill(undefined);
		for (let x = 1; x <= n; x += 1) if (done[x]) marks[x] = 'done';
		for (let x = 1; x <= n; x += 1) if (u && holder[x] === u) marks[x] = 'visited';
		if (v) for (let x = 1; x <= n; x += 1) if (holder[x] === v) marks[x] = 'candidate';
		if (u) marks[u] = 'active';
		return {
			...baseFrame(input, marks, ans),
			main: { title: u ? t.bag(u) : 'bag', items: [...(u ? bag[u] : [])].sort((a, b) => a - b).map((c) => ({ text: String(c) })) },
			second: second && secondOwner ? { title: t.poured(secondOwner), items: [...second].sort((a, b) => a - b).map((c) => ({ text: String(c), mark: bag[u].has(c) ? undefined : ('candidate' as Mark) })) } : undefined,
			stats: [{ label: t.moves, value: moves }],
			legend,
		};
	};
	yield { state: frame(0, null), line: STL.own, msg: 'bfs', args: { order: order.join(' ') } };
	for (let i = n - 1; i >= 0; i -= 1) {
		const u = order[i];
		bag[u].add(input.color[u]);
		holder[u] = u;
		yield { state: frame(u, null), line: STL.own, msg: 'own', vars: { u }, args: { u, c: input.color[u], set: setText(bag[u]) } };
		for (const v of ch[u]) {
			if (bag[u].size < bag[v].size) {
				const old = setText(bag[u]);
				const su = bag[u].size;
				const sv = bag[v].size;
				[bag[u], bag[v]] = [bag[v], bag[u]];
				// the vertices behind the two sets swap holders too
				for (let x = 1; x <= n; x += 1) {
					if (holder[x] === u) holder[x] = -1;
					else if (holder[x] === v) holder[x] = u;
				}
				for (let x = 1; x <= n; x += 1) if (holder[x] === -1) holder[x] = v;
				yield { state: frame(u, v, bag[v], v), line: STL.swap, msg: 'swap', vars: { u, v }, args: { u, v, su, sv, set: setText(bag[u]), old } };
			}
			const small = new Set(bag[v]);
			const fresh = [...small].filter((c) => !bag[u].has(c));
			const before = frame(u, v, small, v);
			for (const c of small) bag[u].add(c);
			moves += small.size;
			for (let x = 1; x <= n; x += 1) if (holder[x] === v) holder[x] = u;
			bag[v] = new Set();
			yield {
				state: { ...before, main: frame(u, null).main, stats: [{ label: t.moves, value: moves }] },
				line: STL.pour,
				msg: 'pour',
				vars: { u, v, moves },
				args: { u, v, small: setText(small), moved: small.size, fresh: fresh.length ? fresh.sort((a, b) => a - b).join(', ') : '–', set: setText(bag[u]), moves },
			};
		}
		ans[u] = bag[u].size;
		yield { state: frame(u, null), line: STL.answer, msg: 'answer', vars: { u, [`ans[${u}]`]: ans[u]! }, args: { u, set: setText(bag[u]), a: ans[u]! } };
		done[u] = true;
	}
	const final = frame(0, null);
	final.result = { ans: ans.map((x) => x ?? 0), moves };
	yield { state: final, line: STL.answer, msg: 'done', args: { answers: ans.slice(1).join(' '), moves } };
}

/** Heavy child by the template's rule (reverse BFS order, strictly larger replaces): 0 for a leaf. */
export function heavyChildren(parent: number[]) {
	const n = parent.length - 1;
	const order = bfsOrder(parent);
	const sz = Array(n + 1).fill(1);
	for (let i = n - 1; i > 0; i -= 1) sz[parent[order[i]]] += sz[order[i]];
	const heavy = Array(n + 1).fill(0);
	for (let i = n - 1; i > 0; i -= 1) {
		const v = order[i];
		const p = parent[v];
		if (heavy[p] === 0 || sz[v] > sz[heavy[p]]) heavy[p] = v;
	}
	const ch = children(parent);
	const ver: number[] = [];
	const tin = Array(n + 1).fill(0);
	const st = [1];
	while (st.length) {
		const u = st.pop()!;
		tin[u] = ver.length;
		ver.push(u);
		for (const v of ch[u]) if (v !== heavy[u]) st.push(v);
		if (heavy[u]) st.push(heavy[u]);
	}
	return { sz, heavy, ver, tin };
}

/** The sack, line by line. */
export function* sackSteps(input: DotInput, lang: Lang): Generator<Step<DotFrame>> {
	const t = T[lang];
	const n = input.parent.length - 1;
	const { sz, heavy, ver, tin } = heavyChildren(input.parent);
	const ch = children(input.parent);
	const cnt = new Map<number, number>();
	const inSack: boolean[] = Array(n + 1).fill(false);
	const ans: (number | undefined)[] = Array(n + 1).fill(undefined);
	const done: boolean[] = Array(n + 1).fill(false);
	let adds = 0;
	let removes = 0;
	const legend = (['active', 'visited', 'candidate', 'bad', 'done'] as const).map((m) => ({ mark: m as Mark, label: t.sackL[m] }));
	const sub = (u: number) => ver.slice(tin[u], tin[u] + sz[u]);
	const frame = (u: number, hot: number[] = [], hotMark: Mark = 'candidate'): DotFrame => {
		const marks: (Mark | undefined)[] = Array(n + 1).fill(undefined);
		for (let x = 1; x <= n; x += 1) if (done[x]) marks[x] = 'done';
		for (let x = 1; x <= n; x += 1) if (inSack[x]) marks[x] = 'visited';
		for (const x of hot) marks[x] = hotMark;
		if (u) marks[u] = 'active';
		const distinct = [...cnt.values()].filter((c) => c > 0).length;
		return {
			...baseFrame(input, marks, ans),
			main: { title: t.sack, items: [...cnt.entries()].filter(([, c]) => c > 0).sort((a, b) => a[0] - b[0]).map(([c, k]) => ({ text: String(c), sub: `×${k}` })) },
			stats: [
				{ label: t.distinct, value: distinct },
				{ label: t.adds, value: adds },
				{ label: t.removes, value: removes },
			],
			legend,
		};
	};
	const add = (v: number) => {
		cnt.set(input.color[v], (cnt.get(input.color[v]) ?? 0) + 1);
		inSack[v] = true;
		adds += 1;
	};
	const remove = (v: number) => {
		cnt.set(input.color[v], cnt.get(input.color[v])! - 1);
		inSack[v] = false;
		removes += 1;
	};
	const heavyText = Array.from({ length: n }, (_, i) => i + 1)
		.filter((u) => heavy[u])
		.map((u) => `${u}→${heavy[u]}`)
		.join(', ');
	yield { state: frame(0), line: SACK.add, msg: 'order', args: { heavy: heavyText, ver: ver.join(' ') } };
	for (let i = n - 1; i >= 0; i -= 1) {
		const u = ver[i];
		const held = ver.filter((x) => inSack[x]);
		add(u);
		yield {
			state: frame(u),
			line: SACK.add,
			msg: heavy[u] ? 'add' : 'addLeaf',
			vars: { u, distinct: [...cnt.values()].filter((c) => c > 0).length },
			args: { u, c: input.color[u], h: heavy[u], held: held.join(' ') },
		};
		for (const v of ch[u]) {
			if (v === heavy[u]) continue;
			const list = sub(v);
			list.forEach(add);
			yield { state: frame(u, list), line: SACK.light, msg: 'light', vars: { u, v, adds }, args: { v, list: list.join(' '), k: list.length, adds } };
		}
		ans[u] = [...cnt.values()].filter((c) => c > 0).length;
		yield { state: frame(u), line: SACK.answer, msg: 'answer', vars: { u, [`ans[${u}]`]: ans[u]! }, args: { u, a: ans[u]! } };
		done[u] = true;
		const p = input.parent[u];
		if (u !== 1 && heavy[p] !== u) {
			const list = sub(u);
			list.forEach(remove);
			yield { state: frame(0, list, 'bad'), line: SACK.clear, msg: 'clear', vars: { u, removes }, args: { u, p, list: list.join(' '), removes } };
		} else if (u !== 1) {
			yield { state: frame(0), line: SACK.clear, msg: 'keep', args: { u, p } };
		}
	}
	const final = frame(0);
	final.result = { ans: ans.map((x) => x ?? 0), moves: adds, heavy, adds, removes };
	yield { state: final, line: SACK.answer, msg: 'done', args: { answers: ans.slice(1).join(' '), adds, removes, n } };
}

/** The worked example (kit edge case 8): edges 1-2 1-3 2-4 2-5 4-6 4-7 3-8, colors 2 2 1 3 1 1 2 3. */
export const EXAMPLE: DotInput = { parent: [0, 0, 1, 1, 2, 2, 4, 4, 3], color: [0, 2, 2, 1, 3, 1, 1, 2, 3] };

export function parseInput(rawTree: string, rawColor: string): DotInput | 'tree' | 'color' {
	const tok = rawTree.split(/[\s,;]+/).filter(Boolean);
	if (tok.length < 2 || tok.length > 10 || tok.some((x) => !/^\d+$/.test(x))) return 'tree';
	const p = [0, ...tok.map(Number)];
	const n = tok.length;
	if (p[1] !== 0 || p.slice(2).some((x) => x < 1 || x > n)) return 'tree';
	for (let v = 1; v <= n; v += 1) {
		let x = v;
		for (let k = 0; k <= n && x !== 1; k += 1) x = p[x];
		if (x !== 1) return 'tree';
	}
	const c = rawColor.split(/[\s,;]+/).filter(Boolean);
	if (c.length !== n || c.some((x) => !/^[1-9]$/.test(x))) return 'color';
	return { parent: p, color: [0, ...c.map(Number)] };
}

function makeDemo(id: string, code: string, messages: Messages, run: (input: DotInput, lang: Lang) => Iterable<Step<DotFrame>>): EngineDemo<DotInput, DotFrame> {
	return {
		id,
		code,
		messages,
		errors,
		fields: [
			{ key: 'tree', label: { en: 'parent[1..n]', vi: 'parent[1..n]' }, hint: { en: 'parent[1] = 0, n ≤ 10', vi: 'parent[1] = 0, n ≤ 10' } },
			{ key: 'color', label: { en: 'color[1..n]', vi: 'color[1..n]' }, hint: { en: '1 to 9', vi: '1 đến 9' } },
		],
		example: EXAMPLE,
		random(rnd) {
			const n = randInt(rnd, 6, 10);
			const parent = [0, 0];
			for (let v = 2; v <= n; v += 1) parent.push(rnd() < 0.3 ? v - 1 : randInt(rnd, 1, v - 1));
			const k = randInt(rnd, 2, 4);
			const color = [0, ...Array.from({ length: n }, () => randInt(rnd, 1, k))];
			return { parent, color };
		},
		format: (input) => ({ tree: input.parent.slice(1).join(' '), color: input.color.slice(1).join(' ') }),
		parse(raw): ParseResult<DotInput> {
			const r = parseInput(raw.tree ?? '', raw.color ?? '');
			return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
		},
		run,
	};
}

export const stlDemo = makeDemo('dot-stl', STL_CODE, stlMessages, stlSteps);
export const sackDemo = makeDemo('dot-sack', SACK_CODE, sackMessages, sackSteps);
