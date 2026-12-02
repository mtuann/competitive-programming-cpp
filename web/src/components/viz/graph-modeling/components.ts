/**
 * graph-algo definition: components and representatives of CSES Building Roads
 * (solutions/graphs/graph-modeling/buildingroads.cpp). The player numbers vertices from 0; the solution
 * numbers cities from 1 (city = vertex + 1).
 */
import source from '../../../../../solutions/graphs/graph-modeling/buildingroads.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const compCode = extractBlock(source, 'for (int start = 1; start <= n; ++start)', 'return 0;');
export const compLines = lineTable(compCode, {
	rep: 'representatives.push_back(start);',
	pop: 'stack.pop_back();',
	push: ['visited[v] = true;', 'stack.push_back(v);'],
	skip: ['if (visited[start])', 'continue;'],
	out: 'cout << max(0',
});
const L = compLines;

export const compMessages = {
	en: {
		rep: 'Vertex {s} is not visited: a new component starts here, and {s} is its representative.',
		pop: 'Pop {u}: its unvisited neighbours {list} are marked and pushed.',
		leaf: 'Pop {u}: no unvisited neighbour.',
		skip: 'Vertex {s} was reached from an earlier start: skip it.',
		done: '{c} components, so {k} new roads: join consecutive representatives {reps}.',
	},
	vi: {
		rep: 'Đỉnh {s} chưa thăm: một thành phần mới bắt đầu ở đây, và {s} là đại diện của nó.',
		pop: 'Lấy {u} ra: các đỉnh kề chưa thăm {list} được đánh dấu và đẩy vào.',
		leaf: 'Lấy {u} ra: không còn đỉnh kề chưa thăm.',
		skip: 'Đỉnh {s} đã được tới từ một lần bắt đầu trước: bỏ qua.',
		done: '{c} thành phần, nên cần {k} con đường mới: nối các đại diện liên tiếp {reps}.',
	},
};

export function* compSteps(g: GraphInput): Generator<GAStep> {
	const adj = adjacency(g);
	const seen = Array(g.n).fill(false);
	const reps: number[] = [];
	const stack: number[] = [];
	const c = new Canvas(g);
	const panels = (): Panel[] => [
		{ kind: 'stack', title: 'stack', items: [...stack], marks: stack.map(() => 'candidate') },
		{ kind: 'array', title: 'representatives', values: [...reps] },
	];
	for (let s = 0; s < g.n; s += 1) {
		if (seen[s]) {
			yield c.step('skip', { line: L.skip, args: { s }, nodeMarks: { [s]: 'muted' }, panels: panels() });
			continue;
		}
		reps.push(s);
		seen[s] = true;
		stack.push(s);
		c.mark[s] = 'candidate';
		c.sub[s] = `C${reps.length}`;
		yield c.step('rep', { line: L.rep, vars: { start: s }, args: { s }, nodeMarks: { [s]: 'active' }, panels: panels() });
		while (stack.length) {
			const u = stack.pop()!;
			const em: Record<number, 'active'> = {};
			const list: number[] = [];
			for (const { to: v, id } of adj[u]) {
				if (seen[v]) continue;
				seen[v] = true;
				stack.push(v);
				list.push(v);
				c.mark[v] = 'candidate';
				c.sub[v] = `C${reps.length}`;
				c.edgeMark[id] = 'visited';
				em[id] = 'active';
			}
			c.mark[u] = 'active';
			yield c.step(list.length ? 'pop' : 'leaf', { line: list.length ? L.push : L.pop, args: { u, list: list.join(', ') }, edgeMarks: em, panels: panels() });
			c.mark[u] = 'visited';
		}
		for (let v = 0; v < g.n; v += 1) if (c.sub[v] === `C${reps.length}`) c.mark[v] = 'done';
	}
	yield c.step('done', {
		line: L.out,
		args: { c: reps.length, k: Math.max(0, reps.length - 1), reps: reps.join(' – ') },
		panels: panels(),
		result: { reps: [...reps], k: Math.max(0, reps.length - 1) },
	});
}

export const compExample: GraphInput = {
	n: 8,
	directed: false,
	weighted: false,
	edges: [
		{ u: 0, v: 1, w: 1 },
		{ u: 1, v: 4, w: 1 },
		{ u: 2, v: 5, w: 1 },
		{ u: 5, v: 6, w: 1 },
		{ u: 6, v: 2, w: 1 },
		{ u: 0, v: 4, w: 1 },
	],
};

export const compDef: GraphAlgoDef = {
	key: 'comp',
	code: compCode,
	messages: compMessages,
	directed: false,
	weighted: false,
	layout: 'circle',
	example: compExample,
	legend: [
		{ mark: 'active', label: { en: 'vertex being processed', vi: 'đỉnh đang xử lý' } },
		{ mark: 'candidate', label: { en: 'marked, in the stack', vi: 'đã đánh dấu, trong ngăn xếp' } },
		{ mark: 'visited', label: { en: 'popped (current component)', vi: 'đã lấy ra (thành phần hiện tại)' } },
		{ mark: 'done', label: { en: 'component finished (label C1, C2, …)', vi: 'thành phần đã xong (nhãn C1, C2, …)' } },
	],
	run: (g) => compSteps(g),
};
