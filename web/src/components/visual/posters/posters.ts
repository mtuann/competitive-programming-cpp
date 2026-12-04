/**
 * Data of the four kit-shape posters (static SVG + HTML, no client JS). Every number a poster prints is computed here
 * from first principles; posters.test.ts recomputes them a second way (BigInt, brute force, the closed formulas).
 *
 *   IntSizeChart        int / long long / __int128 / double: ranges, largest factorial, largest square, landmarks
 *   DegenerateZoo       six degenerate segment pairs, run through the template's closed and strict tests
 *   BirthdayCollision   P(some two of m hashes collide) for one prime, two primes, 2^61 − 1
 *   StringsNeverCross   optimal split points of three real instances (D&C DP layer, Knuth, Monge row minima)
 */

export type Lang = 'en' | 'vi';

// ---------- number formatting ----------------------------------------------------------------------------------

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export const sup = (n: number | string) => String(n).replace(/[-0-9]/g, (c) => SUP[c]);

/** 2.1·10⁹ style, from a log10 value (digits = significant digits after the first). */
export function sci(log10: number, digits = 1): string {
	let e = Math.floor(log10);
	let m = Math.pow(10, log10 - e);
	let ms = m.toFixed(digits);
	if (Number(ms) >= 10) {
		e += 1;
		m /= 10;
		ms = m.toFixed(digits);
	}
	if (e === 0) return ms;
	return `${ms}·10${sup(e)}`;
}

/** Scientific text of a probability: "0.99", "0.049", "5.0·10⁻⁹"; 1 when it rounds to 1. */
export function probText(p: number): string {
	if (p >= 0.9995) return '1';
	if (p >= 0.01) return String(Number(p.toPrecision(2)));
	if (p >= 0.0001) return p.toFixed(4);
	return sci(Math.log10(p), 1);
}

/** 20 000 100 000: groups of three with thin spaces. */
export const group = (n: bigint | number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** log10 of a positive BigInt (exact enough for drawing: 15 leading digits). */
export function log10Big(x: bigint): number {
	const s = x.toString();
	const head = Number(s.slice(0, 15));
	return Math.log10(head) + (s.length - Math.min(15, s.length));
}

/** floor(sqrt(x)) for a BigInt, by Newton's method. */
export function isqrt(x: bigint): bigint {
	if (x < 2n) return x;
	let r = BigInt(Math.floor(Math.sqrt(Number(x))));
	while (r * r > x) r -= 1n;
	while ((r + 1n) * (r + 1n) <= x) r += 1n;
	return r;
}

export const factorial = (n: number) => {
	let f = 1n;
	for (let i = 2n; i <= BigInt(n); i++) f *= i;
	return f;
};

/** Largest n with n! ≤ max. */
export function largestFactorial(max: bigint): number {
	let n = 1;
	while (factorial(n + 1) <= max) n++;
	return n;
}

// ---------- 1. integer size chart --------------------------------------------------------------------------------

export type IntTypeId = 'int' | 'll' | 'i128' | 'double';
export interface IntType {
	id: IntTypeId;
	name: string;
	bytes: number;
	/** The largest exact integer (for double: 2^53, every integer up to it is exact). */
	max: bigint;
	/** Exact formula text. */
	formula: string;
	log10Max: number;
	/** Largest n with n! ≤ max (double: the largest finite n!, rounded). */
	factN: number;
	/** floor(sqrt(max)): x · x fits for every x up to it. */
	sqrtMax: bigint;
}

const mk = (id: IntTypeId, name: string, bytes: number, max: bigint, formula: string): IntType => ({
	id,
	name,
	bytes,
	max,
	formula,
	log10Max: log10Big(max),
	factN: id === 'double' ? largestFiniteDoubleFactorial() : largestFactorial(max),
	sqrtMax: isqrt(max),
});

/** Largest n whose n! is finite in a double (computed by repeated multiplication, the way a program would). */
export function largestFiniteDoubleFactorial(): number {
	let f = 1;
	let n = 1;
	while (Number.isFinite(f * (n + 1))) {
		n++;
		f *= n;
	}
	return n;
}

export const INT_TYPES: IntType[] = [
	mk('int', 'int', 4, 2n ** 31n - 1n, '2³¹ − 1'),
	mk('ll', 'long long', 8, 2n ** 63n - 1n, '2⁶³ − 1'),
	mk('i128', '__int128', 16, 2n ** 127n - 1n, '2¹²⁷ − 1'),
	mk('double', 'double', 8, 2n ** 53n, '2⁵³'),
];

/** log10 of the largest finite double (≈ 1.8·10³⁰⁸). */
export const DOUBLE_MAX_LOG10 = Math.log10(Number.MAX_VALUE);
/** The poster's scale: 10⁰ … 10⁴⁰. */
export const SCALE_MAX_LOG10 = 40;

export interface Landmark {
	id: string;
	value: bigint;
	/** What the value is. */
	what: Record<Lang, string>;
	/** Exact value text. */
	text: string;
	/** Smallest integer type that holds it. */
	fits: IntTypeId;
}

const smallestType = (v: bigint): IntTypeId => INT_TYPES.filter((t) => t.id !== 'double').find((t) => v <= t.max)!.id;
const lm = (id: string, value: bigint, text: string, what: Record<Lang, string>): Landmark => ({ id, value, text, what, fits: smallestType(value) });

export const LANDMARKS: Landmark[] = [
	lm('sum', 2n * 10n ** 9n, '2·10⁹', { en: 'a + b, with a, b ≤ 10⁹', vi: 'a + b, với a, b ≤ 10⁹' }),
	lm('tri', (200000n * 200001n) / 2n, `${group((200000n * 200001n) / 2n)}`, { en: 'n(n + 1)/2 at n = 2·10⁵', vi: 'n(n + 1)/2 với n = 2·10⁵' }),
	lm('mod', (10n ** 9n + 6n) ** 2n, '≈ 1.0·10¹⁸', { en: '(10⁹ + 6)²: a product modulo 10⁹ + 7', vi: '(10⁹ + 6)²: tích modulo 10⁹ + 7' }),
	lm('f20', factorial(20), '≈ 2.4·10¹⁸', { en: '20!', vi: '20!' }),
	lm('f21', factorial(21), '≈ 5.1·10¹⁹', { en: '21!', vi: '21!' }),
	lm('m61', (2n ** 61n - 2n) ** 2n, '≈ 5.3·10³⁶', { en: '(2⁶¹ − 2)²: a product modulo 2⁶¹ − 1', vi: '(2⁶¹ − 2)²: tích modulo 2⁶¹ − 1' }),
];

// ---------- 2. Degenerate Zoo ------------------------------------------------------------------------------------

export type Pt = [number, number];
export const orient = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const sgn = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
export const onSegment = (a: Pt, b: Pt, p: Pt) =>
	orient(a, b, p) === 0 && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);

