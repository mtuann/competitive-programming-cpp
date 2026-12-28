/**
 * Model of the X-Fast / Y-Fast Tries page: the x-fast trie of templates/data-structures/x-fast-trie.cpp step by step
 * on a tiny universe [0, 2^W), W = 3, 4 or 5. Every step mirrors one branch of the template: the binary search over
 * the levels (deepest), the side test after it (next_ge / prev_le / the neighbors in insert), linking a leaf into
 * the sorted list, creating or widening the W prefixes of a new key, and dropping or narrowing them on erase.
 * The drawing shows every stored prefix as a trie node (its bits, and the min..max of its keys), the keys as
 * leaves linked in sorted order, and the hash table itself, level by level.
 */
import template from '../../../../../templates/data-structures/x-fast-trie.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type ChipPanel, type EngineDemo, type LegendItem, type ParseResult, type Stat } from '../kit/stepper/demo';

export const CODE = [
	extractBlock(template, '    int deepest(uint32_t x) {'),
	extractBlock(template, '    uint32_t next_ge(uint32_t x) {'),
	extractBlock(template, '    uint32_t prev_le(uint32_t x) {'),
	extractBlock(template, '    bool insert(uint32_t x) {'),
	extractBlock(template, '    bool erase(uint32_t x) {'),
].join('\n');

export const L = lineTable(CODE, {
	probe: ['int deepest(', 'if (t.find(code(x, mid))) lo = mid;'],
	deepest: ['int deepest(', 'return lo;'],
	ngEmpty: ['uint32_t next_ge(', 'if (n == 0) return NONE;'],
	ngHit: ['uint32_t next_ge(', 'if (contains(x)) return x;'],
	ngMin: 'if (bit(x, d) == 0) return u->a;',
	ngStep: 'return t.find(code(u->b, W))->b;',
	plEmpty: ['uint32_t prev_le(', 'if (n == 0) return NONE;'],
	plHit: ['uint32_t prev_le(', 'if (contains(x)) return x;'],
	plMax: 'if (bit(x, d) == 1) return u->b;',
	plStep: 'return t.find(code(u->a, W))->a;',
	insDup: ['bool insert(', 'if (contains(x)) return false;'],
	insSide0: 'if (bit(x, d) == 0) s = u->a',
	insSide1: 'else p = u->b, s = t.find(code(p, W))->b;',
	insLink: 't.add(code(x, W), p, s);',
	insPrefix: ['bool insert(', 'for (int e = d + 1; e < W; e++)'],
	ersMissing: 'if (!leaf) return false;',
	ersUnlink: ['bool erase(', 'if (p != NONE) t.find(code(p, W))->b = s;'],
	ersDrop: 'if (u->a == x && u->b == x)',
	ersNarrow: 'if (u->a == x) u->a = s;',
});

export type OpKind = '+' | '-' | '>=' | '<=';
export type Op = { t: OpKind; x: number };
export interface XFastInput {
	/** bits per key: the universe is [0, 2^w) */
	w: number;
	ops: Op[];
}

export interface XNode {
	id: string;
	parent: string | null;
	label: string;
	sub: string;
	width: number;
	mark?: Mark;
	edgeMark?: Mark;
	edgeLabel?: string;
}

export interface XFrame {
	nodes: XNode[];
	/** the sorted leaf list: an arrow from each key to the next one */
	links: { from: string; to: string; mark?: Mark }[];
	/** the hash table, one chip panel per level 0..W-1 (prefix -> min..max), then level W (key -> prev, next) */
	table: ChipPanel[];
	stats: Stat[];
	legend: LegendItem[];
	/** sorted keys after the step (for tests and captions) */
	keys: number[];
	/** number of hash-table entries: stored prefixes on levels 0..W-1 plus one per key */
	entries: number;
	/** levels probed by the binary search in the current operation */
	probes: number;
}

