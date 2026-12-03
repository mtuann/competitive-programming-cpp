/**
 * tree-ops definition: heavy-light decomposition with the HLD struct of templates/graphs/hld-path-max.cpp.
 * Phase 1 is the backward pass over the BFS order (one step per child: sz[u] += sz[v], maybe a new heavy child);
 * phase 2 lays out one chain per step (head, positions); phase 3 is one query(a, b): one step per chain segment.
 * Neighbours are taken in increasing id order (sorted adjacency lists). Vertex values depend only on the id (VALS).
 * The template numbers vertices 1..n, so the definition sets `base: 1`: the generator works on the engine's
 * 0-based ids and prints id + 1; positions are printed 1..n as in the template.
 */
import template from '../../../../../templates/graphs/hld-path-max.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { TreeCanvas, neighboursOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const hldCode = extractBlock(template, 'struct HLD {');
export const hldLines = lineTable(hldCode, {
	order: 'vector<int> order = {root};',
	size: 'sz[u] += sz[v];',
	heavy: 'if (heavy[u] == 0 || sz[v] > sz[heavy[u]]) heavy[u] = v;',
	chain: 'pos[u] = ++timer;',
	swap: 'if (depth[head[u]] < depth[head[v]]) swap(u, v);',
	seg: 'res = max(res, range(pos[head[u]], pos[u]));',
	last: 'return max(res, range(pos[u], pos[v]));',
});
const L = hldLines;

/**
 * Worked example: 12 vertices 1..12, root 1 (engine ids are one less).
 * Edges 1-2 1-3 2-4 2-5 4-6 4-7 5-8 3-9 3-10 9-11 6-12.
 */
export const EXAMPLE: TreeInput = { n: 12, parent: [-1, 0, 0, 1, 1, 3, 3, 4, 2, 2, 8, 5], root: 0 };
/** Value of vertex id + 1 (the first 12 are the worked example's values). */
export const VALS = [5, 3, 8, 2, 7, 1, 4, 6, 9, 2, 3, 5, 4, 8, 6];
/** Default query of the page: max on the path 8 - 11 (engine ids 7 and 10). */
export const QUERY = { a: 7, b: 10 };

const lab = (v: number) => v + 1;

export const hldMessages = {
	en: {
		start: 'The BFS from the root {r} gave parents and depths. Every size starts at 1; now the BFS order is walked backwards, children before parents.',
		size_first: 'Child {v} of {u}: sz[{u}] += sz[{v}] = {s}. {v} is the first child seen: heavy[{u}] = {v}.',
		size_better: 'Child {v} of {u}: sz[{u}] += sz[{v}] = {s}. sz[{v}] = {sv} > sz[{old}] = {so}: heavy[{u}] = {v}.',
		size_keep: 'Child {v} of {u}: sz[{u}] += sz[{v}] = {s}. sz[{v}] = {sv} ≤ sz[{old}] = {so}: heavy[{u}] stays {old}.',
		chain: 'Pop head {h}: its chain {list} gets positions {from} … {to}. The light children {light} are pushed as new heads.',
		chainLeaf: 'Pop head {h}: its chain {list} gets positions {from} … {to}; no light children.',
		query: 'Query max on the path {a} – {b}. head[{a}] = {ha}, head[{b}] = {hb}.',
		seg: 'head[{u}] = {h} is deeper than head[{v}] = {hv}: take positions {l} … {r} ({list}), max {m}; jump to parent[{h}] = {p}. Max so far {res}.',
		last: '{u} and {v} are on one chain: take positions {l} … {r} ({list}), max {m}. Answer {res}.',
	},
	vi: {
		start: 'BFS từ gốc {r} đã cho cha và độ sâu. Mọi kích thước bắt đầu bằng 1; giờ đi ngược thứ tự BFS, con trước cha.',
		size_first: 'Con {v} của {u}: sz[{u}] += sz[{v}] = {s}. {v} là con đầu tiên được xét: heavy[{u}] = {v}.',
		size_better: 'Con {v} của {u}: sz[{u}] += sz[{v}] = {s}. sz[{v}] = {sv} > sz[{old}] = {so}: heavy[{u}] = {v}.',
		size_keep: 'Con {v} của {u}: sz[{u}] += sz[{v}] = {s}. sz[{v}] = {sv} ≤ sz[{old}] = {so}: heavy[{u}] vẫn là {old}.',
		chain: 'Lấy đầu chuỗi {h}: chuỗi {list} nhận vị trí {from} … {to}. Các con nhẹ {light} được đẩy vào làm đầu chuỗi mới.',
		chainLeaf: 'Lấy đầu chuỗi {h}: chuỗi {list} nhận vị trí {from} … {to}; không có con nhẹ.',
		query: 'Truy vấn max trên đường đi {a} – {b}. head[{a}] = {ha}, head[{b}] = {hb}.',
		seg: 'head[{u}] = {h} sâu hơn head[{v}] = {hv}: lấy vị trí {l} … {r} ({list}), max {m}; nhảy lên parent[{h}] = {p}. Max hiện tại {res}.',
		last: '{u} và {v} cùng một chuỗi: lấy vị trí {l} … {r} ({list}), max {m}. Đáp án {res}.',
	},
};

export interface HldResult {
	parent: number[];
	depth: number[];
	sz: number[];
	/** engine ids, -1 for a leaf */
	heavy: number[];
	head: number[];
	/** 1..n */
	pos: number[];
	chains: number[][];
	segments: [number, number][];
	answer: number;
}

export function* hldSteps(t: TreeInput, sel: Record<string, number>): Generator<TOStep> {
	const n = t.n;
	const adj = neighboursOf(t);
	const val = (v: number) => VALS[v % VALS.length];
	const parent = Array(n).fill(-1);
	const depth = Array(n).fill(0);
	const order = [t.root];
	const seen = Array(n).fill(false);
	seen[t.root] = true;
	for (let i = 0; i < order.length; i += 1)
		for (const v of adj[order[i]])
			if (!seen[v]) {
				seen[v] = true;
				parent[v] = order[i];
				depth[v] = depth[order[i]] + 1;
				order.push(v);
			}
	const sz = Array(n).fill(1);
	const heavy = Array(n).fill(-1);
	const head = Array(n).fill(-1);
	const pos = Array(n).fill(0);
	const at: number[] = Array(n + 1).fill(-1); // at[p] = vertex at position p
	const c = new TreeCanvas(t);
	const arr = (marks: Record<number, Mark | undefined> = {}, showVals = false): Panel => ({
		kind: 'array',
		title: { en: 'positions 1..n: vertex (value)', vi: 'vị trí 1..n: đỉnh (giá trị)' },
		values: Array.from({ length: n }, (_, i) => (at[i + 1] >= 0 ? lab(at[i + 1]) : '')),
		subs: showVals ? Array.from({ length: n }, (_, i) => (at[i + 1] >= 0 ? val(at[i + 1]) : '')) : undefined,
		marks,
		indexBase: 1,
	});
	const heads: number[] = [];
	const stack = (): Panel => ({ kind: 'stack', title: { en: 'heads (stack)', vi: 'heads (ngăn xếp)' }, items: heads.map(lab) });

	for (let v = 0; v < n; v += 1) c.sub[v] = 'sz=1';
	yield c.step('start', { line: L.order, args: { r: lab(t.root) }, panels: [arr()] });

	// phase 1: sizes and heavy children
	for (let i = n - 1; i > 0; i -= 1) {
		const v = order[i];
		const u = parent[v];
		sz[u] += sz[v];
		let kind: 'first' | 'better' | 'keep';
		const old = heavy[u];
		if (old < 0) kind = 'first';
		else if (sz[v] > sz[old]) kind = 'better';
		else kind = 'keep';
		if (kind !== 'keep') {
			if (old >= 0) c.edgeMark[old] = undefined;
			heavy[u] = v;
			c.edgeMark[v] = 'done';
		}
		c.sub[u] = `sz=${sz[u]}`;
		yield c.step(`size_${kind}`, {
			line: kind === 'keep' ? L.size : L.heavy,
			vars: { u: lab(u), v: lab(v), 'sz[u]': sz[u] },
			args: { u: lab(u), v: lab(v), s: sz[u], sv: sz[v], old: old >= 0 ? lab(old) : 0, so: old >= 0 ? sz[old] : 0 },
			nodeMarks: { [u]: 'active', [v]: 'visited' },
			panels: [arr()],
		});
	}

	// phase 2: chains and positions
	for (let v = 0; v < n; v += 1) c.sub[v] = undefined;
	let timer = 0;
	const chains: number[][] = [];
	heads.push(t.root);
	while (heads.length) {
		const h = heads.pop()!;
		const chain: number[] = [];
		const light: number[] = [];
		for (let u = h; u >= 0; u = heavy[u]) {
			head[u] = h;
			timer += 1;
			pos[u] = timer;
			at[timer] = u;
			chain.push(u);
			c.badge[u] = `#${timer}`;
			for (const v of adj[u])
				if (v !== parent[u] && v !== heavy[u]) {
					heads.push(v);
					light.push(v);
				}
		}
		chains.push(chain);
		const marks: Record<number, Mark> = {};
		for (const u of chain) marks[pos[u] - 1] = 'range';
		const nm: Record<number, Mark> = {};
		for (const ch of chains) for (const u of ch) nm[u] = 'visited';
		for (const u of chain) nm[u] = 'range';
		nm[h] = 'active';
		for (const v of light) nm[v] = 'candidate';
		yield c.step(light.length ? 'chain' : 'chainLeaf', {
			line: L.chain,
			vars: { h: lab(h), timer },
			args: { h: lab(h), list: chain.map(lab).join(' – '), from: pos[h], to: timer, light: light.map(lab).join(', ') },
			nodeMarks: nm,
			panels: [arr(marks), stack()],
		});
	}

	// phase 3: one query
	const qa = Math.min(Math.max(sel.a ?? 0, 0), n - 1);
	const qb = Math.min(Math.max(sel.b ?? 0, 0), n - 1);
	for (let v = 0; v < n; v += 1) {
		c.edgeMark[v] = heavy[parent[v]] === v && parent[v] >= 0 ? 'done' : undefined;
		c.mark[v] = undefined;
		c.sub[v] = `w=${val(v)}`;
	}
	let u = qa;
	let w = qb;
	yield c.step('query', {
		line: L.swap,
		vars: { u: lab(u), v: lab(w) },
		args: { a: lab(qa), b: lab(qb), ha: lab(head[qa]), hb: lab(head[qb]) },
		nodeMarks: { [qa]: 'candidate', [qb]: 'candidate' },
		panels: [arr({}, true)],
	});
	let res = -Infinity;
	const segments: [number, number][] = [];
	const taken: Record<number, Mark> = {};
	const takenPos: Record<number, Mark> = {};
	const segVals = (l: number, r: number) => {
		const verts: number[] = [];
		for (let p = l; p <= r; p += 1) verts.push(at[p]);
		return { verts, m: Math.max(...verts.map(val)) };
	};
	while (head[u] !== head[w]) {
		if (depth[head[u]] < depth[head[w]]) [u, w] = [w, u];
		const l = pos[head[u]];
		const r = pos[u];
		const { verts, m } = segVals(l, r);
		res = Math.max(res, m);
		segments.push([l, r]);
		const marks: Record<number, Mark> = { ...takenPos };
		const nm: Record<number, Mark> = { ...taken };
		for (let p = l; p <= r; p += 1) marks[p - 1] = 'active';
		for (const x of verts) nm[x] = 'active';
		const h = head[u];
		yield c.step('seg', {
			line: L.seg,
			vars: { u: lab(u), v: lab(w), res },
			args: { u: lab(u), v: lab(w), h: lab(h), hv: lab(head[w]), l, r, list: verts.map(lab).join(', '), m, p: lab(parent[h]), res },
			nodeMarks: nm,
			panels: [arr(marks, true)],
		});
		for (let p = l; p <= r; p += 1) takenPos[p - 1] = 'visited';
		for (const x of verts) taken[x] = 'visited';
		u = parent[h];
	}
	if (depth[u] > depth[w]) [u, w] = [w, u];
	const l = pos[u];
	const r = pos[w];
	const { verts, m } = segVals(l, r);
	res = Math.max(res, m);
	segments.push([l, r]);
	const marks: Record<number, Mark> = { ...takenPos };
	const nm: Record<number, Mark> = { ...taken };
	for (let p = l; p <= r; p += 1) marks[p - 1] = 'active';
	for (const x of verts) nm[x] = 'active';
	const result: HldResult = { parent, depth, sz, heavy, head, pos, chains, segments, answer: res };
	yield c.step('last', {
		line: L.last,
		vars: { u: lab(u), v: lab(w), res },
		args: { u: lab(u), v: lab(w), l, r, list: verts.map(lab).join(', '), m, res },
		nodeMarks: nm,
		panels: [arr(marks, true)],
		legend: [
			{ mark: 'active', label: { en: 'segment taken now', vi: 'đoạn đang lấy' } },
			{ mark: 'visited', label: { en: 'segments taken before', vi: 'các đoạn đã lấy' } },
			{ mark: 'done', label: { en: 'heavy edge', vi: 'cạnh nặng' } },
		],
		result: result as unknown as Record<string, unknown>,
	});
}

/** A random tree on 7..13 vertices with shuffled ids (root 0, shown as 1). */
export function randomRelabelled(rand: () => number): TreeInput {
	const t = randomTree(rand, 7, 13);
	const perm = Array.from({ length: t.n }, (_, i) => i);
	for (let i = t.n - 1; i > 1; i -= 1) {
		const j = 1 + Math.floor(rand() * i);
		[perm[i], perm[j]] = [perm[j], perm[i]];
	}
	const parent = Array(t.n).fill(-1);
	for (let v = 1; v < t.n; v += 1) parent[perm[v]] = perm[t.parent[v]];
	return { n: t.n, parent, root: 0 };
}

export const hldPageDef: TreeOpsDef = {
	key: 'hld',
	base: 1,
	code: hldCode,
	messages: hldMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	selectors: [
		{ id: 'a', label: 'a', default: QUERY.a },
		{ id: 'b', label: 'b', default: QUERY.b },
	],
	legend: [
		{ mark: 'active', label: { en: 'vertex / chain head / segment now', vi: 'đỉnh / đầu chuỗi / đoạn đang xét' } },
		{ mark: 'range', label: { en: 'chain laid out now', vi: 'chuỗi vừa xếp' } },
		{ mark: 'visited', label: { en: 'done before', vi: 'đã xong trước đó' } },
		{ mark: 'candidate', label: { en: 'new chain heads / query ends', vi: 'đầu chuỗi mới / hai đầu truy vấn' } },
		{ mark: 'done', label: { en: 'heavy edge', vi: 'cạnh nặng' } },
	],
	run: hldSteps,
};
