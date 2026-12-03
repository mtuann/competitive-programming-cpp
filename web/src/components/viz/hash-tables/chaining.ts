/**
 * Demo for the Hash Tables page: separate chaining with the identity hash (what libstdc++'s
 * std::hash<long long> does), running the lines of templates/data-structures/chained-hash-map.cpp
 * (ChainedHashMap(m, false)) on the array-pointers engine: one row per bucket, the chain to its right.
 * The page's static figures pick steps of this same generator (figures.ts).
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/data-structures/chained-hash-map.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { ApFrame, ApRow } from '../engines/array-pointers/types';

export const CHAIN_CODE = extractBlock(template, 'struct ChainedHashMap');

export type OpKind = '+' | '?' | '-';
export interface Op {
	t: OpKind;
	k: number;
}
export interface ChainInput {
	m: number;
	ops: Op[];
}

/** The worked example: 5 buckets; 12, 7, 22, 17 share bucket 2; the 6th key triggers a rehash to 11. */
export const CHAIN_EXAMPLE: ChainInput = {
	m: 5,
	ops: [
		{ t: '+', k: 12 },
		{ t: '+', k: 7 },
		{ t: '+', k: 22 },
		{ t: '+', k: 3 },
		{ t: '+', k: 17 },
		{ t: '?', k: 22 },
		{ t: '?', k: 9 },
		{ t: '+', k: 8 },
		{ t: '-', k: 7 },
	],
};

export const MAX_M = 11;
export const MAX_OPS = 16;
export const MAX_INSERTS = 11;
export const MAX_KEY = 999;

/** The template's model, step-free: same bucket rule, same rehash rule (n + 1 > m -> 2m + 1), same erase. */
export class ChainModel {
	b: number[][];
	n = 0;
	rehashes: number[] = [];
	constructor(m: number) {
		this.b = Array.from({ length: m }, () => []);
	}
	get m() {
		return this.b.length;
	}
	bucket(k: number) {
		return k % this.b.length;
	}
	find(k: number) {
		return this.b[this.bucket(k)].includes(k);
	}
	assign(k: number) {
		if (this.find(k)) return;
		if (this.n + 1 > this.m) this.rehash(2 * this.m + 1);
		this.b[this.bucket(k)].push(k);
		this.n++;
	}
	erase(k: number) {
		const c = this.b[this.bucket(k)];
		const i = c.indexOf(k);
		if (i < 0) return false;
		c[i] = c[c.length - 1];
		c.pop();
		this.n--;
		return true;
	}
	rehash(m: number) {
		const old = this.b;
		this.b = Array.from({ length: m }, () => []);
		for (const c of old) for (const k of c) this.b[this.bucket(k)].push(k);
		this.rehashes.push(m);
	}
	longest() {
		return Math.max(...this.b.map((c) => c.length));
	}
}

const text = {
	en: { probe: 'key being processed', bucket: 'its bucket h(key) mod m', seen: 'compared, not equal', found: 'found / just stored', miss: 'not found', moved: 'moved by the rehash' },
	vi: { probe: 'khóa đang xét', bucket: 'thùng của nó h(key) mod m', seen: 'đã so sánh, khác khóa', found: 'tìm thấy / vừa lưu', miss: 'không tìm thấy', moved: 'được chuyển khi rehash' },
} satisfies Record<Lang, Record<string, string>>;

type CellMarks = Map<string, Mark>; // "bucket:pos" -> mark

function frameOf(b: number[][], lang: Lang, focus: { bucket?: number; bucketMark?: Mark; cells?: CellMarks; key?: number; all?: Mark } = {}): ApFrame {
	const t = text[lang];
	const rows: ApRow[] = b.map((chain, i) => {
		const marks: Record<number, Mark | undefined> = {};
		if (focus.bucket === i) marks[0] = focus.bucketMark ?? 'range';
		chain.forEach((_, p) => {
			const mk = focus.cells?.get(`${i}:${p}`) ?? focus.all;
			if (mk) marks[p + 1] = mk;
		});
		return {
			values: [`b${i}`, ...chain],
			subs: ['', ...chain.map((k) => `→${k * 10}`)],
			indexBase: null,
			marks,
		};
	});
	const n = b.reduce((s, c) => s + c.length, 0);
	const m = b.length;
	const legend: { mark: Mark; label: string }[] = [
		{ mark: 'range', label: t.bucket },
		{ mark: 'active', label: t.probe },
		{ mark: 'visited', label: t.seen },
		{ mark: 'done', label: t.found },
	];
	if (focus.bucketMark === 'bad') legend.push({ mark: 'bad', label: t.miss });
	if (focus.all === 'candidate') legend.push({ mark: 'candidate', label: t.moved });
	return {
		rows,
		stats: [
			{ label: 'key', value: focus.key ?? '—', mark: focus.key === undefined ? undefined : 'active' },
			{ label: 'n', value: n },
			{ label: 'm', value: m },
			{ label: 'n / m', value: (n / m).toFixed(2) },
		],
		legend,
	};
}