/** The four signs ab·c, ab·d, cd·a, cd·b (templates/geometry/segment-intersection-basic.cpp). */
export const signs = (a: Pt, b: Pt, c: Pt, d: Pt): [number, number, number, number] => [sgn(orient(a, b, c)), sgn(orient(a, b, d)), sgn(orient(c, d, a)), sgn(orient(c, d, b))];

/** segments_intersect: closed segments, endpoints count. */
export function closedIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
	const [d1, d2, d3, d4] = signs(a, b, c, d);
	if ((d1 === 0 && onSegment(a, b, c)) || (d2 === 0 && onSegment(a, b, d)) || (d3 === 0 && onSegment(c, d, a)) || (d4 === 0 && onSegment(c, d, b))) return true;
	return d1 * d2 < 0 && d3 * d4 < 0;
}
/** segments_cross_properly: exactly one common point, interior to both. */
export function properCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
	const [d1, d2, d3, d4] = signs(a, b, c, d);
	return d1 * d2 < 0 && d3 * d4 < 0;
}

export interface ZooCase {
	id: 'overlap' | 'end-to-end' | 'shared' | 'point' | 'parallel' | 'tee';
	pts: [Pt, Pt, Pt, Pt];
	name: Record<Lang, string>;
	/** The line of the test that decides it. */
	why: Record<Lang, string>;
	signs: [number, number, number, number];
	closed: boolean;
	proper: boolean;
	/** The common part: [] (none), [p] (one point) or [p, q] (a collinear piece). */
	meet: Pt[];
}

/** The common part of two closed segments that do not cross properly: endpoints lying on the other segment. */
export function meetOf(a: Pt, b: Pt, c: Pt, d: Pt): Pt[] {
	const pts: Pt[] = [];
	const add = (p: Pt) => {
		if (!pts.some((q) => q[0] === p[0] && q[1] === p[1])) pts.push(p);
	};
	for (const p of [c, d]) if (onSegment(a, b, p)) add(p);
	for (const p of [a, b]) if (onSegment(c, d, p)) add(p);
	if (pts.length <= 1) return pts;
	pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
	return [pts[0], pts[pts.length - 1]];
}

