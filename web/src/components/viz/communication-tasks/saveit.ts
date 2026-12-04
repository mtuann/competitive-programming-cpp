/**
 * Saveit (IOI 2010) on the graph-algo engine: the encoder's side (BFS tree from city 0, parent fields of 10
 * bits, then for each hub h >= 1 the digits d(h, v) - d(h, parent[v]) + 1 packed five per 8 bits) and the
 * decoder's side (rebuild the tree, the depths, then every hub's row from the digits). The code panel is the
 * encoder and decoder of solutions/advanced/communication-tasks/saveit.cpp; `encodeSaveit` / `decodeSaveit`
 * are the same algorithm as plain functions, checked against BFS in the vitest file.
 */
import solution from '../../../../../solutions/advanced/communication-tasks/saveit.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, adjacency, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';
import type { Chip } from '../kit/stepper/demo';

export const SAVEIT_CODE = extractBlock(solution, 'void encode(int N, int H, int P', '}  // namespace Decoder');
const L = lineTable(SAVEIT_CODE, {
	tree: 'bfs(N, adj, 0, &parent);',
	sendParent: 'send(parent[v], 10);',
	hubBfs: 'vector<int> d = bfs(N, adj, h, nullptr);',
	digit: 'trit.push_back(d[v] - d[parent[v]] + 1);',
	pack: 'send(x, 8);',
	readParent: 'parent[v] = receive(10)',
	depth: 'depth[c] = depth[order[i]] + 1',
	unpack: 'trit[j] = x % 3;',
	anchor: 'd[0] = depth[h];',
	rebuild: 'd[v] = d[parent[v]] + trit[v - 1] - 1;',
	hops: 'hops(h, c, d[c]);',
});
export const saveitLines = L;

/** Bits used by the solution: 10 (N - 1) parent bits plus 8 bits per block of five digits for hubs 1..H-1. */
export const bitsUsed = (n: number, h: number) => 10 * (n - 1) + 8 * (h - 1) * Math.ceil((n - 1) / 5);

export function bfs(g: GraphInput, src: number): { dist: number[]; parent: number[]; order: number[] } {
	const adj = adjacency(g);
	const dist = Array(g.n).fill(-1);
	const parent = Array(g.n).fill(-1);
	const order = [src];
	dist[src] = 0;
	for (let i = 0; i < order.length; i += 1)
		for (const { to } of adj[order[i]])
			if (dist[to] < 0) {
				dist[to] = dist[order[i]] + 1;
				parent[to] = order[i];
				order.push(to);
			}
	return { dist, parent, order };
}

const bin = (x: number, w: number) => x.toString(2).padStart(w, '0');

/** Base-3 digits, five per block, first digit highest (the solution's packing). */
export function packDigits(d: number[]): number[] {
	const out: number[] = [];
	for (let i = 0; i < d.length; i += 5) {
		let x = 0;
		for (let j = i; j < i + 5; j += 1) x = x * 3 + (j < d.length ? d[j] : 0);
		out.push(x);
	}
	return out;
}

export function unpackDigits(blocks: number[], count: number): number[] {
	const d = Array(count).fill(0);
	blocks.forEach((b, k) => {
		let x = b;
		for (let j = k * 5 + 4; j >= k * 5; j -= 1, x = Math.floor(x / 3)) if (j < count) d[j] = x % 3;
	});
	return d;
}

/** The decoder's order: from the root down the child lists (children in city order), parent before child. */
export function treeOrder(parent: number[]): number[] {
	const child: number[][] = parent.map(() => []);
	for (let v = 1; v < parent.length; v += 1) child[parent[v]].push(v);
	const order = [0];
	for (let i = 0; i < order.length; i += 1) order.push(...child[order[i]]);
	return order;
}

