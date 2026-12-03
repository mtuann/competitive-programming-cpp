/**
 * Model of the Mo's Algorithm page: process() of templates/data-structures/mos-algorithm.cpp with the add / remove of the
 * Powerful Array solution (power = sum of K_s^2 * s over the window), step by step: the block size, the sorted order,
 * then every single add / remove of the window and every answer. Positions are 0-based, queries inclusive, as in the
 * template. The plot draws every query as a point (x = l, y = r) joined in the order Mo answers them.
 */
import template from '../../../../../templates/data-structures/mos-algorithm.cpp?raw';
import solution from '../../../../../solutions/data-structures/mos-algorithm/powerfularray.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable, randInt, type Chip, type EngineDemo, type ParseResult } from '../kit/stepper/demo';

export const CODE = [extractBlock(template, 'long long process('), extractBlock(solution, 'auto add = [&]', 'mo.process(')].join('\n');
export const L = lineTable(CODE, {
	block: 'block = max(1,',
	sort: 'sort(queries.begin()',
	addL: 'add(--cur_l)',
	addR: 'add(++cur_r)',
	remL: 'remove(cur_l++)',
	remR: 'remove(cur_r--)',
	loop: 'for (const MoQuery &qu',
	out: 'output(qu.idx);',
	addFn: 'auto add = [&]',
	remFn: 'auto remove = [&]',
	ret: 'return moves;',
});
const L_ = L; // the generator below names the window ends L and R

export interface MoInput {
	a: number[];
	/** 0-based inclusive [l, r] */
	qs: [number, number][];
}

