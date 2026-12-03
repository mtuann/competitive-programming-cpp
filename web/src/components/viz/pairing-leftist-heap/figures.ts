/**
 * Static figures of the Pairing Heap / Leftist Heap page (EN and VI): the overview (two leftist heaps and
 * their meld), the step indices of the worked example shown with LeftistFrame, the counterexample without
 * the child swap, and the two passes of a pairing-heap pop. Every number printed on the page is asserted in
 * leftist.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { BIG_MELD, drawForest, EXAMPLE, Forest, heapSteps, type HeapFrame, type HeapInput } from './leftist';

/** The forest after the first `k` operations of an input. */
export function forestAfter(input: HeapInput, k: number) {
	const f = new Forest(input.keys);
	for (const op of input.ops.slice(0, k)) {
		if (op.t === 1) f.meld(op.x, op.y);
		else f.pop(op.x);
	}
	return f;
}

function spineMarks(f: Forest, roots: number[], mark: Mark) {
	const m: Record<number, Mark> = {};
	for (const r of roots) for (let v = r; v; v = f.rc[v]) m[v] = mark;
	return m;
}

const OV = {
	en: { before: 'Before: two leftist heaps (right spines in blue)', after: 'After meld: one leftist heap', spine: 'right spine', root: 'root after the meld' },
	vi: { before: 'Trước: hai leftist heap (xương sống phải màu xanh)', after: 'Sau khi trộn: một leftist heap', spine: 'xương sống phải', root: 'gốc sau khi trộn' },
} satisfies Record<Lang, Record<string, string>>;

/** Overview: the two heaps of the worked example before the meld, and the result, with their right spines. */
export function overview(lang: Lang): { before: HeapFrame; after: HeapFrame; legend: { mark: Mark; label: string }[] } {
	const a = forestAfter(EXAMPLE, BIG_MELD);
	const b = forestAfter(EXAMPLE, BIG_MELD + 1);
	const rootsA = [a.rootOf(1), a.rootOf(5)];
	const rootB = b.rootOf(1);
	const before = drawForest(a, lang, spineMarks(a, rootsA, 'visited'), [], []);
	const after = drawForest(b, lang, { ...spineMarks(b, [rootB], 'visited'), [rootB]: 'done' }, [], []);
	before.title = OV[lang].before;
	after.title = OV[lang].after;
	return { before, after, legend: [{ mark: 'visited', label: OV[lang].spine }, { mark: 'done', label: OV[lang].root }] };
}

/** Numbers of the overview, for the text and the test. */
export function overviewNumbers() {
	const a = forestAfter(EXAMPLE, BIG_MELD);
	const b = forestAfter(EXAMPLE, BIG_MELD + 1);
	const r1 = a.rootOf(1);
	const r2 = a.rootOf(5);
	const r = b.rootOf(1);
	return { rootA: r1, rootB: r2, distA: a.dist[r1], distB: a.dist[r2], spineA: a.rightSpine(r1), spineB: a.rightSpine(r2), root: r, dist: b.dist[r], spine: b.rightSpine(r) };
}

/** Indices (into the steps of EXAMPLE) of the step figures of the worked example. */
export function stepIndex() {
	const steps = collect(heapSteps(EXAMPLE, 'en'));
	// the steps of the big meld start at the first meld.roots whose roots are #1 and #5
	const start = steps.findIndex((s) => s.msg === 'meld.roots' && s.vars?.x === 1 && s.vars?.y === 5);
	const find = (msg: string, x: number, from = start) => steps.findIndex((s, i) => i >= from && s.msg === msg && s.vars?.x === x);
	return {
		total: steps.length,
		start,
		down1: find('m.down', 1),
		down5: find('m.down', 5),
		null3: find('m.downnull', 3),
		swap5: find('m.swapkids', 5),
		swap1: find('m.swapkids', 1),
		meldDone: steps.findIndex((s, i) => i > start && s.msg === 'meld.done'),
		pop1: steps.findIndex((s) => s.msg === 'pop.done'),
	};
}

/**
 * Counterexample: items 1..n with decreasing keys n..1 melded one by one (each new item becomes the root),
 * with and without the child swap; `calls` = merge calls of one more meld with a key larger than all.
 */
