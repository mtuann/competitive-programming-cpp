/**
 * "Will it pass?" math: turn an input size and a complexity into an operation count, then into a zone of the
 * rule-of-thumb model "about 10^8 simple operations per second". Everything is computed in log10 so that 2^n and
 * n! at large n do not overflow. Pure functions, no DOM: WillItPass.astro and ComplexityLadder.astro render from here.
 */

export type Lang = 'en' | 'vi';

/** Complexity ids accepted by the components (spaces and case are ignored when parsing). */
export const COMPLEXITIES = [
	'1',
	'log n',
	'sqrt n',
	'n',
	'n log log n',
	'n log n',
	'n log^2 n',
	'n sqrt n',
	'n^2',
	'n^2 log n',
	'n^3',
	'2^n',
	'n 2^n',
	'n^2 2^n',
	'n!',
] as const;
export type Complexity = (typeof COMPLEXITIES)[number];

/** The four zones. `comfortable` and `fits` are green, `tight` amber, `slow` red. */
export type Zone = 'comfortable' | 'fits' | 'tight' | 'slow';
export type ZoneColor = 'green' | 'amber' | 'red';

/** Default model: simple operations per second. A rule of thumb, right within a factor of about 10. */
export const OPS_PER_SECOND = 1e8;

/**
 * Zone limits, in "time used / time limit" (t). Green up to 2 (the classic table puts its limits right at
 * about 10^8, so 1.25·10^8 for n = 500 at n^3 must still read "fits"), amber to 20 (passes only with a tiny
 * constant), red beyond. Below 0.1 the green is "comfortable".
 */
export const ZONE_LIMITS = { comfortable: 0.1, fits: 2, tight: 20 } as const;

const LOG10_2 = Math.log10(2);

function log10Log2(n: number): number {
	return Math.log10(Math.max(Math.log2(n), 1));
}

/** log10(n!) exactly for small n, Stirling beyond. */
export function log10Factorial(n: number): number {
	if (n < 2) return 0;
	if (n <= 1000) {
		let s = 0;
		for (let i = 2; i <= n; i++) s += Math.log10(i);
		return s;
	}
	return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n)) / Math.LN10;
}

/** Normalize an id: lower case, no spaces, unicode √ / ² / ³ / · and "O( )" accepted. */
export function parseComplexity(id: string): Complexity {
	const key = (s: string) =>
		s
			.toLowerCase()
			.replace(/^o\((.*)\)$/, '$1')
			.replace(/√/g, 'sqrt')
			.replace(/²/g, '^2')
			.replace(/³/g, '^3')
			.replace(/[\s·*]/g, '');
	const k = key(id.trim());
	const hit = COMPLEXITIES.find((c) => key(c) === k);
	if (hit) return hit;
	const alias: Record<string, Complexity> = { o1: '1', const: '1', logn2: 'n log^2 n', nlog2n: 'n log^2 n', n2: 'n^2', n3: 'n^3', nn: 'n^2', nfact: 'n!', 'n1.5': 'n sqrt n', 'n^1.5': 'n sqrt n' };
	if (alias[k]) return alias[k];
	throw new Error(`WillItPass: unknown complexity "${id}". Use one of: ${COMPLEXITIES.join(', ')}`);
}

/** log10 of the operation count of `c` at size n (constant factor not included). Logs are base 2. */
export function log10Ops(c: Complexity, n: number): number {
	if (!(n >= 1)) throw new Error(`WillItPass: n must be at least 1 (got ${n})`);
	const ln = Math.log10(n);
	switch (c) {
		case '1':
			return 0;
		case 'log n':
			return log10Log2(n);
		case 'sqrt n':
			return ln / 2;
		case 'n':
			return ln;
		case 'n log log n':
			return ln + Math.log10(Math.max(Math.log2(Math.max(Math.log2(n), 1)), 1));
		case 'n log n':
			return ln + log10Log2(n);
		case 'n log^2 n':
			return ln + 2 * log10Log2(n);
		case 'n sqrt n':
			return 1.5 * ln;
		case 'n^2':
			return 2 * ln;
		case 'n^2 log n':
			return 2 * ln + log10Log2(n);
		case 'n^3':
			return 3 * ln;
		case '2^n':
			return n * LOG10_2;
		case 'n 2^n':
			return ln + n * LOG10_2;
		case 'n^2 2^n':
			return 2 * ln + n * LOG10_2;
		case 'n!':
			return log10Factorial(n);
	}
}

export interface Estimate {
	complexity: Complexity | null;
	n: number | null;
	/** log10 of the operation count, constant factor included. */
	log10: number;
	/** The count itself (Infinity when it does not fit a double). */
	ops: number;
	/** Time used divided by the time limit, in log10. */
	log10Ratio: number;
	zone: Zone;
	color: ZoneColor;
}

