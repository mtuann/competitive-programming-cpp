/**
 * Model of the DSU Rollback page: templates/data-structures/dsu-rollback-dynamic-connectivity.cpp step by step on a
 * small CSES 2133 input (n vertices, initial edges, add/remove events).
 * 1. Edge lifetimes: every edge becomes the half-open interval [l, r) of graph states it is alive in (state t = after
 *    the first t events); intervals are created in the template's order (at each removal, then the edges still alive
 *    in (min, max) order) and stored on the O(log T) nodes of a segment tree over the states that they cover.
 * 2. A DFS of that tree: on entry unite the node's edges (union by size, no path compression), at a leaf record the
 *    number of components, on exit roll back to the snapshot taken on entry.
 */
import template from '../../../../../templates/data-structures/dsu-rollback-dynamic-connectivity.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, 'bool unite(int a, int b) {'),
	extractBlock(template, 'void rollback(int snap) {'),
	extractBlock(template, 'void add(int node, int lo'),
	extractBlock(template, 'void dfs(int node, int lo'),
].join('\n');
export const L = lineTable(CODE, {
	same: 'if (a == b) return false;',
	attach: 'parent[b] = a;',
	undo: 'parent[b] = b;',
	place: 'edges[node].push_back(e);',
	snap: 'int snap = dsu.snapshot();',
	unite: 'for (auto [u, v] : edges[node]) dsu.unite(u, v);',
	leaf: 'at_leaf(lo, dsu);',
	rollback: 'dsu.rollback(snap);',
});

export type Edge = [number, number];
export interface DcInput {
	n: number;
	edges: Edge[];
	/** [type, a, b]: 1 = add, 2 = remove. */
	events: [number, number, number][];
}
export interface Interval {
	l: number;
	r: number;
	a: number;
	b: number;
}

export interface TreeNodeView {
	id: number;
	parent: number | null;
	label: string | number;
	sub?: string;
	mark?: Mark;
}
export interface DcFrame {
	seg: TreeNodeView[];
	dsu: TreeNodeView[];
	history: Chip[];
	answers: (number | null)[];
	answerMarks: Record<number, Mark | undefined>;
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: number[]; placements: number; unions: number };
}

const norm = (a: number, b: number): Edge => [Math.min(a, b), Math.max(a, b)];
const key = (e: Edge) => `${e[0]}-${e[1]}`;

/** The template's main(): lifetimes in creation order. */
export function lifetimes(input: DcInput): Interval[] {
	const k = input.events.length;
	const since = new Map<string, number>();
	for (const [a, b] of input.edges) since.set(key(norm(a, b)), 0);
	const out: Interval[] = [];
	input.events.forEach(([t, a, b], i) => {
		const e = key(norm(a, b));
		if (t === 1) since.set(e, i + 1);
		else {
			const [x, y] = norm(a, b);
			out.push({ l: since.get(e)!, r: i + 1, a: x, b: y });
			since.delete(e);
		}
	});
	const rest = [...since.entries()].map(([e, l]) => ({ e: e.split('-').map(Number) as Edge, l }));
	rest.sort((p, q) => p.e[0] - q.e[0] || p.e[1] - q.e[1]);
	for (const { e, l } of rest) out.push({ l, r: k + 1, a: e[0], b: e[1] });
	return out;
}

/** Segment tree nodes over states [0, T): heap index -> [lo, hi). */
export function segNodes(T: number) {
	const nodes = new Map<number, [number, number]>();
	const build = (v: number, lo: number, hi: number) => {
		nodes.set(v, [lo, hi]);
		if (hi - lo > 1) {
			const mid = Math.floor((lo + hi) / 2);
			build(2 * v, lo, mid);
			build(2 * v + 1, mid, hi);
		}
	};
	build(1, 0, T);
	return nodes;
}

/** Nodes that store [l, r) (the template's add). */
export function placeInterval(T: number, l: number, r: number): number[] {
	const out: number[] = [];
	const rec = (v: number, lo: number, hi: number) => {
		if (r <= lo || hi <= l) return;
		if (l <= lo && hi <= r) return void out.push(v);
		const mid = Math.floor((lo + hi) / 2);
		rec(2 * v, lo, mid);
		rec(2 * v + 1, mid, hi);
	};
	if (l < r) rec(1, 0, T);
	return out;
}