export function* chaining(input: ChainInput, lang: Lang, code = CHAIN_CODE): Generator<Step<ApFrame>> {
	const L = lineFinder(code);
	const line = {
		bucket: L('return h % b.size();'),
		cmp: L('if (kv.first == key) return &kv.second;'),
		none: L('return nullptr;'),
		found: L('*p = value;'),
		load: L('if (n + 1 > max_load * b.size())'),
		push: L('b[bucket(key)].push_back({key, value});'),
		ecmp: L('if (chain[i].first == key) {'),
		eswap: L('chain[i] = chain.back();'),
		efalse: L('return false;'),
		move: L('for (auto &kv : chain) b[bucket(kv.first)].push_back(kv);'),
	};
	const b: number[][] = Array.from({ length: input.m }, () => []);
	const snap = () => b.map((c) => [...c]);
	let n = 0;
	yield { state: frameOf(snap(), lang), line: line.bucket, msg: 'init', vars: { m: b.length, n } };

	// scan bucket i for k, yielding one step per comparison; returns the position or -1
	function* scan(k: number, i: number, cmpLine: number): Generator<Step<ApFrame>, number> {
		const chain = b[i];
		const cells: CellMarks = new Map();
		for (let p = 0; p < chain.length; p++) {
			cells.set(`${i}:${p}`, chain[p] === k ? 'done' : 'active');
			const hit = chain[p] === k;
			yield {
				state: frameOf(snap(), lang, { bucket: i, cells: new Map(cells), key: k }),
				line: cmpLine,
				msg: hit ? 'cmp.hit' : 'cmp.miss',
				vars: { key: k, 'kv.first': chain[p] },
				args: { pos: p + 1, i, got: chain[p] },
			};
			if (hit) return p;
			cells.set(`${i}:${p}`, 'visited');
		}
		return -1;
	}

	for (const op of input.ops) {
		const k = op.k;
		let i = k % b.length;
		yield {
			state: frameOf(snap(), lang, { bucket: i, key: k }),
			line: line.bucket,
			msg: op.t === '+' ? 'hash.assign' : op.t === '?' ? 'hash.find' : 'hash.erase',
			vars: { key: k, m: b.length, bucket: i },
			args: { len: b[i].length },
		};
		const pos = yield* scan(k, i, op.t === '-' ? line.ecmp : line.cmp);
		if (op.t === '?') {
			if (pos < 0) yield { state: frameOf(snap(), lang, { bucket: i, bucketMark: 'bad', key: k }), line: line.none, msg: 'find.none', vars: { key: k }, args: { i } };
			continue;
		}
		if (op.t === '-') {
			if (pos < 0) {
				yield { state: frameOf(snap(), lang, { bucket: i, bucketMark: 'bad', key: k }), line: line.efalse, msg: 'erase.none', vars: { key: k }, args: { i } };
				continue;
			}
			const chain = b[i];
			const last = chain[chain.length - 1];
			chain[pos] = last;
			chain.pop();
			n--;
			const cells: CellMarks = new Map();
			if (pos < chain.length) cells.set(`${i}:${pos}`, 'done');
			yield {
				state: frameOf(snap(), lang, { bucket: i, cells, key: k }),
				line: line.eswap,
				msg: pos < chain.length ? 'erase.swap' : 'erase.last',
				vars: { key: k, n },
				args: { last, i },
			};
			continue;
		}
		// assign
		if (pos >= 0) {
			const cells: CellMarks = new Map([[`${i}:${pos}`, 'done']]);
			yield { state: frameOf(snap(), lang, { bucket: i, cells, key: k }), line: line.found, msg: 'assign.update', vars: { key: k }, args: { v: k * 10 } };
			continue;
		}
		if (n + 1 > b.length) {
			const oldM = b.length;
			const newM = 2 * oldM + 1;
			yield { state: frameOf(snap(), lang, { key: k }), line: line.load, msg: 'load.grow', vars: { n, m: oldM }, args: { n1: n + 1, newM } };
			const old = snap();
			b.length = 0;
			for (let j = 0; j < newM; j++) b.push([]);
			for (const c of old) for (const x of c) b[x % newM].push(x);
			yield { state: frameOf(snap(), lang, { key: k, all: 'candidate' }), line: line.move, msg: 'rehash', vars: { m: newM }, args: { oldM, longest: Math.max(...b.map((c) => c.length)) } };
			i = k % b.length;
		} else {
			yield { state: frameOf(snap(), lang, { bucket: i, key: k }), line: line.load, msg: 'load.ok', vars: { n, m: b.length }, args: { n1: n + 1 } };
		}
		b[i].push(k);
		n++;
		const cells: CellMarks = new Map([[`${i}:${b[i].length - 1}`, 'done']]);
		yield { state: frameOf(snap(), lang, { bucket: i, cells, key: k }), line: line.push, msg: 'push', vars: { key: k, bucket: i, n }, args: { len: b[i].length, v: k * 10 } };
	}
	const longest = Math.max(...b.map((c) => c.length));
	yield { state: frameOf(snap(), lang), line: line.push, msg: 'done', vars: { n, m: b.length }, args: { longest } };
}

