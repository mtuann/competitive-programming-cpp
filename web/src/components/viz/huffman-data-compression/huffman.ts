/**
 * Model of the Huffman page: the template's `build_huffman_codes` (templates/greedy/huffman-coding.cpp) run on
 * a list of positive weights. The heap key is (weight, smallest symbol in the subtree), exactly as in the
 * template; the first tree popped becomes the left child ('0'). Each merge is two steps (the two lightest
 * trees leave the heap; their parent goes back with the cost added), then one step labels every codeword.
 * Frames are drawn by HuffmanView.svelte (forest + heap row + counters); figures.ts picks steps for the page.
 */
import template from '../../../../../templates/greedy/huffman-coding.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, parseIntList, randInt, type EngineDemo, type LegendItem } from '../kit/stepper/demo';

export const HUFF_CODE = extractBlock(template, 'HuffmanResult build_huffman_codes');
export const L = lineTable(HUFF_CODE, {
	push: 'pq.push({w[i], i, i});',
	pop: 'auto [wa, sa, a] = pq.top(); pq.pop();',
	cost: 'res.cost += wa + wb;',
	merge: 'pq.push({wa + wb, min(sa, sb), u});',
	leaf: 'res.codes[u] = code;',
	ret: 'return res;',
	one: 'if (n <= 1) return res;',
});

/** Symbol names a, b, c, ... (the page's examples use letters; the code uses 0-based indices). */
export const symbolName = (i: number) => String.fromCharCode(97 + i);

export interface HuffNode {
	id: number;
	weight: number;
	/** Smallest symbol in the subtree (the tie-break key). */
	minSym: number;
	left: number;
	right: number;
	parent: number | null;
}

/** The whole run as data: nodes 0..n-1 are leaves, n..2n-2 the merges in order; codes per symbol. */
export interface HuffRun {
	nodes: HuffNode[];
	merges: { a: number; b: number; u: number; weight: number }[];
	cost: number;
	codes: string[];
}

/** The template's algorithm, step by step (heap simulated by sorting on the same key). */
export function huffman(w: number[]): HuffRun {
	const n = w.length;
	const nodes: HuffNode[] = w.map((x, i) => ({ id: i, weight: x, minSym: i, left: -1, right: -1, parent: null }));
	const heap = nodes.map((x) => x.id);
	const key = (u: number) => [nodes[u].weight, nodes[u].minSym] as const;
	const less = (u: number, v: number) => key(u)[0] - key(v)[0] || key(u)[1] - key(v)[1];
	const merges: HuffRun['merges'] = [];
	let cost = 0;
	while (heap.length > 1) {
		heap.sort(less);
		const a = heap.shift()!;
		const b = heap.shift()!;
		const u = nodes.length;
		const weight = nodes[a].weight + nodes[b].weight;
		nodes.push({ id: u, weight, minSym: Math.min(nodes[a].minSym, nodes[b].minSym), left: a, right: b, parent: null });
		nodes[a].parent = u;
		nodes[b].parent = u;
		cost += weight;
		merges.push({ a, b, u, weight });
		heap.push(u);
	}
	const codes = Array(n).fill('');
	if (n > 1) {
		const st: [number, string][] = [[nodes.length - 1, '']];
		while (st.length) {
			const [u, code] = st.pop()!;
			if (u < n) codes[u] = code;
			else {
				st.push([nodes[u].right, code + '1']);
				st.push([nodes[u].left, code + '0']);
			}
		}
	}
	return { nodes, merges, cost, codes };
}

/** Cheapest merge tree by a subset DP (no greedy): the brute force of the tests. */
export function bruteCost(w: number[]): number {
	const n = w.length;
	const sum = Array(1 << n).fill(0);
	const best = Array(1 << n).fill(Infinity);
	for (let s = 1; s < 1 << n; s++) {
		const low = 31 - Math.clz32(s & -s);
		sum[s] = sum[s & (s - 1)] + w[low];
		if ((s & (s - 1)) === 0) {
			best[s] = 0;
			continue;
		}
		for (let a = (s - 1) & s; a > 0; a = (a - 1) & s) if ((a >> low) & 1) best[s] = Math.min(best[s], best[a] + best[s ^ a]);
		best[s] += sum[s];
	}
	return best[(1 << n) - 1];
}

export interface HuffFrame {
	/** TreeView nodes in drawing order: roots in heap order, then each tree left before right. */
	nodes: { id: number; parent: number | null; label: string; sub?: string; mark?: Mark; edgeLabel?: string }[];
	/** The heap in pop order (smallest key first). */
	heap: { weight: number; name: string; mark?: Mark }[];
	stats: { cost: number; trees: number; merges: number; weighted?: number };
	legend: LegendItem[];
	titles: { forest: string; heap: string };
}

