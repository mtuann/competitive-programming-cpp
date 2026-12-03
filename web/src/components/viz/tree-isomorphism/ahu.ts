/**
 * Model of the Tree Isomorphism page: `TreeCanon::encode` of templates/graphs/tree-isomorphism-rooted.cpp run on
 * two rooted trees with ONE dictionary (sorted list of child ids -> id). Each tree: the BFS order, then one step per
 * vertex in reverse BFS order (its sorted child ids and the id it gets, new or already in the dictionary), then the
 * root id; the last step compares the two root ids. Vertices are 1..n as in the template; an input tree is a parent
 * array `parent[1..n]` with 0 for the root. `separate: true` (figures only) gives tree B a fresh dictionary, the bug
 * of the counterexample.
 */
import template from '../../../../../templates/graphs/tree-isomorphism-rooted.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const ISO_CODE = extractBlock(template, 'struct TreeCanon {');
export const L = lineTable(ISO_CODE, {
	found: 'if (it != id_of.end()) return it->second;',
	fresh: 'id_of.emplace(sig, id);',
	bfs: 'parent[v] = u, order.push_back(v);',
	sort: 'sort(sig.begin(), sig.end());',
	assign: 'type[u] = get_id(sig);',
	ret: 'return type[root];',
});

export interface IsoInput {
	/** parent[v] for v = 1..n (index 0 unused, set to 0); exactly one vertex has parent 0: the root. */
	a: number[];
	b: number[];
	/** Figures only: tree B gets its own dictionary (the bug). */
	separate?: boolean;
}

export interface IsoTree {
	title: string;
	n: number;
	/** 1-based parent array, parent[root] = 0. */
	parent: number[];
	/** "#id" once the vertex has an id. */
	sub: (string | undefined)[];
	marks: (Mark | undefined)[];
	edgeMarks: (Mark | undefined)[];
}

export interface DictEntry {
	sig: string;
	id: number;
	mark?: Mark;
}

export interface IsoFrame {
	trees: IsoTree[];
	dicts: { title: string; entries: DictEntry[] }[];
	/** root ids so far (undefined until the tree is finished) and the verdict at the end. */
	rootA?: number;
	rootB?: number;
	verdict?: 'YES' | 'NO';
	/** Machine-readable result for tests (last step). */
	result?: { typeA: number[]; typeB: number[]; rootA: number; rootB: number; dictSize: number };
}

export const messages: Messages = {
	en: {
		bfs: 'Tree {t}: BFS from the root {r} gives the order {order}. encode walks it backwards, so every child gets its id before its parent.',
		leafNew: 'Tree {t}, vertex {u}: a leaf, its child list is empty: (). The dictionary has no entry yet, so () gets the new id {id}.',
		leaf: 'Tree {t}, vertex {u}: a leaf, (). Already in the dictionary: type[{u}] = {id}.',
		newId: 'Tree {t}, vertex {u}: the children {kids} have ids {raw}; sorted: {sig}. This list is new, so it gets the next id: type[{u}] = {id}.',
		oldId: 'Tree {t}, vertex {u}: the children {kids} have ids {raw}; sorted: {sig}. The dictionary already has {sig} = {id}: the same shape was seen before, type[{u}] = {id}.',
		root: 'Tree {t} is finished: encode returns type[{r}] = {id}, the id of the whole rooted tree.',
		freshDict: 'The bug: tree B starts with a NEW, empty dictionary. From here on the ids of B are numbered by themselves and no longer mean the same shapes as in A.',
		yes: 'Root ids {ia} = {ib}: the two rooted trees are isomorphic. YES.',
		no: 'Root ids {ia} ≠ {ib}: the rooted trees have different shapes. NO.',
	},
	vi: {
		bfs: 'Cây {t}: BFS từ gốc {r} cho thứ tự {order}. encode duyệt ngược thứ tự này, nên mọi con có id trước cha của nó.',
		leafNew: 'Cây {t}, đỉnh {u}: một lá, danh sách con rỗng: (). Từ điển chưa có mục nào, nên () nhận id mới {id}.',
		leaf: 'Cây {t}, đỉnh {u}: một lá, (). Đã có trong từ điển: type[{u}] = {id}.',
		newId: 'Cây {t}, đỉnh {u}: các con {kids} có id {raw}; sau khi sắp xếp: {sig}. Danh sách này mới, nên nhận id tiếp theo: type[{u}] = {id}.',
		oldId: 'Cây {t}, đỉnh {u}: các con {kids} có id {raw}; sau khi sắp xếp: {sig}. Từ điển đã có {sig} = {id}: hình dạng này đã gặp, type[{u}] = {id}.',
		root: 'Cây {t} xong: encode trả về type[{r}] = {id}, id của cả cây có gốc.',
		freshDict: 'Lỗi: cây B bắt đầu với một từ điển MỚI, rỗng. Từ đây các id của B được đánh số riêng và không còn chỉ cùng hình dạng như trong A.',
		yes: 'Id của hai gốc {ia} = {ib}: hai cây có gốc đẳng cấu. YES.',
		no: 'Id của hai gốc {ia} ≠ {ib}: hai cây có gốc khác hình dạng. NO.',
	},
};

export const errors: Messages = {
	en: {
		tree: 'Each tree is a parent array of 2 to 8 vertices: parent[1..n], 0 for the root, no cycles.',
		size: 'Both trees must have the same number of vertices.',
	},
	vi: {
		tree: 'Mỗi cây là một mảng cha có 2 đến 8 đỉnh: parent[1..n], 0 cho gốc, không có chu trình.',
		size: 'Hai cây phải có cùng số đỉnh.',
	},
};

const T = {
	en: { tree: 'Tree', dict: 'Dictionary: sorted child ids → id', dictA: 'Dictionary of A', dictB: 'Dictionary of B (fresh)' },
	vi: { tree: 'Cây', dict: 'Từ điển: id các con đã sắp xếp → id', dictA: 'Từ điển của A', dictB: 'Từ điển của B (mới)' },
} satisfies Record<Lang, unknown>;

export const sigText = (s: number[]) => `(${s.join(',')})`;
export const rootOf = (parent: number[]) => parent.indexOf(0, 1);
export const childrenOf = (parent: number[]) => {
	const ch: number[][] = parent.map(() => []);
	for (let v = 1; v < parent.length; v += 1) if (parent[v] > 0) ch[parent[v]].push(v);
	return ch;
};
/** BFS order from the root, children in increasing label order (the template reads adj in input order; any order gives the same ids up to the dictionary's numbering). */
export function bfsOrder(parent: number[]): number[] {
	const ch = childrenOf(parent);
	const order = [rootOf(parent)];
	for (let i = 0; i < order.length; i += 1) order.push(...ch[order[i]]);
	return order;
}

export function* isoSteps(input: IsoInput, lang: Lang): Generator<Step<IsoFrame>> {
	const t = T[lang];
	const trees: IsoTree[] = [input.a, input.b].map((parent, k) => ({
		title: `${t.tree} ${k ? 'B' : 'A'}`,
		n: parent.length - 1,
		parent: [...parent],
		sub: Array(parent.length).fill(undefined),
		marks: Array(parent.length).fill(undefined),
		edgeMarks: Array(parent.length).fill(undefined),
	}));
	const dicts: { title: string; map: Map<string, number> }[] = [{ title: input.separate ? t.dictA : t.dict, map: new Map() }];
	const types: number[][] = [Array(input.a.length).fill(-1), Array(input.b.length).fill(-1)];
	let rootA: number | undefined;
	let rootB: number | undefined;
	let verdict: 'YES' | 'NO' | undefined;
	let result: IsoFrame['result'];
	const frame = (hot?: string, marks: Record<string, Mark> = {}): IsoFrame => ({
		trees: trees.map((tr, k) => ({
			...tr,
			sub: [...tr.sub],
			marks: tr.marks.map((m, v) => marks[`${k}:${v}`] ?? m),
			edgeMarks: [...tr.edgeMarks],
		})),
		dicts: dicts.map((d, k) => ({
			title: d.title,
			entries: [...d.map.entries()].map(([sig, id]) => ({ sig, id, mark: hot && k === dicts.length - 1 && sig === hot ? ('active' as Mark) : undefined })),
		})),
		rootA,
		rootB,
		verdict,
		result,
	});

	for (let k = 0; k < 2; k += 1) {
		const name = k ? 'B' : 'A';
		const tr = trees[k];
		if (k === 1 && input.separate) {
			dicts.push({ title: t.dictB, map: new Map() });
			yield { state: frame(), line: L.found, msg: 'freshDict' };
		}
		const dict = dicts[dicts.length - 1].map;
		const order = bfsOrder(tr.parent);
		const r = order[0];
		const ch = childrenOf(tr.parent);
		yield { state: frame(undefined, Object.fromEntries(order.map((v) => [`${k}:${v}`, 'candidate' as Mark]))), line: L.bfs, msg: 'bfs', args: { t: name, r, order: order.join(' ') } };
		for (let i = order.length - 1; i >= 0; i -= 1) {
			const u = order[i];
			const raw = ch[u].map((v) => types[k][v]);
			const sig = [...raw].sort((x, y) => x - y);
			const key = sigText(sig);
			const known = dict.has(key);
			if (!known) dict.set(key, dict.size);
			const id = dict.get(key)!;
			types[k][u] = id;
			tr.sub[u] = `#${id}`;
			tr.marks[u] = 'done';
			for (const v of ch[u]) tr.edgeMarks[v] = 'done';
			const marks: Record<string, Mark> = { [`${k}:${u}`]: 'active' };
			for (const v of ch[u]) marks[`${k}:${v}`] = 'visited';
			// vertices not processed yet in this tree stay "waiting"
			for (let j = 0; j < i; j += 1) marks[`${k}:${order[j]}`] = 'candidate';
			const leaf = ch[u].length === 0;
			const msg = leaf ? (known ? 'leaf' : 'leafNew') : known ? 'oldId' : 'newId';
			yield {
				state: frame(key, marks),
				line: known ? L.found : L.fresh,
				msg,
				vars: { u, [`type[${u}]`]: id },
				args: { t: name, u, id, sig: key, raw: sigText(raw), kids: ch[u].join(', ') },
			};
		}
		if (k === 0) rootA = types[0][r];
		else rootB = types[1][r];
		yield { state: frame(undefined, { [`${k}:${r}`]: 'active' }), line: L.ret, msg: 'root', vars: { [`type[${r}]`]: types[k][r] }, args: { t: name, r, id: types[k][r] } };
	}
	verdict = rootA === rootB ? 'YES' : 'NO';
	result = { typeA: [...types[0]], typeB: [...types[1]], rootA: rootA!, rootB: rootB!, dictSize: dicts.reduce((s, d) => s + d.map.size, 0) };
	const ra = rootOf(input.a);
	const rb = rootOf(input.b);
	const m: Mark = verdict === 'YES' ? 'done' : 'bad';
	yield { state: frame(undefined, { [`0:${ra}`]: m, [`1:${rb}`]: m }), line: L.ret, msg: verdict === 'YES' ? 'yes' : 'no', args: { ia: rootA!, ib: rootB! } };
}

/** The worked example: A and B are the same shape drawn differently; C has the same level sizes and root degree as A. */
export const TREE_A = [0, 0, 1, 1, 1, 2, 2, 4];
export const TREE_B = [0, 0, 1, 1, 1, 2, 3, 3];
export const TREE_C = [0, 0, 1, 1, 1, 2, 3, 4];
export const EXAMPLE: IsoInput = { a: TREE_A, b: TREE_B };
/** Counterexample (separate dictionaries): two different rooted trees on 4 vertices whose own-dictionary root ids are both 2. */
export const TRAP_A = [0, 0, 1, 2, 2];
export const TRAP_B = [0, 0, 1, 1, 3];

/** Parses "0 1 1 2" (parent[1..n], 0 = root); null when it is not a rooted tree on 2..8 vertices. */
export function parseParents(raw: string): number[] | null {
	const tok = raw.split(/[\s,;]+/).filter(Boolean);
	if (tok.length < 2 || tok.length > 8 || tok.some((x) => !/^\d+$/.test(x))) return null;
	const p = [0, ...tok.map(Number)];
	const n = tok.length;
	if (p.slice(1).filter((x) => x === 0).length !== 1 || p.some((x) => x > n)) return null;
	for (let v = 1; v <= n; v += 1) {
		let x = v;
		for (let k = 0; k <= n && p[x] !== 0; k += 1) x = p[x];
		if (p[x] !== 0) return null;
	}
	return p;
}

/** A random rooted tree on 1..n with root 1, then a random relabelling that may move the root. */
function randomParents(rnd: () => number, n: number): number[] {
	const p = [0, 0];
	for (let v = 2; v <= n; v += 1) p.push(rnd() < 0.3 ? v - 1 : randInt(rnd, 1, v - 1));
	return p;
}
/** Relabels a parent array by a random permutation of 1..n (shapes are kept). */
export function relabel(rnd: () => number, p: number[]): number[] {
	const n = p.length - 1;
	const perm = Array.from({ length: n + 1 }, (_, i) => i);
	for (let i = n; i >= 2; i -= 1) {
		const j = randInt(rnd, 1, i);
		[perm[i], perm[j]] = [perm[j], perm[i]];
	}
	const q = Array(n + 1).fill(0);
	for (let v = 1; v <= n; v += 1) q[perm[v]] = p[v] ? perm[p[v]] : 0;
	return q;
}

export const isoDemo: EngineDemo<IsoInput, IsoFrame> = {
	id: 'ti',
	code: ISO_CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'Tree A', vi: 'Cây A' }, hint: { en: 'parent[1..n], 0 = root, n ≤ 8', vi: 'parent[1..n], 0 = gốc, n ≤ 8' } },
		{ key: 'b', label: { en: 'Tree B', vi: 'Cây B' }, hint: { en: 'same n', vi: 'cùng n' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 4, 7);
		const a = randomParents(rnd, n);
		const b = rnd() < 0.5 ? relabel(rnd, a) : randomParents(rnd, n);
		return { a, b };
	},
	format: (input) => ({ a: input.a.slice(1).join(' '), b: input.b.slice(1).join(' ') }),
	parse(raw): ParseResult<IsoInput> {
		const a = parseParents(raw.a ?? '');
		const b = parseParents(raw.b ?? '');
		if (!a || !b) return { ok: false, error: 'tree' };
		if (a.length !== b.length) return { ok: false, error: 'size' };
		return { ok: true, value: { a, b } };
	},
	run: (input, lang) => isoSteps(input, lang),
};