export function chain(n: number, swapKids: boolean) {
	const keys = [...Array.from({ length: n }, (_, i) => n - i), n + 1];
	const f = new Forest(keys);
	let calls = 0;
	const merge = (x: number, y: number): number => {
		calls++;
		if (!x || !y) return x | y;
		if (f.before(y, x)) [x, y] = [y, x];
		f.rc[x] = merge(f.rc[x], y);
		if (swapKids && f.dist[f.lc[x]] < f.dist[f.rc[x]]) [f.lc[x], f.rc[x]] = [f.rc[x], f.lc[x]];
		f.dist[x] = f.dist[f.rc[x]] + 1;
		return x;
	};
	let root = 1;
	for (let i = 2; i <= n; i++) root = merge(root, i);
	const spine = f.rightSpine(root);
	const dist = f.dist[root];
	const shown = new Forest(keys.slice(0, n));
	shown.lc = f.lc.slice(0, n + 1);
	shown.rc = f.rc.slice(0, n + 1);
	shown.dist = f.dist.slice(0, n + 1);
	calls = 0;
	merge(root, n + 1);
	return { f: shown, root, spine, dist, calls };
}

const CE = {
	en: { ok: 'With the swap: keys 5, 4, 3, 2, 1 melded in order', bad: 'Without the swap: the same melds' },
	vi: { ok: 'Có đổi con: khóa 5, 4, 3, 2, 1 được trộn lần lượt', bad: 'Không đổi con: cùng các lần trộn' },
} satisfies Record<Lang, Record<string, string>>;

export function counterexample(lang: Lang) {
	const good = chain(5, true);
	const bad = chain(5, false);
	const g = drawForest(good.f, lang, spineMarks(good.f, [good.root], 'visited'), [], []);
	const b = drawForest(bad.f, lang, spineMarks(bad.f, [bad.root], 'bad'), [], []);
	g.title = CE[lang].ok;
	b.title = CE[lang].bad;
	return { good: g, bad: b };
}

// ---------------------------------------------------------------- pairing heap pop (two passes)

export interface PNode {
	id: string;
	parent: string | null;
	label: number;
	mark?: Mark;
}

/** Pairing heap as nested lists: [key, children (first = most recent)]. */
type PH = { k: number; ch: PH[] };
const link = (a: PH, b: PH): PH => (b.k < a.k ? link(b, a) : { k: a.k, ch: [b, ...a.ch] });

function draw(trees: PH[], mark: (t: PH, depth: number) => Mark | undefined): PNode[] {
	const out: PNode[] = [];
	let id = 0;
	const rec = (t: PH, parent: string | null, depth: number) => {
		const me = `p${id++}`;
		out.push({ id: me, parent, label: t.k, mark: mark(t, depth) });
		for (const c of t.ch) rec(c, me, depth + 1);
	};
	for (const t of trees) rec(t, null, 0);
	return out;
}

/** The page's pairing example: root 1 whose children (left to right) are 9 2 8 4 7 6. */
export const PAIRING_CHILDREN = [9, 2, 8, 4, 7, 6];

export function pairingPasses() {
	const kids: PH[] = PAIRING_CHILDREN.map((k) => ({ k, ch: [] }));
	const pass1: PH[] = [];
	for (let i = 0; i + 1 < kids.length; i += 2) pass1.push(link(kids[i], kids[i + 1]));
	if (kids.length % 2) pass1.push(kids[kids.length - 1]);
	let acc: PH | null = null;
	for (let i = pass1.length - 1; i >= 0; i--) acc = acc ? link(pass1[i], acc) : pass1[i];
	const before: PH = { k: 1, ch: kids };
	return {
		before: draw([before], (t, d) => (d === 0 ? 'bad' : undefined)),
		pass1: draw(pass1, (_, d) => (d === 0 ? 'candidate' : undefined)),
		pass2: draw([acc!], (_, d) => (d === 0 ? 'done' : undefined)),
		pass1Roots: pass1.map((t) => t.k),
		root: acc!.k,
		rootChildren: acc!.ch.map((t) => t.k),
	};
}
