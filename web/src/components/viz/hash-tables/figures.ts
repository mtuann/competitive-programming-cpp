/**
 * Static figures and recorded numbers of the Hash Tables page (EN and VI). The chaining figures are steps
 * of the visualizer's generator (chaining.ts, the lines of chained-hash-map.cpp); the counterexample,
 * linear-probing and cuckoo frames are computed here from small models of the same rules. Nothing is typed
 * by hand: figures.test.ts asserts every number the page prints, including the measured numbers below.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import type { ApFrame } from '../engines/array-pointers/types';
import { CHAIN_EXAMPLE, ChainModel, chainDemo } from './chaining';

// ---- splitmix64 (the template's mixer), BigInt for exact 64-bit arithmetic ------------------------------

const MASK = (1n << 64n) - 1n;
export function splitmix64(x: bigint): bigint {
	x = (x + 0x9e3779b97f4a7c15n) & MASK;
	x = ((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
	x = ((x ^ (x >> 27n)) * 0x94d049bb133111ebn) & MASK;
	return x ^ (x >> 31n);
}
/** Bucket of a key in ChainedHashMap(m, true): splitmix64(key) mod m (no seed). */
export const mixedBucket = (k: number, m: number) => Number(splitmix64(BigInt(k)) % BigInt(m));

// ---- the worked example: which steps the page shows -----------------------------------------------------

export function chainSteps(): Step<ApFrame>[] {
	return collect(chainDemo.run(CHAIN_EXAMPLE, 'en'));
}

/** Indices of the steps the page shows (the visualizer opens on the same example). */
export function workedSteps() {
	const s = chainSteps();
	const at = (msg: string, key?: number, nth = 0) => {
		let seen = 0;
		for (let i = 0; i < s.length; i++) if (s[i].msg === msg && (key === undefined || s[i].vars?.key === key)) if (seen++ === nth) return i;
		throw new Error(`step not found: ${msg} ${key}`);
	};
	return {
		total: s.length,
		push22: at('push', 22),
		push17: at('push', 17),
		find22: at('cmp.hit', 22),
		find9: at('find.none', 9),
		grow: at('load.grow'),
		rehash: at('rehash'),
		push8: at('push', 8),
		erase7: at('erase.last', 7),
		done: s.length - 1,
	};
}

// ---- text ------------------------------------------------------------------------------------------------

const T = {
	en: {
		chainLegend: 'a chain (one bucket)',
		all0: 'all keys in bucket 0',
		spread: 'the same keys, spread by splitmix64',
		empty: 'empty slot',
		home: 'home slot h(k)',
		cluster: 'one cluster: probes walk through it',
		moved: 'moved by the insertion of 7',
		newKey: 'the new key',
	},
	vi: {
		chainLegend: 'một chuỗi (một thùng)',
		all0: 'mọi khóa ở thùng 0',
		spread: 'cùng các khóa, được splitmix64 trải đều',
		empty: 'ô trống',
		home: 'ô gốc h(k)',
		cluster: 'một cụm: phép dò phải đi qua nó',
		moved: 'bị đẩy đi khi chèn 7',
		newKey: 'khóa mới',
	},
} as const;

function chainFrame(b: number[][], marks: (i: number, p: number) => Mark | undefined, legend: { mark: Mark; label: string }[]): ApFrame {
	const n = b.reduce((s, c) => s + c.length, 0);
	return {
		rows: b.map((chain, i) => {
			const mk: Record<number, Mark | undefined> = {};
			chain.forEach((_, p) => (mk[p + 1] = marks(i, p)));
			return { values: [`b${i}`, ...chain], indexBase: null, marks: mk };
		}),
		stats: [
			{ label: 'n', value: n },
			{ label: 'm', value: b.length },
			{ label: 'max chain', value: Math.max(...b.map((c) => c.length)) },
		],
		legend,
	};
}

/** F1 overview: the example table after all its operations (m = 11). */
export function overview(lang: Lang): ApFrame {
	const model = new ChainModel(CHAIN_EXAMPLE.m);
	for (const o of CHAIN_EXAMPLE.ops) if (o.t === '+') model.assign(o.k);
	else if (o.t === '-') model.erase(o.k);
	return chainFrame(model.b, () => 'done', [{ mark: 'done', label: T[lang].chainLegend }]);
}

