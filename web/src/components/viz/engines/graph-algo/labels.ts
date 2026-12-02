import type { Lang } from '../../kit/types';

/** UI text of the graph-algo and tree-ops engines (the kit's playerLabels covers the shared buttons). */
export const engineLabels = {
	en: {
		graph: 'Graph',
		tree: 'Tree',
		empty: 'empty',
		edgesDirected: (n: number, m: number) => `Edges u-v (u → v), up to ${n} nodes and ${m} edges`,
		edgesUndirected: (n: number, m: number) => `Edges u-v, up to ${n} nodes and ${m} edges`,
		weightHint: 'weight as u-v:w',
		treeInput: (n: number) => `Tree (up to ${n} nodes): parent array "-1 0 0 1" or edges "0-1 0-2"`,
		pqHint: 'smallest key first',
		front: 'front',
		top: 'top',
		frame: 'Static frame',
		err: {
			empty: 'Type at least one edge, e.g. 0-1 1-2.',
			badToken: (t: string, w: boolean) => `"${t}" is not an edge; write it as ${w ? 'u-v:w (e.g. 0-1:4)' : 'u-v (e.g. 0-1)'}.`,
			nodeRange: (v: number, max: number) => `Node ${v} is out of range: use nodes 0..${max - 1}.`,
			selfLoop: (t: string) => `"${t}" is a self-loop; this visualizer does not draw them.`,
			duplicate: (t: string) => `Edge "${t}" appears twice.`,
			tooMany: (m: number) => `Too many edges: at most ${m}.`,
			weight: (t: string, lo: number, hi: number) => `Weight in "${t}" must be an integer from ${lo} to ${hi}.`,
			missingWeight: (t: string) => `"${t}" has no weight; write u-v:w.`,
			badN: (max: number) => `n must be an integer from 1 to ${max}.`,
			treeParents: 'A parent array needs exactly one root (-1) and parents in 0..n-1.',
			treeCycle: 'These parents form a cycle, so it is not a tree.',
			treeEdges: (n: number) => `A tree on ${n} nodes has exactly ${n - 1} edges.`,
			treeDisconnected: 'These edges do not connect every node, so it is not a tree.',
			treeSize: (max: number) => `A tree here has 1..${max} nodes.`,
		},
	},
	vi: {
		graph: 'Đồ thị',
		tree: 'Cây',
		empty: 'rỗng',
		edgesDirected: (n: number, m: number) => `Cạnh u-v (u → v), tối đa ${n} đỉnh và ${m} cạnh`,
		edgesUndirected: (n: number, m: number) => `Cạnh u-v, tối đa ${n} đỉnh và ${m} cạnh`,
		weightHint: 'trọng số viết u-v:w',
		treeInput: (n: number) => `Cây (tối đa ${n} đỉnh): mảng cha "-1 0 0 1" hoặc cạnh "0-1 0-2"`,
		pqHint: 'khoá nhỏ nhất đứng đầu',
		front: 'đầu',
		top: 'đỉnh',
		frame: 'Khung tĩnh',
		err: {
			empty: 'Bạn hãy nhập ít nhất một cạnh, ví dụ 0-1 1-2.',
			badToken: (t: string, w: boolean) => `"${t}" không phải là cạnh; bạn hãy viết ${w ? 'u-v:w (ví dụ 0-1:4)' : 'u-v (ví dụ 0-1)'}.`,
			nodeRange: (v: number, max: number) => `Đỉnh ${v} nằm ngoài phạm vi: bạn chỉ dùng các đỉnh 0..${max - 1}.`,
			selfLoop: (t: string) => `"${t}" là khuyên (cạnh nối một đỉnh với chính nó); công cụ này không vẽ khuyên.`,
			duplicate: (t: string) => `Cạnh "${t}" xuất hiện hai lần.`,
			tooMany: (m: number) => `Quá nhiều cạnh: tối đa ${m} cạnh.`,
			weight: (t: string, lo: number, hi: number) => `Trọng số trong "${t}" phải là số nguyên từ ${lo} đến ${hi}.`,
			missingWeight: (t: string) => `"${t}" chưa có trọng số; bạn hãy viết u-v:w.`,
			badN: (max: number) => `n phải là số nguyên từ 1 đến ${max}.`,
			treeParents: 'Mảng cha cần đúng một gốc (-1) và các cha nằm trong 0..n-1.',
			treeCycle: 'Các quan hệ cha này tạo thành chu trình nên không phải là cây.',
			treeEdges: (n: number) => `Cây có ${n} đỉnh thì có đúng ${n - 1} cạnh.`,
			treeDisconnected: 'Các cạnh này không nối hết mọi đỉnh nên không phải là cây.',
			treeSize: (max: number) => `Cây ở đây có từ 1 đến ${max} đỉnh.`,
		},
	},
} satisfies Record<Lang, unknown>;

export type EngineLabels = (typeof engineLabels)['en'];

/** An input error: a function from the page language to the message (so it re-renders when lang changes). */
export type InputError = (lang: Lang) => string;