const T_ = {
	en: {
		keys: 'keys',
		entries: 'table entries',
		probes: 'levels probed',
		answer: 'answer',
		level: 'level',
		leafLevel: 'keys: prev, next',
		none: 'none',
		missing: 'not stored',
		L: { active: 'prefix being probed', candidate: 'deepest stored prefix', done: 'created / changed / answer', bad: 'prefix not stored', visited: 'neighbor in the list' },
	},
	vi: {
		keys: 'số khóa',
		entries: 'số mục trong bảng',
		probes: 'số tầng đã thử',
		answer: 'đáp án',
		level: 'tầng',
		leafLevel: 'khóa: prev, next',
		none: 'không có',
		missing: 'không có trong bảng',
		L: { active: 'tiền tố đang thử', candidate: 'tiền tố sâu nhất có trong bảng', done: 'vừa tạo / đổi / đáp án', bad: 'tiền tố không có', visited: 'khóa kề trong danh sách' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'An empty x-fast trie over the keys 0..{top} (W = {w} bits). Level d stores the first d bits of every key, with the smallest and largest key under it; level W stores the keys, linked in sorted order. The operations are {ops}.',
		opInsert: 'insert({x}): x = {bits}. First find its two neighbors in the sorted list with one search, then add the leaf and its W prefixes.',
		dup: 'insert({x}): {x} is already stored (one lookup at level W), nothing changes.',
		firstKey: 'The trie is empty, so {x} has no neighbors: no search is needed.',
		probeHit: 'Binary search over the levels (lo = {lo}, hi = {hi}): the prefix {pre} of length {mid} is stored, so the answer is at level {mid} or deeper: lo = {mid}.',
		probeMiss: 'Binary search over the levels (lo = {lo}, hi = {hi}): the prefix {pre} of length {mid} is not stored, so no longer prefix is either: hi = {mid}.',
		deepest: 'The deepest stored prefix of {x} is {pre} (level {d}, keys {a}..{b}). The next bit of {x} is {bit}, and that child does not exist.',
		side0: 'Bit 0 is missing, so every key under {pre} is greater than {x}: the successor is its min {s}, and the predecessor is the key before it in the list: {p}.',
		side1: 'Bit 1 is missing, so every key under {pre} is less than {x}: the predecessor is its max {p}, and the successor is the key after it in the list: {s}.',
		link: 'Link the leaf {x} between {p} and {s} in the sorted list.',
		prefixes: 'The {w} prefixes of {x}: the {created} below the deepest stored one are new (min = max = {x}). Going back up, {widened} get a new min or max and {same} keep theirs. Every prefix stays exact: its keys are a contiguous run of the list.',
		opErase: 'erase({x}): look up the leaf {x}; it knows its neighbors {p} and {s}.',
		absent: 'erase({x}): {x} is not stored, nothing changes.',
		unlink: 'Unlink {x}: {p} and {s} become neighbors in the list.',
		drop: 'Walk the prefixes of {x} from the bottom: {dropped} held only {x} and are deleted; {narrowed} had {x} as their min or max, which becomes the neighbor {p} or {s}; {same} keep theirs.',
		opNext: 'next_ge({x}): the smallest key ≥ {x}, with x = {bits}.',
		opPrev: 'prev_le({x}): the largest key ≤ {x}, with x = {bits}.',
		emptyQuery: 'The trie is empty: the answer is NONE.',
		hit: '{x} itself is stored (one lookup at level W): the answer is {x}.',
		ngMin: 'Bit 0 is missing, so every key under {pre} is greater than {x}: the answer is the min of {pre}, {ans}.',
		ngStep: 'Bit 1 is missing, so every key under {pre} is less than {x}: its max {b} is the predecessor, and the answer is the next key in the list: {ans}.',
		plMax: 'Bit 1 is missing, so every key under {pre} is less than {x}: the answer is the max of {pre}, {ans}.',
		plStep: 'Bit 0 is missing, so every key under {pre} is greater than {x}: its min {a} is the successor, and the answer is the previous key in the list: {ans}.',
		opDone: 'After {op}: keys {keys}; {entries} table entries.',
		empty: 'none',
	},
	vi: {
		start: 'Một x-fast trie rỗng trên các khóa 0..{top} (W = {w} bit). Tầng d lưu d bit đầu của mọi khóa, cùng khóa nhỏ nhất và lớn nhất bên dưới; tầng W lưu chính các khóa, nối theo thứ tự tăng dần. Các thao tác: {ops}.',
		opInsert: 'insert({x}): x = {bits}. Trước tiên tìm hai khóa kề của nó trong danh sách bằng một lần tìm kiếm, rồi thêm lá và W tiền tố của nó.',
		dup: 'insert({x}): {x} đã có (một lần tra ở tầng W), không có gì thay đổi.',
		firstKey: 'Trie đang rỗng nên {x} không có khóa kề: không cần tìm kiếm.',
		probeHit: 'Tìm kiếm nhị phân trên các tầng (lo = {lo}, hi = {hi}): tiền tố {pre} độ dài {mid} có trong bảng, nên đáp án ở tầng {mid} hoặc sâu hơn: lo = {mid}.',
		probeMiss: 'Tìm kiếm nhị phân trên các tầng (lo = {lo}, hi = {hi}): tiền tố {pre} độ dài {mid} không có trong bảng, nên mọi tiền tố dài hơn cũng không có: hi = {mid}.',
		deepest: 'Tiền tố sâu nhất có trong bảng của {x} là {pre} (tầng {d}, các khóa {a}..{b}). Bit tiếp theo của {x} là {bit}, và nút con đó không tồn tại.',
		side0: 'Thiếu nhánh bit 0, nên mọi khóa dưới {pre} đều lớn hơn {x}: khóa liền sau là min {s} của nó, khóa liền trước là khóa đứng trước nó trong danh sách: {p}.',
		side1: 'Thiếu nhánh bit 1, nên mọi khóa dưới {pre} đều nhỏ hơn {x}: khóa liền trước là max {p} của nó, khóa liền sau là khóa đứng sau nó trong danh sách: {s}.',
		link: 'Nối lá {x} vào giữa {p} và {s} trong danh sách đã sắp xếp.',
		prefixes: '{w} tiền tố của {x}: {created} tiền tố dài hơn tiền tố sâu nhất đã lưu là mới (min = max = {x}). Đi ngược lên, {widened} tiền tố đổi min hoặc max, {same} giữ nguyên. Mọi tiền tố vẫn đúng: các khóa của nó là một đoạn liên tiếp trong danh sách.',
		opErase: 'erase({x}): tra lá {x}; nó biết hai khóa kề {p} và {s}.',
		absent: 'erase({x}): {x} không có, không có gì thay đổi.',
		unlink: 'Gỡ {x} ra: {p} và {s} thành hai khóa kề nhau trong danh sách.',
		drop: 'Đi qua các tiền tố của {x} từ dưới lên: {dropped} tiền tố chỉ chứa {x} nên bị xóa; {narrowed} tiền tố có {x} là min hoặc max, giá trị đó thành khóa kề {p} hoặc {s}; {same} giữ nguyên.',
		opNext: 'next_ge({x}): khóa nhỏ nhất ≥ {x}, với x = {bits}.',
		opPrev: 'prev_le({x}): khóa lớn nhất ≤ {x}, với x = {bits}.',
		emptyQuery: 'Trie rỗng: đáp án là NONE.',
		hit: 'Chính {x} có trong tập (một lần tra ở tầng W): đáp án là {x}.',
		ngMin: 'Thiếu nhánh bit 0, nên mọi khóa dưới {pre} đều lớn hơn {x}: đáp án là min của {pre}, {ans}.',
		ngStep: 'Thiếu nhánh bit 1, nên mọi khóa dưới {pre} đều nhỏ hơn {x}: max {b} của nó là khóa liền trước, và đáp án là khóa kế tiếp trong danh sách: {ans}.',
		plMax: 'Thiếu nhánh bit 1, nên mọi khóa dưới {pre} đều nhỏ hơn {x}: đáp án là max của {pre}, {ans}.',
		plStep: 'Thiếu nhánh bit 0, nên mọi khóa dưới {pre} đều lớn hơn {x}: min {a} của nó là khóa liền sau, và đáp án là khóa đứng trước trong danh sách: {ans}.',
		opDone: 'Sau {op}: các khóa {keys}; {entries} mục trong bảng.',
		empty: 'không có',
	},
};

export const errors: Messages = {
	en: {
		w: 'Bits per key W: 3, 4 or 5.',
		ops: 'Operations: 1 to 12 items "+x" (insert), "-x" (erase), ">=x" (next_ge) or "<=x" (prev_le), 0 ≤ x < 2^W, separated by spaces.',
	},
	vi: {
		w: 'Số bit mỗi khóa W: 3, 4 hoặc 5.',
		ops: 'Thao tác: 1 đến 12 mục "+x" (chèn), "-x" (xóa), ">=x" (next_ge) hoặc "<=x" (prev_le), 0 ≤ x < 2^W, cách nhau bởi dấu cách.',
	},
};

const opText = (o: Op) => `${o.t}${o.x}`;
const NONE = 'NONE';

/** The step generator: one Step per branch of the template taken (see the header). */
export function* xfastSteps(input: XFastInput, lang: Lang): Generator<Step<XFrame>> {
	const W = input.w;
	const tt = T_[lang];
	// level d < W: prefix -> [min, max]; keys: the sorted key list (level W)
	const levels: Map<number, [number, number]>[] = Array.from({ length: W }, () => new Map());
	let keys: number[] = [];
	const bits = (x: number, d: number) => (d === 0 ? 'ε' : (x >> (W - d)).toString(2).padStart(d, '0'));
	const pre = (x: number, d: number) => (d === 0 ? 0 : x >> (W - d));
	const bitAt = (x: number, d: number) => (x >> (W - 1 - d)) & 1;
	const stored = (x: number, d: number) => (d === W ? keys.includes(x) : levels[d].has(pre(x, d)));
	const nid = (d: number, p: number) => `${d}:${p}`;
	const show = (v: number | null) => (v === null ? NONE : String(v));
	let probes = 0;

	type Marks = { node?: Map<string, Mark>; ghost?: { d: number; p: number }; level?: Map<string, Mark> };
	const frame = (m: Marks = {}): XFrame => {
		const nodes: XNode[] = [];
		const markOf = (id: string) => m.node?.get(id);
		const walk = (d: number, p: number) => {
			const id = nid(d, p);
			const mark = markOf(id);
			if (d === W) {
				nodes.push({
					id,
					parent: d === 0 ? null : nid(d - 1, p >> 1),
					label: String(p),
					sub: p.toString(2).padStart(W, '0'),
					width: 44,
					mark,
					edgeLabel: String(p & 1),
					edgeMark: mark === 'done' || mark === 'active' ? mark : undefined,
				});
				return;
			}
			const [a, b] = levels[d].get(p)!;
			const label = d === 0 ? 'ε' : p.toString(2).padStart(d, '0');
			const sub = `${a}..${b}`;
			nodes.push({
				id,
				parent: d === 0 ? null : nid(d - 1, p >> 1),
				label,
				sub,
				width: Math.max(44, 14 + Math.max(label.length, sub.length) * 8.4),
				mark,
				edgeLabel: d === 0 ? undefined : String(p & 1),
				edgeMark: mark === 'done' || mark === 'active' || mark === 'candidate' ? mark : undefined,
			});
			for (const c of [2 * p, 2 * p + 1]) {
				if (d + 1 === W ? keys.includes(c) : levels[d + 1].has(c)) walk(d + 1, c);
				else if (m.ghost && m.ghost.d === d + 1 && m.ghost.p === c) {
					const gl = c.toString(2).padStart(d + 1, '0');
					nodes.push({ id: `ghost:${gl}`, parent: id, label: gl, sub: tt.missing, width: Math.max(44, 14 + Math.max(gl.length, tt.missing.length) * 7.2), mark: 'bad', edgeLabel: String(c & 1), edgeMark: 'bad' });
				}
			}
		};
		if (keys.length) walk(0, 0);
		const links = keys.slice(1).map((k, i) => ({ from: nid(W, keys[i]), to: nid(W, k) }));
		const table: ChipPanel[] = [];
		for (let d = 0; d < W; d++) {
			const items: Chip[] = [...levels[d].entries()]
				.sort((u, v) => u[0] - v[0])
				.map(([p, [a, b]]) => ({ text: d === 0 ? 'ε' : p.toString(2).padStart(d, '0'), sub: `${a}..${b}`, mark: m.level?.get(nid(d, p)) ?? markOf(nid(d, p)) }));
			table.push({ title: `${tt.level} ${d}`, items, empty: '∅' });
		}
		table.push({
			title: `${tt.level} ${W} (${tt.leafLevel})`,
			items: keys.map((k, i) => ({ text: String(k), sub: `${i ? keys[i - 1] : '–'}, ${i + 1 < keys.length ? keys[i + 1] : '–'}`, mark: markOf(nid(W, k)) })),
			empty: '∅',
		});
		const entries = levels.reduce((s, lv) => s + lv.size, 0) + keys.length;
		const used = new Set<Mark>();
		for (const n of nodes) if (n.mark) used.add(n.mark);
		const legend = (['active', 'candidate', 'bad', 'visited', 'done'] as const).filter((k) => used.has(k)).map((k) => ({ mark: k, label: tt.L[k] }));
		return {
			nodes,
			links,
			table,
			stats: [
				{ label: tt.keys, value: keys.length },
				{ label: tt.entries, value: entries },
				{ label: tt.probes, value: probes },
			],
			legend,
			keys: [...keys],
			entries,
			probes,
		};
	};

	/** The template's deepest(x): binary search over the levels, one Step per probe. Needs keys non-empty, x not stored. */
	function* deepest(x: number): Generator<Step<XFrame>, number> {
		let lo = 0;
		let hi = W;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			probes += 1;
			const p = pre(x, mid);
			if (stored(x, mid)) {
				yield { state: frame({ node: new Map([[nid(mid, p), 'active']]) }), msg: 'probeHit', line: L.probe, vars: { x, lo, hi, mid }, args: { pre: bits(x, mid) } };
				lo = mid;
			} else {
				const ghost = stored(x, mid - 1) ? { d: mid, p } : undefined;
				yield { state: frame({ ghost }), msg: 'probeMiss', line: L.probe, vars: { x, lo, hi, mid }, args: { pre: bits(x, mid) } };
				hi = mid;
			}
		}
		const [a, b] = levels[lo].get(pre(x, lo))!;
		yield {
			state: frame({ node: new Map([[nid(lo, pre(x, lo)), 'candidate']]) }),
			msg: 'deepest',
			line: L.deepest,
			vars: { x, d: lo },
			args: { pre: bits(x, lo), a, b, bit: bitAt(x, lo) },
		};
		return lo;
	}

	yield { state: frame(), msg: 'start', args: { w: W, top: (1 << W) - 1, ops: input.ops.map(opText).join(' ') } };

	for (const op of input.ops) {
		const x = op.x;
		probes = 0;
		const xb = x.toString(2).padStart(W, '0');
		if (op.t === '+') {
			if (keys.includes(x)) {
				yield { state: frame({ node: new Map([[nid(W, x), 'active']]) }), msg: 'dup', line: L.insDup, vars: { x } };
				continue;
			}
			yield { state: frame(), msg: 'opInsert', line: L.insDup, vars: { x }, args: { bits: xb } };
			let p: number | null = null;
			let s: number | null = null;
			if (keys.length === 0) {
				yield { state: frame(), msg: 'firstKey', line: L.insLink, vars: { x } };
			} else {
				const d = yield* deepest(x);
				const [a, b] = levels[d].get(pre(x, d))!;
				const cand = nid(d, pre(x, d));
				if (bitAt(x, d) === 0) {
					s = a;
					const i = keys.indexOf(s);
					p = i > 0 ? keys[i - 1] : null;
				} else {
					p = b;
					const i = keys.indexOf(p);
					s = i + 1 < keys.length ? keys[i + 1] : null;
				}
				const nb = new Map<string, Mark>([[cand, 'candidate']]);
				if (p !== null) nb.set(nid(W, p), 'visited');
				if (s !== null) nb.set(nid(W, s), 'visited');
				yield { state: frame({ node: nb }), msg: bitAt(x, d) === 0 ? 'side0' : 'side1', line: bitAt(x, d) === 0 ? L.insSide0 : L.insSide1, vars: { x, p: show(p), s: show(s) }, args: { pre: bits(x, d) } };
			}
			keys = [...keys, x].sort((u, v) => u - v);
			const lk = new Map<string, Mark>([[nid(W, x), 'done']]);
			if (p !== null) lk.set(nid(W, p), 'visited');
			if (s !== null) lk.set(nid(W, s), 'visited');
			// the leaf is linked first (the template adds level W before the prefixes); draw it with its prefixes
			let created = 0;
			let widened = 0;
			let same = 0;
			const changed = new Map<string, Mark>();
			for (let d = 0; d < W; d++) {
				const k = pre(x, d);
				const cur = levels[d].get(k);
				if (!cur) {
					levels[d].set(k, [x, x]);
					created += 1;
				} else if (x < cur[0] || x > cur[1]) {
					levels[d].set(k, [Math.min(cur[0], x), Math.max(cur[1], x)]);
					widened += 1;
				} else same += 1;
				if (!cur || x < cur[0] || x > cur[1]) changed.set(nid(d, k), 'done');
			}
			yield { state: frame({ node: lk }), msg: 'link', line: L.insLink, vars: { x, p: show(p), s: show(s) } };
			yield { state: frame({ node: new Map([...changed, [nid(W, x), 'done']]) }), msg: 'prefixes', line: L.insPrefix, vars: { x }, args: { w: W, created, widened, same } };
		} else if (op.t === '-') {
			if (!keys.includes(x)) {
				yield { state: frame(), msg: 'absent', line: L.ersMissing, vars: { x } };
				continue;
			}
			const i = keys.indexOf(x);
			const p = i > 0 ? keys[i - 1] : null;
			const s = i + 1 < keys.length ? keys[i + 1] : null;
			const nb = new Map<string, Mark>([[nid(W, x), 'active']]);
			if (p !== null) nb.set(nid(W, p), 'visited');
			if (s !== null) nb.set(nid(W, s), 'visited');
			yield { state: frame({ node: nb }), msg: 'opErase', line: L.ersMissing, vars: { x, p: show(p), s: show(s) } };
			keys = keys.filter((k) => k !== x);
			const nb2 = new Map<string, Mark>();
			if (p !== null) nb2.set(nid(W, p), 'visited');
			if (s !== null) nb2.set(nid(W, s), 'visited');
			yield { state: frame({ node: nb2 }), msg: 'unlink', line: L.ersUnlink, vars: { x, p: show(p), s: show(s) } };
			let dropped = 0;
			let narrowed = 0;
			let same = 0;
			const changed = new Map<string, Mark>();
			for (let d = W - 1; d >= 0; d--) {
				const k = pre(x, d);
				const [a, b] = levels[d].get(k)!;
				if (a === x && b === x) {
					levels[d].delete(k);
					dropped += 1;
					continue;
				}
				if (a === x || b === x) {
					levels[d].set(k, [a === x ? s! : a, b === x ? p! : b]);
					narrowed += 1;
					changed.set(nid(d, k), 'done');
				} else same += 1;
			}
			yield { state: frame({ node: changed }), msg: 'drop', line: dropped ? L.ersDrop : L.ersNarrow, vars: { x, p: show(p), s: show(s) }, args: { dropped, narrowed, same } };
		} else {
			const ge = op.t === '>=';
			yield { state: frame(), msg: ge ? 'opNext' : 'opPrev', line: ge ? L.ngEmpty : L.plEmpty, vars: { x }, args: { bits: xb } };
			if (keys.length === 0) {
				yield { state: frame(), msg: 'emptyQuery', line: ge ? L.ngEmpty : L.plEmpty, vars: { x, ans: NONE } };
			} else if (keys.includes(x)) {
				yield { state: frame({ node: new Map([[nid(W, x), 'done']]) }), msg: 'hit', line: ge ? L.ngHit : L.plHit, vars: { x, ans: x } };
			} else {
				const d = yield* deepest(x);
				const [a, b] = levels[d].get(pre(x, d))!;
				const cand = nid(d, pre(x, d));
				const bit = bitAt(x, d);
				let ans: number | null;
				let msg: string;
				let line: number;
				const extra = new Map<string, Mark>([[cand, 'candidate']]);
				if (ge && bit === 0) (ans = a), (msg = 'ngMin'), (line = L.ngMin);
				else if (ge) {
					const i = keys.indexOf(b);
					ans = i + 1 < keys.length ? keys[i + 1] : null;
					(msg = 'ngStep'), (line = L.ngStep);
					extra.set(nid(W, b), 'visited');
				} else if (bit === 1) (ans = b), (msg = 'plMax'), (line = L.plMax);
				else {
					const i = keys.indexOf(a);
					ans = i > 0 ? keys[i - 1] : null;
					(msg = 'plStep'), (line = L.plStep);
					extra.set(nid(W, a), 'visited');
				}
				if (ans !== null) extra.set(nid(W, ans), 'done');
				yield { state: frame({ node: extra }), msg, line, vars: { x, d, ans: show(ans) }, args: { pre: bits(x, d), a, b } };
			}
		}
		const f = frame();
		yield { state: f, msg: 'opDone', args: { op: opText(op), keys: f.keys.length ? f.keys.join(' ') : messages[lang].empty, entries: f.entries } };
	}
}