const text = {
	en: {
		forest: 'forest: every tree is one heap entry (0 = left, 1 = right)',
		heap: 'min-heap in pop order (weight, symbols)',
		active: 'the two lightest trees / the new parent',
		candidate: 'tree waiting in the heap',
		done: 'leaf with its final codeword',
	},
	vi: {
		forest: 'rừng: mỗi cây là một phần tử của heap (0 = trái, 1 = phải)',
		heap: 'min-heap theo thứ tự lấy ra (trọng số, kí hiệu)',
		active: 'hai cây nhẹ nhất / nút cha mới',
		candidate: 'cây đang chờ trong heap',
		done: 'lá với từ mã cuối cùng',
	},
} satisfies Record<Lang, Record<string, string>>;

/** Symbols of a subtree as text, e.g. "fe"; long sets are cut ("abcd…"). */
function symbolsOf(run: HuffRun, u: number): string {
	const out: string[] = [];
	const walk = (v: number) => {
		const x = run.nodes[v];
		if (x.left < 0) out.push(symbolName(v));
		else {
			walk(x.left);
			walk(x.right);
		}
	};
	walk(u);
	return out.length > 4 ? `${out.slice(0, 3).join('')}…` : out.join('');
}

function frame(run: HuffRun, w: number[], upto: number, heap: number[], lang: Lang, opts: { active?: number[]; codes?: boolean }): HuffFrame {
	const t = text[lang];
	const n = w.length;
	const exists = (u: number) => u < n || u - n < upto;
	const parentOf = (u: number) => {
		const p = run.nodes[u].parent;
		return p !== null && exists(p) ? p : null;
	};
	const key = (u: number) => [run.nodes[u].weight, run.nodes[u].minSym];
	const roots = Array.from({ length: n + upto }, (_, u) => u)
		.filter((u) => parentOf(u) === null)
		.sort((u, v) => key(u)[0] - key(v)[0] || key(u)[1] - key(v)[1]);
	const active = new Set(opts.active ?? []);
	const inHeap = new Set(heap);
	const nodes: HuffFrame['nodes'] = [];
	const visit = (u: number, edge?: string) => {
		const x = run.nodes[u];
		const leaf = x.left < 0;
		let mark: Mark | undefined;
		if (active.has(u)) mark = 'active';
		else if (opts.codes && leaf) mark = 'done';
		else if (inHeap.has(u)) mark = 'candidate';
		nodes.push({
			id: u,
			parent: parentOf(u),
			label: String(x.weight),
			sub: leaf ? (opts.codes ? `${symbolName(u)} ${run.codes[u] || '–'}` : symbolName(u)) : undefined,
			mark,
			edgeLabel: edge,
		});
		if (!leaf) {
			visit(x.left, '0');
			visit(x.right, '1');
		}
	};
	for (const r of roots) visit(r);
	const order = [...heap].sort((u, v) => key(u)[0] - key(v)[0] || key(u)[1] - key(v)[1]);
	const weighted = opts.codes ? w.reduce((s, x, i) => s + x * run.codes[i].length, 0) : undefined;
	const legend: LegendItem[] = [
		{ mark: 'active', label: t.active },
		{ mark: 'candidate', label: t.candidate },
	];
	if (opts.codes) legend.push({ mark: 'done', label: t.done });
	return {
		nodes,
		heap: order.map((u) => ({ weight: run.nodes[u].weight, name: symbolsOf(run, u), mark: active.has(u) ? 'active' : 'candidate' })),
		stats: { cost: run.merges.slice(0, upto).reduce((s, m) => s + m.weight, 0), trees: n - upto, merges: upto, weighted },
		legend,
		titles: { forest: t.forest, heap: t.heap },
	};
}

export function* huffmanSteps(w: number[], lang: Lang = 'en'): Generator<Step<HuffFrame>> {
	const n = w.length;
	const run = huffman(w);
	let heap = Array.from({ length: n }, (_, i) => i);
	yield {
		state: frame(run, w, 0, heap, lang, {}),
		line: L.push,
		msg: n === 1 ? 'one' : 'init',
		vars: { n },
		args: { list: w.map((x, i) => `${symbolName(i)} = ${x}`).join(', ') },
	};
	if (n === 1) {
		yield { state: frame(run, w, 0, heap, lang, { codes: true }), line: L.one, msg: 'oneDone', vars: { cost: 0 } };
		return;
	}
	const name = (u: number) => `${run.nodes[u].weight} (${symbolsOf(run, u)})`;
	for (let k = 0; k < run.merges.length; k++) {
		const m = run.merges[k];
		yield {
			state: frame(run, w, k, heap, lang, { active: [m.a, m.b] }),
			line: L.pop,
			msg: 'pop',
			vars: { wa: run.nodes[m.a].weight, wb: run.nodes[m.b].weight },
			args: { a: name(m.a), b: name(m.b) },
		};
		heap = heap.filter((u) => u !== m.a && u !== m.b).concat(m.u);
		const cost = run.merges.slice(0, k + 1).reduce((s, x) => s + x.weight, 0);
		yield {
			state: frame(run, w, k + 1, heap, lang, { active: [m.u] }),
			line: L.cost,
			msg: heap.length === 1 ? 'mergeLast' : 'merge',
			vars: { 'wa + wb': m.weight, cost },
			args: { a: run.nodes[m.a].weight, b: run.nodes[m.b].weight, s: m.weight, left: heap.length },
		};
	}
	const lens = run.codes.map((c, i) => `${symbolName(i)} ${c}`).join(', ');
	yield {
		state: frame(run, w, n - 1, heap, lang, { codes: true }),
		line: L.leaf,
		msg: 'codes',
		args: { lens },
	};
	const terms = w.map((x, i) => `${x}·${run.codes[i].length}`).join(' + ');
	yield {
		state: frame(run, w, n - 1, heap, lang, { codes: true }),
		line: L.ret,
		msg: 'done',
		vars: { cost: run.cost },
		args: { terms, cost: run.cost },
	};
}

