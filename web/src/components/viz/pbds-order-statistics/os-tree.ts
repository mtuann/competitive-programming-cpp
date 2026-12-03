/**
 * Model of the PBDS / Order Statistics Tree page: a balanced binary search tree over distinct keys in which
 * every node stores the size of its subtree (what tree_order_statistics_node_update keeps in the node's
 * metadata), and the two descents find_by_order(k) and order_of_key(x) as libstdc++ writes them
 * (ext/pb_ds/detail/tree_policy/order_statistics_imp.hpp). The code panel is that descent, rewritten with
 * plain pointers; it is not a repository file because PBDS is a library. Ranks are 0-based, as in PBDS.
 * The drawn shape is the balanced tree with the middle key at the root; GCC's red-black tree may have
 * another shape, but both descents return the same answers on any binary search tree.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { lineFinder, parseNumbers, randInt, type EngineDemo } from '../kit/stepper/demo';

export interface OsNode {
	id: number;
	parent: number | null;
	label: number;
	sub: string;
	mark?: Mark;
	edgeMark?: Mark;
	edgeLabel?: string;
}
export interface OsFrame {
	nodes: OsNode[];
	treeTitle: string;
	/** Sorted keys; the index under each cell is its 0-based rank. */
	values: number[];
	marks: Record<number, Mark | undefined>;
	arrayTitle: string;
	/** Bracket over the ranks counted so far (order_of_key) or skipped so far (find_by_order). */
	bracket?: { from: number; to: number; label: string; mark?: Mark };
}

export const OS_CODE = `// Inside libstdc++ (order_statistics_imp.hpp), with plain pointers.
// size(t) = keys in t's subtree, 0 for nullptr: the node's metadata.
Node* find_by_order(size_t k) {          // k is 0-based
    Node* t = root;
    while (t != nullptr) {
        size_t L = size(t->left);
        if (k == L) return t;            // exactly k keys are smaller
        else if (k < L) t = t->left;     // the answer is on the left
        else { k -= L + 1; t = t->right; }  // skip L keys and t
    }
    return nullptr;                      // k >= size(): end()
}

size_t order_of_key(Key x) {             // number of keys < x
    size_t ord = 0;
    Node* t = root;
    while (t != nullptr) {
        if (x < t->key) t = t->left;     // t and its right side are >= x
        else if (t->key < x) { ord += size(t->left) + 1; t = t->right; }
        else { ord += size(t->left); break; }  // x is stored: stop
    }
    return ord;
}`;

const line = lineFinder(OS_CODE);
export const LINES = {
	fbo: line('Node* find_by_order(size_t k)'),
	fboL: line('size_t L = size(t->left);'),
	fboHit: line('if (k == L) return t;'),
	fboLeft: line('else if (k < L) t = t->left;'),
	fboRight: line('else { k -= L + 1; t = t->right; }'),
	fboEnd: line('return nullptr;'),
	ook: line('size_t order_of_key(Key x)'),
	ookLeft: line('if (x < t->key) t = t->left;'),
	ookRight: line('else if (t->key < x)'),
	ookEq: line('else { ord += size(t->left); break; }'),
	ookRet: line('return ord;'),
};

export interface OsInput {
	/** Distinct keys, sorted. */
	keys: number[];
	/** 0-based rank for find_by_order. */
	k: number;
	/** Key for order_of_key. */
	x: number;
}
export const OS_EXAMPLE: OsInput = { keys: [11, 20, 29, 32, 41, 50, 65, 72, 91, 99], k: 5, x: 70 };

/** Balanced BST over sorted distinct keys (the middle is the root); ids are ranks. */
export function buildTree(n: number) {
	const parent: (number | null)[] = new Array(n).fill(null);
	const left: number[] = new Array(n).fill(-1);
	const right: number[] = new Array(n).fill(-1);
	const size: number[] = new Array(n).fill(0);
	const depth: number[] = new Array(n).fill(0);
	const rec = (lo: number, hi: number, par: number | null, d: number): number => {
		if (lo > hi) return -1;
		const m = (lo + hi) >> 1;
		parent[m] = par;
		depth[m] = d;
		left[m] = rec(lo, m - 1, m, d + 1);
		right[m] = rec(m + 1, hi, m, d + 1);
		size[m] = hi - lo + 1;
		return m;
	};
	const root = rec(0, n - 1, null, 0);
	return { root, parent, left, right, size, height: n ? Math.max(...depth) + 1 : 0 };
}
const sz = (t: ReturnType<typeof buildTree>, v: number) => (v === -1 ? 0 : t.size[v]);

