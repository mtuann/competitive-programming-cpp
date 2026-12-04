/**
 * Color coding for a 3-vertex path (templates/advanced/color-coding-k-path.cpp, colorful_path) on the worked
 * example, as graph-algo frames: the coloring, then one frame per mask in the template's order, then the path.
 * The table panel holds f[mask][v]: the vertex before v ("s" = the path starts at v, "" = no such path).
 * Colors are printed A, B, C (bits 0, 1, 2); vertices 1..n.
 */
import template from '../../../../../templates/advanced/color-coding-k-path.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type LegendItem } from '../engines/graph-algo/types';

export const CC_CODE = extractBlock(template, 'vector<int> colorful_path(');
export const ccLines = lineTable(CC_CODE, {
	init: 'f[1 << color[v]][v] = -1;',
	loop: 'for (int mask = 1; mask <= full; ++mask)',
	full: 'if (mask == full)',
	extend: 'f[mask | 1 << color[w]][w] = v;',
});

const und = (n: number, e: [number, number][]): GraphInput => ({ n, directed: false, weighted: false, edges: e.map(([u, v]) => ({ u: u - 1, v: v - 1, w: 1 })) });
export const CC_EXAMPLE = und(6, [
	[1, 2],
	[2, 3],
	[3, 4],
	[4, 5],
	[5, 6],
	[6, 1],
	[2, 5],
]);
/** Colors of vertices 1..6: A B A C B C. */
export const CC_COLORS = [0, 1, 0, 2, 1, 2];
export const CC_K = 3;
export const colorName = (c: number) => 'ABC'[c];
export const maskName = (m: number) => [0, 1, 2].filter((c) => (m >> c) & 1).map(colorName).join('');

const legend: LegendItem[] = [
	{ mark: 'active', label: { en: 'the mask being extended', vi: 'mặt nạ đang được mở rộng' } },
	{ mark: 'visited', label: { en: 'end of a colorful path found so far', vi: 'điểm cuối của một đường đa sắc đã tìm thấy' } },
	{ mark: 'done', label: { en: 'the colorful path with all k colors', vi: 'đường đa sắc đủ k màu' } },
];

export const ccMessages = {
	en: {
		colors: 'A random coloring with k = 3 colors (the subs). A path is colorful if its vertices have distinct colors: 3-4-5 (A C B) is, 1-2-3 (A B A) is not.',
		mask: 'Mask {S}: every path ending at v with exactly the colors {S} is extended along each edge v-w to a vertex w of a new color; the cell f[S ∪ color(w)][w] remembers v.',
		found: 'Mask {S} is full at vertex {v}: walk back through the table: {path}. Distinct colors force distinct vertices, so this is a simple path.',
	},
	vi: {
		colors: 'Một cách tô ngẫu nhiên với k = 3 màu (chữ dưới đỉnh). Một đường là đa sắc nếu các đỉnh có màu khác nhau: 3-4-5 (A C B) đa sắc, 1-2-3 (A B A) thì không.',
		mask: 'Mặt nạ {S}: mỗi đường kết thúc ở v dùng đúng các màu {S} được nối dài theo từng cạnh v-w tới đỉnh w có màu mới; ô f[S ∪ màu(w)][w] ghi lại v.',
		found: 'Mặt nạ {S} đầy đủ tại đỉnh {v}: lần ngược bảng: {path}. Màu khác nhau buộc đỉnh khác nhau, nên đây là một đường đơn.',
	},
};

/** The template's colorful_path on 0-based ids with frames; result = the path (1-based) or []. */
export function* ccRun(g: GraphInput, color: number[], k: number): Generator<GAStep> {
	const c = new Canvas(g);
	const n = g.n;
	const full = (1 << k) - 1;
	const adj: number[][] = Array.from({ length: n }, () => []);
	g.edges.forEach((e) => (adj[e.u].push(e.v), adj[e.v].push(e.u)));
	const f: number[][] = Array.from({ length: 1 << k }, () => Array(n).fill(-2));
	for (let v = 0; v < n; v++) c.sub[v] = colorName(color[v]);
	const masks = [...Array(full).keys()].map((i) => i + 1);
	const table = (hl?: number) => ({
		kind: 'table' as const,
		title: { en: 'f[mask][v]: vertex before v', vi: 'f[mask][v]: đỉnh đứng trước v' },
		rowHeaders: masks.map(maskName),
		colHeaders: [...Array(n).keys()].map((v) => v + 1),
		rows: masks.map((m) => f[m].map((x) => (x === -2 ? '' : x === -1 ? 's' : x + 1))),
		marks: hl === undefined ? {} : Object.fromEntries(f[hl].flatMap((x, v) => (x === -2 ? [] : [[`${hl - 1},${v}`, 'active' as const]]))),
	});
	yield c.step('colors', { line: ccLines.init, panels: [table()] });
	for (let v = 0; v < n; v++) f[1 << color[v]][v] = -1;
	for (let mask = 1; mask <= full; mask++) {
		for (let v = 0; v < n; v++) {
			if (f[mask][v] === -2) continue;
			if (mask === full) {
				const path: number[] = [];
				for (let m = mask, x = v; x !== -1; ) {
					path.push(x);
					const prev = f[m][x];
					m ^= 1 << color[x];
					x = prev;
				}
				for (const x of path) c.mark[x] = 'done';
				const pe = new Set(path.slice(1).map((x, i) => [x, path[i]].sort().join(',')));
				g.edges.forEach((e, i) => {
					if (pe.has([e.u, e.v].sort().join(','))) c.edgeMark[i] = 'done';
				});
				yield c.step('found', { line: ccLines.full, args: { S: maskName(mask), v: v + 1, path: path.map((x) => x + 1).join('-') }, panels: [table(mask)], result: { path: path.map((x) => x + 1) } });
				return;
			}
			for (const w of adj[v]) if (!((mask >> color[w]) & 1) && f[mask | (1 << color[w])][w] === -2) f[mask | (1 << color[w])][w] = v;
		}
		const ends: Record<number, 'visited'> = {};
		for (let v = 0; v < n; v++) if (f[mask][v] !== -2) ends[v] = 'visited';
		yield c.step('mask', { line: ccLines.extend, nodeMarks: ends, args: { S: maskName(mask) }, panels: [table(mask)] });
	}
	yield c.step('mask', { line: ccLines.loop, args: { S: maskName(full) }, panels: [table()], result: { path: [] } });
}

export const ccDef: GraphAlgoDef = {
	key: 'cc',
	code: CC_CODE,
	directed: false,
	weighted: false,
	base: 1,
	example: CC_EXAMPLE,
	positions: [
		{ x: 0.1, y: 0.2 },
		{ x: 0.5, y: 0.08 },
		{ x: 0.9, y: 0.2 },
		{ x: 0.9, y: 0.8 },
		{ x: 0.5, y: 0.92 },
		{ x: 0.1, y: 0.8 },
	],
	legend,
	messages: ccMessages,
	run: (g) => ccRun(g, g === CC_EXAMPLE ? CC_COLORS : Array.from({ length: g.n }, (_, v) => v % 3), CC_K),
};
