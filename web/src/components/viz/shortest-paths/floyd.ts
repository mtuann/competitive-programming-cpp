/**
 * Floyd-Warshall on the graph-algo engine. Code panel = the `floyd_warshall` function of templates/graphs/floyd-warshall.cpp
 * (vertices 1..n, `base: 1`). One step per phase k (row k and column k are the only cells read) and one per improved
 * cell; the table panel is the whole matrix, headed 1..n.
 */
import template from '../../../../../templates/graphs/floyd-warshall.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark, type Panel } from '../engines/graph-algo/types';
import { fmtD } from './bellman-ford';
import { fwExample, fwPositions } from './example';

export const fwCode = extractBlock(template, 'void floyd_warshall(');
export const fwLines = lineTable(fwCode, {
	phase: 'for (int k = 1; k <= n; ++k)',
	improve: 'if (through_k < dist[i][j]) dist[i][j] = through_k < -INF ? -INF : through_k;',
	end: 'for (int k = 1; k <= n; ++k)',
});
const L = fwLines;

export const fwMessages = {
	en: {
		start: 'Start: dist[i][j] is the edge i → j (∞ if none) and dist[i][i] = 0: shortest paths with no middle vertex.',
		phase: 'Phase k = {k}: may a path go through {k}? Only row {k} and column {k} are read in this phase.',
		improve: 'dist[{i}][{k}] + dist[{k}][{j}] = {a} + {b} = {t} < {old}: dist[{i}][{j}] = {t} (the path {i} → … → {k} → … → {j}).',
		none: 'Phase k = {k} improves nothing: no shortest path gets shorter by passing through {k}.',
		done: 'All {n} phases done: every middle vertex is allowed, so dist[i][j] is the shortest distance from i to j.',
		doneNeg: 'All phases done, but dist[{v}][{v}] = {d} < 0: the graph has a negative cycle, and entries through it are meaningless.',
	},
	vi: {
		start: 'Bắt đầu: dist[i][j] là cạnh i → j (∞ nếu không có) và dist[i][i] = 0: đường đi ngắn nhất không có đỉnh trung gian.',
		phase: 'Pha k = {k}: đường đi có được đi qua {k} không? Pha này chỉ đọc hàng {k} và cột {k}.',
		improve: 'dist[{i}][{k}] + dist[{k}][{j}] = {a} + {b} = {t} < {old}: dist[{i}][{j}] = {t} (đường {i} → … → {k} → … → {j}).',
		none: 'Pha k = {k} không cải thiện gì: không đường đi ngắn nhất nào ngắn hơn khi đi qua {k}.',
		done: 'Đã xong {n} pha: mọi đỉnh đều được làm trung gian, nên dist[i][j] là khoảng cách ngắn nhất từ i tới j.',
		doneNeg: 'Đã xong các pha, nhưng dist[{v}][{v}] = {d} < 0: đồ thị có chu trình âm, các ô đi qua nó không còn ý nghĩa.',
	},
};

const L1 = (v: number) => v + 1;

export function* floydSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const d: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
	for (const e of g.edges) d[e.u][e.v] = Math.min(d[e.u][e.v], e.w);
	const c = new Canvas(g);
	const panels = (k?: number, cell?: [number, number]): Panel[] => {
		const marks: Record<string, Mark | undefined> = {};
		if (k !== undefined)
			for (let x = 0; x < n; x += 1) {
				marks[`${k},${x}`] = 'candidate';
				marks[`${x},${k}`] = 'candidate';
			}
		if (cell && k !== undefined) {
			marks[`${cell[0]},${k}`] = 'visited';
			marks[`${k},${cell[1]}`] = 'visited';
			marks[`${cell[0]},${cell[1]}`] = 'active';
		}
		return [
			{
				kind: 'table',
				title: { en: 'dist[i][j] (row i, column j)', vi: 'dist[i][j] (hàng i, cột j)' },
				rows: d.map((row) => row.map(fmtD)),
				rowHeaders: Array.from({ length: n }, (_, i) => L1(i)),
				colHeaders: Array.from({ length: n }, (_, j) => L1(j)),
				marks,
			},
		];
	};
	yield c.step('start', { line: 1, panels: panels() });
	let improvements = 0;
	for (let k = 0; k < n; k += 1) {
		c.mark = c.mark.map((_, v) => (v < k ? 'done' : undefined));
		c.mark[k] = 'active';
		yield c.step('phase', { line: L.phase, vars: { k: L1(k) }, args: { k: L1(k) }, panels: panels(k) });
		let any = false;
		for (let i = 0; i < n; i += 1) {
			if (d[i][k] === Infinity) continue;
			for (let j = 0; j < n; j += 1) {
				if (d[k][j] === Infinity) continue;
				const t = d[i][k] + d[k][j];
				if (t < d[i][j]) {
					const old = d[i][j];
					d[i][j] = t;
					any = true;
					improvements += 1;
					yield c.step('improve', {
						line: L.improve,
						vars: { k: L1(k), i: L1(i), j: L1(j), through_k: t },
						args: { i: L1(i), j: L1(j), k: L1(k), a: fmtD(d[i][k]), b: fmtD(d[k][j]), t, old: fmtD(old) },
						nodeMarks: { [i]: 'visited', [j]: 'visited', [k]: 'active' },
						panels: panels(k, [i, j]),
					});
				}
			}
		}
		if (!any) yield c.step('none', { line: L.phase, vars: { k: L1(k) }, args: { k: L1(k) }, panels: panels(k) });
	}
	c.mark = c.mark.map(() => 'done');
	const negV = d.findIndex((row, i) => row[i] < 0);
	yield c.step(negV >= 0 ? 'doneNeg' : 'done', {
		line: L.end,
		args: { n, v: L1(negV), d: negV >= 0 ? d[negV][negV] : 0 },
		panels: panels(),
		result: { dist: d.map((r) => [...r]), improvements, negativeCycle: negV >= 0 },
	});
}

export const floydDef: GraphAlgoDef = {
	key: 'fw',
	code: fwCode,
	messages: fwMessages,
	directed: true,
	weighted: true,
	base: 1,
	weightRange: [-9, 20],
	example: fwExample,
	positions: fwPositions,
	layout: 'circle',
	random: (rand) => {
		const n = 3 + Math.floor(rand() * 3);
		const edges: GraphInput['edges'] = [];
		const seen = new Set<string>();
		for (let k = 0; k < n + 2; k += 1) {
			const u = Math.floor(rand() * n);
			const v = Math.floor(rand() * n);
			if (u === v || seen.has(`${u}>${v}`)) continue;
			seen.add(`${u}>${v}`);
			edges.push({ u, v, w: 1 + Math.floor(rand() * 9) });
		}
		if (!edges.length) edges.push({ u: 0, v: 1, w: 1 });
		return { n, directed: true, weighted: true, edges };
	},
	legend: [
		{ mark: 'active', label: { en: 'k (middle vertex) / cell improved now', vi: 'k (đỉnh trung gian) / ô vừa cải thiện' } },
		{ mark: 'visited', label: { en: 'i, j and the two cells read', vi: 'i, j và hai ô được đọc' } },
		{ mark: 'candidate', label: { en: 'row k and column k', vi: 'hàng k và cột k' } },
		{ mark: 'done', label: { en: 'already allowed as a middle vertex', vi: 'đã được phép làm đỉnh trung gian' } },
	],
	run: floydSteps,
};