/** The encoder as a function: the bit string it sends. */
export function encodeSaveit(g: GraphInput, h: number): string {
	const { parent } = bfs(g, 0);
	let bits = '';
	for (let v = 1; v < g.n; v += 1) bits += bin(parent[v], 10);
	for (let hub = 1; hub < h; hub += 1) {
		const { dist } = bfs(g, hub);
		const digits = [];
		for (let v = 1; v < g.n; v += 1) digits.push(dist[v] - dist[parent[v]] + 1);
		for (const x of packDigits(digits)) bits += bin(x, 8);
	}
	return bits;
}

/** The decoder as a function: N, H and the bits only. Returns the H x N table of distances. */
export function decodeSaveit(n: number, h: number, bits: string): number[][] {
	let pos = 0;
	const read = (w: number) => {
		const x = parseInt(bits.slice(pos, pos + w), 2);
		pos += w;
		return x;
	};
	const parent = Array(n).fill(-1);
	const child: number[][] = Array.from({ length: n }, () => []);
	for (let v = 1; v < n; v += 1) (parent[v] = read(10)), child[parent[v]].push(v);
	const order = [0];
	const depth = Array(n).fill(0);
	for (let i = 0; i < order.length; i += 1) for (const c of child[order[i]]) (depth[c] = depth[order[i]] + 1), order.push(c);
	const table = [depth.slice()];
	for (let hub = 1; hub < h; hub += 1) {
		const blocks = Array.from({ length: Math.ceil((n - 1) / 5) }, () => read(8));
		const t = unpackDigits(blocks, n - 1);
		const d = Array(n).fill(0);
		d[0] = depth[hub];
		for (const v of order) if (v !== 0) d[v] = d[parent[v]] + t[v - 1] - 1;
		table.push(d);
	}
	return table;
}

export const messages = {
	en: {
		start: 'The encoder sees the whole graph; hubs are 0..{last}. BFS from city 0 gives a spanning tree (blue edges): every city except 0 has a parent.',
		parent: 'City {v}: its BFS parent is {u}; send parent[{v}] = {u} as 10 bits ({bits}).',
		hubBfs: 'Hub {h}: BFS from {h} gives its distances (under the cities). Only the steps along tree edges will be sent.',
		digit: 'City {v}: d({h},{v}) − d({h},{p}) = {a} − {b} = {diff}, a neighbor of the parent, so −1, 0 or +1: digit {t}.',
		pack: 'Pack digits {digits} of hub {h} in base 3: {x} < 243, sent as 8 bits ({bits}).',
		sent: 'The encoder is done: {total} bits = 10·(N − 1) + 8·(H − 1)·⌈(N − 1)/5⌉. Its memory is gone; only these bits reach the decoder.',
		readTree: 'The decoder knows only N, H and the bits. It reads N − 1 fields of 10 bits: the parent array, so it rebuilds the tree (green) and its depths. Depths are hub 0’s row.',
		unpack: 'Hub {h}: read 8 bits = {x}, split into base-3 digits {digits}.',
		anchor: 'Hub {h}: d({h},0) = d(0,{h}) = depth[{h}] = {d0}, known from hub 0’s row: nothing was sent for it.',
		rebuild: 'City {v}: d({h},{v}) = d({h},{p}) + ({t} − 1) = {d}, going down the tree, parent before child.',
		done: 'All {calls} hops() calls are made. Every row equals BFS on the real graph, which the decoder never saw.',
	},
	vi: {
		start: 'Bộ mã hóa thấy cả đồ thị; các hub là 0..{last}. BFS từ thành phố 0 cho một cây khung (cạnh xanh dương): mọi thành phố trừ 0 đều có cha.',
		parent: 'Thành phố {v}: cha của nó trong cây BFS là {u}; gửi parent[{v}] = {u} bằng 10 bit ({bits}).',
		hubBfs: 'Hub {h}: BFS từ {h} cho khoảng cách của nó (ghi dưới các thành phố). Chỉ các bước dọc cạnh cây sẽ được gửi.',
		digit: 'Thành phố {v}: d({h},{v}) − d({h},{p}) = {a} − {b} = {diff}, vì là đỉnh kề của cha nên chỉ là −1, 0 hoặc +1: chữ số {t}.',
		pack: 'Gói các chữ số {digits} của hub {h} theo cơ số 3: {x} < 243, gửi bằng 8 bit ({bits}).',
		sent: 'Bộ mã hóa xong: {total} bit = 10·(N − 1) + 8·(H − 1)·⌈(N − 1)/5⌉. Bộ nhớ của nó mất hết; chỉ các bit này tới được bộ giải mã.',
		readTree: 'Bộ giải mã chỉ biết N, H và các bit. Nó đọc N − 1 trường 10 bit: mảng cha, nên dựng lại được cây (xanh lá) và độ sâu. Độ sâu chính là hàng của hub 0.',
		unpack: 'Hub {h}: đọc 8 bit = {x}, tách thành các chữ số cơ số 3 {digits}.',
		anchor: 'Hub {h}: d({h},0) = d(0,{h}) = depth[{h}] = {d0}, đã biết từ hàng của hub 0: không cần gửi gì.',
		rebuild: 'Thành phố {v}: d({h},{v}) = d({h},{p}) + ({t} − 1) = {d}, đi xuống theo cây, cha trước con.',
		done: 'Đã gọi đủ {calls} lần hops(). Mọi hàng đều bằng BFS trên đồ thị thật, thứ bộ giải mã chưa từng thấy.',
	},
};

