/**
 * Bellman-Ford on the graph-algo engine. Code panel = the `bellman_ford` function of templates/graphs/bellman-ford.cpp
 * (vertices 1..n, so `base: 1`: every printed vertex is engine id + 1; `run` and `result` stay 0-based inside).
 * Steps: one per edge check in each round (relax / keep / unreached), the early stop, then the extra passes that
 * mark every vertex a reachable negative cycle drags to −∞.
 */
import template from '../../../../../templates/graphs/bellman-ford.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';
import { spExample, spPositions } from './example';

export const bfCode = extractBlock(template, 'BellmanFordResult bellman_ford(');
export const bfLines = lineTable(bfCode, {
	init: 'dist[source] = 0;',
	round: 'for (int round = 1; round <= n - 1; ++round)',
	unreached: 'if (dist[e.from] == INF) continue;',
	check: 'if (candidate < dist[e.to])',
	relax: 'parent[e.to] = e.from;',
	stop: 'if (!changed) break;  // nothing moved',
	mark: 'dist[e.to] = NEG_INF;',
	end: 'return {dist, parent, has_negative_cycle};',
});
const L = bfLines;

export const bfMessages = {
	en: {
		start: 'Start: dist[{s}] = 0, every other dist is ∞. Each round scans all {m} edges in input order.',
		round: 'Round {r} of at most {last}: scan the edges again.',
		unreached: 'Edge {u} → {v}: dist[{u}] is still ∞, so it offers nothing yet.',
		relax: 'Edge {u} → {v} (w = {w}): {du} + {w} = {cand} < {old}, so dist[{v}] = {cand}, parent[{v}] = {u}.',
		keep: 'Edge {u} → {v} (w = {w}): {du} + {w} = {cand} is not better than dist[{v}] = {old}.',
		stop: 'Round {r} changed nothing, so no later round can: every distance is final. Stop early.',
		full: 'All n − 1 = {last} rounds are done.',
		mark: 'Extra pass: edge {u} → {v} still improves dist[{v}], so a negative cycle reachable from {s} lies before {v}: dist[{v}] = −∞.',
		clean: 'Extra pass: no edge improves any more, so no negative cycle is reachable from {s}.',
		done: 'Done. dist = [{list}]; green edges form the shortest-path tree.',
		doneNeg: 'Done. dist = [{list}]: the −∞ vertices can be reached by walks as short as you like.',
	},
	vi: {
		start: 'Bắt đầu: dist[{s}] = 0, các dist khác là ∞. Mỗi vòng duyệt cả {m} cạnh theo thứ tự nhập.',
		round: 'Vòng {r} (tối đa {last} vòng): duyệt lại các cạnh.',
		unreached: 'Cạnh {u} → {v}: dist[{u}] vẫn là ∞ nên chưa đề nghị được gì.',
		relax: 'Cạnh {u} → {v} (w = {w}): {du} + {w} = {cand} < {old}, nên dist[{v}] = {cand}, parent[{v}] = {u}.',
		keep: 'Cạnh {u} → {v} (w = {w}): {du} + {w} = {cand} không tốt hơn dist[{v}] = {old}.',
		stop: 'Vòng {r} không thay đổi gì, nên các vòng sau cũng không: mọi khoảng cách đã cuối cùng. Dừng sớm.',
		full: 'Đã chạy đủ n − 1 = {last} vòng.',
		mark: 'Lượt thêm: cạnh {u} → {v} vẫn làm giảm dist[{v}], nên trước {v} có một chu trình âm tới được từ {s}: dist[{v}] = −∞.',
		clean: 'Lượt thêm: không cạnh nào còn làm giảm, nên không có chu trình âm nào tới được từ {s}.',
		done: 'Xong. dist = [{list}]; các cạnh xanh lá tạo thành cây đường đi ngắn nhất.',
		doneNeg: 'Xong. dist = [{list}]: các đỉnh −∞ có những đường đi (walk) ngắn tùy ý.',
	},
};

/** Distance as printed: ∞, −∞ or the number. */
export const fmtD = (d: number) => (d === Infinity ? '∞' : d === -Infinity ? '−∞' : String(d));
const L1 = (v: number) => v + 1;