/** The worked example of the page: W = 4 (keys 0..15), the template's demo: four inserts, one erase, two queries. */
export const EXAMPLE: XFastInput = {
	w: 4,
	ops: [
		{ t: '+', x: 3 },
		{ t: '+', x: 9 },
		{ t: '+', x: 12 },
		{ t: '+', x: 5 },
		{ t: '-', x: 9 },
		{ t: '>=', x: 6 },
		{ t: '<=', x: 11 },
	],
};

export function parseInput(raw: Record<string, string>): ParseResult<XFastInput> {
	const w = Number((raw.w ?? '').trim());
	if (w !== 3 && w !== 4 && w !== 5) return { ok: false, error: 'w' };
	const toks = (raw.ops ?? '').trim().split(/\s+/).filter(Boolean);
	if (toks.length < 1 || toks.length > 12) return { ok: false, error: 'ops' };
	const ops: Op[] = [];
	for (const tok of toks) {
		const m = /^(\+|-|>=|<=)(\d{1,2})$/.exec(tok);
		if (!m || Number(m[2]) >= 1 << w) return { ok: false, error: 'ops' };
		ops.push({ t: m[1] as OpKind, x: Number(m[2]) });
	}
	return { ok: true, value: { w, ops } };
}

export const xfastDemo: EngineDemo<XFastInput, XFrame> = {
	id: 'x-fast',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'w', label: { en: 'W', vi: 'W' }, hint: { en: '3, 4 or 5 bits', vi: '3, 4 hoặc 5 bit' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'operations', vi: 'thao tác' }, hint: { en: '+x insert, -x erase, >=x next_ge, <=x prev_le; up to 12', vi: '+x chèn, -x xóa, >=x next_ge, <=x prev_le; tối đa 12' } },
	],
	example: EXAMPLE,
	random: (rnd) => {
		const w = rnd() < 0.6 ? 4 : rnd() < 0.5 ? 3 : 5;
		const top = (1 << w) - 1;
		const n = randInt(rnd, 3, 5);
		const keys = new Set<number>();
		while (keys.size < n) keys.add(randInt(rnd, 0, top));
		const ins = [...keys];
		const ops: Op[] = ins.map((x) => ({ t: '+', x }));
		if (rnd() < 0.6) ops.push({ t: '-', x: ins[randInt(rnd, 0, ins.length - 1)] });
		ops.push({ t: '>=', x: randInt(rnd, 0, top) });
		ops.push({ t: '<=', x: randInt(rnd, 0, top) });
		return { w, ops };
	},
	format: (input) => ({ w: String(input.w), ops: input.ops.map(opText).join(' ') }),
	parse: parseInput,
	run: (input, lang) => xfastSteps(input, lang),
};

/** Brute force for tests: the key set and the query answers (null = NONE). */
export function brute(input: XFastInput): { keys: number[]; answers: (number | null)[] } {
	const s = new Set<number>();
	const answers: (number | null)[] = [];
	for (const o of input.ops) {
		if (o.t === '+') s.add(o.x);
		else if (o.t === '-') s.delete(o.x);
		else {
			const sorted = [...s].sort((a, b) => a - b);
			const v = o.t === '>=' ? sorted.find((k) => k >= o.x) : [...sorted].reverse().find((k) => k <= o.x);
			answers.push(v ?? null);
		}
	}
	return { keys: [...s].sort((a, b) => a - b), answers };
}