export const chainMessages: Messages = {
	en: {
		init: 'An empty table with m = {m} buckets. The hash is the identity, as std::hash<long long> in libstdc++, so a key goes to bucket key mod m.',
		'hash.assign': 'assign({key}): bucket = {key} mod {m} = {bucket}. First look for {key} in that chain ({len} entries).',
		'hash.find': 'find({key}): bucket = {key} mod {m} = {bucket}; only this chain ({len} entries) can hold it.',
		'hash.erase': 'erase({key}): bucket = {key} mod {m} = {bucket}; search its chain ({len} entries).',
		'cmp.miss': 'Entry {pos} of bucket {i} holds {got} ≠ {key}: go on.',
		'cmp.hit': 'Entry {pos} of bucket {i} holds {key}: found.',
		'find.none': 'The chain of bucket {i} ends without {key}: find returns nullptr. Only this one chain was searched.',
		'assign.update': '{key} is already stored: overwrite its value with {v}; the size does not change.',
		'load.ok': 'Not found. Load check: n + 1 = {n1} ≤ max_load · m = {m}, so no rehash.',
		'load.grow': 'Not found. Load check: n + 1 = {n1} > max_load · m = {m}: rehash to 2m + 1 = {newM} buckets first.',
		rehash: 'Rehash: every key moves to bucket key mod {m} of the new table (purple), in O(n). The longest chain now has {longest} entries.',
		push: 'Append ({key}, {v}) to bucket {bucket}; its chain now has {len} entries, n = {n}.',
		'erase.swap': '{key} removed: the last entry of the chain ({last}) took its place, then the chain shrank. Order inside a chain does not matter.',
		'erase.last': '{key} was the last entry of its chain: pop it. n = {n}.',
		'erase.none': '{key} is not in bucket {i}: erase returns false.',
		done: 'Done: n = {n} keys in m = {m} buckets, longest chain {longest}. Each operation looked at one bucket and compared only with its chain.',
	},
	vi: {
		init: 'Một bảng rỗng có m = {m} thùng. Hàm băm là hàm đồng nhất, giống std::hash<long long> của libstdc++, nên khóa key rơi vào thùng key mod m.',
		'hash.assign': 'assign({key}): thùng = {key} mod {m} = {bucket}. Trước hết tìm {key} trong chuỗi của thùng đó ({len} phần tử).',
		'hash.find': 'find({key}): thùng = {key} mod {m} = {bucket}; chỉ chuỗi này có thể chứa nó ({len} phần tử).',
		'hash.erase': 'erase({key}): thùng = {key} mod {m} = {bucket}; tìm trong chuỗi của nó ({len} phần tử).',
		'cmp.miss': 'Phần tử {pos} của thùng {i} là {got} ≠ {key}: đi tiếp.',
		'cmp.hit': 'Phần tử {pos} của thùng {i} là {key}: tìm thấy.',
		'find.none': 'Chuỗi của thùng {i} hết mà không có {key}: find trả về nullptr. Chỉ một chuỗi này được duyệt.',
		'assign.update': '{key} đã có trong bảng: ghi đè giá trị thành {v}; kích thước không đổi.',
		'load.ok': 'Không tìm thấy. Kiểm tra hệ số tải: n + 1 = {n1} ≤ max_load · m = {m}, nên không rehash.',
		'load.grow': 'Không tìm thấy. Kiểm tra hệ số tải: n + 1 = {n1} > max_load · m = {m}: trước hết rehash sang 2m + 1 = {newM} thùng.',
		rehash: 'Rehash: mọi khóa chuyển sang thùng key mod {m} của bảng mới (tím), mất O(n). Chuỗi dài nhất giờ có {longest} phần tử.',
		push: 'Thêm ({key}, {v}) vào cuối thùng {bucket}; chuỗi của nó giờ có {len} phần tử, n = {n}.',
		'erase.swap': 'Đã xóa {key}: phần tử cuối của chuỗi ({last}) thế vào chỗ đó, rồi chuỗi ngắn đi. Thứ tự trong một chuỗi không quan trọng.',
		'erase.last': '{key} là phần tử cuối của chuỗi: bỏ nó đi. n = {n}.',
		'erase.none': '{key} không có trong thùng {i}: erase trả về false.',
		done: 'Xong: n = {n} khóa trong m = {m} thùng, chuỗi dài nhất {longest}. Mỗi thao tác chỉ xét một thùng và chỉ so sánh với chuỗi của nó.',
	},
};