const T_ = {
	en: {
		seg: 'segment tree over the states [lo, hi): edges stored at each node',
		dsu: 'DSU forest (arrows point to the parent; sz under each root)',
		hist: 'history stack (attached root → new parent)',
		ans: 'components in state t',
		comps: 'components',
		depth: 'history size',
		segL: { active: 'node being visited', visited: 'its edges are in the DSU now', candidate: 'node that stores the interval', done: 'leaf answered' },
		dsuL: { active: 'roots being united', bad: 'root detached by the rollback' },
	},
	vi: {
		seg: 'cây phân đoạn trên các trạng thái [lo, hi): cạnh lưu ở mỗi nút',
		dsu: 'rừng DSU (mũi tên chỉ tới cha; sz dưới mỗi gốc)',
		hist: 'ngăn xếp lịch sử (gốc bị gắn → cha mới)',
		ans: 'số thành phần ở trạng thái t',
		comps: 'số thành phần',
		depth: 'kích thước lịch sử',
		segL: { active: 'nút đang thăm', visited: 'cạnh của nút này đang nằm trong DSU', candidate: 'nút lưu đoạn này', done: 'lá đã có đáp án' },
		dsuL: { active: 'hai gốc đang hợp', bad: 'gốc bị tách ra khi khôi phục' },
	},
} as const;

export const messages: Messages = {
	en: {
		lifetimes: 'States 0..{k} (state t = the graph after the first t events). Edge lifetimes as half-open intervals: {list}.',
		place: 'Edge {e} is alive in states [{l}, {r}): it is stored on {cnt} node(s) {nodes}, whose ranges exactly cover the interval.',
		placeNone: 'Edge {e} has the empty interval [{l}, {r}) (removed right after it was added): it is stored nowhere.',
		enter: 'Enter node [{lo}, {hi}): snapshot = {snap}. It stores {cnt} edge(s): {list}.',
		unite: 'unite({a}, {b}): roots {ra} (size {sa}) and {rb} (size {sb}). Attach {child} under {root}: components = {comps}.',
		same: 'unite({a}, {b}): both are in the component of root {ra} already; nothing changes, nothing is pushed.',
		leaf: 'Leaf: the DSU holds exactly the edges alive in state {t}, so ans[{t}] = {comps}.',
		rollback: 'Leave node [{lo}, {hi}): roll back to snapshot {snap}, undoing {cnt} union(s) ({list}): components = {comps}.',
		done: 'Done: answers {answers}. {placements} placements, {unions} successful unions, all undone again.',
	},
	vi: {
		lifetimes: 'Các trạng thái 0..{k} (trạng thái t = đồ thị sau t sự kiện đầu tiên). Thời gian sống của các cạnh dưới dạng đoạn nửa mở: {list}.',
		place: 'Cạnh {e} tồn tại ở các trạng thái [{l}, {r}): nó được lưu ở {cnt} nút {nodes}, các đoạn của chúng phủ đúng đoạn này.',
		placeNone: 'Cạnh {e} có đoạn rỗng [{l}, {r}) (bị xóa ngay sau khi thêm): nó không được lưu ở đâu cả.',
		enter: 'Vào nút [{lo}, {hi}): snapshot = {snap}. Nút lưu {cnt} cạnh: {list}.',
		unite: 'unite({a}, {b}): gốc {ra} (cỡ {sa}) và {rb} (cỡ {sb}). Gắn {child} dưới {root}: số thành phần = {comps}.',
		same: 'unite({a}, {b}): cả hai đã ở trong thành phần của gốc {ra}; không gì thay đổi, không gì được đẩy vào ngăn xếp.',
		leaf: 'Lá: DSU chứa đúng các cạnh tồn tại ở trạng thái {t}, nên ans[{t}] = {comps}.',
		rollback: 'Rời nút [{lo}, {hi}): khôi phục về snapshot {snap}, hoàn tác {cnt} phép hợp ({list}): số thành phần = {comps}.',
		done: 'Xong: đáp án {answers}. {placements} lần đặt cạnh, {unions} phép hợp thành công, tất cả đã được hoàn tác.',
	},
};