const MSG_TITLE = { en: 'Message: bits sent so far', vi: 'Thông điệp: các bit đã gửi' };

export function* saveitSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const H = Math.min(g.n, Math.max(1, (sel.lastHub ?? 2) + 1));
	const n = g.n;
	const c = new Canvas(g);
	const tree = bfs(g, 0);
	const treeEdge = Array(g.edges.length).fill(false);
	const edgeOf = (a: number, b: number) => g.edges.findIndex((e) => (e.u === a && e.v === b) || (e.u === b && e.v === a));
	for (let v = 1; v < n; v += 1) if (tree.parent[v] >= 0) treeEdge[edgeOf(v, tree.parent[v])] = true;
	const chips: Chip[] = [];
	const hubMarks = () => {
		for (let v = 0; v < n; v += 1) c.mark[v] = v < H ? 'candidate' : undefined;
	};
	const parentRow = (known: boolean[]) => Array.from({ length: n }, (_, v) => (v === 0 ? '–' : known[v] ? tree.parent[v] : ''));
	const msgPanel = (): Panel => ({ kind: 'chips', title: MSG_TITLE, items: chips.map((x) => ({ ...x })) });
	const legendEnc = [
		{ mark: 'candidate' as const, label: { en: 'hub', vi: 'hub' } },
		{ mark: 'active' as const, label: { en: 'city or block being encoded', vi: 'thành phố hoặc khối đang mã hóa' } },
		{ mark: 'visited' as const, label: { en: 'BFS tree edge (sent as a parent field)', vi: 'cạnh cây BFS (gửi bằng một trường cha)' } },
	];
	const legendDec = [
		{ mark: 'done' as const, label: { en: 'tree rebuilt from the parent fields', vi: 'cây dựng lại từ các trường cha' } },
		{ mark: 'active' as const, label: { en: 'city whose distance is computed now', vi: 'thành phố đang tính khoảng cách' } },
		{ mark: 'muted' as const, label: { en: 'edge the decoder never sees', vi: 'cạnh bộ giải mã không bao giờ thấy' } },
	];

	// ---------------- encoder
	hubMarks();
	const known = Array(n).fill(false);
	g.edges.forEach((_, i) => (c.edgeMark[i] = treeEdge[i] ? 'visited' : undefined));
	yield c.step('start', { line: L.tree, args: { last: H - 1 }, legend: legendEnc, panels: [{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: [parentRow(known)], rowHeaders: ['parent'] }, msgPanel()] });
	for (let v = 1; v < n; v += 1) {
		const u = tree.parent[v];
		known[v] = true;
		c.sub[v] = `p=${u}`;
		chips.push({ text: bin(u, 10), sub: `parent[${v}]`, mark: 'active' });
		yield c.step('parent', { line: L.sendParent, vars: { v, 'parent[v]': u }, args: { u, v, bits: bin(u, 10) }, legend: legendEnc, nodeMarks: { [v]: 'active' }, edgeMarks: { [edgeOf(u, v)]: 'active' },
			panels: [{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: [parentRow(known)], rowHeaders: ['parent'] }, msgPanel()] });
		chips[chips.length - 1].mark = undefined;
	}
	for (let h = 1; h < H; h += 1) {
		const d = bfs(g, h).dist;
		for (let v = 0; v < n; v += 1) c.sub[v] = `d=${d[v]}`;
		const digits: (number | string)[] = Array(n).fill('');
		digits[0] = '–';
		const rows = () => [parentRow(known), d, digits.slice()];
		const heads = ['parent', `d(${h},·)`, 'digit'];
		yield c.step('hubBfs', { line: L.hubBfs, vars: { h }, args: { h }, legend: legendEnc, nodeMarks: { [h]: 'active' },
			panels: [{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: rows(), rowHeaders: heads }, msgPanel()] });
		const ds: number[] = [];
		for (let v = 1; v < n; v += 1) {
			const p = tree.parent[v];
			const t = d[v] - d[p] + 1;
			ds.push(t);
			digits[v] = t;
			yield c.step('digit', { line: L.digit, vars: { h, v, 'parent[v]': p }, args: { h, v, p, a: d[v], b: d[p], diff: t - 1 > 0 ? `+${t - 1}` : String(t - 1), t },
				legend: legendEnc, nodeMarks: { [v]: 'active' }, edgeMarks: { [edgeOf(v, p)]: 'active' },
				panels: [{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: rows(), rowHeaders: heads, marks: { [`2,${v}`]: 'active' } }, msgPanel()] });
		}
		for (const [k, x] of packDigits(ds).entries()) {
			const part = ds.slice(k * 5, k * 5 + 5);
			while (part.length < 5) part.push(0);
			chips.push({ text: bin(x, 8), sub: `hub ${h}`, mark: 'active' });
			const marks: Record<string, 'active'> = {};
			for (let v = k * 5 + 1; v <= Math.min(n - 1, k * 5 + 5); v += 1) marks[`2,${v}`] = 'active';
			yield c.step('pack', { line: L.pack, vars: { h, x }, args: { h, x, digits: part.join(''), bits: bin(x, 8) }, legend: legendEnc,
				panels: [{ kind: 'table', title: { en: 'Arrays', vi: 'Các mảng' }, rows: rows(), rowHeaders: heads, marks }, msgPanel()] });
			chips[chips.length - 1].mark = undefined;
		}
	}
	const bits = encodeSaveit(g, H);
	for (let v = 0; v < n; v += 1) c.sub[v] = undefined;
	yield c.step('sent', { line: L.pack, vars: { bits: bits.length }, args: { total: bits.length }, legend: legendEnc, panels: [msgPanel()] });

	// ---------------- decoder: only N, H and the bits
	const table = decodeSaveit(n, H, bits);
	const decOrder = treeOrder(tree.parent);
	g.edges.forEach((_, i) => (c.edgeMark[i] = treeEdge[i] ? 'done' : 'muted'));
	for (let v = 0; v < n; v += 1) (c.mark[v] = v < H ? 'candidate' : undefined), (c.sub[v] = `d=${table[0][v]}`);
	const decRows = (h: number, d: (number | string)[]) => ({ kind: 'table' as const, title: { en: 'Decoder arrays', vi: 'Các mảng của bộ giải mã' },
		rows: [parentRow(Array(n).fill(true)), table[0], d], rowHeaders: ['parent', 'depth', `d(${h},·)`] });
	yield c.step('readTree', { line: L.depth, legend: legendDec, panels: [decRows(0, table[0]), msgPanel()] });
	for (let h = 1; h < H; h += 1) {
		const d: (number | string)[] = Array(n).fill('');
		const blocks = Math.ceil((n - 1) / 5);
		const tAll = unpackDigits(bits.slice(10 * (n - 1) + 8 * blocks * (h - 1), 10 * (n - 1) + 8 * blocks * h).match(/.{8}/g)!.map((s) => parseInt(s, 2)), n - 1);
		for (let k = 0; k < blocks; k += 1) {
			const x = parseInt(bits.slice(10 * (n - 1) + 8 * (blocks * (h - 1) + k), 10 * (n - 1) + 8 * (blocks * (h - 1) + k + 1)), 2);
			const part = unpackDigits([x], 5);
			for (let v = 0; v < n; v += 1) c.sub[v] = undefined;
			yield c.step('unpack', { line: L.unpack, vars: { h, x }, args: { h, x, digits: part.join('') }, legend: legendDec, panels: [decRows(h, d), msgPanel()] });
		}
		d[0] = table[0][h];
		c.sub[0] = `d=${d[0]}`;
		yield c.step('anchor', { line: L.anchor, vars: { h, 'd[0]': d[0] }, args: { h, d0: d[0] }, legend: legendDec, nodeMarks: { 0: 'active', [h]: 'candidate' }, panels: [decRows(h, d), msgPanel()] });
		for (const v of decOrder.slice(1)) {
			const p = tree.parent[v];
			d[v] = table[h][v];
			c.sub[v] = `d=${d[v]}`;
			yield c.step('rebuild', { line: L.rebuild, vars: { h, v, 'd[v]': table[h][v] }, args: { h, v, p, t: tAll[v - 1], d: table[h][v] }, legend: legendDec,
				nodeMarks: { [v]: 'active' }, edgeMarks: { [edgeOf(v, p)]: 'active' }, panels: [decRows(h, d), msgPanel()] });
		}
	}
	yield c.step('done', { line: L.hops, args: { calls: H * n }, legend: legendDec, panels: [msgPanel()], result: { table, bits: bits.length } });
}

