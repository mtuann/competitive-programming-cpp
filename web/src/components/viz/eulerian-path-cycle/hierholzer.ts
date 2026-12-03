/**
 * graph-algo definition: Hierholzer's algorithm as in templates/graphs/eulerian-path-cycle.cpp
 * (EulerUndirected::walk and cycle). One step per edge followed and one per vertex popped into the route.
 * Vertices are printed 1..n like the template (`base: 1`); the generator itself runs on 0..n-1.
 */
import template from '../../../../../templates/graphs/eulerian-path-cycle.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const hierholzerCode = extractBlock(template, 'vector<int> walk(int s) const {', 'vector<int> path(int s = 0) const {');
export const hierholzerLines = lineTable(hierholzerCode, {
	init: 'vector<int> ptr(n + 1, 0), st = {s}, path;',
	skip: 'while (ptr[v] < (int)adj[v].size() && used[adj[v][ptr[v]].second]) ++ptr[v];',
	pop: 'path.push_back(v);',
	take: 'used[id] = 1;',
	check: 'if ((int)path.size() != m + 1) return {};',
	reverse: 'reverse(path.begin(), path.end());',
	parity: 'if (deg[v] % 2) return {};',
});
const L = hierholzerLines;

export const hierholzerMessages = {
	en: {
		odd: 'deg({v}) = {d} is odd, so cycle() returns {} before walking: an Eulerian cycle needs every degree even.',
		start: 'Every degree is even. Start at {s}: the stack st = [{s}], path is empty.',
		take: 'Top {v} has the unused edge {v}–{to}: mark it used and push {to}.',
		takeSkip: 'Top {v}: skip {k} list entries whose edge is already used (taken from the other end), then take {v}–{to}: mark it used, push {to}.',
		popEarly: 'Top {v} has no unused edge, but {left} edges are still unused: the walk closed a loop early. {v} is final anyway: pop it into path. The vertices below it on the stack will grow a detour that is spliced in before it.',
		pop: 'Top {v} has no unused edge left: it can never be extended, so pop it and append it to path (the route is built backwards).',
		done: 'The stack is empty and path has {k} = m + 1 vertices: every edge was used once. Reversed, the route is {route}.',
		fail: 'The stack is empty but path has {k} vertices, not m + 1 = {want}: some edges are not connected to {s}. walk() returns {}.',
	},
	vi: {
		odd: 'deg({v}) = {d} lẻ, nên cycle() trả về {} trước khi đi: chu trình Euler cần mọi bậc chẵn.',
		start: 'Mọi bậc đều chẵn. Bắt đầu tại {s}: ngăn xếp st = [{s}], path rỗng.',
		take: 'Đỉnh {v} trên cùng còn cạnh chưa dùng {v}–{to}: đánh dấu đã dùng và đẩy {to}.',
		takeSkip: 'Đỉnh {v} trên cùng: bỏ qua {k} phần tử danh sách có cạnh đã dùng (đã đi từ đầu kia), rồi đi cạnh {v}–{to}: đánh dấu đã dùng, đẩy {to}.',
		popEarly: 'Đỉnh {v} trên cùng hết cạnh chưa dùng, nhưng vẫn còn {left} cạnh chưa dùng: đường đi đã khép một vòng quá sớm. {v} vẫn là đỉnh cuối cùng của nó: lấy ra và thêm vào path. Các đỉnh bên dưới trong ngăn xếp sẽ mọc thêm một nhánh vòng, được ghép vào trước nó.',
		pop: 'Đỉnh {v} trên cùng hết cạnh chưa dùng: không thể đi tiếp, nên lấy ra và thêm vào cuối path (lộ trình được dựng ngược).',
		done: 'Ngăn xếp rỗng và path có {k} = m + 1 đỉnh: mọi cạnh được dùng đúng một lần. Đảo ngược lại, lộ trình là {route}.',
		fail: 'Ngăn xếp rỗng nhưng path có {k} đỉnh, không phải m + 1 = {want}: có cạnh không liên thông với {s}. walk() trả về {}.',
	},
};

export interface HierholzerResult {
	/** The route (0-based ids) or [] when none. */
	route: number[];
}

export function* hierholzerSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const n = g.n;
	const m = g.edges.length;
	const s = sel.start ?? 0;
	const adj = adjacency(g);
	const deg = Array(n).fill(0);
	for (const e of g.edges) (deg[e.u] += 1), (deg[e.v] += 1);
	const c = new Canvas(g);
	const left = Array(n).fill(0);
	const st: { v: number; via: number }[] = [];
	const path: number[] = [];
	const panels = (): Panel[] => [
		{ kind: 'stack', title: { en: 'Stack st (top right)', vi: 'Ngăn xếp st (đỉnh bên phải)' }, items: st.map((x) => x.v + 1), marks: st.map((_, i) => (i === st.length - 1 ? 'active' : 'candidate')) },
		{ kind: 'array', title: { en: 'path (reversed route)', vi: 'path (lộ trình ngược)' }, values: path.map((v) => v + 1), indexBase: null, marks: Object.fromEntries(path.map((_, i) => [i, 'done'])) },
	];
	const paint = () => {
		for (let v = 0; v < n; v += 1) {
			c.sub[v] = `r=${left[v]}`;
			if (st.some((x) => x.v === v)) c.mark[v] = 'candidate';
			else if (path.includes(v)) c.mark[v] = left[v] ? 'candidate' : 'done';
			else c.mark[v] = undefined;
		}
		if (st.length) c.mark[st[st.length - 1].v] = 'active';
	};
	for (let v = 0; v < n; v += 1) {
		if (deg[v] % 2) {
			for (let x = 0; x < n; x += 1) c.sub[x] = `d=${deg[x]}`;
			yield c.step('odd', { line: L.parity, args: { v: v + 1, d: deg[v] }, nodeMarks: { [v]: 'bad' }, result: { route: [] } });
			return;
		}
	}
	for (let v = 0; v < n; v += 1) left[v] = deg[v];
	const used = Array(m).fill(false);
	const ptr = Array(n).fill(0);
	let unused = m;
	st.push({ v: s, via: -1 });
	paint();
	yield c.step('start', { line: L.init, vars: { s: s + 1 }, args: { s: s + 1 }, panels: panels() });
	while (st.length) {
		const { v, via } = st[st.length - 1];
		let skipped = 0;
		while (ptr[v] < adj[v].length && used[adj[v][ptr[v]].id]) (ptr[v] += 1), (skipped += 1);
		if (ptr[v] === adj[v].length) {
			st.pop();
			path.push(v);
			if (via >= 0) c.edgeMark[via] = 'done';
			paint();
			yield c.step(unused > 0 ? 'popEarly' : 'pop', {
				line: L.pop,
				vars: { v: v + 1 },
				args: { v: v + 1, left: unused },
				nodeMarks: { [v]: 'done' },
				edgeMarks: via >= 0 ? { [via]: 'done' } : {},
				panels: panels(),
			});
			continue;
		}
		const { to, id } = adj[v][ptr[v]];
		ptr[v] += 1;
		used[id] = true;
		unused -= 1;
		left[v] -= 1;
		left[to] -= 1;
		c.edgeMark[id] = 'visited';
		st.push({ v: to, via: id });
		paint();
		yield c.step(skipped ? 'takeSkip' : 'take', { line: L.take, vars: { v: v + 1, to: to + 1 }, args: { v: v + 1, to: to + 1, k: skipped }, edgeMarks: { [id]: 'active' }, panels: panels() });
	}
	if (path.length !== m + 1) {
		yield c.step('fail', { line: L.check, args: { k: path.length, want: m + 1, s: s + 1 }, panels: panels(), result: { route: [] } });
		return;
	}
	const route = [...path].reverse();
	yield c.step('done', { line: L.reverse, args: { k: path.length, route: route.map((v) => v + 1).join(' ') }, panels: panels(), result: { route } });
}

/** The page's worked example: three triangles 1-2-3, 2-4-5, 3-5-6 (edges in this input order). */
export const eulerExample: GraphInput = {
	n: 6,
	directed: false,
	weighted: false,
	edges: [
		[1, 2],
		[2, 3],
		[3, 1],
		[2, 4],
		[4, 5],
		[5, 2],
		[3, 5],
		[5, 6],
		[6, 3],
	].map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })),
};

