import type { Messages, Step } from '../kit/types';

/** Default example: the tree from the article (Example 1) and the template's main(). */
export const EXAMPLE_EDGES: [number, number][] = [
	[0, 1],
	[0, 2],
	[2, 3],
	[2, 4],
];
export const EXAMPLE_VALUES = [4, 2, 5, 2, 1];
/** subtree_sum(2), point_set(4, 3), subtree_sum(2) — as in the template's main(). */
export const EXAMPLE_QUERY = { focus: 2, setNode: 4, setValue: 3 };
export const MAX_N = 10;

export interface EulerState {
	n: number;
	/** Parent in the rooted tree (root has -1); fixed, used only for drawing. */
	parent: number[];
	/** Children in adjacency order; fixed, used for drawing order. */
	children: number[][];
	value: number[];
	tin: number[];
	tout: number[];
	/** order[t] = node with tin = t (-1 while not filled). */
	order: number[];
	stack: number[];
	timer: number;
	/** Node at the top of the stack this step (-1 = none). */
	u: number;
	/** Neighbour being looked at (-1 = none). */
	v: number;
	/** Phase of the step, drives the colours. */
	phase: 'dfs' | 'query' | 'update';
	/** Subtree in focus (query / update phase). */
	focus: number;
	/** Node whose value just changed. */
	changed: number;
	/** Answer of the last subtree query. */
	result: number | null;
}

export function lineOf(code: string, needle: string, after = 0): number {
	const lines = code.split('\n');
	for (let i = after; i < lines.length; i += 1) if (lines[i].includes(needle)) return i + 1;
	return 0;
}

/** The EulerTourSubtreeSum struct from the template (the Fenwick part is a separate page). */
export function extractStruct(template: string): string {
	const start = template.indexOf('struct EulerTourSubtreeSum');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 3);
}

/** Validates an edge list as a tree on nodes 0..n-1 (n = edges + 1). */
export function checkTree(edges: [number, number][]): boolean {
	const n = edges.length + 1;
	if (n > MAX_N) return false;
	const dsu = Array.from({ length: n }, (_, i) => i);
	const find = (x: number): number => (dsu[x] === x ? x : (dsu[x] = find(dsu[x])));
	for (const [a, b] of edges) {
		if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= n || b >= n || a === b) return false;
		const ra = find(a);
		const rb = find(b);
		if (ra === rb) return false;
		dsu[ra] = rb;
	}
	return true;
}

/** Parses "0-1, 0-2 2-3" into edges; null when it is not a tree on 0..n-1. */
export function parseEdges(text: string): [number, number][] | null {
	const tokens = text.split(/[\s,;]+/).filter(Boolean);
	if (tokens.length === 0 || tokens.length > MAX_N - 1) return null;
	const edges: [number, number][] = [];
	for (const t of tokens) {
		const m = /^(\d+)-(\d+)$/.exec(t);
		if (!m) return null;
		edges.push([Number(m[1]), Number(m[2])]);
	}
	return checkTree(edges) ? edges : null;
}

export const formatEdges = (edges: [number, number][]) => edges.map(([a, b]) => `${a}-${b}`).join(', ');

/** Adjacency lists in add_edge order, exactly like the template. */
export function adjacency(n: number, edges: [number, number][]): number[][] {
	const g: number[][] = Array.from({ length: n }, () => []);
	for (const [a, b] of edges) {
		g[a].push(b);
		g[b].push(a);
	}
	return g;
}