const zc = (id: ZooCase['id'], pts: [Pt, Pt, Pt, Pt], name: Record<Lang, string>, why: Record<Lang, string>): ZooCase => ({
	id,
	pts,
	name,
	why,
	signs: signs(...pts),
	closed: closedIntersect(...pts),
	proper: properCross(...pts),
	meet: meetOf(...pts),
});

/** a, b, c, d on a 0..6 × 0..4 grid. */
export const ZOO: ZooCase[] = [
	zc('overlap', [[0, 0], [4, 2], [2, 1], [6, 3]], { en: 'Collinear overlap', vi: 'Thẳng hàng, chồng lên nhau' }, { en: 'all four signs 0; c is on ab', vi: 'cả bốn dấu bằng 0; c nằm trên ab' }),
	zc('end-to-end', [[0, 1], [3, 1], [3, 1], [6, 1]], { en: 'Collinear, touching end to end', vi: 'Thẳng hàng, chạm đầu mút' }, { en: 'all four signs 0; c = b is on ab', vi: 'cả bốn dấu bằng 0; c = b nằm trên ab' }),
	zc('shared', [[0, 0], [3, 3], [3, 3], [6, 0]], { en: 'Shared endpoint', vi: 'Chung một đầu mút' }, { en: 'ab·c = 0 and c is on ab', vi: 'ab·c = 0 và c nằm trên ab' }),
	zc('point', [[0, 0], [6, 3], [4, 2], [4, 2]], { en: 'Zero-length segment', vi: 'Đoạn dài bằng 0' }, { en: 'c = d: every sign is 0, as if collinear', vi: 'c = d: mọi dấu đều 0, như thẳng hàng' }),
	zc('parallel', [[0, 0], [6, 2], [0, 2], [6, 4]], { en: 'Parallel, disjoint', vi: 'Song song, rời nhau' }, { en: 'c and d on the same side of ab', vi: 'c và d cùng một phía của ab' }),
	zc('tee', [[0, 0], [6, 0], [3, 0], [3, 3]], { en: 'T-junction', vi: 'Chữ T' }, { en: 'ab·c = 0 and c is inside ab', vi: 'ab·c = 0 và c nằm trong ab' }),
];

// ---------- 3. birthday collision --------------------------------------------------------------------------------

export interface HashScheme {
	id: 'p1' | 'p2' | 'm61';
	name: Record<Lang, string>;
	/** Number of hash values (as a double; the exact value is in modulusText). */
	M: number;
	modulusText: string;
}

export const HASHES: HashScheme[] = [
	{ id: 'p1', name: { en: 'one prime 10⁹ + 7', vi: 'một số nguyên tố 10⁹ + 7' }, M: 1e9 + 7, modulusText: '10⁹ + 7' },
	{ id: 'p2', name: { en: 'two primes (double hashing)', vi: 'hai số nguyên tố (băm kép)' }, M: (1e9 + 7) * (1e9 + 9), modulusText: '(10⁹ + 7)(10⁹ + 9)' },
	{ id: 'm61', name: { en: 'one prime 2⁶¹ − 1', vi: 'một số nguyên tố 2⁶¹ − 1' }, M: 2 ** 61 - 1, modulusText: '2⁶¹ − 1' },
];

/** P(some two of m random values out of M are equal) ≈ 1 − exp(−m(m − 1)/(2M)), computed with expm1 so tiny values keep their digits. */
export const collisionProb = (m: number, M: number) => -Math.expm1(-(m * (m - 1)) / (2 * M));

/** The m with collision probability 1/2: m(m − 1) = 2M ln 2. */
export const halfwayM = (M: number) => (1 + Math.sqrt(1 + 8 * M * Math.LN2)) / 2;

/** The marked set sizes (the page's table) and the chart range. */
export const BIRTHDAY_MARKS = [1e3, 1e4, 1e5, 1e6];
export const BIRTHDAY_X = { min: 1, max: 10 } as const; // log10 m
export const BIRTHDAY_Y = { min: -16, max: 0 } as const; // log10 p

// ---------- 4. strings never cross -------------------------------------------------------------------------------

export type CrossVariant = 'dnc' | 'knuth' | 'monge';
export interface CrossData {
	variant: CrossVariant;
	/** Labels of the top nodes (the states / rows). */
	tops: string[];
	/** Labels of the bottom nodes (the split points / columns). */
	bottoms: string[];
	/** opt[t] = index into bottoms of the best split of top t. */
	opt: number[];
	/** The instance, for the caption. */
	instance: Record<Lang, string>;
}