/** The statement's example (grader.in.1): N = 5, P = 7, H = 3. */
export const SAMPLE: GraphInput = {
	n: 5,
	directed: false,
	weighted: false,
	edges: [
		[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4],
	].map(([u, v]) => ({ u, v, w: 1 })),
};

function connected(g: GraphInput): boolean {
	return bfs(g, 0).order.length === g.n;
}

export const saveitDef: GraphAlgoDef = {
	key: 'saveit',
	code: SAVEIT_CODE,
	messages,
	directed: false,
	weighted: false,
	layout: 'bfs',
	selectors: [{ id: 'lastHub', label: { en: 'Last hub (hubs are 0..this)', vi: 'Hub cuối (các hub là 0..đỉnh này)' }, default: 2 }],
	check: (g) => (connected(g) ? null : { en: 'Every city must be reachable: the graph must be connected.', vi: 'Mọi thành phố phải tới được: đồ thị phải liên thông.' }),
	example: SAMPLE,
	positions: [
		{ x: 0.3, y: 0.12 },
		{ x: 0.7, y: 0.12 },
		{ x: 0.1, y: 0.88 },
		{ x: 0.5, y: 0.88 },
		{ x: 0.9, y: 0.88 },
	],
	legend: [
		{ mark: 'candidate', label: { en: 'hub', vi: 'hub' } },
		{ mark: 'visited', label: { en: 'BFS tree edge', vi: 'cạnh cây BFS' } },
		{ mark: 'done', label: { en: 'tree rebuilt by the decoder', vi: 'cây do bộ giải mã dựng lại' } },
		{ mark: 'muted', label: { en: 'edge the decoder never sees', vi: 'cạnh bộ giải mã không thấy' } },
	],
	run: saveitSteps,
};