export function* run(
	edges: [number, number][],
	values: number[],
	query: { focus: number; setNode: number; setValue: number },
	code: string,
): Generator<Step<EulerState>> {
	const n = edges.length + 1;
	const graph = adjacency(n, edges);
	// rooted shape for drawing (same child order the DFS will use)
	const shapeParent = Array<number>(n).fill(-1);
	const children: number[][] = Array.from({ length: n }, () => []);
	{
		const seen = Array<boolean>(n).fill(false);
		const go = (u: number) => {
			seen[u] = true;
			for (const v of graph[u])
				if (!seen[v]) {
					shapeParent[v] = u;
					children[u].push(v);
					go(v);
				}
		};
		go(0);
	}

	const value = [...values];
	const parent = Array<number>(n).fill(-1);
	const tin = Array<number>(n).fill(-1);
	const tout = Array<number>(n).fill(-1);
	const order = Array<number>(n).fill(-1);
	const nextIdx = Array<number>(n).fill(0);
	const stack: number[] = [0];
	parent[0] = 0;
	let timer = 0;

	const buildHead = lineOf(code, 'void build(');
	const L = {
		start: lineOf(code, 'vector<int> stack = {root};', buildHead),
		enter: lineOf(code, 'tin[u] = timer;', buildHead),
		exit: lineOf(code, 'tout[u] = timer;', buildHead),
		skip: lineOf(code, 'if (v == parent[u])', buildHead),
		push: lineOf(code, 'stack.push_back(v);', buildHead),
		query: lineOf(code, 'return fenwick.range_sum(tin[u], tout[u]);'),
		set: lineOf(code, 'fenwick.add(tin[u], delta);', lineOf(code, 'void point_set(')),
	};

	let phase: EulerState['phase'] = 'dfs';
	let focus = -1;
	let changed = -1;
	let result: number | null = null;
	const snap = (u: number, v = -1): EulerState => ({
		n,
		parent: shapeParent,
		children,
		value: [...value],
		tin: [...tin],
		tout: [...tout],
		order: [...order],
		stack: [...stack],
		timer,
		u,
		v,
		phase,
		focus,
		changed,
		result,
	});

	yield { state: snap(-1), line: L.start, msg: 'start', vars: { root: 0, timer } };

	while (stack.length) {
		const u = stack[stack.length - 1];
		if (nextIdx[u] === 0) {
			tin[u] = timer;
			order[timer] = u;
			timer += 1;
			yield { state: snap(u), line: L.enter, msg: 'enter', vars: { u, [`tin[${u}]`]: tin[u], timer }, args: { tin: tin[u] } };
		}
		if (nextIdx[u] === graph[u].length) {
			tout[u] = timer;
			stack.pop();
			yield {
				state: snap(u),
				line: L.exit,
				msg: 'exit',
				vars: { u, [`tout[${u}]`]: tout[u], timer },
				args: { tin: tin[u], tout: tout[u], size: tout[u] - tin[u] },
			};
			continue;
		}
		const v = graph[u][nextIdx[u]++];
		if (v === parent[u]) {
			yield { state: snap(u, v), line: L.skip, msg: 'skip', vars: { u, v } };
			continue;
		}
		parent[v] = u;
		stack.push(v);
		yield { state: snap(u, v), line: L.push, msg: 'push', vars: { u, v, timer } };
	}

	yield { state: snap(-1), msg: 'dfsDone', vars: { timer }, args: { order: order.join(', ') } };

	const subtreeSum = (x: number) => {
		let s = 0;
		for (let t = tin[x]; t < tout[x]; t += 1) s += value[order[t]];
		return s;
	};
	const ask = (x: number, key: string): Step<EulerState> => {
		phase = 'query';
		focus = x;
		result = subtreeSum(x);
		return {
			state: snap(-1),
			line: L.query,
			msg: key,
			vars: { u: x, [`tin[${x}]`]: tin[x], [`tout[${x}]`]: tout[x], sum: result },
			args: { tin: tin[x], tout: tout[x], nodes: order.slice(tin[x], tout[x]).join(', '), size: tout[x] - tin[x] },
		};
	};

	const { focus: f, setNode: w, setValue: x } = query;
	yield ask(f, 'query');
	phase = 'update';
	changed = w;
	const old = value[w];
	value[w] = x;
	const inside = tin[f] <= tin[w] && tin[w] < tout[f];
	yield {
		state: snap(-1),
		line: L.set,
		msg: inside ? 'setInside' : 'setOutside',
		vars: { u: w, [`tin[${w}]`]: tin[w], delta: x - old },
		args: { old, x, f, tin: tin[w] },
	};
	yield ask(f, 'requery');
}

export const messages: Messages = {
	en: {
		start: 'Iterative DFS from the root 0. The stack holds the current path; timer counts how many nodes have been entered.',
		enter: 'First time we see {u}: tin[{u}] = {tin}, so {u} goes to order[{tin}]. timer = {timer}.',
		exit: 'All neighbours of {u} are done: tout[{u}] = {tout}. Its subtree is order[{tin}..{tout}), {size} node(s) in a row.',
		skip: '{v} is the parent of {u}: skip it, it is not a child.',
		push: 'Next neighbour of {u} is the child {v}: push it; it will be entered on the next step.',
		dfsDone: 'DFS finished. Entry order: {order}. Every subtree is now one contiguous block of this array.',
		query: 'subtree_sum({u}): the subtree of {u} is exactly order[{tin}..{tout}) = nodes {nodes}. One range sum gives {sum}.',
		setInside:
			'point_set({u}, {x}): value {old} → {x}. Only one cell changes, at position tin[{u}] = {tin}; it lies inside the block of {f}.',
		setOutside:
			'point_set({u}, {x}): value {old} → {x}. Only one cell changes, at position tin[{u}] = {tin}; it is outside the block of {f}.',
		requery: 'Ask again: the block order[{tin}..{tout}) did not move, only its contents changed. subtree_sum({u}) = {sum}.',
	},
	vi: {
		start: 'DFS không đệ quy từ gốc 0. Ngăn xếp giữ đường đi hiện tại; timer đếm số đỉnh đã được vào.',
		enter: 'Lần đầu gặp {u}: tin[{u}] = {tin}, nên {u} được ghi vào order[{tin}]. timer = {timer}.',
		exit: 'Đã xét hết các đỉnh kề của {u}: tout[{u}] = {tout}. Cây con của nó là order[{tin}..{tout}), {size} đỉnh liên tiếp.',
		skip: '{v} là cha của {u}: bỏ qua, nó không phải con.',
		push: 'Đỉnh kề tiếp theo của {u} là con {v}: đẩy vào ngăn xếp; bước sau sẽ vào {v}.',
		dfsDone: 'DFS xong. Thứ tự vào: {order}. Giờ mỗi cây con là một khối liên tiếp của mảng này.',
		query: 'subtree_sum({u}): cây con của {u} chính là order[{tin}..{tout}) = các đỉnh {nodes}. Một truy vấn đoạn cho kết quả {sum}.',
		setInside:
			'point_set({u}, {x}): giá trị {old} → {x}. Chỉ một ô thay đổi, tại vị trí tin[{u}] = {tin}; ô này nằm trong khối của {f}.',
		setOutside:
			'point_set({u}, {x}): giá trị {old} → {x}. Chỉ một ô thay đổi, tại vị trí tin[{u}] = {tin}; ô này nằm ngoài khối của {f}.',
		requery: 'Hỏi lại: khối order[{tin}..{tout}) không dịch chuyển, chỉ nội dung thay đổi. subtree_sum({u}) = {sum}.',
	},
};