/** find_by_order(k) on the tree: the rank found (-1 = end) and the visited nodes. */
export function findByOrder(keys: number[], k0: number) {
	const t = buildTree(keys.length);
	const path: number[] = [];
	let k = k0;
	let v = t.root;
	while (v !== -1) {
		path.push(v);
		const L = sz(t, t.left[v]);
		if (k === L) return { ans: v, path };
		if (k < L) v = t.left[v];
		else ((k -= L + 1), (v = t.right[v]));
	}
	return { ans: -1, path };
}

/** order_of_key(x): the number of keys < x and the visited nodes. */
export function orderOfKey(keys: number[], x: number) {
	const t = buildTree(keys.length);
	const path: number[] = [];
	let ord = 0;
	let v = t.root;
	while (v !== -1) {
		path.push(v);
		if (x < keys[v]) v = t.left[v];
		else if (keys[v] < x) ((ord += sz(t, t.left[v]) + 1), (v = t.right[v]));
		else {
			ord += sz(t, t.left[v]);
			break;
		}
	}
	return { ord, path };
}

const T = {
	en: { tree: 'balanced BST, each node with its subtree size', arr: 'sorted keys (index = 0-based rank)', skipped: 'skipped: {n}', counted: 'counted: {n}' },
	vi: { tree: 'cây BST cân bằng, mỗi nút kèm kích thước cây con', arr: 'các khóa đã sắp xếp (chỉ số = thứ hạng từ 0)', skipped: 'đã bỏ qua: {n}', counted: 'đã đếm: {n}' },
} satisfies Record<Lang, Record<string, string>>;

function frame(keys: number[], nodeMarks: Record<number, Mark | undefined>, pathEdges: Set<number>, rankMarks: Record<number, Mark | undefined>, lang: Lang, bracket?: { n: number; kind: 'skipped' | 'counted'; mark?: Mark }): OsFrame {
	const t = buildTree(keys.length);
	return {
		nodes: keys.map((key, i) => {
			const p = t.parent[i];
			const only = p !== null && (t.left[p] === -1 || t.right[p] === -1);
			return { id: i, parent: p, label: key, sub: `sz=${t.size[i]}`, mark: nodeMarks[i], edgeMark: pathEdges.has(i) ? 'visited' : undefined, edgeLabel: only ? (t.left[p!] === i ? 'L' : 'R') : undefined };
		}),
		treeTitle: T[lang].tree,
		values: [...keys],
		marks: { ...rankMarks },
		arrayTitle: T[lang].arr,
		bracket: bracket && bracket.n > 0 ? { from: 0, to: bracket.n - 1, label: T[lang][bracket.kind].replace('{n}', String(bracket.n)), mark: bracket.mark } : undefined,
	};
}