export const ANTI_M = 7;
export const ANTI_KEYS = [7, 14, 21, 28, 35, 42];

/** Counterexample: multiples of m with the identity hash (one chain) and with splitmix64. */
export function antiHash(lang: Lang, mixed: boolean): ApFrame {
	const b: number[][] = Array.from({ length: ANTI_M }, () => []);
	for (const k of ANTI_KEYS) b[mixed ? mixedBucket(k, ANTI_M) : k % ANTI_M].push(k);
	return chainFrame(b, () => (mixed ? 'done' : 'bad'), [{ mark: mixed ? 'done' : 'bad', label: mixed ? T[lang].spread : T[lang].all0 }]);
}

// ---- linear probing --------------------------------------------------------------------------------------

export const LP_M = 11;
export const LP_KEYS = [12, 23, 34, 5, 16, 1];

export function linearProbing(keys = LP_KEYS, m = LP_M) {
	const slot: (number | null)[] = new Array(m).fill(null);
	const probes: number[] = [];
	for (const k of keys) {
		let i = k % m;
		let p = 1;
		while (slot[i] !== null) {
			i = (i + 1) % m;
			p++;
		}
		slot[i] = k;
		probes.push(p);
	}
	return { slot, probes };
}

export function linearProbingFrame(lang: Lang): ApFrame {
	const t = T[lang];
	const { slot } = linearProbing();
	const marks: Record<number, Mark | undefined> = {};
	slot.forEach((v, i) => (marks[i] = v === null ? undefined : 'range'));
	return {
		rows: [
			{
				values: slot.map((v) => (v === null ? '·' : v)),
				subs: slot.map((v) => (v === null ? '' : `h=${v % LP_M}`)),
				indexBase: 0,
				marks,
			},
		],
		legend: [
			{ mark: 'range', label: t.cluster },
		],
	};
}

// ---- cuckoo hashing with the textbook toy pair h1(k) = k mod 7, h2(k) = floor(k / 7) mod 7 ---------------

export const CK_M = 7;
export const CK_KEYS = [3, 0, 10, 7];
const h = (side: number, k: number) => (side === 0 ? k % CK_M : Math.floor(k / CK_M) % CK_M);

/** Inserts the keys (same kick rule as cuckoo-hash.cpp: start in table 0, the evicted key tries its other table). */
export function cuckoo(keys = CK_KEYS) {
	const t: (number | null)[][] = [new Array(CK_M).fill(null), new Array(CK_M).fill(null)];
	let lastPath: { key: number; side: number; slot: number }[] = [];
	for (const k of keys) {
		let cur = k;
		let side = 0;
		const path: { key: number; side: number; slot: number }[] = [];
		for (let kick = 0; kick < 64; kick++) {
			const s = h(side, cur);
			path.push({ key: cur, side, slot: s });
			const old = t[side][s];
			t[side][s] = cur;
			if (old === null) break;
			cur = old;
			side ^= 1;
		}
		lastPath = path;
	}
	return { t, lastPath };
}

export function cuckooFrame(lang: Lang): ApFrame {
	const tx = T[lang];
	const { t, lastPath } = cuckoo();
	const rows = t.map((row, side) => {
		const marks: Record<number, Mark | undefined> = {};
		for (const p of lastPath) if (p.side === side) marks[p.slot] = p.key === CK_KEYS[CK_KEYS.length - 1] ? 'active' : 'candidate';
		return {
			title: side === 0 ? 'T1: h1(k) = k mod 7' : 'T2: h2(k) = ⌊k / 7⌋ mod 7',
			values: row.map((v) => (v === null ? '·' : v)),
			indexBase: 0,
			marks,
		};
	});
	return {
		rows,
		legend: [
			{ mark: 'active', label: tx.newKey },
			{ mark: 'candidate', label: tx.moved },
		],
	};
}

