/**
 * Demo of the Lexicographic Enumeration page (array-pointers engine): kth_permutation and permutation_rank
 * of templates/combinatorics/permutation-rank.cpp. The input is one CSES Permutation Order query:
 * "1 n k" (the k-th permutation, k 1-based as the judge gives it) or "2 n p1 .. pn" (the rank of p).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/combinatorics/permutation-rank.cpp?raw';
import { extractBlock, lineOf, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { ApFrame } from '../engines/array-pointers/types';

export const PERM_CODE = `${extractBlock(template, 'vector<int> kth_permutation(')}\n\n${extractBlock(template, 'long long permutation_rank(')}`;

export type Query = { type: 1; n: number; k: number } | { type: 2; n: number; p: number[] };
/** Worked example: the 15th permutation of 1..4 (rank 14) is 3 2 1 4. */
export const EXAMPLE: Query = { type: 1, n: 4, k: 15 };
/** Rank example: the CSES sample 2 4 5 3 1 is the 42nd permutation of 1..5. */
export const RANK_EXAMPLE: Query = { type: 2, n: 5, p: [2, 4, 5, 3, 1] };

export const fact = (m: number) => {
	let f = 1;
	for (let i = 2; i <= m; i++) f *= i;
	return f;
};

export function kthPermutation(n: number, r: number): number[] {
	let m = 1;
	while (m < n && fact(m) <= r) m++;
	const p: number[] = [];
	for (let i = 0; i < n - m; i++) p.push(i + 1);
	const rest: number[] = [];
	for (let v = n - m + 1; v <= n; v++) rest.push(v);
	for (let i = n - m; i < n; i++) {
		const block = fact(n - 1 - i);
		const d = Math.floor(r / block);
		r %= block;
		p.push(rest[d]);
		rest.splice(d, 1);
	}
	return p;
}

export function permutationRank(p: number[]): number {
	const n = p.length;
	let r = 0;
	for (let i = 0; i < n; i++) {
		let smaller = 0;
		for (let j = i + 1; j < n; j++) if (p[j] < p[i]) smaller++;
		r += smaller * fact(n - 1 - i);
	}
	return r;
}

/** Brute force: all permutations of 1..n in lexicographic order. */
export function allPermutations(n: number): number[][] {
	const out: number[][] = [];
	const rec = (cur: number[], used: boolean[]) => {
		if (cur.length === n) return void out.push([...cur]);
		for (let v = 1; v <= n; v++)
			if (!used[v]) {
				used[v] = true;
				rec([...cur, v], used);
				used[v] = false;
			}
	};
	rec([], []);
	return out;
}

const text = {
	en: { p: 'p (the answer, position 0 first)', free: 'free values (one block each)', given: 'p (given)' },
	vi: { p: 'p (kết quả, vị trí 0 đầu tiên)', free: 'giá trị còn trống (mỗi giá trị một khối)', given: 'p (cho trước)' },
} satisfies Record<Lang, Record<string, string>>;

export const messages: Messages = {
	en: {
		start: 'The judge asks for k = {k}; ranks in the template are 0-based, so r = k − 1 = {r}. There are {n}! = {total} permutations of 1..{n}.',
		prefix: 'r = {r} < {m}! = {mf}: only the last {m} positions can move, so p starts with 1..{fixed} unchanged.',
		choose: 'Position {i}: each free value leads a block of {n1}! = {block} permutations. d = r / block = {r} / {block} = {d}: skip {d} whole block(s), take the value {v}.',
		place: 'p[{i}] = {v}; the rank inside its block is r % block = {r}. The value {v} is no longer free.',
		doneK: 'The {k}-th permutation of 1..{n} is {perm}.',
		startRank: 'Find the rank of {perm}: before it come all permutations that are smaller at the first position where they differ.',
		count: 'Position {i}: p[{i}] = {v}, and {smaller} free value(s) are smaller ({list}). Each leads a block of {n1}! = {block} smaller permutations: r += {smaller} · {block} = {add}, r = {r}.',
		doneRank: 'r = {r} permutations come before it (0-based rank); the judge wants k = r + 1 = {k}.',
	},
	vi: {
		start: 'Đề hỏi k = {k}; hạng trong template đánh số từ 0, nên r = k − 1 = {r}. Có {n}! = {total} hoán vị của 1..{n}.',
		prefix: 'r = {r} < {m}! = {mf}: chỉ {m} vị trí cuối có thể đổi, nên p bắt đầu bằng 1..{fixed} giữ nguyên.',
		choose: 'Vị trí {i}: mỗi giá trị còn trống dẫn đầu một khối {n1}! = {block} hoán vị. d = r / block = {r} / {block} = {d}: bỏ qua {d} khối trọn vẹn, lấy giá trị {v}.',
		place: 'p[{i}] = {v}; hạng bên trong khối của nó là r % block = {r}. Giá trị {v} không còn trống.',
		doneK: 'Hoán vị thứ {k} của 1..{n} là {perm}.',
		startRank: 'Tìm hạng của {perm}: đứng trước nó là mọi hoán vị nhỏ hơn ở vị trí đầu tiên khác nhau.',
		count: 'Vị trí {i}: p[{i}] = {v}, và có {smaller} giá trị còn trống nhỏ hơn ({list}). Mỗi giá trị dẫn đầu một khối {n1}! = {block} hoán vị nhỏ hơn: r += {smaller} · {block} = {add}, r = {r}.',
		doneRank: 'Có r = {r} hoán vị đứng trước (hạng từ 0); đề cần k = r + 1 = {k}.',
	},
};