export const messages: Messages = {
	en: {
		init: 'Every symbol is a one-leaf tree in the min-heap: {list}. The heap orders trees by (weight, smallest symbol).',
		one: 'Only one symbol ({list}): there is nothing to merge.',
		oneDone: 'One symbol: cost 0 and the empty codeword (printed "–"). A problem that charges 1 bit per symbol must add it itself.',
		pop: 'Pop the two lightest trees: {a} and {b}. The first one becomes the left child (bit 0).',
		merge: 'Their parent weighs {a} + {b} = {s}. Every leaf below it moves one level deeper, so the cost grows by exactly {s}: cost = {cost}. {left} trees remain.',
		mergeLast: 'The last merge: {a} + {b} = {s}, cost = {cost}. One tree is left: the Huffman tree.',
		codes: 'Read each codeword on the path from the root (left = 0, right = 1): {lens}. No codeword is a prefix of another, because symbols sit only at leaves.',
		done: 'Check: sum of weight × length = {terms} = {cost}, the same as the sum of the merges.',
	},
	vi: {
		init: 'Mỗi kí hiệu là một cây một lá trong min-heap: {list}. Heap sắp các cây theo (trọng số, kí hiệu nhỏ nhất).',
		one: 'Chỉ có một kí hiệu ({list}): không có gì để gộp.',
		oneDone: 'Một kí hiệu: chi phí 0 và từ mã rỗng (in ra "–"). Bài nào tính 1 bit cho mỗi kí hiệu thì phải tự cộng thêm.',
		pop: 'Lấy ra hai cây nhẹ nhất: {a} và {b}. Cây lấy ra trước làm con trái (bit 0).',
		merge: 'Nút cha nặng {a} + {b} = {s}. Mọi lá bên dưới xuống sâu thêm một mức, nên chi phí tăng đúng {s}: cost = {cost}. Còn {left} cây.',
		mergeLast: 'Lần gộp cuối: {a} + {b} = {s}, cost = {cost}. Chỉ còn một cây: cây Huffman.',
		codes: 'Đọc từ mã trên đường đi từ gốc (trái = 0, phải = 1): {lens}. Không từ mã nào là tiền tố của từ mã khác, vì kí hiệu chỉ nằm ở lá.',
		done: 'Kiểm tra: tổng trọng số × độ dài = {terms} = {cost}, đúng bằng tổng các lần gộp.',
	},
};

export const errors: Messages = {
	en: {
		empty: 'Enter at least one weight.',
		count: 'Use 1 to 10 weights.',
		integer: 'Use whole numbers only, separated by spaces or commas.',
		range: 'Weights must be from 1 to 99.',
	},
	vi: {
		empty: 'Nhập ít nhất một trọng số.',
		count: 'Dùng từ 1 đến 10 trọng số.',
		integer: 'Chỉ dùng số nguyên, cách nhau bởi dấu cách hoặc dấu phẩy.',
		range: 'Trọng số phải từ 1 đến 99.',
	},
};

/** The classic example (CLRS 16.3): frequencies of a..f in thousands, or a stick of length 100. */
export const EXAMPLE = [45, 13, 12, 16, 9, 5];

export const huffmanDemo: EngineDemo<number[], HuffFrame> = {
	id: 'huffman',
	code: HUFF_CODE,
	messages,
	errors,
	fields: [{ key: 'w', label: { en: 'Weights', vi: 'Trọng số' }, hint: { en: '1–10 integers in 1..99', vi: '1–10 số nguyên trong 1..99' } }],
	example: EXAMPLE,
	random: (rnd) => Array.from({ length: randInt(rnd, 4, 7) }, () => randInt(rnd, 1, 20)),
	format: (w) => ({ w: w.join(' ') }),
	parse: (raw) => parseIntList(raw.w ?? '', { min: 1, max: 99, maxCount: 10 }),
	run: (w, lang) => huffmanSteps(w, lang),
};