export const chainErrors: Messages = {
	en: {
		m: 'Buckets m: a whole number from 2 to 11.',
		ops: 'Operations: +k (assign), ?k (find) or -k (erase) with 0 ≤ k ≤ 999, at most 16, separated by spaces.',
		inserts: 'At most 11 keys can be assigned (so the table stays at most 11 buckets).',
	},
	vi: {
		m: 'Số thùng m: một số nguyên từ 2 đến 11.',
		ops: 'Thao tác: +k (assign), ?k (find) hoặc -k (erase) với 0 ≤ k ≤ 999, tối đa 16, cách nhau bởi dấu cách.',
		inserts: 'Chỉ được assign tối đa 11 khóa (để bảng có tối đa 11 thùng).',
	},
};

export function formatOps(ops: Op[]): string {
	return ops.map((o) => `${o.t}${o.k}`).join(' ');
}

export function parseChainInput(raw: Record<string, string>): ParseResult<ChainInput> {
	const mt = (raw.m ?? '').trim();
	if (!/^\d+$/.test(mt)) return { ok: false, error: 'm' };
	const m = Number(mt);
	if (m < 2 || m > MAX_M) return { ok: false, error: 'm' };
	const tokens = (raw.ops ?? '').split(/[\s,;]+/).filter(Boolean);
	if (tokens.length === 0 || tokens.length > MAX_OPS) return { ok: false, error: 'ops' };
	const ops: Op[] = [];
	for (const tok of tokens) {
		const mm = /^([+?-]?)(\d{1,3})$/.exec(tok);
		if (!mm) return { ok: false, error: 'ops' };
		ops.push({ t: (mm[1] || '+') as OpKind, k: Number(mm[2]) });
	}
	// the table must stay within MAX_M buckets: simulate
	const model = new ChainModel(m);
	for (const o of ops) {
		if (o.t === '+') model.assign(o.k);
		else if (o.t === '-') model.erase(o.k);
		if (model.m > MAX_M) return { ok: false, error: 'inserts' };
	}
	return { ok: true, value: { m, ops } };
}

export const chainDemo: EngineDemo<ChainInput, ApFrame> = {
	id: 'chain',
	code: CHAIN_CODE,
	messages: chainMessages,
	errors: chainErrors,
	fields: [
		{ key: 'm', label: { en: 'Buckets m', vi: 'Số thùng m' }, hint: { en: '2–11', vi: '2–11' }, size: 'narrow' },
		{ key: 'ops', label: { en: 'Operations', vi: 'Thao tác' }, hint: { en: '+k assign, ?k find, -k erase; k in 0..999', vi: '+k assign, ?k find, -k erase; k trong 0..999' } },
	],
	example: CHAIN_EXAMPLE,
	random: (rnd) => {
		const m = randInt(rnd, 5, 7);
		const ops: Op[] = [];
		const keys: number[] = [];
		const model = new ChainModel(m);
		const count = randInt(rnd, 7, 10);
		while (ops.length < count) {
			const r = randInt(rnd, 0, 9);
			let op: Op;
			if (r < 6 || keys.length === 0) {
				const k = randInt(rnd, 0, 3) === 0 ? m * randInt(rnd, 1, 12) : randInt(rnd, 0, 99);
				op = { t: '+', k };
			} else if (r < 8) op = { t: '?', k: randInt(rnd, 0, 1) ? keys[randInt(rnd, 0, keys.length - 1)] : randInt(rnd, 0, 99) };
			else op = { t: '-', k: keys[randInt(rnd, 0, keys.length - 1)] };
			const trial = new ChainModel(m);
			for (const o of [...ops, op]) {
				if (o.t === '+') trial.assign(o.k);
				else if (o.t === '-') trial.erase(o.k);
			}
			if (trial.m > MAX_M) break;
			ops.push(op);
			if (op.t === '+') keys.push(op.k);
		}
		void model;
		return { m, ops };
	},
	format: (input) => ({ m: String(input.m), ops: formatOps(input.ops) }),
	parse: parseChainInput,
	run: (input, lang) => chaining(input, lang),
};
