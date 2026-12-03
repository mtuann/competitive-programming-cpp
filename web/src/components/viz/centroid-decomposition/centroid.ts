/**
 * tree-ops definition: centroid decomposition with the CentroidDecomposition struct of
 * templates/graphs/centroid-decomposition.cpp. One component is taken from the `todo` stack per round: its sizes are
 * counted from the entry vertex, the walk moves into a piece with more than half of the vertices until none is left,
 * the centroid gets its level (and the letter of Ciel the Commander), and its other neighbours are pushed.
 * Neighbours are taken in increasing id order, like the template on sorted adjacency lists. The template numbers
 * vertices 1..n, so the definition sets `base: 1`: the generator works on the engine's 0-based ids and prints id + 1.
 */
import template from '../../../../../templates/graphs/centroid-decomposition.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { TreeCanvas, neighboursOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../engines/tree-ops/types';
import { randomTree } from '../engines/tree-ops/parse';

export const cdCode = extractBlock(template, 'struct CentroidDecomposition {');
export const cdLines = lineTable(cdCode, {
	todo: 'vector<pair<int, int>> todo',
	pop: 'int c = find_centroid(entry);',
	sizes: 'sz[from[order[i]]] += sz[order[i]];',
	walk: 'c = next;',
	stop: 'if (next == 0) return c;',
	level: 'level[c] = p ? level[p] + 1 : 0;',
	push: 'if (!removed[v]) todo.push_back({v, c});',
});
const L = cdLines;

/**
 * Worked example: 13 vertices 1..13, drawn rooted at 1 (engine ids are one less).
 * Edges 1-2 2-3 3-4 4-5 4-6 6-7 6-8 3-9 9-10 1-11 8-12 2-13.
 */
export const EXAMPLE: TreeInput = { n: 13, parent: [-1, 0, 1, 2, 3, 3, 5, 5, 2, 8, 0, 7, 1], root: 0 };

const lab = (v: number) => v + 1;
export const letter = (level: number) => String.fromCharCode(65 + level);

export const cdMessages = {
	en: {
		start: 'The whole tree is one component. The stack todo holds (entry vertex, parent centroid) = ({e}, 0).',
		sizes: 'Pop ({e}, {p}). BFS from {e} over the component: {total} vertices; sz[v] counts v and what hangs below it. A piece may hold at most ⌊{total}/2⌋ = {half}.',
		single: 'Pop ({e}, {p}). The component is the single vertex {e}: it is its own centroid, level {lv} (letter {ch}).',
		walk: 'Below {c} hangs a piece of sz = {s} > {half}: the centroid is inside it, so move to {next}.',
		found: 'No piece next to {c} is larger than {half} (pieces {pieces}). {c} is the centroid: level {lv}, letter {ch}. Remove it and push its {k} remaining neighbours.',
		done: 'Every vertex has been removed. The centroid tree has {depth} levels, so the letters A … {last} are enough.',
	},
	vi: {
		start: 'Cả cây là một thành phần. Ngăn xếp todo chứa (đỉnh vào, trọng tâm cha) = ({e}, 0).',
		sizes: 'Lấy ({e}, {p}) ra. BFS từ {e} trên thành phần: {total} đỉnh; sz[v] đếm v và phần treo dưới nó. Mỗi mảnh chỉ được có tối đa ⌊{total}/2⌋ = {half} đỉnh.',
		single: 'Lấy ({e}, {p}) ra. Thành phần chỉ có đỉnh {e}: nó là trọng tâm của chính nó, tầng {lv} (chữ {ch}).',
		walk: 'Dưới {c} có một mảnh sz = {s} > {half}: trọng tâm nằm trong mảnh đó, nên đi xuống {next}.',
		found: 'Không mảnh nào cạnh {c} lớn hơn {half} (các mảnh {pieces}). {c} là trọng tâm: tầng {lv}, chữ {ch}. Xóa nó và đẩy {k} đỉnh kề còn lại vào ngăn xếp.',
		done: 'Mọi đỉnh đã bị xóa. Cây trọng tâm có {depth} tầng, nên các chữ A … {last} là đủ.',
	},
};

