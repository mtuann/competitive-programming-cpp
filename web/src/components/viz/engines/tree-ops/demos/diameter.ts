/** Demo generator: tree diameter by two BFS runs. Code = templates/graphs/bfs.cpp (run twice). */
import template from '../../../../../../../templates/graphs/bfs.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { TreeCanvas, neighboursOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../types';
import { EXAMPLE_TREE } from './example';

const code = extractBlock(template, 'int n = static_cast', 'cout << dist');
export const diameterLines = lineTable(code, { init: 'dist[source] = 0;', pop: 'int u = q.front();', push: ['dist[v] = dist[u] + 1;', 'q.push(v);'], end: 'while (!q.empty())' });
const L = diameterLines;

export const messages = {
	en: {
		start: 'BFS {pass} of 2 from {s}: dist[{s}] = 0. In a tree each node is reached exactly once, by the unique path.',
		pop: 'BFS {pass}: pop {u} (dist {d}); new neighbours {list} get dist {d1}.',
		leaf: 'BFS {pass}: pop {u} (dist {d}); no new neighbours.',
		far1: 'BFS 1 is over. The farthest node from {s} is a = {a} (dist {d}). Claim: a is an end of some longest path.',
		done: 'BFS 2 from a = {a} reaches b = {b} at distance {d}: the diameter is {d} edges, along the green path {a} … {b}.',
	},
	vi: {
		start: 'BFS lần {pass}/2 từ {s}: dist[{s}] = 0. Trong cây, mỗi đỉnh được tới đúng một lần, theo đường đi duy nhất.',
		pop: 'BFS {pass}: lấy {u} (dist {d}); các đỉnh kề mới {list} có dist {d1}.',
		leaf: 'BFS {pass}: lấy {u} (dist {d}); không có đỉnh kề mới.',
		far1: 'BFS 1 xong. Đỉnh xa {s} nhất là a = {a} (dist {d}). Nhận xét: a là một đầu của một đường đi dài nhất.',
		done: 'BFS 2 từ a = {a} tới b = {b} ở khoảng cách {d}: đường kính là {d} cạnh, theo đường xanh lá {a} … {b}.',
	},
};

export function* diameterSteps(t: TreeInput): Generator<TOStep> {
	const nb = neighboursOf(t);
	const c = new TreeCanvas(t);
	let dist: number[] = [];
	let q: number[] = [];
	const panels = (pass: number): Panel[] => [
		{ kind: 'text', title: { en: 'Pass', vi: 'Lượt' }, text: { en: `BFS ${pass} of 2`, vi: `BFS lần ${pass}/2` } },
		{ kind: 'queue', title: { en: 'Queue q', vi: 'Hàng đợi q' }, items: [...q], marks: q.map(() => 'candidate') },
		{ kind: 'array', title: 'dist', values: dist.map((d) => (d < 0 ? '' : d)) },
	];
	function* bfs(s: number, pass: number): Generator<TOStep, number> {
		dist = Array(t.n).fill(-1);
		q = [s];
		dist[s] = 0;
		for (let v = 0; v < t.n; v += 1) (c.mark[v] = undefined), (c.sub[v] = undefined), (c.edgeMark[v] = undefined);
		c.mark[s] = 'candidate';
		c.sub[s] = 'd=0';
		yield c.step('start', { line: L.init, vars: { source: s }, args: { s, pass }, panels: panels(pass) });
		let far = s;
		while (q.length) {
			const u = q.shift()!;
			if (dist[u] > dist[far]) far = u;
			const fresh = nb[u].filter((v) => dist[v] < 0);
			const em: Record<number, 'active'> = {};
			for (const v of fresh) {
				dist[v] = dist[u] + 1;
				q.push(v);
				c.mark[v] = 'candidate';
				c.sub[v] = `d=${dist[v]}`;
				em[t.parent[v] === u ? v : u] = 'active';
				c.edgeMark[t.parent[v] === u ? v : u] = 'visited';
			}
			c.mark[u] = 'active';
			yield c.step(fresh.length ? 'pop' : 'leaf', { line: fresh.length ? L.push : L.pop, vars: { u, 'dist[u]': dist[u] }, args: { pass, u, d: dist[u], d1: dist[u] + 1, list: fresh.join(', ') }, edgeMarks: em, panels: panels(pass) });
			c.mark[u] = 'visited';
		}
		return far;
	}
	const a = yield* bfs(t.root, 1);
	yield c.step('far1', { line: L.end, vars: { a }, args: { s: t.root, a, d: dist[a] }, nodeMarks: { [a]: 'active' }, panels: panels(1) });
	const b = yield* bfs(a, 2);
	for (let v = 0; v < t.n; v += 1) (c.mark[v] = 'muted'), (c.edgeMark[v] = undefined);
	c.markPath(a, b, 'done');
	yield c.step('done', { line: L.end, vars: { a, b, diameter: dist[b] }, args: { a, b, d: dist[b] }, panels: panels(2), result: { a, b, length: dist[b] } });
}

export const diameterDef: TreeOpsDef = {
	key: 'diameter',
	code,
	messages,
	example: EXAMPLE_TREE,
	legend: [
		{ mark: 'active', label: { en: 'node being popped / edge just used', vi: 'đỉnh đang lấy ra / cạnh vừa dùng' } },
		{ mark: 'candidate', label: { en: 'in the queue', vi: 'trong hàng đợi' } },
		{ mark: 'visited', label: { en: 'popped', vi: 'đã lấy ra' } },
		{ mark: 'done', label: { en: 'a longest path (diameter)', vi: 'một đường đi dài nhất (đường kính)' } },
	],
	run: diameterSteps,
};
