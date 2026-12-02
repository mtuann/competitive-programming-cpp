/** Demo generator: subtree sizes by DFS, with tin/tout. Code = dfs() of templates/dp/tree-dp-subtree.cpp. */
import template from '../../../../../../../templates/dp/tree-dp-subtree.cpp?raw';
import { extractBlock, lineTable } from '../../../kit/stepper/code';
import { TreeCanvas, childrenOf, type Panel, type TOStep, type TreeInput, type TreeOpsDef } from '../types';
import { EXAMPLE_TREE } from './example';

const code = extractBlock(template, 'void dfs(int u, int parent)', 'int main()');
export const subtreeLines = { ...lineTable(code, { enter: 'sub_size[u] = 1;', call: 'dfs(v, u);', add: 'sub_size[u] += sub_size[v];' }), exit: code.split('\n').length };
const L = subtreeLines;

export const messages = {
	en: {
		enter: 'Enter {u}: tin[{u}] = {tin}, start with sub_size[{u}] = 1 (the node itself).',
		add: 'Back in {u} from child {v}: sub_size[{u}] += {sv}, now {su}.',
		exit: 'Leave {u}: its subtree is finished, sub_size[{u}] = {su}, tout[{u}] = {tout}. Its nodes are exactly those with tin in [{tin}, {tout}].',
		done: 'The DFS is over. Every node knows its subtree size; note sub_size[v] = tout[v] - tin[v] + 1.',
	},
	vi: {
		enter: 'Vào {u}: tin[{u}] = {tin}, bắt đầu với sub_size[{u}] = 1 (chính nó).',
		add: 'Quay lại {u} từ con {v}: sub_size[{u}] += {sv}, giờ là {su}.',
		exit: 'Rời {u}: cây con của nó đã xong, sub_size[{u}] = {su}, tout[{u}] = {tout}. Các đỉnh của nó chính là các đỉnh có tin trong [{tin}, {tout}].',
		done: 'DFS kết thúc. Mỗi đỉnh đã biết kích thước cây con; để ý sub_size[v] = tout[v] - tin[v] + 1.',
	},
};

export function* subtreeSteps(t: TreeInput): Generator<TOStep> {
	const ch = childrenOf(t);
	const tin = Array(t.n).fill(-1);
	const tout = Array(t.n).fill(-1);
	const sz = Array(t.n).fill(0);
	const stack: number[] = [];
	let timer = 0;
	const c = new TreeCanvas(t);
	const show = (x: number | string) => (x === -1 || x === 0 ? '' : x);
	const panels = (): Panel[] => [
		{ kind: 'stack', title: { en: 'Call stack (dfs)', vi: 'Ngăn xếp lời gọi (dfs)' }, items: [...stack], marks: stack.map((_, i) => (i === stack.length - 1 ? 'active' : 'visited')) },
		{
			kind: 'table',
			title: { en: 'Arrays (column = node)', vi: 'Các mảng (cột = đỉnh)' },
			rows: [tin.map((x) => (x < 0 ? '' : x)), tout.map((x) => (x < 0 ? '' : x)), sz.map(show)],
			rowHeaders: ['tin', 'tout', 'sub_size'],
			colMarks: Object.fromEntries(stack.length ? [[stack[stack.length - 1], 'active']] : []),
		},
	];
	function* dfs(u: number): Generator<TOStep> {
		tin[u] = timer++;
		sz[u] = 1;
		stack.push(u);
		c.mark[u] = 'active';
		if (t.parent[u] >= 0) (c.edgeMark[u] = 'visited'), (c.mark[t.parent[u]] = 'visited');
		c.sub[u] = 'sz=1';
		c.badge[u] = `${tin[u]}`;
		yield c.step('enter', { line: L.enter, vars: { u, 'tin[u]': tin[u] }, args: { u, tin: tin[u] }, panels: panels() });
		for (const v of ch[u]) {
			yield* dfs(v);
			sz[u] += sz[v];
			c.mark[u] = 'active';
			c.sub[u] = `sz=${sz[u]}`;
			yield c.step('add', { line: L.add, vars: { u, v, 'sub_size[u]': sz[u] }, args: { u, v, sv: sz[v], su: sz[u] }, nodeMarks: { [v]: 'candidate' }, panels: panels() });
		}
		tout[u] = timer - 1;
		c.badge[u] = `${tin[u]}..${tout[u]}`;
		yield c.step('exit', { line: L.exit, vars: { u, 'sub_size[u]': sz[u] }, args: { u, su: sz[u], tin: tin[u], tout: tout[u] }, panels: panels() });
		stack.pop();
		c.mark[u] = 'done';
		if (t.parent[u] >= 0) c.edgeMark[u] = 'done';
	}
	yield* dfs(t.root);
	yield c.step('done', { line: L.exit, panels: panels(), result: { sz: [...sz], tin: [...tin], tout: [...tout] } });
}

export const subtreeDef: TreeOpsDef = {
	key: 'subtree',
	code,
	messages,
	example: EXAMPLE_TREE,
	legend: [
		{ mark: 'active', label: { en: 'current call dfs(u)', vi: 'lời gọi hiện tại dfs(u)' } },
		{ mark: 'visited', label: { en: 'on the call stack', vi: 'đang trên ngăn xếp lời gọi' } },
		{ mark: 'candidate', label: { en: 'child just returned', vi: 'con vừa trả về' } },
		{ mark: 'done', label: { en: 'subtree finished (badge = tin..tout)', vi: 'cây con đã xong (nhãn = tin..tout)' } },
	],
	run: subtreeSteps,
};
