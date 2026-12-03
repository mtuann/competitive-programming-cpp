/**
 * Model of the B-Trees page: insert and erase of templates/data-structures/b-tree-ordered-set.cpp step by step on a
 * small tree of minimum degree t = 2 or 3. Every step mirrors one branch of the template: descend, split a full child
 * (insert), the erase cases 1 / 2a / 2b / 2c / 3 (borrow from a sibling or merge), root split and root shrink.
 * Nodes keep a stable id while they live, so the drawing shows the same node before and after a step.
 */
import template from '../../../../../templates/data-structures/b-tree-ordered-set.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type EngineDemo, type LegendItem, type ParseResult, type Stat } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, '    bool insert(const T& x) {'),
	extractBlock(template, '    bool erase(const T& x0) {'),
	extractBlock(template, '    void split_child(int u, int i) {'),
	extractBlock(template, '    int fill_child(int u, int i) {'),
].join('\n');

export const L = lineTable(CODE, {
	rootFull: 'if (pool[root].n == MAXK) {',
	rootSplit: 'split_child(s, 0);',
	insDescend: ['bool insert(', 'u = pool[u].ch[i];'],
	insSplit: ['bool insert(', 'split_child(u, i);'],
	insLeaf: 'a.key[i] = x;',
	dup: 'if (contains(x)) return false;',
	absent: 'if (!contains(x0)) return false;',
	case1: 'case 1: x is in a leaf',
	case2a: 'case 2a',
	case2b: 'case 2b',
	case2c: 'case 2c',
	case3: 'case 3: never step into a minimal child',
	ersDescend: ['bool erase(', 'u = pool[u].ch[i];'],
	shrink: 'empty root: the tree shrinks here',
	borrowL: 'borrow from the left sibling',
	borrowR: 'borrow from the right sibling',
	mergeR: 'merge with the right sibling',
	mergeL: 'last child: merge with the left one',
	splitMid: 'a.key[i] = b.key[T_MIN - 1];',
});

export type Op = { t: '+' | '-'; x: number };
export interface BTreeInput {
	/** minimum degree: 2 (2-3-4 tree) or 3 */
	t: number;
	ops: Op[];
}

export interface BNode {
	id: number;
	parent: number | null;
	label: string;
	sub: string;
	width: number;
	mark?: Mark;
	edgeMark?: Mark;
	badge?: string;
}

export interface BTreeFrame {
	nodes: BNode[];
	stats: Stat[];
	legend: LegendItem[];
	/** sorted keys after the step (for tests and captions) */
	keys: number[];
	height: number;
	nodeCount: number;
}