export const errors: Messages = {
	en: {
		n: 'n is an integer from 2 to 7.',
		edges: 'Initial edges: 1 to 8 pairs "a-b" with 1 ≤ a, b ≤ n, a ≠ b, no pair twice.',
		events: 'Events: 1 to 7 items "+a-b" (add an edge that is not there) or "-a-b" (remove an edge that is there).',
	},
	vi: {
		n: 'n là số nguyên từ 2 đến 7.',
		edges: 'Cạnh ban đầu: 1 đến 8 cặp "a-b" với 1 ≤ a, b ≤ n, a ≠ b, không cặp nào lặp lại.',
		events: 'Sự kiện: 1 đến 7 mục "+a-b" (thêm một cạnh chưa có) hoặc "-a-b" (xóa một cạnh đang có).',
	},
};

const ivText = (iv: Interval) => `${iv.a}-${iv.b} [${iv.l}, ${iv.r})`;

export function* dcSteps(input: DcInput, lang: Lang): Generator<Step<DcFrame>> {
	const t = T_[lang];
	const { n } = input;
	const k = input.events.length;
	const T = k + 1;
	const nodes = segNodes(T);
	const ivs = lifetimes(input);
	const stored = new Map<number, Edge[]>();
	for (const v of nodes.keys()) stored.set(v, []);
	const parent = Array.from({ length: n + 1 }, (_, i) => i);
	const sz = Array(n + 1).fill(1);
	const history: number[] = [];
	let comps = n;
	const answers: (number | null)[] = Array(T).fill(null);
	const onPath = new Set<number>();
	const leafDone = new Set<number>();
	let placements = 0;
	let unions = 0;
	const find = (x: number) => {
		while (parent[x] !== x) x = parent[x];
		return x;
	};
	const legend = [
		...(['active', 'visited', 'candidate', 'done'] as const).map((m) => ({ mark: m as Mark, label: t.segL[m] })),
		{ mark: 'bad' as Mark, label: t.dsuL.bad },
	];
	const frame = (o: { cur?: number; placed?: number[]; dsuMarks?: Record<number, Mark>; ansAt?: number } = {}): DcFrame => {
		const seg: TreeNodeView[] = [...nodes.entries()].map(([v, [lo, hi]]) => {
			let mark: Mark | undefined;
			if (leafDone.has(v)) mark = 'done';
			if (onPath.has(v)) mark = 'visited';
			if (o.placed?.includes(v)) mark = 'candidate';
			if (o.cur === v) mark = 'active';
			const es = stored.get(v)!;
			return { id: v, parent: v === 1 ? null : Math.floor(v / 2), label: `[${lo},${hi})`, sub: es.length ? es.map(key).join(' ') : undefined, mark };
		});
		const dsu: TreeNodeView[] = Array.from({ length: n }, (_, i) => i + 1).map((v) => ({
			id: v,
			parent: parent[v] === v ? null : parent[v],
			label: v,
			sub: parent[v] === v ? `sz ${sz[v]}` : undefined,
			mark: o.dsuMarks?.[v],
		}));
		return {
			seg,
			dsu,
			history: history.map((b) => ({ text: `${b}→${parent[b]}` })),
			answers: [...answers],
			answerMarks: o.ansAt !== undefined ? { [o.ansAt]: 'active' } : {},
			stats: [
				{ label: t.comps, value: comps },
				{ label: t.depth, value: history.length },
			],
			legend,
		};
	};

	yield { state: frame(), line: L.place, msg: 'lifetimes', args: { k, list: ivs.map(ivText).join(', ') } };
	for (const iv of ivs) {
		const at = placeInterval(T, iv.l, iv.r);
		for (const v of at) stored.get(v)!.push([iv.a, iv.b]);
		placements += at.length;
		const e = `${iv.a}-${iv.b}`;
		if (at.length)
			yield {
				state: frame({ placed: at }),
				line: L.place,
				msg: 'place',
				args: { e, l: iv.l, r: iv.r, cnt: at.length, nodes: at.map((v) => `[${nodes.get(v)![0]},${nodes.get(v)![1]})`).join(' ') },
			};
		else yield { state: frame(), line: L.place, msg: 'placeNone', args: { e, l: iv.l, r: iv.r } };
	}

	function* dfs(v: number): Generator<Step<DcFrame>> {
		const [lo, hi] = nodes.get(v)!;
		const snap = history.length;
		onPath.add(v);
		const es = stored.get(v)!;
		yield { state: frame({ cur: v }), line: L.snap, msg: 'enter', vars: { lo, hi, snap }, args: { lo, hi, snap, cnt: es.length, list: es.length ? es.map(key).join(', ') : '–' } };
		for (const [a, b] of es) {
			const ra0 = find(a);
			const rb0 = find(b);
			let ra = ra0;
			let rb = rb0;
			if (ra === rb) {
				yield { state: frame({ cur: v, dsuMarks: { [ra]: 'active' } }), line: L.same, msg: 'same', args: { a, b, ra } };
				continue;
			}
			const sa = sz[ra];
			const sb = sz[rb];
			if (sz[ra] < sz[rb]) [ra, rb] = [rb, ra];
			parent[rb] = ra;
			sz[ra] += sz[rb];
			comps -= 1;
			unions += 1;
			history.push(rb);
			yield {
				state: frame({ cur: v, dsuMarks: { [ra]: 'active', [rb]: 'active' } }),
				line: L.attach,
				msg: 'unite',
				vars: { components: comps },
				args: { a, b, ra: ra0, sa, rb: rb0, sb, child: rb, root: ra, comps },
			};
		}
		if (hi - lo === 1) {
			answers[lo] = comps;
			leafDone.add(v);
			yield { state: frame({ cur: v, ansAt: lo }), line: L.leaf, msg: 'leaf', vars: { t: lo, components: comps }, args: { t: lo, comps } };
		} else {
			yield* dfs(2 * v);
			yield* dfs(2 * v + 1);
		}
		onPath.delete(v);
		if (history.length > snap) {
			const undone: number[] = [];
			const marks: Record<number, Mark> = {};
			const list: string[] = [];
			while (history.length > snap) {
				const b = history.pop()!;
				const a = parent[b];
				list.push(`${b}→${a}`);
				sz[a] -= sz[b];
				parent[b] = b;
				comps += 1;
				undone.push(b);
				marks[b] = 'bad';
			}
			yield { state: frame({ cur: v, dsuMarks: marks }), line: L.rollback, msg: 'rollback', vars: { components: comps }, args: { lo, hi, snap, cnt: undone.length, list: list.join(', '), comps } };
		}
	}
	yield* dfs(1);
	const final = frame();
	final.result = { answers: answers.map((x) => x ?? 0), placements, unions };
	yield { state: final, line: L.rollback, msg: 'done', args: { answers: answers.join(' '), placements, unions } };
}