export const hierholzerDef: GraphAlgoDef = {
	key: 'euler',
	code: hierholzerCode,
	messages: hierholzerMessages,
	directed: false,
	weighted: false,
	base: 1,
	example: eulerExample,
	selectors: [{ id: 'start', label: { en: 'Start', vi: 'Đỉnh xuất phát' }, default: 0 }],
	positions: [
		{ x: 0.05, y: 0.5 },
		{ x: 0.35, y: 0.1 },
		{ x: 0.35, y: 0.9 },
		{ x: 0.8, y: 0.05 },
		{ x: 0.65, y: 0.5 },
		{ x: 0.8, y: 0.95 },
	],
	legend: [
		{ mark: 'active', label: { en: 'top of the stack / edge just taken', vi: 'đỉnh trên cùng ngăn xếp / cạnh vừa đi' } },
		{ mark: 'candidate', label: { en: 'on the stack (r = unused edges left)', vi: 'trong ngăn xếp (r = số cạnh chưa dùng)' } },
		{ mark: 'visited', label: { en: 'edge used, not yet final', vi: 'cạnh đã dùng, chưa chốt' } },
		{ mark: 'done', label: { en: 'final: already in path', vi: 'đã chốt: nằm trong path' } },
		{ mark: 'bad', label: { en: 'odd degree', vi: 'bậc lẻ' } },
	],
	/** A random closed walk (no edge twice) on 5..7 vertices, so the Random button gives an Eulerian graph. */
	random: (rand) => {
		const n = 5 + Math.floor(rand() * 3);
		for (;;) {
			const seen = new Set<string>();
			const edges: GraphInput['edges'] = [];
			let v = 0;
			const len = 6 + Math.floor(rand() * 6);
			for (let i = 0; i < 40 && edges.length < len; i += 1) {
				const w = edges.length === len - 1 ? 0 : Math.floor(rand() * n);
				const key = `${Math.min(v, w)}-${Math.max(v, w)}`;
				if (w === v || seen.has(key)) continue;
				seen.add(key);
				edges.push({ u: v, v: w, w: 1 });
				v = w;
			}
			if (v === 0 && edges.length >= 5) return { n, directed: false, weighted: false, edges };
		}
	},
	run: hierholzerSteps,
};