function* osSteps(input: OsInput, lang: Lang): Generator<Step<OsFrame>> {
	const { keys, k: k0, x } = input;
	const t = buildTree(keys.length);
	// ---- find_by_order(k)
	{
		const edges = new Set<number>();
		const nodeMarks: Record<number, Mark | undefined> = {};
		const ranks: Record<number, Mark | undefined> = {};
		let k = k0;
		let skipped = 0;
		yield { state: frame(keys, {}, edges, {}, lang), line: LINES.fbo, msg: 'fbo.start', vars: { k }, args: { k: k0, n: keys.length } };
		let v = t.root;
		while (v !== -1) {
			if (t.parent[v] !== null) edges.add(v);
			for (const key of Object.keys(nodeMarks)) if (nodeMarks[+key] === 'active') nodeMarks[+key] = 'visited';
			const L = sz(t, t.left[v]);
			if (k === L) {
				nodeMarks[v] = 'done';
				ranks[v] = 'done';
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: skipped, kind: 'skipped', mark: 'muted' }), line: LINES.fboHit, msg: 'fbo.hit', vars: { k, L, key: keys[v] }, args: { k, L, key: keys[v], k0, r: v, sk: skipped } };
				break;
			} else if (k < L) {
				nodeMarks[v] = 'active';
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: skipped, kind: 'skipped', mark: 'muted' }), line: LINES.fboLeft, msg: 'fbo.left', vars: { k, L, key: keys[v] }, args: { k, L, key: keys[v] } };
				v = t.left[v];
			} else {
				nodeMarks[v] = 'active';
				const kOld = k;
				k -= L + 1;
				skipped += L + 1;
				for (let r = 0; r < skipped; r += 1) ranks[r] = 'muted';
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: skipped, kind: 'skipped', mark: 'muted' }), line: LINES.fboRight, msg: 'fbo.right', vars: { k, L, key: keys[v] }, args: { k: kOld, L, key: keys[v], k2: k, s: L + 1 } };
				v = t.right[v];
			}
		}
		if (v === -1) yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang), line: LINES.fboEnd, msg: 'fbo.end', vars: { k }, args: { k0, n: keys.length } };
	}
	// ---- order_of_key(x)
	{
		const edges = new Set<number>();
		const nodeMarks: Record<number, Mark | undefined> = {};
		const ranks: Record<number, Mark | undefined> = {};
		let ord = 0;
		yield { state: frame(keys, {}, edges, {}, lang), line: LINES.ook, msg: 'ook.start', vars: { ord }, args: { x } };
		let v = t.root;
		while (v !== -1) {
			if (t.parent[v] !== null) edges.add(v);
			for (const key of Object.keys(nodeMarks)) if (nodeMarks[+key] === 'active') nodeMarks[+key] = 'visited';
			nodeMarks[v] = 'active';
			if (x < keys[v]) {
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: ord, kind: 'counted', mark: 'visited' }), line: LINES.ookLeft, msg: 'ook.left', vars: { ord, key: keys[v] }, args: { x, key: keys[v] } };
				v = t.left[v];
			} else if (keys[v] < x) {
				const add = sz(t, t.left[v]) + 1;
				ord += add;
				for (let r = 0; r < ord; r += 1) ranks[r] = 'visited';
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: ord, kind: 'counted', mark: 'visited' }), line: LINES.ookRight, msg: 'ook.right', vars: { ord, key: keys[v] }, args: { x, key: keys[v], add, ord } };
				v = t.right[v];
			} else {
				ord += sz(t, t.left[v]);
				for (let r = 0; r < ord; r += 1) ranks[r] = 'visited';
				yield { state: frame(keys, { ...nodeMarks }, edges, { ...ranks }, lang, { n: ord, kind: 'counted', mark: 'visited' }), line: LINES.ookEq, msg: 'ook.eq', vars: { ord, key: keys[v] }, args: { x, L: sz(t, t.left[v]), ord } };
				break;
			}
		}
		const fin: Record<number, Mark | undefined> = { ...nodeMarks };
		for (const key of Object.keys(fin)) if (fin[+key] === 'active') fin[+key] = 'visited';
		yield { state: frame(keys, fin, edges, { ...ranks }, lang, { n: ord, kind: 'counted', mark: 'done' }), line: LINES.ookRet, msg: 'ook.done', vars: { ord }, args: { x, ord, d: edges.size + 1 } };
	}
}