/** The CSES sample: n = 5, edges 1-4 2-3 3-5, events +2-5, -3-5, +1-2 (answers 2 2 2 1). */
export const EXAMPLE: DcInput = {
	n: 5,
	edges: [
		[1, 4],
		[2, 3],
		[3, 5],
	],
	events: [
		[1, 2, 5],
		[2, 3, 5],
		[1, 1, 2],
	],
};

/** Brute force: components after each event, recomputed from scratch. */
export function bruteAnswers(input: DcInput): number[] {
	const alive = new Set(input.edges.map(([a, b]) => key(norm(a, b))));
	const count = () => {
		const p = Array.from({ length: input.n + 1 }, (_, i) => i);
		const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
		let c = input.n;
		for (const e of alive) {
			const [a, b] = e.split('-').map(Number);
			const x = f(a);
			const y = f(b);
			if (x !== y) (p[x] = y), (c -= 1);
		}
		return c;
	};
	const out = [count()];
	for (const [t, a, b] of input.events) {
		if (t === 1) alive.add(key(norm(a, b)));
		else alive.delete(key(norm(a, b)));
		out.push(count());
	}
	return out;
}

export function parseInput(rawN: string, rawEdges: string, rawEvents: string): DcInput | 'n' | 'edges' | 'events' {
	if (!/^\s*\d+\s*$/.test(rawN)) return 'n';
	const n = Number(rawN.trim());
	if (n < 2 || n > 7) return 'n';
	const et = rawEdges.split(/[\s,;]+/).filter(Boolean);
	if (et.length < 1 || et.length > 8) return 'edges';
	const alive = new Set<string>();
	const edges: Edge[] = [];
	for (const tok of et) {
		const m = /^(\d+)-(\d+)$/.exec(tok);
		if (!m) return 'edges';
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a < 1 || b < 1 || a > n || b > n || a === b || alive.has(key(norm(a, b)))) return 'edges';
		alive.add(key(norm(a, b)));
		edges.push([a, b]);
	}
	const vt = rawEvents.split(/[\s,;]+/).filter(Boolean);
	if (vt.length < 1 || vt.length > 7) return 'events';
	const events: [number, number, number][] = [];
	for (const tok of vt) {
		const m = /^([+-])(\d+)-(\d+)$/.exec(tok);
		if (!m) return 'events';
		const a = Number(m[2]);
		const b = Number(m[3]);
		if (a < 1 || b < 1 || a > n || b > n || a === b) return 'events';
		const e = key(norm(a, b));
		if (m[1] === '+') {
			if (alive.has(e)) return 'events';
			alive.add(e);
			events.push([1, a, b]);
		} else {
			if (!alive.has(e)) return 'events';
			alive.delete(e);
			events.push([2, a, b]);
		}
	}
	return { n, edges, events };
}