// ---- numbers measured on the author's machine (g++ 16, libstdc++, -O2, Apple M-series laptop, 2026-12-02) ---
// Timings vary by machine and load (a second run of the same programs gave up to 1.5x different times);
// the ratios and the bucket counts do not.
// Programs: solutions/data-structures/hash-tables-universal-perfect/variants/hash-table-measurements.cpp (bench)
// and the solution / variants/subarraysums2-default-hash.cpp on ./subarraysums2.gen 2 max (the full programs).

export const MEASURED = {
	/** bucket_count() after each growth when inserting 1, 2, 3, ... into an empty unordered_map<long long, int>. */
	bucketGrowth: [
		{ after: 1, buckets: 13 },
		{ after: 14, buckets: 29 },
		{ after: 30, buckets: 59 },
		{ after: 60, buckets: 127 },
		{ after: 128, buckets: 257 },
		{ after: 258, buckets: 541 },
		{ after: 542, buckets: 1109 },
		{ after: 1110, buckets: 2357 },
		{ after: 2358, buckets: 5087 },
		{ after: 5088, buckets: 10273 },
		{ after: 10274, buckets: 20753 },
		{ after: 20754, buckets: 42043 },
		{ after: 42044, buckets: 85229 },
		{ after: 85230, buckets: 172933 },
		{ after: 172934, buckets: 351061 },
	],
	bucketsAt2e5: 351061,
	bucketsReserve2e5: 202409, // reserve(200001)
	/** seconds (bench): insert n random 64-bit keys (++m[k]) */
	insert: [
		{ n: 1_000_000, plain: 0.159, reserve: 0.078, gp: 0.037 },
		{ n: 2_000_000, plain: 0.416, reserve: 0.199, gp: 0.111 },
	],
	/** seconds, full programs: Subarray Sums II at n = 2e5 on the anti-hash test (gen max shape 2, P = 172933) */
	attack: { P: 172933, defaultHash: 17.8, splitmix: 0.02, splitmixRssMB: 10.5 },
	/** seconds, bench loop (one find + one insert per key): P = 172933 without reserve, P = 202409 with reserve(n + 1) */
	attackBench: { P: 172933, defaultHash: 38.5, Preserve: 202409, defaultReserve: 68.3, splitmix: 0.009 },
	/** requested heap bytes per element (counting operator new), n = 2e5 */
	bytesPerElem: { umapCached: 46.0, umapReserve: 40.1, gp: 62.9, gpPeak: 94.4, map: 48.0, vector: 16.0 },
};

/** Requested bytes of unordered_map<long long, int, H>: a node per key + one bucket pointer per bucket. */
export function umapBytes(n: number, buckets: number, cachedHash: boolean) {
	const node = 8 /* next */ + 16 /* pair<const long long, int> */ + (cachedHash ? 8 : 0);
	return n * node + 8 * buckets;
}

/**
 * The attack on a table that grows from empty: while bucket_count() == P, every stored key is a multiple of P
 * (the prefix sums 0, P, 2P, ...), so all of them sit in bucket 0. Inserting the j-th key walks a chain of
 * about j entries. Returns the insert numbers during which bucket_count() == P and the total chain length walked
 * by one pass (find or insert) over them.
 */
export function attackWalk(P: number, n = 200000) {
	const g = MEASURED.bucketGrowth;
	const i = g.findIndex((x) => x.buckets === P);
	const first = i < 0 ? 1 : g[i].after;
	const last = i < 0 || i + 1 >= g.length ? n : Math.min(n, g[i + 1].after - 1);
	const count = last - first + 1;
	const walked = ((first + last) * count) / 2;
	return { first, last, count, walked };
}

/** Knuth's estimates for linear probing at load alpha: expected probes of a successful / unsuccessful search. */
export function linearProbeCost(alpha: number) {
	return { success: 0.5 * (1 + 1 / (1 - alpha)), fail: 0.5 * (1 + 1 / (1 - alpha) ** 2) };
}

/** Chaining with a universal family: expected length of the chain a lookup of an absent key walks (n / m). */
export const chainCost = (n: number, m: number) => ({ absent: n / m, present: 1 + (n - 1) / m });

/** FKS: with m = n first-level buckets and a universal family, E[sum n_i^2] = n + n(n - 1)/m <= 2n - 1. */
export const fksExpectedSquares = (n: number, m = n) => n + (n * (n - 1)) / m;