export interface GNode {
	id: number;
	label: string;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
export interface MoFrame {
	a: number[];
	marks: Record<number, Mark | undefined>;
	window: [number, number] | null;
	blocks: { from: number; to: number; label: string }[];
	queries: Chip[];
	counts: Chip[];
	nodes: GNode[];
	edges: { from: number; to: number; mark?: Mark }[];
	stats: { label: string; value: string | number; mark?: Mark }[];
	legend: { mark: Mark; label: string }[];
	result?: { answers: number[]; moves: number; inputMoves: number; order: number[]; block: number };
}

const T_ = {
	en: {
		block: 'block',
		power: 'power',
		moves: 'moves',
		L: { active: 'just added / current query', bad: 'just removed', range: 'the window [L, R]', done: 'answered', candidate: 'waiting' },
	},
	vi: {
		block: 'khối',
		power: 'power',
		moves: 'số bước',
		L: { active: 'vừa thêm / truy vấn đang xử lý', bad: 'vừa bỏ ra', range: 'cửa sổ [L, R]', done: 'đã trả lời', candidate: 'đang chờ' },
	},
} as const;

export const messages: Messages = {
	en: {
		start: 'n = {n}, q = {q}: block size B = max(1, ⌊n / √q⌋) = {B}. Sort the queries by the block of l (l / B), then by r: increasing in even blocks, decreasing in odd blocks.',
		sorted: 'Mo order: {order}. Answered in input order the window would move {inMoves} steps; in this order it moves {moMoves}.',
		target: 'Query #{i} = [{l}, {r}] (block {b}): move the window from {from} to it, extending first, then shrinking.',
		addL: 'Extend left: add a[{i}] = {v}. K_{v}: {k0} → {k1}, so power += (2·{k0} + 1)·{v} = {d}: power = {p}.',
		addR: 'Extend right: add a[{i}] = {v}. K_{v}: {k0} → {k1}, so power += (2·{k0} + 1)·{v} = {d}: power = {p}.',
		remL: 'Shrink left: remove a[{i}] = {v}. K_{v}: {k0} → {k1}, so power −= (2·{k1} + 1)·{v} = {d}: power = {p}.',
		remR: 'Shrink right: remove a[{i}] = {v}. K_{v}: {k0} → {k1}, so power −= (2·{k1} + 1)·{v} = {d}: power = {p}.',
		answer: 'The window is exactly [{l}, {r}]: the answer of query #{i} is power = {p}.',
		done: 'Done: {moves} add/remove calls in total. Answers in input order: {ans}.',
	},
	vi: {
		start: 'n = {n}, q = {q}: kích thước khối B = max(1, ⌊n / √q⌋) = {B}. Sắp xếp truy vấn theo khối của l (l / B), rồi theo r: tăng dần ở khối chẵn, giảm dần ở khối lẻ.',
		sorted: 'Thứ tự Mo: {order}. Nếu trả lời theo thứ tự đầu vào, cửa sổ phải dời {inMoves} bước; theo thứ tự này chỉ {moMoves} bước.',
		target: 'Truy vấn #{i} = [{l}, {r}] (khối {b}): dời cửa sổ từ {from} tới nó, mở rộng trước, thu hẹp sau.',
		addL: 'Mở rộng bên trái: thêm a[{i}] = {v}. K_{v}: {k0} → {k1}, nên power += (2·{k0} + 1)·{v} = {d}: power = {p}.',
		addR: 'Mở rộng bên phải: thêm a[{i}] = {v}. K_{v}: {k0} → {k1}, nên power += (2·{k0} + 1)·{v} = {d}: power = {p}.',
		remL: 'Thu hẹp bên trái: bỏ a[{i}] = {v}. K_{v}: {k0} → {k1}, nên power −= (2·{k1} + 1)·{v} = {d}: power = {p}.',
		remR: 'Thu hẹp bên phải: bỏ a[{i}] = {v}. K_{v}: {k0} → {k1}, nên power −= (2·{k1} + 1)·{v} = {d}: power = {p}.',
		answer: 'Cửa sổ đúng bằng [{l}, {r}]: đáp án của truy vấn #{i} là power = {p}.',
		done: 'Xong: tổng cộng {moves} lần gọi add/remove. Đáp án theo thứ tự đầu vào: {ans}.',
	},
};

export const errors: Messages = {
	en: {
		a: 'Array: 2 to 12 integers from 1 to 9.',
		qs: 'Queries: 1 to 6, separated by ";", each "l r" with 0 ≤ l ≤ r < n (0-based).',
	},
	vi: {
		a: 'Mảng: 2 đến 12 số nguyên từ 1 đến 9.',
		qs: 'Truy vấn: 1 đến 6, cách nhau bởi ";", mỗi truy vấn "l r" với 0 ≤ l ≤ r < n (đánh số từ 0).',
	},
};

export const blockSize = (n: number, q: number) => Math.max(1, Math.floor(n / Math.sqrt(Math.max(1, q))));

/** The order of the template's comparator (the example avoids ties, so std::sort and this agree). */
export function moOrder(input: MoInput): number[] {
	const B = blockSize(input.a.length, input.qs.length);
	const idx = input.qs.map((_, i) => i);
	return idx.sort((x, y) => {
		const [lx, rx] = input.qs[x];
		const [ly, ry] = input.qs[y];
		const bx = Math.floor(lx / B);
		const by = Math.floor(ly / B);
		if (bx !== by) return bx - by;
		if (rx !== ry) return bx & 1 ? ry - rx : rx - ry;
		return x - y;
	});
}

/** Number of add/remove calls when the window visits the queries in this order (starting from the empty window). */
export function movesFor(qs: [number, number][], order: number[]): number {
	// each end moves straight to its target (extending first only changes the order of the calls)
	let L = 0;
	let R = -1;
	let m = 0;
	for (const i of order) {
		const [l, r] = qs[i];
		m += Math.abs(L - l) + Math.abs(R - r);
		L = l;
		R = r;
	}
	return m;
}

export function brutePower(input: MoInput): number[] {
	return input.qs.map(([l, r]) => {
		const k = new Map<number, number>();
		for (let i = l; i <= r; i += 1) k.set(input.a[i], (k.get(input.a[i]) ?? 0) + 1);
		let p = 0;
		for (const [s, c] of k) p += c * c * s;
		return p;
	});
}

export function* moSteps(input: MoInput, lang: Lang): Generator<Step<MoFrame>> {
	const t = T_[lang];
	const { a, qs } = input;
	const n = a.length;
	const q = qs.length;
	const B = blockSize(n, q);
	const order = moOrder(input);
	const ans: (number | null)[] = qs.map(() => null);
	const cnt = new Map<number, number>();
	let power = 0;
	let moves = 0;
	let L = 0;
	let R = -1;
	let cur = -1;
	const inputMoves = movesFor(qs, qs.map((_, i) => i));
	const moMoves = movesFor(qs, order);
	const qText = (i: number) => `#${i} [${qs[i][0]}, ${qs[i][1]}]`;

	const frame = (marks: Record<number, Mark | undefined> = {}): MoFrame => {
		const blocks = [];
		for (let s = 0, b = 0; s < n; s += B, b += 1) blocks.push({ from: s, to: Math.min(n - 1, s + B - 1), label: `${t.block} ${b}` });
		const span = Math.max(1, n - 1);
		const nodes: GNode[] = order.map((qi) => ({
			id: qi,
			label: `#${qi}`,
			x: qs[qi][0] / span,
			y: qs[qi][1] / span,
			sub: `${qs[qi][0]},${qs[qi][1]}`,
			mark: qi === cur ? 'active' : ans[qi] !== null ? 'done' : 'candidate',
		}));
		const edges = order.slice(1).map((qi, k) => ({ from: order[k], to: qi, mark: ans[qi] !== null || qi === cur ? ('visited' as Mark) : undefined }));
		return {
			a: [...a],
			marks,
			window: L <= R ? [L, R] : null,
			blocks,
			queries: order.map((qi) => ({
				text: `[${qs[qi][0]}, ${qs[qi][1]}]`,
				sub: `#${qi} · ${t.block} ${Math.floor(qs[qi][0] / B)}${ans[qi] !== null ? ` → ${ans[qi]}` : ''}`,
				mark: qi === cur ? 'active' : ans[qi] !== null ? 'done' : 'candidate',
			})),
			counts: [...cnt.entries()]
				.filter(([, c]) => c > 0)
				.sort((x, y) => x[0] - y[0])
				.map(([s, c]) => ({ text: `s = ${s}`, sub: `K = ${c}` })),
			nodes,
			edges,
			stats: [
				{ label: 'B', value: B },
				{ label: 'L', value: L },
				{ label: 'R', value: R },
				{ label: t.power, value: power, mark: 'active' },
				{ label: t.moves, value: moves },
			],
			legend: [
				{ mark: 'range', label: t.L.range },
				{ mark: 'active', label: t.L.active },
				{ mark: 'bad', label: t.L.bad },
				{ mark: 'done', label: t.L.done },
				{ mark: 'candidate', label: t.L.candidate },
			],
		};
	};
	const vars = () => ({ L, R, power, moves });

	yield { state: frame(), line: L_.block, msg: 'start', args: { n, q, B }, vars: { B } };
	yield { state: frame(), line: L_.sort, msg: 'sorted', args: { order: order.map((i) => `#${i}`).join(', '), inMoves: inputMoves, moMoves } };

	const add = (i: number) => {
		const v = a[i];
		const k0 = cnt.get(v) ?? 0;
		const d = (2 * k0 + 1) * v;
		power += d;
		cnt.set(v, k0 + 1);
		moves += 1;
		return { i, v, k0, k1: k0 + 1, d, p: power };
	};
	const remove = (i: number) => {
		const v = a[i];
		const k0 = cnt.get(v) ?? 0;
		const d = (2 * (k0 - 1) + 1) * v;
		power -= d;
		cnt.set(v, k0 - 1);
		moves += 1;
		return { i, v, k0, k1: k0 - 1, d, p: power };
	};

	for (const qi of order) {
		const [l, r] = qs[qi];
		cur = qi;
		yield { state: frame(), line: L_.loop, msg: 'target', args: { i: qi, l, r, b: Math.floor(l / B), from: L <= R ? `[${L}, ${R}]` : '∅' }, vars: vars() };
		while (L > l) {
			L -= 1;
			const s = add(L);
			yield { state: frame({ [L]: 'active' }), line: L_.addL, msg: 'addL', args: s, vars: vars() };
		}
		while (R < r) {
			R += 1;
			const s = add(R);
			yield { state: frame({ [R]: 'active' }), line: L_.addR, msg: 'addR', args: s, vars: vars() };
		}
		while (L < l) {
			const s = remove(L);
			L += 1;
			yield { state: frame({ [L - 1]: 'bad' }), line: L_.remL, msg: 'remL', args: s, vars: vars() };
		}
		while (R > r) {
			const s = remove(R);
			R -= 1;
			yield { state: frame({ [R + 1]: 'bad' }), line: L_.remR, msg: 'remR', args: s, vars: vars() };
		}
		ans[qi] = power;
		yield { state: frame(), line: L_.out, msg: 'answer', args: { i: qi, l, r, p: power }, vars: vars() };
	}
	cur = -1;
	const last = frame();
	last.result = { answers: ans as number[], moves, inputMoves, order, block: B };
	yield { state: last, line: L_.ret, msg: 'done', args: { moves, ans: (ans as number[]).join(', ') }, vars: vars() };
}

/** Sample 2 of CF 86D (0-based) with six queries in two blocks of size 3. */
export const EXAMPLE: MoInput = {
	a: [1, 1, 2, 2, 1, 3, 1, 1],
	qs: [
		[1, 6],
		[0, 5],
		[4, 7],
		[2, 3],
		[5, 6],
		[0, 2],
	],
};

export function parseInput(rawA: string, rawQ: string): MoInput | 'a' | 'qs' {
	const at = rawA.split(/[\s,]+/).filter(Boolean);
	if (at.length < 2 || at.length > 12 || at.some((x) => !/^[1-9]$/.test(x))) return 'a';
	const a = at.map(Number);
	const parts = rawQ.split(/[;\n]+/).map((x) => x.trim()).filter(Boolean);
	if (parts.length < 1 || parts.length > 6) return 'qs';
	const qs: [number, number][] = [];
	for (const p of parts) {
		const m = /^(\d+)\s*[\s,]\s*(\d+)$/.exec(p);
		if (!m) return 'qs';
		const l = Number(m[1]);
		const r = Number(m[2]);
		if (l > r || r >= a.length) return 'qs';
		qs.push([l, r]);
	}
	return { a, qs };
}

export const moDemo: EngineDemo<MoInput, MoFrame> = {
	id: 'mo',
	code: CODE,
	messages,
	errors,
	fields: [
		{ key: 'a', label: { en: 'array', vi: 'mảng' }, hint: { en: '2 to 12 values from 1 to 9', vi: '2 đến 12 giá trị từ 1 đến 9' } },
		{ key: 'qs', label: { en: 'queries (0-based)', vi: 'truy vấn (đánh số từ 0)' }, hint: { en: '"l r" separated by ;', vi: '"l r" cách nhau bởi ;' } },
	],
	example: EXAMPLE,
	random(rnd) {
		const n = randInt(rnd, 6, 12);
		const a = Array.from({ length: n }, () => randInt(rnd, 1, 4));
		const q = randInt(rnd, 3, 6);
		const qs: [number, number][] = [];
		for (let i = 0; i < q; i += 1) {
			const x = randInt(rnd, 0, n - 1);
			const y = randInt(rnd, 0, n - 1);
			qs.push([Math.min(x, y), Math.max(x, y)]);
		}
		return { a, qs };
	},
	format: (input) => ({ a: input.a.join(' '), qs: input.qs.map(([l, r]) => `${l} ${r}`).join('; ') }),
	parse(raw): ParseResult<MoInput> {
		const r = parseInput(raw.a ?? '', raw.qs ?? '');
		return typeof r === 'string' ? { ok: false, error: r } : { ok: true, value: r };
	},
	run: moSteps,
};