const T_ = {
	en: {
		size: 'keys',
		height: 'height',
		nodes: 'nodes',
		L: { active: 'node being visited', candidate: 'child we go into next', done: 'changed by this step', visited: 'sibling taking part', bad: 'removed key / freed node' },
	},
	vi: {
		size: 'số khóa',
		height: 'chiều cao',
		nodes: 'số nút',
		L: { active: 'nút đang thăm', candidate: 'nút con sắp đi vào', done: 'thay đổi ở bước này', visited: 'nút anh em tham gia', bad: 'khóa bị xóa / nút bị giải phóng' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'An empty B-tree with minimum degree t = {t}: every node except the root holds {lo} to {hi} keys. The operations are {ops}.',
		opInsert: 'insert({x}): go down from the root; any full child on the way is split before we enter it.',
		dup: 'insert({x}): {x} is already in the set, nothing changes.',
		rootSplit: 'The root is full ({hi} keys). A new empty root gets the old one as its only child, and split_child moves the median {m} up: the tree grows by one level, at the top.',
		splitChild: 'Child {c} of the node is full ({hi} keys), so split it before entering: the median {m} moves up into the parent, and the keys left and right of it become two nodes of t − 1 keys each.',
		descend: 'At node [{node}]: {x} lies between the separators, in child {c} (0-based). That child is not {what}, so go down.',
		full: 'full',
		minimal: 'minimal',
		leafInsert: 'Leaf [{node}] has room: put {x} in sorted position. Every node on the path got sz + 1.',
		opErase: 'erase({x}): go down from the root; any child with only the minimum t − 1 keys gets one more key before we enter it.',
		absent: 'erase({x}): {x} is not in the set, nothing changes.',
		case1: 'Case 1: {x} is in a leaf, and the way down made sure the leaf can spare a key: remove it. The leaf now holds [{node}].',
		case2a: 'Case 2a: {x} is in internal node [{node}] and its left child has ≥ t keys. Copy the predecessor {p} over {x}, then erase {p} from that child.',
		case2b: 'Case 2b: {x} is in internal node [{node}], the left child is minimal but the right child has ≥ t keys. Copy the successor {p} over {x}, then erase {p} from the right child.',
		case2c: 'Case 2c: {x} is in internal node [{node}] and both children around it are minimal. Merge them with {x} between: one node of 2t - 1 = {hi} keys, then erase {x} from it.',
		borrowL: 'Case 3: child {c} has only t − 1 keys. Its left sibling has a spare one: separator {s} comes down into the child, the sibling’s largest key {m} goes up (a rotation through the parent).',
		borrowR: 'Case 3: child {c} has only t − 1 keys. Its right sibling has a spare one: separator {s} comes down into the child, the sibling’s smallest key {m} goes up.',
		mergeR: 'Case 3: child {c} and its right sibling are both minimal. Merge them around separator {s}: the parent loses one key and one child.',
		mergeL: 'Case 3: child {c} is the last child and its left sibling is minimal too. Merge them around separator {s}.',
		shrink: 'The root lost its last key and has one child: that child becomes the root, and the tree is one level lower.',
		opDone: 'After {op}: {keys}. Height {h}, node count {n}; all leaves are at the same depth.',
		empty: 'empty',
	},
	vi: {
		start: 'Một B-tree rỗng có bậc tối thiểu t = {t}: mọi nút trừ gốc chứa từ {lo} đến {hi} khóa. Các thao tác: {ops}.',
		opInsert: 'insert({x}): đi xuống từ gốc; mọi nút con đầy trên đường đi đều được tách trước khi ta đi vào.',
		dup: 'insert({x}): {x} đã có trong tập, không có gì thay đổi.',
		rootSplit: 'Gốc đã đầy ({hi} khóa). Một gốc mới rỗng nhận gốc cũ làm con duy nhất, và split_child đưa khóa giữa {m} lên: cây cao thêm một tầng, ở phía trên.',
		splitChild: 'Nút con {c} đã đầy ({hi} khóa), nên tách nó trước khi đi vào: khóa giữa {m} lên nút cha, các khóa bên trái và bên phải nó thành hai nút, mỗi nút t − 1 khóa.',
		descend: 'Tại nút [{node}]: {x} nằm giữa các khóa phân cách, ở nút con {c} (đánh số từ 0). Nút con đó không {what}, nên đi xuống.',
		full: 'đầy',
		minimal: 'ở mức tối thiểu',
		leafInsert: 'Lá [{node}] còn chỗ: đặt {x} vào đúng vị trí theo thứ tự. Mọi nút trên đường đi đã được sz + 1.',
		opErase: 'erase({x}): đi xuống từ gốc; nút con nào chỉ có số khóa tối thiểu t − 1 sẽ được thêm một khóa trước khi ta đi vào.',
		absent: 'erase({x}): {x} không có trong tập, không có gì thay đổi.',
		case1: 'Trường hợp 1: {x} nằm ở một lá, và đường đi xuống đã bảo đảm lá còn dư khóa: xóa nó. Lá giờ chứa [{node}].',
		case2a: 'Trường hợp 2a: {x} nằm ở nút trong [{node}] và nút con trái có ≥ t khóa. Chép khóa liền trước {p} đè lên {x}, rồi xóa {p} khỏi nút con đó.',
		case2b: 'Trường hợp 2b: {x} nằm ở nút trong [{node}], nút con trái ở mức tối thiểu nhưng nút con phải có ≥ t khóa. Chép khóa liền sau {p} đè lên {x}, rồi xóa {p} khỏi nút con phải.',
		case2c: 'Trường hợp 2c: {x} nằm ở nút trong [{node}] và cả hai nút con kề nó đều ở mức tối thiểu. Gộp chúng với {x} ở giữa: một nút có 2t - 1 = {hi} khóa, rồi xóa {x} khỏi nút đó.',
		borrowL: 'Trường hợp 3: nút con {c} chỉ có t − 1 khóa. Anh em bên trái còn dư: khóa phân cách {s} xuống nút con, khóa lớn nhất {m} của anh em lên thay (một phép xoay qua nút cha).',
		borrowR: 'Trường hợp 3: nút con {c} chỉ có t − 1 khóa. Anh em bên phải còn dư: khóa phân cách {s} xuống nút con, khóa nhỏ nhất {m} của anh em lên thay.',
		mergeR: 'Trường hợp 3: nút con {c} và anh em bên phải đều ở mức tối thiểu. Gộp chúng quanh khóa phân cách {s}: nút cha mất một khóa và một con.',
		mergeL: 'Trường hợp 3: nút con {c} là con cuối và anh em bên trái cũng ở mức tối thiểu. Gộp chúng quanh khóa phân cách {s}.',
		shrink: 'Gốc mất khóa cuối cùng và chỉ còn một con: nút con đó thành gốc, cây thấp đi một tầng.',
		opDone: 'Sau {op}: {keys}. Chiều cao {h}, số nút {n}; mọi lá cùng độ sâu.',
		empty: 'rỗng',
	},
};

export const errors: Messages = {
	en: {
		t: 'Minimum degree t: 2 or 3.',
		ops: 'Operations: 1 to 16 items "+x" (insert) or "-x" (erase), 0 ≤ x ≤ 99, separated by spaces.',
	},
	vi: {
		t: 'Bậc tối thiểu t: 2 hoặc 3.',
		ops: 'Thao tác: 1 đến 16 mục "+x" (chèn) hoặc "-x" (xóa), 0 ≤ x ≤ 99, cách nhau bởi dấu cách.',
	},
};

interface N {
	id: number;
	keys: number[];
	ch: N[];
	leaf: boolean;
}

const opText = (o: Op) => `${o.t}${o.x}`;
const sizeOf = (u: N): number => u.keys.length + u.ch.reduce((s, c) => s + sizeOf(c), 0);
const keysOf = (u: N): number[] => {
	if (u.leaf) return [...u.keys];
	const out: number[] = [];
	u.ch.forEach((c, i) => {
		out.push(...keysOf(c));
		if (i < u.keys.length) out.push(u.keys[i]);
	});
	return out;
};
const heightOf = (u: N): number => (u.leaf ? 1 : 1 + heightOf(u.ch[0]));
const countNodes = (u: N): number => 1 + u.ch.reduce((s, c) => s + countNodes(c), 0);
const lowerBound = (a: number[], x: number) => {
	let i = 0;
	while (i < a.length && a[i] < x) i++;
	return i;
};
const label = (u: N) => (u.keys.length ? u.keys.join(' · ') : '∅');

/** The step generator: one Step per branch of the template taken (see the header). */
export function* btreeSteps(input: BTreeInput, lang: Lang): Generator<Step<BTreeFrame>> {
	const t = input.t;
	const MAXK = 2 * t - 1;
	const tt = T_[lang];
	let nextId = 1;
	const mk = (leaf: boolean): N => ({ id: nextId++, keys: [], ch: [], leaf });
	let root = mk(true);

	type Marks = { active?: N[]; candidate?: N[]; done?: N[]; visited?: N[]; badge?: Map<N, string> };
	const frame = (m: Marks = {}): BTreeFrame => {
		const markOf = (u: N): Mark | undefined =>
			m.done?.includes(u) ? 'done' : m.active?.includes(u) ? 'active' : m.candidate?.includes(u) ? 'candidate' : m.visited?.includes(u) ? 'visited' : undefined;
		const nodes: BNode[] = [];
		const walk = (u: N, parent: N | null) => {
			const lab = label(u);
			const mark = markOf(u);
			nodes.push({
				id: u.id,
				parent: parent ? parent.id : null,
				label: lab,
				sub: `sz ${sizeOf(u)}`,
				width: Math.max(44, 18 + lab.length * 8.6),
				mark,
				edgeMark: mark === 'candidate' || mark === 'active' ? 'visited' : undefined,
				badge: m.badge?.get(u),
			});
			u.ch.forEach((c) => walk(c, u));
		};
		walk(root, null);
		const used = new Set(nodes.map((n) => n.mark).filter(Boolean) as Mark[]);
		const legend = (['active', 'candidate', 'visited', 'done'] as const).filter((k) => used.has(k)).map((k) => ({ mark: k, label: tt.L[k] }));
		return {
			nodes,
			stats: [
				{ label: tt.size, value: sizeOf(root) },
				{ label: tt.height, value: heightOf(root) },
				{ label: tt.nodes, value: countNodes(root) },
			],
			legend,
			keys: keysOf(root),
			height: heightOf(root),
			nodeCount: countNodes(root),
		};
	};
	const common = { lo: t - 1, hi: MAXK, t };

	const splitChild = (u: N, i: number): { m: number; z: N } => {
		const y = u.ch[i];
		const z = mk(y.leaf);
		const m = y.keys[t - 1];
		z.keys = y.keys.slice(t);
		if (!y.leaf) z.ch = y.ch.slice(t);
		y.keys = y.keys.slice(0, t - 1);
		if (!y.leaf) y.ch = y.ch.slice(0, t);
		u.ch.splice(i + 1, 0, z);
		u.keys.splice(i, 0, m);
		return { m, z };
	};
	const mergeChildren = (u: N, i: number) => {
		const y = u.ch[i];
		const z = u.ch[i + 1];
		y.keys = [...y.keys, u.keys[i], ...z.keys];
		y.ch = [...y.ch, ...z.ch];
		u.keys.splice(i, 1);
		u.ch.splice(i + 1, 1);
		return y;
	};

	yield { state: frame(), msg: 'start', args: { ...common, ops: input.ops.map(opText).join(' ') } };

	for (const op of input.ops) {
		const x = op.x;
		const present = keysOf(root).includes(x);
		if (op.t === '+') {
			if (present) {
				yield { state: frame(), msg: 'dup', line: L.dup, vars: { x } };
				continue;
			}
			yield { state: frame({ active: [root] }), msg: 'opInsert', line: L.dup, vars: { x } };
			if (root.keys.length === MAXK) {
				const s = mk(false);
				s.ch = [root];
				const old = root;
				root = s;
				const { m, z } = splitChild(s, 0);
				yield { state: frame({ done: [s], visited: [old, z] }), msg: 'rootSplit', line: L.rootSplit, args: { ...common, m } };
			}
			let u = root;
			while (true) {
				let i = lowerBound(u.keys, x);
				if (u.leaf) {
					u.keys.splice(i, 0, x);
					yield { state: frame({ done: [u] }), msg: 'leafInsert', line: L.insLeaf, vars: { x }, args: { node: label(u) } };
					break;
				}
				if (u.ch[i].keys.length === MAXK) {
					const { m, z } = splitChild(u, i);
					yield { state: frame({ active: [u], visited: [u.ch[i], z] }), msg: 'splitChild', line: L.insSplit, vars: { x }, args: { ...common, c: i, m } };
					if (u.keys[i] < x) i++;
				}
				yield {
					state: frame({ active: [u], candidate: [u.ch[i]] }),
					msg: 'descend',
					line: L.insDescend,
					vars: { x },
					args: { node: label(u), c: i, what: messages[lang].full },
				};
				u = u.ch[i];
			}
		} else {
			if (!present) {
				yield { state: frame(), msg: 'absent', line: L.absent, vars: { x } };
				continue;
			}
			yield { state: frame({ active: [root] }), msg: 'opErase', line: L.absent, vars: { x }, args: common };
			let target = x;
			let u = root;
			while (true) {
				let i = lowerBound(u.keys, target);
				if (u.leaf) {
					u.keys.splice(i, 1);
					yield { state: frame({ done: [u] }), msg: 'case1', line: L.case1, vars: { x: target }, args: { node: label(u) || messages[lang].empty } };
					break;
				}
				if (i < u.keys.length && u.keys[i] === target) {
					const y = u.ch[i];
					const z = u.ch[i + 1];
					const nodeText = label(u);
					if (y.keys.length >= t) {
						const p = keysOf(y).at(-1)!;
						u.keys[i] = p;
						yield { state: frame({ done: [u], candidate: [y] }), msg: 'case2a', line: L.case2a, vars: { x: target }, args: { node: nodeText, p } };
						target = p;
						u = y;
					} else if (z.keys.length >= t) {
						const p = keysOf(z)[0];
						u.keys[i] = p;
						yield { state: frame({ done: [u], candidate: [z] }), msg: 'case2b', line: L.case2b, vars: { x: target }, args: { node: nodeText, p } };
						target = p;
						u = z;
					} else {
						mergeChildren(u, i);
						yield { state: frame({ active: [u], done: [y] }), msg: 'case2c', line: L.case2c, vars: { x: target }, args: { ...common, node: nodeText } };
						u = y;
					}
					continue;
				}
				if (u.ch[i].keys.length === t - 1) {
					const c = u.ch[i];
					if (i > 0 && u.ch[i - 1].keys.length >= t) {
						const l = u.ch[i - 1];
						const s = u.keys[i - 1];
						const m = l.keys.pop()!;
						c.keys.unshift(s);
						if (!c.leaf) c.ch.unshift(l.ch.pop()!);
						u.keys[i - 1] = m;
						yield { state: frame({ active: [u], done: [c], visited: [l] }), msg: 'borrowL', line: L.borrowL, vars: { x: target }, args: { ...common, c: i, s, m } };
					} else if (i < u.keys.length && u.ch[i + 1].keys.length >= t) {
						const r = u.ch[i + 1];
						const s = u.keys[i];
						const m = r.keys.shift()!;
						c.keys.push(s);
						if (!c.leaf) c.ch.push(r.ch.shift()!);
						u.keys[i] = m;
						yield { state: frame({ active: [u], done: [c], visited: [r] }), msg: 'borrowR', line: L.borrowR, vars: { x: target }, args: { ...common, c: i, s, m } };
					} else if (i < u.keys.length) {
						const s = u.keys[i];
						mergeChildren(u, i);
						yield { state: frame({ active: [u], done: [u.ch[i]] }), msg: 'mergeR', line: L.mergeR, vars: { x: target }, args: { ...common, c: i, s } };
					} else {
						const s = u.keys[i - 1];
						mergeChildren(u, i - 1);
						yield { state: frame({ active: [u], done: [u.ch[i - 1]] }), msg: 'mergeL', line: L.mergeL, vars: { x: target }, args: { ...common, c: i, s } };
						i -= 1;
					}
				}
				yield {
					state: frame({ active: [u], candidate: [u.ch[i]] }),
					msg: 'descend',
					line: L.ersDescend,
					vars: { x: target },
					args: { node: label(u) || messages[lang].empty, c: i, what: messages[lang].minimal },
				};
				u = u.ch[i];
			}
			if (root.keys.length === 0 && !root.leaf) {
				root = root.ch[0];
				yield { state: frame({ done: [root] }), msg: 'shrink', line: L.shrink };
			}
		}
		const f = frame();
		yield { state: f, msg: 'opDone', args: { op: opText(op), keys: f.keys.length ? f.keys.join(' ') : messages[lang].empty, h: f.height, n: f.nodeCount } };
	}
}

type BTreeOp = BTreeInput['ops'][number];

/** The worked example of the page: t = 2 (a 2-3-4 tree), nine inserts, then five erases that show the erase cases 2c, 3 (borrow), 3 (merge), 1 and 2a. */
export const EXAMPLE: BTreeInput = {
	t: 2,
	ops: [
		...[10, 20, 30, 40, 50, 60, 70, 80, 90].map((x): BTreeOp => ({ t: '+', x })),
		...[40, 10, 80, 20, 60].map((x): BTreeOp => ({ t: '-', x })),
	],
};

export function parseInput(raw: Record<string, string>): ParseResult<BTreeInput> {
	const t = Number((raw.t ?? '').trim());
	if (t !== 2 && t !== 3) return { ok: false, error: 't' };
	const toks = (raw.ops ?? '').trim().split(/\s+/).filter(Boolean);
	if (toks.length < 1 || toks.length > 16) return { ok: false, error: 'ops' };
	const ops: Op[] = [];
	for (const tok of toks) {
		const m = /^([+-])(\d{1,2})$/.exec(tok);
		if (!m) return { ok: false, error: 'ops' };
		ops.push({ t: m[1] as '+' | '-', x: Number(m[2]) });
	}
	return { ok: true, value: { t, ops } };
}

export const btreeDemo: EngineDemo<BTreeInput, BTreeFrame> = {
	id: 'b-tree',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 't', label: { en: 't', vi: 't' }, hint: { en: '2 or 3', vi: '2 hoặc 3' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '+x insert, -x erase, up to 16', vi: '+x chèn, -x xóa, tối đa 16' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const t = rnd() < 0.7 ? 2 : 3;
		const n = randInt(rnd, 9, 12);
		const keys = new Set<number>();
		while (keys.size < n) keys.add(randInt(rnd, 1, 99));
		const ins = [...keys];
		const ops: Op[] = ins.map((x) => ({ t: '+', x }));
		const er = randInt(rnd, 2, 4);
		for (let k = 0; k < er; k++) ops.push({ t: '-', x: ins[randInt(rnd, 0, ins.length - 1)] });
		return { t, ops };
	},
	format: (input) => ({ t: String(input.t), ops: input.ops.map(opText).join(' ') }),
	parse: parseInput,
	run: (input, lang) => btreeSteps(input, lang),
};

/** Brute force for tests: the sorted key list after the operations. */
export function bruteKeys(input: BTreeInput): number[] {
	const s = new Set<number>();
	for (const o of input.ops) (o.t === '+' ? s.add(o.x) : s.delete(o.x));
	return [...s].sort((a, b) => a - b);
}
