/** Demo generator: LCA by binary lifting (build the jump table vertex by vertex, then one query). Code = struct LCA of templates/graphs/lca-binary-lifting.cpp (the template fills the table row by row; the LCA page's own definition viz/lca/lca.ts follows it exactly). */
import template from '../../../../../../../templates/graphs/lca-binary-lifting.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { TreeCanvas, childrenOf, type Mark, type Panel, type TOState, type TOStep, type TreeInput, type TreeOpsDef } from '../types';
import { EXAMPLE_TREE } from './example';

const code = extractBlock(template, 'struct LCA {');
export const lcaLines = lineTable(code, {
	up0: 'up[0][v] = u;',
	fill: 'up[k][v] = up[k - 1][up[k - 1][v]];',
	swap: 'if (depth[a] < depth[b]) swap(a, b);',
	lift: ['int lift(int u, int steps)', 'u = up[k][u];'],
	same: 'if (a == b) return a;',
	cmp: 'if (up[k][a] != up[k][b])',
	jump: ['if (up[k][a] != up[k][b])', 'a = up[k][a];'],
	ret: 'return up[0][a];',
});
const L = lcaLines;

export const messages = {
	en: {
		build: 'Vertex {u}: up[0][{u}] = {p} (the parent; the root points to itself), then up[k][{u}] = up[k-1][up[k-1][{u}]]: column {u} = {col}.',
		query: 'Query lca({a}, {b}). depth[{a}] = {da}, depth[{b}] = {db}; make a the deeper one.',
		lift: 'Lift a by 2^{k} = {pow}: a = up[{k}][{from}] = {to}. ({rest} levels still to go.)',
		equalAfterLift: 'After lifting, a = b = {a}: one node was an ancestor of the other, the LCA is {a}.',
		skip: 'k = {k}: up[{k}][{a}] = up[{k}][{b}] = {x}. Jumping 2^{k} would land on a common ancestor, maybe above the LCA: do not jump.',
		jump: 'k = {k}: up[{k}][{a}] = {x} ≠ {y} = up[{k}][{b}]. Still below the LCA: jump both, a = {x}, b = {y}.',
		answer: 'a and b are now children of the LCA, so lca = up[0][{a}] = {l}. The green path is {qa} … {l} … {qb}.',
	},
	vi: {
		build: 'Đỉnh {u}: up[0][{u}] = {p} (cha; gốc trỏ về chính nó), rồi up[k][{u}] = up[k-1][up[k-1][{u}]]: cột {u} = {col}.',
		query: 'Truy vấn lca({a}, {b}). depth[{a}] = {da}, depth[{b}] = {db}; cho a là đỉnh sâu hơn.',
		lift: 'Nâng a lên 2^{k} = {pow} mức: a = up[{k}][{from}] = {to}. (Còn {rest} mức nữa.)',
		equalAfterLift: 'Sau khi nâng, a = b = {a}: một đỉnh là tổ tiên của đỉnh kia, LCA là {a}.',
		skip: 'k = {k}: up[{k}][{a}] = up[{k}][{b}] = {x}. Nhảy 2^{k} sẽ rơi vào tổ tiên chung, có thể cao hơn LCA: không nhảy.',
		jump: 'k = {k}: up[{k}][{a}] = {x} ≠ {y} = up[{k}][{b}]. Vẫn ở dưới LCA: nhảy cả hai, a = {x}, b = {y}.',
		answer: 'a và b giờ là con của LCA, nên lca = up[0][{a}] = {l}. Đường xanh lá là {qa} … {l} … {qb}.',
	},
};