export const osMessages: Messages = {
	en: {
		'fbo.start': 'find_by_order({k}) on {n} keys: find the key with exactly {k} smaller keys. Start at the root.',
		'fbo.left': 'At {key}: its left subtree has L = {L} keys. k = {k} < L, so the answer is among them: go LEFT, k stays {k}.',
		'fbo.right': 'At {key}: L = {L}, k = {k} > L. The left subtree and {key} are the {s} smallest keys here: skip them, k = {k} − {s} = {k2}, go RIGHT.',
		'fbo.hit': 'At {key}: L = {L} = k, so {key} is the answer. Its rank is {r}: the {sk} keys skipped on the way plus the {L} keys on its left. find_by_order({k0}) = {key}.',
		'fbo.end': 'Fell off the tree: k0 = {k0} ≥ size = {n}, so find_by_order returns end(). Never dereference it.',
		'ook.start': 'order_of_key({x}): count the keys < {x}. ord = 0, start at the root.',
		'ook.left': 'At {key}: {x} < {key}, so {key} and its whole right subtree are ≥ {x}: count nothing, go LEFT.',
		'ook.right': 'At {key}: {key} < {x}, so {key} and its whole left subtree are < {x}: ord += {add} → {ord}, go RIGHT.',
		'ook.eq': '{x} is stored here: only its left subtree is smaller: ord += {L} → {ord}, stop.',
		'ook.done': 'order_of_key({x}) = {ord}: {ord} keys are < {x} (the blue ranks). One root-to-leaf path, {d} nodes, O(log n).',
	},
	vi: {
		'fbo.start': 'find_by_order({k}) trên {n} khóa: tìm khóa có đúng {k} khóa nhỏ hơn. Bắt đầu ở gốc.',
		'fbo.left': 'Tại {key}: cây con trái có L = {L} khóa. k = {k} < L nên đáp án nằm trong đó: đi sang TRÁI, k giữ nguyên {k}.',
		'fbo.right': 'Tại {key}: L = {L}, k = {k} > L. Cây con trái và {key} là {s} khóa nhỏ nhất ở đây: bỏ qua chúng, k = {k} − {s} = {k2}, đi sang PHẢI.',
		'fbo.hit': 'Tại {key}: L = {L} = k, nên {key} là đáp án. Thứ hạng của nó là {r}: {sk} khóa đã bỏ qua trên đường đi cộng {L} khóa bên trái nó. find_by_order({k0}) = {key}.',
		'fbo.end': 'Ra khỏi cây: k0 = {k0} ≥ size = {n}, nên find_by_order trả về end(). Đừng bao giờ giải tham chiếu nó.',
		'ook.start': 'order_of_key({x}): đếm số khóa < {x}. ord = 0, bắt đầu ở gốc.',
		'ook.left': 'Tại {key}: {x} < {key}, nên {key} và cả cây con phải của nó đều ≥ {x}: không đếm gì, đi sang TRÁI.',
		'ook.right': 'Tại {key}: {key} < {x}, nên {key} và cả cây con trái của nó đều < {x}: ord += {add} → {ord}, đi sang PHẢI.',
		'ook.eq': '{x} được lưu tại đây: chỉ cây con trái của nó nhỏ hơn: ord += {L} → {ord}, dừng.',
		'ook.done': 'order_of_key({x}) = {ord}: có {ord} khóa < {x} (các thứ hạng màu xanh). Một đường từ gốc xuống lá, {d} nút, O(log n).',
	},
};

export const osDemo: EngineDemo<OsInput, OsFrame> = {
	id: 'ost',
	code: OS_CODE,
	messages: osMessages,
	errors: {
		en: { keys: 'Keys: 1–15 integers in -99..99 (duplicates are merged: it is a set).', k: 'k: an integer from 0 to 20.', x: 'x: an integer in -999..999.' },
		vi: { keys: 'Khóa: 1–15 số nguyên trong -99..99 (giá trị trùng được gộp: đây là set).', k: 'k: một số nguyên từ 0 đến 20.', x: 'x: một số nguyên trong -999..999.' },
	},
	fields: [
		{ key: 'keys', label: { en: 'Keys', vi: 'Các khóa' }, hint: { en: 'sorted automatically', vi: 'tự sắp xếp' } },
		{ key: 'k', label: { en: 'find_by_order k', vi: 'find_by_order k' }, size: 'narrow' },
		{ key: 'x', label: { en: 'order_of_key x', vi: 'order_of_key x' }, size: 'narrow' },
	],
	example: OS_EXAMPLE,
	random: (rnd) => {
		const s = new Set<number>();
		const n = randInt(rnd, 6, 13);
		while (s.size < n) s.add(randInt(rnd, 1, 60));
		const keys = [...s].sort((a, b) => a - b);
		return { keys, k: randInt(rnd, 0, n - 1), x: randInt(rnd, 0, 62) };
	},
	format: (s) => ({ keys: s.keys.join(' '), k: String(s.k), x: String(s.x) }),
	parse: (raw) => {
		const v = parseNumbers(raw.keys ?? '');
		if (!v || v.length < 1 || v.length > 15 || v.some((y) => !Number.isInteger(y) || y < -99 || y > 99)) return { ok: false, error: 'keys' };
		const kt = (raw.k ?? '').trim();
		const k = Number(kt);
		if (kt === '' || !Number.isInteger(k) || k < 0 || k > 20) return { ok: false, error: 'k' };
		const xt = (raw.x ?? '').trim();
		const x = Number(xt);
		if (xt === '' || !Number.isInteger(x) || Math.abs(x) > 999) return { ok: false, error: 'x' };
		return { ok: true, value: { keys: [...new Set(v)].sort((a, b) => a - b), k, x } };
	},
	run: (input, lang) => osSteps(input, lang),
};