export interface CdRound {
	entry: number;
	parent: number;
	total: number;
	walk: number[];
	centroid: number;
	/** sizes of the pieces left after removing the centroid (engine ids not needed) */
	pieces: number[];
}

export interface CdResult {
	level: number[];
	cpar: number[];
	rounds: CdRound[];
	/** dist[v][i]: distance from v to its centroid ancestor at level i */
	dist: number[][];
	anc: number[][];
}

export function* cdSteps(t: TreeInput): Generator<TOStep> {
	const n = t.n;
	const adj = neighboursOf(t);
	const removed = Array(n).fill(false);
	const level = Array(n).fill(-1);
	const cpar = Array(n).fill(-1);
	const anc: number[][] = Array.from({ length: n }, () => []);
	const dist: number[][] = Array.from({ length: n }, () => []);
	const rounds: CdRound[] = [];
	const c = new TreeCanvas(t);

	const bfs = (s: number) => {
		const order = [s];
		const from = new Map<number, number>([[s, -1]]);
		const d = new Map<number, number>([[s, 0]]);
		for (let i = 0; i < order.length; i += 1) {
			const u = order[i];
			for (const v of adj[u])
				if (v !== from.get(u) && !removed[v]) {
					from.set(v, u);
					d.set(v, d.get(u)! + 1);
					order.push(v);
				}
		}
		return { order, from, d };
	};
	const todo: [number, number][] = [[t.root, -1]];
	const fmt = (e: [number, number]) => `${lab(e[0])},${e[1] < 0 ? 0 : lab(e[1])}`;
	const panels = (): Panel[] => [
		{ kind: 'stack', title: { en: 'todo (entry, parent centroid)', vi: 'todo (đỉnh vào, trọng tâm cha)' }, items: todo.map(fmt) },
		{
			kind: 'forest',
			title: { en: 'centroid tree (letter = level)', vi: 'cây trọng tâm (chữ = tầng)' },
			nodes: level.flatMap((lv, v) => (lv < 0 ? [] : [{ id: v, parent: cpar[v] < 0 ? null : cpar[v], label: lab(v), sub: letter(lv), mark: 'done' as Mark }])),
		},
	];
	// the drawing: removed vertices green with their letter, cut edges muted
	const paintRemoved = () => {
		for (let v = 0; v < n; v += 1) {
			c.mark[v] = removed[v] ? 'done' : 'muted';
			c.sub[v] = undefined;
			c.badge[v] = removed[v] ? letter(level[v]) : undefined;
			const p = t.parent[v];
			c.edgeMark[v] = p >= 0 && (removed[v] || removed[p]) ? 'muted' : undefined;
		}
	};

	paintRemoved();
	for (let v = 0; v < n; v += 1) c.mark[v] = undefined;
	yield c.step('start', { line: L.todo, args: { e: lab(t.root) }, panels: panels() });

	while (todo.length) {
		const [entry, p] = todo.pop()!;
		const { order, from } = bfs(entry);
		const sz = new Map<number, number>(order.map((v) => [v, 1]));
		for (let i = order.length - 1; i > 0; i -= 1) sz.set(from.get(order[i])!, sz.get(from.get(order[i])!)! + sz.get(order[i])!);
		const total = order.length;
		const half = Math.floor(total / 2);
		paintRemoved();
		for (const v of order) {
			c.mark[v] = undefined;
			c.sub[v] = total > 1 ? `sz=${sz.get(v)}` : undefined;
		}
		const lvOf = p < 0 ? 0 : level[p] + 1;
		const pl = p < 0 ? 0 : lab(p);
		let cen = entry;
		const walk = [entry];
		if (total > 1) {
			yield c.step('sizes', {
				line: L.sizes,
				vars: { entry: lab(entry), total },
				args: { e: lab(entry), p: pl, total, half },
				nodeMarks: { [entry]: 'active' },
				panels: panels(),
			});
			for (;;) {
				let next = -1;
				for (const v of adj[cen]) if (v !== from.get(cen) && !removed[v] && 2 * sz.get(v)! > total) next = v;
				if (next < 0) break;
				const marks: Record<number, Mark> = {};
				for (const w of walk) marks[w] = 'visited';
				marks[next] = 'active';
				yield c.step('walk', {
					line: L.walk,
					vars: { c: lab(next), total },
					args: { c: lab(cen), s: sz.get(next)!, half, next: lab(next) },
					nodeMarks: marks,
					edgeMarks: { [t.parent[next] === cen ? next : cen]: 'active' },
					panels: panels(),
				});
				cen = next;
				walk.push(cen);
			}
		}
		// pieces left after removing cen
		const pieces: number[] = [];
		for (const v of adj[cen]) if (!removed[v]) pieces.push(v === from.get(cen) ? total - sz.get(cen)! : sz.get(v)!);
		level[cen] = lvOf;
		cpar[cen] = p;
		const dd = bfs(cen);
		for (const v of dd.order) {
			anc[v].push(cen);
			dist[v].push(dd.d.get(v)!);
		}
		removed[cen] = true;
		const pushed: number[] = [];
		for (const v of adj[cen])
			if (!removed[v]) {
				todo.push([v, cen]);
				pushed.push(v);
			}
		rounds.push({ entry, parent: p, total, walk: [...walk], centroid: cen, pieces: [...pieces] });
		paintRemoved();
		for (const v of order) if (v !== cen) (c.mark[v] = undefined), (c.sub[v] = total > 1 ? `sz=${sz.get(v)}` : undefined);
		const marks: Record<number, Mark> = { [cen]: 'active' };
		for (const v of pushed) marks[v] = 'candidate';
		if (total === 1) {
			yield c.step('single', { line: L.level, vars: { c: lab(cen), level: lvOf }, args: { e: lab(entry), p: pl, lv: lvOf, ch: letter(lvOf) }, nodeMarks: marks, panels: panels() });
		} else {
			yield c.step('found', {
				line: L.stop,
				vars: { c: lab(cen), level: lvOf },
				args: { c: lab(cen), half, pieces: pieces.join(', '), lv: lvOf, ch: letter(lvOf), k: pushed.length },
				nodeMarks: marks,
				panels: panels(),
			});
		}
	}
	paintRemoved();
	const depth = Math.max(...level) + 1;
	const result: CdResult = { level: [...level], cpar: [...cpar], rounds, dist, anc };
	yield c.step('done', {
		line: L.level,
		args: { depth, last: letter(depth - 1) },
		panels: panels(),
		legend: [
			{ mark: 'done', label: { en: 'removed centroid (letter = level)', vi: 'trọng tâm đã xóa (chữ = tầng)' } },
			{ mark: 'muted', label: { en: 'cut edge', vi: 'cạnh đã cắt' } },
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

export const cdPageDef: TreeOpsDef = {
	key: 'cd',
	base: 1,
	code: cdCode,
	messages: cdMessages,
	example: EXAMPLE,
	random: randomRelabelled,
	legend: [
		{ mark: 'active', label: { en: 'current vertex of the walk / new centroid', vi: 'đỉnh đang xét / trọng tâm mới' } },
		{ mark: 'visited', label: { en: 'already walked through', vi: 'đã đi qua' } },
		{ mark: 'candidate', label: { en: 'pushed: entry of a new piece', vi: 'đã đẩy: đỉnh vào của mảnh mới' } },
		{ mark: 'done', label: { en: 'removed centroid (letter = level)', vi: 'trọng tâm đã xóa (chữ = tầng)' } },
		{ mark: 'muted', label: { en: 'other components / cut edges', vi: 'thành phần khác / cạnh đã cắt' } },
	],
	run: (t) => cdSteps(t),
};