const errors: Messages = {
	en: {
		format: 'Write "1 n k" or "2 n p1 ... pn" with whole numbers.',
		n: 'n must be from 1 to 8.',
		k: 'k must be from 1 to n!.',
		perm: 'p must contain each of 1..n exactly once.',
	},
	vi: {
		format: 'Bạn hãy viết "1 n k" hoặc "2 n p1 ... pn" bằng các số nguyên.',
		n: 'n phải từ 1 đến 8.',
		k: 'k phải từ 1 đến n!.',
		perm: 'p phải chứa mỗi số 1..n đúng một lần.',
	},
};

export function parseQuery(raw: string): ParseResult<Query> {
	const t = raw.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (t.length < 3 || t.some((x) => !Number.isInteger(x))) return { ok: false, error: 'format' };
	const [type, n] = t;
	if (n < 1 || n > 8) return { ok: false, error: 'n' };
	if (type === 1) {
		if (t.length !== 3) return { ok: false, error: 'format' };
		if (t[2] < 1 || t[2] > fact(n)) return { ok: false, error: 'k' };
		return { ok: true, value: { type: 1, n, k: t[2] } };
	}
	if (type === 2) {
		const p = t.slice(2);
		if (p.length !== n || [...p].sort((x, y) => x - y).some((v, i) => v !== i + 1)) return { ok: false, error: 'perm' };
		return { ok: true, value: { type: 2, n, p } };
	}
	return { ok: false, error: 'format' };
}

export const formatQuery = (q: Query) => (q.type === 1 ? `1 ${q.n} ${q.k}` : `2 ${q.n} ${q.p.join(' ')}`);