export const dcDemo: EngineDemo<DcInput, DcFrame> = {
	id: 'dc',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '2 to 7', vi: '2 đến 7' }, size: 'narrow' },
		{ key: 'edges', label: { en: 'initial edges', vi: 'cạnh ban đầu' }, hint: { en: 'a-b, up to 8', vi: 'a-b, tối đa 8' } },
		{ key: 'events', label: { en: 'events', vi: 'sự kiện' }, hint: { en: '+a-b adds, -a-b removes, up to 7', vi: '+a-b thêm, -a-b xóa, tối đa 7' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 3, 6);
		const alive: Edge[] = [];
		const has = (a: number, b: number) => alive.some((e) => key(norm(e[0], e[1])) === key(norm(a, b)));
		const pick = (): Edge => {
			for (;;) {
				const a = randInt(rnd, 1, n);
				const b = randInt(rnd, 1, n);
				if (a !== b && !has(a, b)) return [a, b];
			}
		};
		const m = randInt(rnd, 1, Math.min(4, (n * (n - 1)) / 2));
		const edges: Edge[] = [];
		for (let i = 0; i < m; i += 1) {
			const e = pick();
			alive.push(e);
			edges.push(e);
		}
		const k = randInt(rnd, 2, 6);
		const events: [number, number, number][] = [];
		for (let i = 0; i < k; i += 1) {
			if (alive.length && (rnd() < 0.5 || alive.length === (n * (n - 1)) / 2)) {
				const j = randInt(rnd, 0, alive.length - 1);
				const [a, b] = alive[j];
				alive.splice(j, 1);
				events.push([2, a, b]);
			} else {
				const e = pick();
				alive.push(e);
				events.push([1, e[0], e[1]]);
			}
		}
		return { n, edges, events };
	},
	format: (input) => ({
		n: String(input.n),
		edges: input.edges.map(([a, b]) => `${a}-${b}`).join(' '),
		events: input.events.map(([t, a, b]) => `${t === 1 ? '+' : '-'}${a}-${b}`).join(' '),
	}),
	parse(raw): ParseResult<DcInput> {
		const r = parseInput(raw.n ?? '', raw.edges ?? '', raw.events ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: dcSteps,
};
