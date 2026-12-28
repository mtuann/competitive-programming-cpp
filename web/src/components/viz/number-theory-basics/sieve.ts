/**
 * Visualizer of the number-theory-basics page (array-pointers engine): build_spf(n) cell by cell, then
 * count_divisors(x) for a few queries by peeling spf[x]. The code panel is cut from
 * templates/math/number-theory-basics.cpp, so the highlighted line is the template's own line.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/number-theory-basics.cpp?raw';
import { extractBlock, lineFinder, parseIntList, randInt, type EngineDemo } from '../kit/stepper/demo';
import { apErrors } from '../engines/array-pointers/labels';
import type { ApFrame } from '../engines/array-pointers/types';
import { EXAMPLE_N, EXAMPLE_QUERIES, factorText, type Factor } from './ntb';

export const SIEVE_CODE = [
	extractBlock(template, 'vector<int> build_spf(int n) {'),
	extractBlock(template, 'vector<pair<int, int>> factorize_with_spf('),
	extractBlock(template, 'long long count_divisors('),
].join('\n\n');

export interface SieveInput {
	n: number;
	xs: number[];
}

const T = {
	en: { spf: 'spf[x] for x = 2..n', factors: 'factors found', none: 'none yet', prime: 'prime (spf[x] = x)', comp: 'composite, spf set', cur: 'cell being processed', chain: 'x and its peeled values' },
	vi: { spf: 'spf[x] với x = 2..n', factors: 'thừa số đã tìm', none: 'chưa có', prime: 'số nguyên tố (spf[x] = x)', comp: 'hợp số, đã có spf', cur: 'ô đang xử lý', chain: 'x và các giá trị sau khi chia' },
} satisfies Record<Lang, Record<string, string>>;

export const sieveMessages: Messages = {
	en: {
		init: 'spf has n + 1 = {size} cells, all 0. Cells 2..{n} are drawn; 0 means "no prime factor found yet".',
		primeMark: 'i = {i} is prime and {i}·{i} = {sq} ≤ {n}: mark its multiples from {sq} on.',
		primeLate: 'i = {i} is prime, but {i}·{i} = {sq} > {n}: every composite up to {n} already has its spf. No loop.',
		set: 'j = {j}: spf[{j}] was 0, so {i} is the first (smallest) prime that divides {j}. Set spf[{j}] = {i}.',
		keep: 'j = {j}: spf[{j}] = {old} already, a smaller prime. Keep it: the table stores the smallest prime factor.',
		skip: 'i = {i}: spf[{i}] = {old} ≠ 0, so {i} is composite. Its multiples were already marked by {old}: skip.',
		built: 'The table is built: the green cells (spf[x] = x) are the primes up to {n}.',
		query: 'Query x = {x}: count its divisors. Start with result = 1.',
		peel: 'p = spf[{x}] = {p}. Divide while p divides x: {x} → {rest}, cnt = {e}. Record {p}^{e}.',
		answer: 'x = 1: done. {x} = {text}, so τ({x}) = {prod} = {tau}.',
		one: 'x = 1 has no prime factor: the loop does not run and τ(1) = 1.',
	},
	vi: {
		init: 'spf có n + 1 = {size} ô, tất cả bằng 0. Hình vẽ các ô 2..{n}; 0 nghĩa là "chưa tìm thấy ước nguyên tố nào".',
		primeMark: 'i = {i} là số nguyên tố và {i}·{i} = {sq} ≤ {n}: đánh dấu các bội của nó từ {sq} trở đi.',
		primeLate: 'i = {i} là số nguyên tố, nhưng {i}·{i} = {sq} > {n}: mọi hợp số đến {n} đã có spf. Không cần vòng lặp.',
		set: 'j = {j}: spf[{j}] đang bằng 0, nên {i} là số nguyên tố đầu tiên (nhỏ nhất) là ước của {j}. Gán spf[{j}] = {i}.',
		keep: 'j = {j}: spf[{j}] = {old} rồi, một số nguyên tố nhỏ hơn. Giữ nguyên: bảng lưu ước nguyên tố nhỏ nhất.',
		skip: 'i = {i}: spf[{i}] = {old} ≠ 0, nên {i} là hợp số. Các bội của nó đã được {old} đánh dấu: bỏ qua.',
		built: 'Bảng đã xong: các ô xanh lá (spf[x] = x) là các số nguyên tố đến {n}.',
		query: 'Truy vấn x = {x}: đếm số ước. Bắt đầu với result = 1.',
		peel: 'p = spf[{x}] = {p}. Chia khi p còn là ước của x: {x} → {rest}, cnt = {e}. Ghi {p}^{e}.',
		answer: 'x = 1: xong. {x} = {text}, nên τ({x}) = {prod} = {tau}.',
		one: 'x = 1 không có ước nguyên tố: vòng lặp không chạy và τ(1) = 1.',
	},
};

export function* sieve({ n, xs }: SieveInput, lang: Lang, code = SIEVE_CODE): Generator<Step<ApFrame>> {
	const line = lineFinder(code);
	const t = T[lang];
	const L = {
		init: line('vector<int> spf(n + 1, 0);'),
		prime: line('spf[i] = i;'),
		guard: line('if (1LL * i * i <= n)'),
		test: line('if (spf[j] == 0)'),
		set: line('spf[j] = i;'),
		outer: line('if (spf[i] == 0)'),
		ret: line('return spf;'),
		start: line('long long result = 1;'),
		push: line('factors.push_back({p, cnt});'),
		mult: line('result *= e + 1;'),
	};
	const spf = Array<number>(n + 1).fill(0);
	const cells = () => spf.slice(2);
	const legend = [
		{ mark: 'active' as Mark, label: t.cur },
		{ mark: 'done' as Mark, label: t.prime },
		{ mark: 'visited' as Mark, label: t.comp },
	];
	const baseMarks = () => {
		const m: Record<number, Mark | undefined> = {};
		for (let x = 2; x <= n; x++) if (spf[x] !== 0) m[x - 2] = spf[x] === x ? 'done' : 'visited';
		return m;
	};
	const buildFrame = (active: number[], ptrs: { at: number; label: string }[], extra: { arcFrom?: number; arcTo?: number } = {}): ApFrame => {
		const marks = baseMarks();
		for (const a of active) marks[a - 2] = 'active';
		return {
			rows: [
				{
					title: t.spf,
					values: cells(),
					marks,
					indexBase: 2,
					pointers: ptrs.map((p) => ({ at: p.at - 2, label: p.label, mark: 'active' as Mark })),
					arcs: extra.arcFrom !== undefined ? [{ from: extra.arcFrom - 2, to: extra.arcTo! - 2, label: `+${extra.arcTo! - extra.arcFrom}`, mark: 'active' as Mark }] : undefined,
				},
			],
			legend,
		};
	};

	yield { state: buildFrame([], []), line: L.init, msg: 'init', vars: { n }, args: { size: n + 1 } };
	for (let i = 2; i <= n; i++) {
		if (spf[i] !== 0) {
			yield { state: buildFrame([i], [{ at: i, label: 'i' }]), line: L.outer, msg: 'skip', vars: { i, 'spf[i]': spf[i] }, args: { old: spf[i] } };
			continue;
		}
		spf[i] = i;
		const sq = i * i;
		yield {
			state: buildFrame([i], [{ at: i, label: 'i' }]),
			line: sq <= n ? L.guard : L.prime,
			msg: sq <= n ? 'primeMark' : 'primeLate',
			vars: { i, 'spf[i]': i },
			args: { sq, n },
		};
		if (sq > n) continue;
		for (let j = sq; j <= n; j += i) {
			const old = spf[j];
			if (old === 0) spf[j] = i;
			yield {
				state: buildFrame([j], [{ at: i, label: 'i' }, { at: j, label: 'j' }], j > sq ? { arcFrom: j - i, arcTo: j } : {}),
				line: old === 0 ? L.set : L.test,
				msg: old === 0 ? 'set' : 'keep',
				vars: { i, j, 'spf[j]': spf[j] },
				args: { old },
			};
		}
	}
	yield { state: buildFrame([], []), line: L.ret, msg: 'built', vars: { n } };

	for (const x0 of xs) {
		const factors: Factor[] = [];
		const chain: number[] = [x0];
		const qFrame = (cur: number): ApFrame => {
			const marks: Record<number, Mark | undefined> = {};
			for (let x = 2; x <= n; x++) marks[x - 2] = 'muted';
			for (const c of chain) if (c >= 2) marks[c - 2] = 'visited';
			if (cur >= 2) marks[cur - 2] = 'active';
			const arcs = [];
			for (let k = 0; k + 1 < chain.length; k++) if (chain[k + 1] >= 2) arcs.push({ from: chain[k] - 2, to: chain[k + 1] - 2, label: `÷${chain[k] / chain[k + 1]}`, mark: 'visited' as Mark });
			return {
				rows: [{ title: t.spf, values: cells(), marks, indexBase: 2, pointers: cur >= 2 ? [{ at: cur - 2, label: 'x', mark: 'active' as Mark }] : [], arcs }],
				stats: [
					{ label: 'x', value: cur },
					{ label: 'result', value: factors.reduce((s, [, e]) => s * (e + 1), 1) },
				],
				panels: [{ title: t.factors, items: factors.map(([p, e]) => ({ text: `${p}^${e}`, mark: 'done' as Mark })), empty: t.none }],
				legend: [
					{ mark: 'active', label: t.cur },
					{ mark: 'visited', label: t.chain },
					{ mark: 'muted', label: lang === 'en' ? 'not used by this query' : 'không dùng ở truy vấn này' },
				],
			};
		};
		yield { state: qFrame(x0), line: L.start, msg: x0 === 1 ? 'one' : 'query', vars: { x: x0 }, args: {} };
		let x = x0;
		while (x > 1) {
			const p = spf[x];
			const before = x;
			let e = 0;
			while (x % p === 0) {
				x /= p;
				e++;
			}
			factors.push([p, e]);
			chain.push(x);
			yield { state: qFrame(x), line: L.push, msg: 'peel', vars: { x, p, cnt: e }, args: { x: before, rest: x, e, p } };
		}
		if (x0 > 1) {
			const tau = factors.reduce((s, [, e]) => s * (e + 1), 1);
			yield {
				state: qFrame(1),
				line: L.mult,
				msg: 'answer',
				vars: { x: 1, result: tau },
				args: { x: x0, text: factorText(factors), prod: factors.map(([, e]) => `(${e}+1)`).join('·'), tau },
			};
		}
	}
}

export const sieveDemo: EngineDemo<SieveInput, ApFrame> = {
	id: 'spf-sieve',
	code: SIEVE_CODE,
	messages: sieveMessages,
	errors: {
		en: { ...apErrors.en, n: 'n must be a whole number from 2 to 20.', xs: 'Give 1 to 3 queries x with 1 ≤ x ≤ n.' },
		vi: { ...apErrors.vi, n: 'n phải là số nguyên từ 2 đến 20.', xs: 'Bạn cần nhập 1 đến 3 truy vấn x với 1 ≤ x ≤ n.' },
	},
	fields: [
		{ key: 'n', label: { en: 'n', vi: 'n' }, hint: { en: '2–20', vi: '2–20' }, size: 'narrow' },
		{ key: 'xs', label: { en: 'Queries x', vi: 'Truy vấn x' }, hint: { en: '1–3 values, 1 ≤ x ≤ n', vi: '1–3 giá trị, 1 ≤ x ≤ n' } },
	],
	example: { n: EXAMPLE_N, xs: EXAMPLE_QUERIES },
	random: (rnd) => {
		const n = randInt(rnd, 10, 20);
		return { n, xs: Array.from({ length: randInt(rnd, 1, 3) }, () => randInt(rnd, 2, n)) };
	},
	format: ({ n, xs }) => ({ n: String(n), xs: xs.join(' ') }),
	parse: (raw) => {
		const n = Number((raw.n ?? '').trim());
		if (!Number.isInteger(n) || n < 2 || n > 20) return { ok: false, error: 'n' };
		const xs = parseIntList(raw.xs ?? '', { min: 1, max: n, maxCount: 3 });
		if (!xs.ok) return { ok: false, error: 'xs' };
		return { ok: true, value: { n, xs: xs.value } };
	},
	run: (input, lang) => sieve(input, lang),
};