export function* bellmanFordSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const s = sel.source ?? 0;
	const n = g.n;
	const dist = Array(n).fill(Infinity);
	const parent = Array(n).fill(-1);
	const via = Array(n).fill(-1);
	const c = new Canvas(g);
	const panels = (cur?: number, mark?: Mark): Panel[] => [
		{
			kind: 'table',
			title: { en: 'Arrays', vi: 'Các mảng' },
			rows: [dist.map(fmtD), parent.map(L1)],
			rowHeaders: ['dist', 'parent'],
			colHeaders: Array.from({ length: n }, (_, v) => L1(v)),
			marks: cur === undefined ? {} : { [`0,${cur}`]: mark },
		},
	];
	const sub = () => dist.forEach((d, v) => (c.sub[v] = `d=${fmtD(d)}`));
	const tree = () => {
		c.edgeMark = c.edgeMark.map(() => undefined);
		via.forEach((id, v) => id >= 0 && Number.isFinite(dist[v]) && (c.edgeMark[id] = 'visited'));
	};
	dist[s] = 0;
	sub();
	c.mark[s] = 'done';
	yield c.step('start', { line: L.init, args: { s: L1(s), m: g.edges.length }, vars: { source: L1(s) }, panels: panels() });
	let rounds = 0;
	let stopped = false;
	for (let r = 1; r <= n - 1; r += 1) {
		rounds = r;
		yield c.step('round', { line: L.round, args: { r, last: n - 1 }, vars: { round: r }, panels: panels() });
		let changed = false;
		for (const [i, e] of g.edges.entries()) {
			const args = { u: L1(e.u), v: L1(e.v), w: e.w, du: fmtD(dist[e.u]), cand: fmtD(dist[e.u] + e.w), old: fmtD(dist[e.v]) };
			const vars = { round: r, 'e.from': L1(e.u), 'e.to': L1(e.v) };
			if (dist[e.u] === Infinity) {
				yield c.step('unreached', { line: L.unreached, vars, args, edgeMarks: { [i]: 'muted' }, panels: panels() });
				continue;
			}
			if (dist[e.u] + e.w < dist[e.v]) {
				dist[e.v] = dist[e.u] + e.w;
				parent[e.v] = e.u;
				via[e.v] = i;
				changed = true;
				sub();
				tree();
				c.mark[e.v] = 'visited';
				yield c.step('relax', { line: L.relax, vars: { ...vars, candidate: dist[e.v] }, args, nodeMarks: { [e.v]: 'active' }, edgeMarks: { [i]: 'active' }, panels: panels(e.v, 'active') });
			} else {
				yield c.step('keep', { line: L.check, vars: { ...vars, candidate: dist[e.u] + e.w }, args, edgeMarks: { [i]: 'bad' }, panels: panels() });
			}
		}
		if (!changed) {
			stopped = true;
			yield c.step('stop', { line: L.stop, args: { r }, vars: { round: r }, panels: panels() });
			break;
		}
	}
	if (!stopped) yield c.step('full', { line: L.stop, args: { last: n - 1 }, panels: panels() });
	let neg = false;
	for (let r = 1; r <= n; r += 1) {
		let changed = false;
		for (const [i, e] of g.edges.entries()) {
			if (dist[e.u] === Infinity || dist[e.v] === -Infinity) continue;
			if (dist[e.u] === -Infinity || dist[e.u] + e.w < dist[e.v]) {
				dist[e.v] = -Infinity;
				neg = true;
				changed = true;
				sub();
				c.mark[e.v] = 'bad';
				yield c.step('mark', { line: L.mark, args: { u: L1(e.u), v: L1(e.v), s: L1(s) }, nodeMarks: { [e.v]: 'bad' }, edgeMarks: { [i]: 'bad' }, panels: panels(e.v, 'bad') });
			}
		}
		if (!changed) break;
	}
	if (!neg) yield c.step('clean', { line: L.mark, args: { s: L1(s) }, panels: panels() });
	for (let v = 0; v < n; v += 1) c.mark[v] = dist[v] === Infinity ? 'muted' : dist[v] === -Infinity ? 'bad' : 'done';
	tree();
	c.edgeMark = c.edgeMark.map((m) => (m === 'visited' ? 'done' : m));
	g.edges.forEach((e, i) => {
		if (dist[e.v] === -Infinity && c.edgeMark[i] === 'done') c.edgeMark[i] = undefined;
	});
	yield c.step(neg ? 'doneNeg' : 'done', {
		line: L.end,
		args: { list: dist.map(fmtD).join(', ') },
		panels: panels(),
		result: { dist: [...dist], parent: [...parent], rounds, negativeCycle: neg },
	});
}

export const bellmanFordDef: GraphAlgoDef = {
	key: 'bf',
	code: bfCode,
	messages: bfMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-9, 20],
	selectors: [{ id: 'source', label: { en: 'Source', vi: 'Đỉnh nguồn' }, default: 0 }],
	example: spExample,
	positions: spPositions,
	random: (rand) => {
		const n = 4 + Math.floor(rand() * 3);
		const edges: GraphInput['edges'] = [];
		const seen = new Set<string>();
		const add = (u: number, v: number, w: number) => {
			if (u === v || seen.has(`${u}>${v}`)) return;
			seen.add(`${u}>${v}`);
			edges.push({ u, v, w });
		};
		for (let v = 1; v < n; v += 1) add(Math.floor(rand() * v), v, 1 + Math.floor(rand() * 9));
		for (let k = 0; k < 3; k += 1) add(Math.floor(rand() * n), Math.floor(rand() * n), Math.floor(rand() * 14) - 5);
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'active', label: { en: 'edge relaxed now', vi: 'cạnh vừa nới lỏng' } },
		{ mark: 'visited', label: { en: 'has a finite dist / tree edge so far', vi: 'đã có dist hữu hạn / cạnh cây hiện tại' } },
		{ mark: 'done', label: { en: 'final distance', vi: 'khoảng cách cuối cùng' } },
		{ mark: 'bad', label: { en: 'no improvement / −∞', vi: 'không cải thiện / −∞' } },
		{ mark: 'muted', label: { en: 'dist[from] = ∞, skipped', vi: 'dist[from] = ∞, bỏ qua' } },
	],
	run: bellmanFordSteps,
};