/** The D&C DP instance: split a into 2 groups, cost of a group = (its sum)². Layer 2: dp2[i] = min_k S_k² + (S_i − S_k)². */
export const DNC_A = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
export function dncOpt(a = DNC_A): { i: number[]; opt: number[] } {
	const S = [0];
	for (const x of a) S.push(S[S.length - 1] + x);
	const is: number[] = [];
	const opt: number[] = [];
	for (let i = 2; i <= a.length; i++) {
		let best = Infinity;
		let bk = -1;
		for (let k = 1; k < i; k++) {
			const v = S[k] ** 2 + (S[i] - S[k]) ** 2;
			if (v < best) {
				best = v;
				bk = k;
			}
		}
		is.push(i);
		opt.push(bk);
	}
	return { i: is, opt };
}

/** The Knuth instance (Knuth Division shape): cut w into single elements, a cut of a piece costs its sum. dp[l][r] over the
 * half-open [l, r), largest best cut; cut k of [0, r) is the 1-based cut k of a[1..r] (parts [1, k] and [k+1, r]). */
export const KNUTH_W = [4, 1, 3, 1, 1, 5, 2, 6, 3];
export function knuthOptTable(w = KNUTH_W): number[][] {
	const n = w.length;
	const S = [0];
	for (const x of w) S.push(S[S.length - 1] + x);
	const dp = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(0));
	const opt = Array.from({ length: n + 1 }, () => Array<number>(n + 1).fill(-1));
	for (let len = 2; len <= n; len++)
		for (let l = 0; l + len <= n; l++) {
			const r = l + len;
			let best = Infinity;
			for (let k = l + 1; k < r; k++) {
				const v = dp[l][k] + dp[k][r];
				if (v <= best) {
					best = v;
					opt[l][r] = k; // ties: the largest k
				}
			}
			dp[l][r] = best + S[r] - S[l];
		}
	return opt;
}

/** The Monge instance: A[i][j] = (2i − j)² + c[j] (a convex function of j − 2i plus a column term). */
export const MONGE_C = [9, 4, 7, 0, 6, 2, 8, 1, 5, 3, 7, 2, 6];
export const MONGE_ROWS = 7;
export const mongeA = (i: number, j: number) => (2 * i - j) ** 2 + MONGE_C[j];
export function mongeRowMinima(): number[] {
	const out: number[] = [];
	for (let i = 0; i < MONGE_ROWS; i++) {
		let best = Infinity;
		let bj = -1;
		for (let j = 0; j < MONGE_C.length; j++)
			if (mongeA(i, j) < best) {
				best = mongeA(i, j);
				bj = j;
			}
		out.push(bj);
	}
	return out;
}

export function crossData(variant: CrossVariant): CrossData {
	if (variant === 'dnc') {
		const { i, opt } = dncOpt();
		const ks = Array.from({ length: DNC_A.length - 1 }, (_, t) => t + 1);
		return {
			variant,
			tops: i.map(String),
			bottoms: ks.map(String),
			opt: opt.map((k) => k - 1),
			instance: {
				en: `a = ${DNC_A.join(' ')}, 2 groups, cost = (sum of the group)²`,
				vi: `a = ${DNC_A.join(' ')}, 2 nhóm, chi phí = (tổng của nhóm)²`,
			},
		};
	}
	if (variant === 'knuth') {
		const t = knuthOptTable();
		const n = KNUTH_W.length;
		const rs = Array.from({ length: n - 1 }, (_, x) => x + 2);
		return {
			variant,
			tops: rs.map(String),
			bottoms: Array.from({ length: n - 1 }, (_, x) => String(x + 1)),
			opt: rs.map((r) => t[0][r] - 1),
			instance: {
				en: `a = ${KNUTH_W.join(' ')}, cut a[1..r] into single elements, a cut costs the sum of the piece`,
				vi: `a = ${KNUTH_W.join(' ')}, cắt a[1..r] thành từng phần tử, mỗi lần cắt tốn tổng của đoạn bị cắt`,
			},
		};
	}
	const opt = mongeRowMinima();
	return {
		variant,
		tops: Array.from({ length: MONGE_ROWS }, (_, i) => String(i)),
		bottoms: MONGE_C.map((_, j) => String(j)),
		opt,
		instance: {
			en: `A[i][j] = (2i − j)² + c[j], c = ${MONGE_C.join(' ')}`,
			vi: `A[i][j] = (2i − j)² + c[j], c = ${MONGE_C.join(' ')}`,
		},
	};
}