export interface EstimateInput {
	n?: number;
	ops?: number;
	complexity?: string;
	/** Time limit in seconds, default 1. */
	limit?: number;
	/** Constant factor, default 1. */
	constant?: number;
	/** Operations per second, default 10^8. */
	rate?: number;
}

export function zoneOf(log10Ratio: number): Zone {
	if (log10Ratio <= Math.log10(ZONE_LIMITS.comfortable)) return 'comfortable';
	if (log10Ratio <= Math.log10(ZONE_LIMITS.fits)) return 'fits';
	if (log10Ratio <= Math.log10(ZONE_LIMITS.tight)) return 'tight';
	return 'slow';
}

export const zoneColor = (z: Zone): ZoneColor => (z === 'tight' ? 'amber' : z === 'slow' ? 'red' : 'green');

export function estimate(input: EstimateInput): Estimate {
	const limit = input.limit ?? 1;
	const constant = input.constant ?? 1;
	const rate = input.rate ?? OPS_PER_SECOND;
	if (!(limit > 0) || !(constant > 0) || !(rate > 0)) throw new Error('WillItPass: limit, constant and rate must be positive');
	let base: number;
	let complexity: Complexity | null = null;
	if (input.ops !== undefined) {
		if (!(input.ops > 0)) throw new Error('WillItPass: ops must be positive');
		base = Math.log10(input.ops);
	} else {
		if (input.n === undefined || input.complexity === undefined) throw new Error('WillItPass: give n and complexity, or ops');
		complexity = parseComplexity(input.complexity);
		base = log10Ops(complexity, input.n);
	}
	const log10 = base + Math.log10(constant);
	const log10Ratio = log10 - Math.log10(rate * limit);
	const zone = zoneOf(log10Ratio);
	return { complexity, n: input.n ?? null, log10, ops: 10 ** log10, log10Ratio, zone, color: zoneColor(zone) };
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
export const sup = (s: string | number) => String(s).replace(/[0-9-]/g, (d) => SUP[d]);

/**
 * Round a number given as log10 for display: "3.6·10⁶", "20", "4·10¹⁰", "10¹⁵⁶". Values below 10^4 print in full
 * (with thin-space groups above 999); mantissas keep one decimal unless it is 0.
 */
export function formatLog10(l: number, lang: Lang = 'en'): string {
	if (!Number.isFinite(l)) return '∞';
	if (l < 4) {
		const v = Math.round(10 ** l);
		return v >= 1000 ? `${Math.floor(v / 1000)} ${String(v % 1000).padStart(3, '0')}` : String(v);
	}
	let e = Math.floor(l + 1e-9);
	let m = Math.round(10 ** (l - e) * 10) / 10;
	if (m >= 10) {
		m = 1;
		e += 1;
	}
	if (e >= 100) return `10${sup(e)}`;
	const ms = Number.isInteger(m) ? String(m) : lang === 'vi' ? String(m).replace('.', ',') : String(m);
	return m === 1 ? `10${sup(e)}` : `${ms}·10${sup(e)}`;
}

/** Plain text of a size n for labels: 200000 → "2·10⁵", 5000 → "5000". */
export const formatN = (n: number, lang: Lang = 'en') => (n < 1e4 ? String(n) : formatLog10(Math.log10(n), lang));

/** Pretty complexity for display: "n log² n", "n√n", "2ⁿ". */
export function prettyComplexity(c: Complexity): string {
	const map: Record<Complexity, string> = {
		'1': '1',
		'log n': 'log n',
		'sqrt n': '√n',
		n: 'n',
		'n log log n': 'n log log n',
		'n log n': 'n log n',
		'n log^2 n': 'n log² n',
		'n sqrt n': 'n√n',
		'n^2': 'n²',
		'n^2 log n': 'n² log n',
		'n^3': 'n³',
		'2^n': '2ⁿ',
		'n 2^n': 'n·2ⁿ',
		'n^2 2^n': 'n²·2ⁿ',
		'n!': 'n!',
	};
	return `O(${map[c]})`;
}

/** Zone words, per language. */
export const ZONE_TEXT: Record<Lang, Record<Zone, string>> = {
	en: { comfortable: 'comfortable', fits: 'fits', tight: 'tight: the constant decides', slow: 'too slow' },
	vi: { comfortable: 'thoải mái', fits: 'vừa đủ', tight: 'sát nút: hằng số quyết định', slow: 'quá chậm' },
};

/** Short zone words for chips and the inline variant. */
export const ZONE_SHORT: Record<Lang, Record<Zone, string>> = {
	en: { comfortable: 'comfortable', fits: 'fits', tight: 'tight', slow: 'too slow' },
	vi: { comfortable: 'thoải mái', fits: 'vừa đủ', tight: 'sát nút', slow: 'quá chậm' },
};

/** Gauge scale: log10(ratio) from -4 (10^4 ops at 1 s) to +4 (10^12). Values outside are pinned to the ends. */
export const GAUGE_MIN = -4;
export const GAUGE_MAX = 4;

/** Fraction 0..1 along the gauge for a log10 ratio, clamped. */
export function gaugeFraction(log10Ratio: number): number {
	const f = (log10Ratio - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN);
	return Math.min(1, Math.max(0, f));
}

/** Gauge fractions where the zones change: [comfortable|fits, fits|tight, tight|slow]. */
export const ZONE_STOPS = [
	gaugeFraction(Math.log10(ZONE_LIMITS.comfortable)),
	gaugeFraction(Math.log10(ZONE_LIMITS.fits)),
	gaugeFraction(Math.log10(ZONE_LIMITS.tight)),
] as const;

/** Point on a semicircle (angle 180° at fraction 0, 0° at fraction 1), SVG coordinates. */
export function arcPoint(cx: number, cy: number, r: number, f: number): [number, number] {
	const a = Math.PI * (1 - f);
	return [Math.round((cx + r * Math.cos(a)) * 100) / 100, Math.round((cy - r * Math.sin(a)) * 100) / 100];
}

/** SVG path of an arc band between fractions f0 and f1 along the semicircle. */
export function arcPath(cx: number, cy: number, r: number, f0: number, f1: number): string {
	const [x0, y0] = arcPoint(cx, cy, r, f0);
	const [x1, y1] = arcPoint(cx, cy, r, f1);
	return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

/** The rungs of "read n, know the complexity". Thresholds match topics/foundations/reasoning (How Far It Scales). */
export interface Rung {
	/** The largest n for this rung (used for the op count). */
	n: number;
	/** Text of the limit, e.g. "10–11", "10⁴". */
	limit: Record<Lang, string>;
	/** A second, commonly seen bound, e.g. 5000 for n^2. */
	alt?: Record<Lang, string>;
	complexity: Complexity;
	/** Further complexities that also fit at this n (printed next to the main one). */
	also?: Complexity[];
	/** The next slower complexity, shown failing at this n. */
	slower?: Complexity;
	examples: Record<Lang, string[]>;
}

export const LADDER: Rung[] = [
	{
		n: 11,
		limit: { en: '10–11', vi: '10–11' },
		complexity: 'n!',
		examples: { en: ['try every order', 'all permutations'], vi: ['thử mọi thứ tự', 'duyệt mọi hoán vị'] },
	},
	{
		n: 25,
		limit: { en: '20–25', vi: '20–25' },
		alt: { en: 'n·2ⁿ: up to about 20', vi: 'n·2ⁿ: tới khoảng 20' },
		complexity: '2^n',
		slower: 'n!',
		examples: { en: ['every subset', 'bitmask DP'], vi: ['duyệt mọi tập con', 'DP bitmask'] },
	},
	{
		n: 500,
		limit: { en: '500', vi: '500' },
		complexity: 'n^3',
		slower: '2^n',
		examples: { en: ['Floyd–Warshall', 'interval DP', 'triple loop'], vi: ['Floyd–Warshall', 'DP đoạn', 'ba vòng lặp lồng'] },
	},
	{
		n: 1e4,
		limit: { en: '10⁴', vi: '10⁴' },
		alt: { en: 'statements often say 5000', vi: 'đề hay cho 5000' },
		complexity: 'n^2',
		slower: 'n^3',
		examples: { en: ['all pairs', 'LCS / edit distance', 'O(n²) DP'], vi: ['xét mọi cặp', 'LCS / khoảng cách chỉnh sửa', 'DP O(n²)'] },
	},
	{
		n: 1e6,
		limit: { en: '10⁶', vi: '10⁶' },
		alt: { en: 'at 10⁵ also n log² n and n√n', vi: 'với 10⁵ thì n log² n và n√n cũng qua' },
		complexity: 'n log n',
		slower: 'n^2',
		examples: { en: ['sort', 'binary search', 'segment tree, Fenwick'], vi: ['sắp xếp', 'tìm kiếm nhị phân', 'cây phân đoạn, Fenwick'] },
	},
	{
		n: 1e8,
		limit: { en: '10⁷–10⁸', vi: '10⁷–10⁸' },
		complexity: 'n',
		slower: 'n log n',
		examples: { en: ['one scan', 'prefix sums', 'two pointers'], vi: ['quét một lượt', 'mảng cộng dồn', 'hai con trỏ'] },
	},
	{
		n: 1e18,
		limit: { en: 'larger', vi: 'lớn hơn' },
		alt: { en: 'up to 10¹⁸', vi: 'tới 10¹⁸' },
		complexity: 'log n',
		also: ['1'],
		slower: 'n',
		examples: { en: ['binary search on the answer', 'fast power', 'a formula'], vi: ['chặt nhị phân đáp án', 'lũy thừa nhanh', 'một công thức'] },
	},
];