export function* permSteps(q: Query, lang: Lang, code = PERM_CODE): Generator<Step<ApFrame>> {
	const t = text[lang];
	const L = {
		m: lineOf(code, 'while (m < n && fact_capped(m) <= r) ++m;'),
		prefix: lineOf(code, 'for (int i = 0; i < n - m; ++i) p[i] = i + 1;'),
		d: lineOf(code, 'int d = (int)(r / block);'),
		place: lineOf(code, 'p[i] = rest[d];'),
		retP: lineOf(code, 'return p;'),
		count: lineOf(code, 'r += smaller * fact_capped(n - 1 - i);'),
		start: lineOf(code, 'long long r = 0;'),
		retR: lineOf(code, 'return r;'),
	};
	const n = q.n;
	if (q.type === 1) {
		let r = q.k - 1;
		const p: (number | string)[] = Array(n).fill('·');
		let m = 1;
		while (m < n && fact(m) <= r) m++;
		const rest: number[] = [];
		const pMarks: Record<number, Mark | undefined> = {};
		const frame = (extra: { cur?: number; d?: number; block?: number; restMarks?: Record<number, Mark | undefined>; subs?: string[] }): ApFrame => ({
			rows: [
				{ title: t.p, values: [...p], marks: { ...pMarks, ...(extra.cur !== undefined ? { [extra.cur]: 'active' as Mark } : {}) }, pointers: extra.cur !== undefined ? [{ at: extra.cur, label: 'i', mark: 'active' }] : [] },
				{ title: t.free, values: [...rest], marks: extra.restMarks ?? {}, subs: extra.subs, indexBase: 0, empty: '—' },
			],
			stats: [
				{ label: 'r', value: r },
				...(extra.block !== undefined ? [{ label: 'block', value: extra.block }] : []),
				...(extra.d !== undefined ? [{ label: 'd', value: extra.d }] : []),
			],
		});
		for (let v = n - m + 1; v <= n; v++) rest.push(v);
		yield { state: frame({}), line: L.m, msg: 'start', vars: { k: q.k, r }, args: { n, total: fact(n) } };
		if (n - m > 0) {
			for (let i = 0; i < n - m; i++) {
				p[i] = i + 1;
				pMarks[i] = 'done';
			}
			yield { state: frame({}), line: L.prefix, msg: 'prefix', vars: { r, m }, args: { mf: fact(m), fixed: n - m } };
		}
		for (let i = n - m; i < n; i++) {
			const block = fact(n - 1 - i);
			const d = Math.floor(r / block);
			const restMarks: Record<number, Mark | undefined> = {};
			for (let x = 0; x < d; x++) restMarks[x] = 'muted';
			restMarks[d] = 'active';
			const subs = rest.map((_, x) => (block === 1 ? `${x}` : `${x * block}–${(x + 1) * block - 1}`));
			const v = rest[d];
			yield { state: frame({ cur: i, d, block, restMarks, subs }), line: L.d, msg: 'choose', vars: { i, r, block, d }, args: { n1: n - 1 - i, v } };
			r %= block;
			p[i] = v;
			pMarks[i] = 'done';
			rest.splice(d, 1);
			yield { state: frame({ cur: i, block }), line: L.place, msg: 'place', vars: { i, r }, args: { v } };
		}
		const fin = frame({});
		fin.rows[0].pointers = [];
		yield { state: fin, line: L.retP, msg: 'doneK', vars: { k: q.k }, args: { n, perm: p.join(' ') } };
		return;
	}
	const p = q.p;
	const rest = Array.from({ length: n }, (_, i) => i + 1);
	let r = 0;
	const frame = (cur?: number, restMarks: Record<number, Mark | undefined> = {}, block?: number): ApFrame => ({
		rows: [
			{ title: t.given, values: [...p], marks: Object.fromEntries(p.map((_, i) => [i, cur === undefined ? 'done' : i < cur ? 'done' : i === cur ? 'active' : undefined])), pointers: cur !== undefined ? [{ at: cur, label: 'i', mark: 'active' }] : [] },
			{ title: t.free, values: [...rest], marks: restMarks, empty: '—' },
		],
		stats: [{ label: 'r', value: r }, ...(block !== undefined ? [{ label: 'block', value: block }] : [])],
	});
	yield { state: frame(0), line: L.start, msg: 'startRank', vars: { r: 0 }, args: { perm: p.join(' ') } };
	for (let i = 0; i < n; i++) {
		const block = fact(n - 1 - i);
		const smallerVals = rest.filter((v) => v < p[i]);
		const smaller = smallerVals.length;
		r += smaller * block;
		const restMarks: Record<number, Mark | undefined> = {};
		rest.forEach((v, x) => (restMarks[x] = v < p[i] ? 'candidate' : v === p[i] ? 'active' : undefined));
		yield {
			state: frame(i, restMarks, block),
			line: L.count,
			msg: 'count',
			vars: { i, smaller, block, r },
			args: { v: p[i], n1: n - 1 - i, add: smaller * block, list: smaller ? smallerVals.join(', ') : '—' },
		};
		rest.splice(rest.indexOf(p[i]), 1);
	}
	yield { state: frame(), line: L.retR, msg: 'doneRank', vars: { r }, args: { k: r + 1 } };
}

export const permDemo: EngineDemo<Query, ApFrame> = {
	id: 'perm-order',
	code: PERM_CODE,
	messages,
	errors,
	fields: [{ key: 'q', label: { en: 'Query', vi: 'Truy vấn' }, hint: { en: '"1 n k" or "2 n p1 … pn", n ≤ 8', vi: '"1 n k" hoặc "2 n p1 … pn", n ≤ 8' } }],
	example: EXAMPLE,
	random: (rnd) => {
		const n = randInt(rnd, 3, 6);
		if (rnd() < 0.5) return { type: 1, n, k: randInt(rnd, 1, fact(n)) };
		const p = Array.from({ length: n }, (_, i) => i + 1);
		for (let i = n - 1; i > 0; i--) {
			const j = randInt(rnd, 0, i);
			[p[i], p[j]] = [p[j], p[i]];
		}
		return { type: 2, n, p };
	},
	format: (q) => ({ q: formatQuery(q) }),
	parse: (raw) => parseQuery(raw.q ?? ''),
	run: (q, lang) => permSteps(q, lang),
};