export function* lcaSteps(t: TreeInput, sel: Record<string, number>): Generator<TOStep> {
	const ch = childrenOf(t);
	let logn = 1;
	while (1 << logn <= t.n) logn += 1;
	const up = Array.from({ length: logn }, () => Array(t.n).fill(''));
	const depth = Array(t.n).fill(0);
	const c = new TreeCanvas(t);
	const table = (marks: Record<string, Mark | undefined> = {}, col?: number): Panel => ({
		kind: 'table',
		title: { en: 'Jump table up[k][v] = 2^k-th ancestor', vi: 'Bảng nhảy up[k][v] = tổ tiên thứ 2^k' },
		rows: up,
		rowHeaders: up.map((_, k) => `k=${k}`),
		marks,
		colMarks: col === undefined ? {} : { [col]: 'active' },
	});
	const depthPanel = (): Panel => ({ kind: 'array', title: 'depth', values: [...depth] });

	// build: vertex by vertex in preorder (children in increasing id)
	const order: number[] = [];
	const walk = (u: number) => {
		order.push(u);
		ch[u].forEach((v) => ((depth[v] = depth[u] + 1), walk(v)));
	};
	walk(t.root);
	for (const u of order) {
		const p = t.parent[u] < 0 ? u : t.parent[u];
		up[0][u] = p;
		for (let k = 1; k < logn; k += 1) up[k][u] = up[k - 1][up[k - 1][u]];
		c.mark[u] = 'active';
		c.badge[u] = `d${depth[u]}`;
		const extra: TOState['extra'] = [];
		for (let k = 1; k < logn; k += 1) if (up[k][u] !== up[k - 1][u]) extra.push({ from: u, to: up[k][u], mark: 'candidate' });
		yield c.step('build', { line: L.fill, vars: { u, p }, args: { u, p, col: up.map((r) => r[u]).join(', ') }, panels: [table({}, u), depthPanel()], extra });
		c.mark[u] = undefined;
	}

	// query
	const qa = Math.min(sel.a ?? 0, t.n - 1);
	const qb = Math.min(sel.b ?? 0, t.n - 1);
	let a = qa;
	let b = qb;
	const show = (marks: Record<string, Mark | undefined> = {}, extra: TOState['extra'] = []) => ({ panels: [table(marks), depthPanel()], extra, nodeMarks: { [a]: 'active' as Mark, [b]: 'visited' as Mark } });
	yield c.step('query', { line: L.swap, vars: { a, b }, args: { a, b, da: depth[a], db: depth[b] }, ...show() });
	if (depth[a] < depth[b]) [a, b] = [b, a];
	let diff = depth[a] - depth[b];
	for (let k = 0; k < logn; k += 1) {
		if (!(diff & (1 << k))) continue;
		const from = a;
		a = up[k][a];
		diff -= 1 << k;
		yield c.step('lift', { line: L.lift, vars: { a, b, k }, args: { k, pow: 1 << k, from, to: a, rest: diff }, ...show({ [`${k},${from}`]: 'active' }, [{ from, to: a, mark: 'active', label: `2^${k}` }]) });
	}
	let l: number;
	if (a === b) l = a;
	else {
		for (let k = logn - 1; k >= 0; k -= 1) {
			const x = up[k][a];
			const y = up[k][b];
			if (x === y) {
				yield c.step('skip', { line: L.cmp, vars: { a, b, k }, args: { k, a, b, x }, ...show({ [`${k},${a}`]: 'bad', [`${k},${b}`]: 'bad' }) });
			} else {
				const [fa, fb] = [a, b];
				a = x;
				b = y;
				yield c.step('jump', {
					line: L.jump,
					vars: { a, b, k },
					args: { k, a: fa, b: fb, x, y },
					...show({ [`${k},${fa}`]: 'active', [`${k},${fb}`]: 'visited' }, [
						{ from: fa, to: x, mark: 'active', label: `2^${k}` },
						{ from: fb, to: y, mark: 'visited', label: `2^${k}` },
					]),
				});
			}
		}
		l = up[0][a];
	}
	c.markPath(qa, qb, 'done');
	c.mark[l] = 'active';
	yield c.step(a === b ? 'equalAfterLift' : 'answer', { line: a === b ? L.same : L.ret, vars: { lca: l }, args: { a, l, qa, qb }, panels: [table(), depthPanel()], legend: [
		{ mark: 'active', label: 'LCA' },
		{ mark: 'done', label: { en: 'path a … b', vi: 'đường đi a … b' } },
	], result: { lca: l, up: up.map((r) => [...r]) } });
}

export const lcaDef: TreeOpsDef = {
	key: 'lca',
	code,
	messages,
	example: EXAMPLE_TREE,
	selectors: [
		{ id: 'a', label: 'a', default: 10 },
		{ id: 'b', label: 'b', default: 8 },
	],
	legend: [
		{ mark: 'active', label: { en: 'node a / its jump', vi: 'đỉnh a / bước nhảy của a' } },
		{ mark: 'visited', label: { en: 'node b / its jump', vi: 'đỉnh b / bước nhảy của b' } },
		{ mark: 'bad', label: { en: 'same ancestor → too high, skip', vi: 'cùng tổ tiên → quá cao, bỏ qua' } },
		{ mark: 'done', label: { en: 'path a … b', vi: 'đường đi a … b' } },
	],
	run: lcaSteps,
};
