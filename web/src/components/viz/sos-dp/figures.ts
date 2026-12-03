/**
 * Static figures and printed numbers of the SOS DP page (EN and VI import the same functions).
 * The step figures are steps of the bits engine's SOS demo (engines/bits/demos.ts `sos`), which runs the
 * lines of subset_zeta_transform in templates/dp/sos-dp-zeta.cpp; the overview (the 3-cube), the witness
 * array of Compatible Numbers and the counterexample are built here from small models.
 * sos-dp.test.ts asserts every number the page prints.
 */
import template from '../../../../../templates/dp/sos-dp-zeta.cpp?raw';
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import { extractSos, SOS_EXAMPLE, sos, sosBrute } from '../engines/bits/demos';
import type { BitsState } from '../engines/bits/bits';

export const SOS_CODE = extractSos(template);
export const EXAMPLE = SOS_EXAMPLE; // a[0..7] = 3 1 4 1 5 9 2 6
export const BITS = 3;

const bin = (x: number, w: number) => x.toString(2).padStart(w, '0');

/* ------------------------------------------------------------------ the transforms (models) */

/** subset zeta, the template's loop order (bit outside, mask inside). Returns the array after every layer. */
export function subsetLayers(a: number[], bits: number): number[][] {
	const f = a.slice();
	const out = [f.slice()];
	for (let b = 0; b < bits; b++) {
		for (let m = 0; m < 1 << bits; m++) if (m & (1 << b)) f[m] += f[m ^ (1 << b)];
		out.push(f.slice());
	}
	return out;
}
export const subsetZeta = (a: number[], bits: number) => subsetLayers(a, bits).at(-1)!;

export function supersetZeta(a: number[], bits: number): number[] {
	const f = a.slice();
	for (let b = 0; b < bits; b++) for (let m = 0; m < 1 << bits; m++) if (!(m & (1 << b))) f[m] += f[m | (1 << b)];
	return f;
}

export function subsetMobius(fIn: number[], bits: number): number[] {
	const f = fIn.slice();
	for (let b = 0; b < bits; b++) for (let m = 0; m < 1 << bits; m++) if (m & (1 << b)) f[m] -= f[m ^ (1 << b)];
	return f;
}

/** The wrong loop order: mask outside, bit inside (Common Mistake / counterexample). */
export function swappedLoops(a: number[], bits: number): number[] {
	const f = a.slice();
	for (let m = 0; m < 1 << bits; m++) for (let b = 0; b < bits; b++) if (m & (1 << b)) f[m] += f[m ^ (1 << b)];
	return f;
}

/** propagate_any_subset after marking the given values (witness[v] = v). */
export function witnessArray(values: number[], bits: number): number[] {
	const w = Array<number>(1 << bits).fill(-1);
	for (const v of values) w[v] = v;
	for (let b = 0; b < bits; b++) for (let m = 0; m < 1 << bits; m++) if (m & (1 << b) && w[m] === -1) w[m] = w[m ^ (1 << b)];
	return w;
}

/** Compatible Numbers: the answers of the template solution with a `bits`-bit universe. */
export function compatible(values: number[], bits: number): number[] {
	const w = witnessArray(values, bits);
	const full = (1 << bits) - 1;
	return values.map((x) => w[full ^ x]);
}

/** Brute force for Compatible Numbers: every valid partner of each value (sorted, distinct). */
export function partners(values: number[]): number[][] {
	return values.map((x) => [...new Set(values.filter((y) => (x & y) === 0))].sort((p, q) => p - q));
}

export { sosBrute };

/* ------------------------------------------------------------------ steps of the worked example */

export const exampleSteps = (): Step<BitsState>[] => collect(sos(EXAMPLE, BITS, SOS_CODE));

/** Indices of the five step figures. */
export function stepIndex(S: Step<BitsState>[] = exampleSteps()) {
	const find = (msg: string, bit?: number, mask?: number) =>
		S.findIndex((s) => s.msg === msg && (bit === undefined || s.vars?.bit === bit) && (mask === undefined || s.vars?.mask === mask));
	return {
		start: 0,
		layer0: find('sos.layerDone', 0),
		add3: find('sos.add', 1, 3),
		layer1: find('sos.layerDone', 1),
		end: S.length - 1,
		total: S.length,
	};
}

/* ------------------------------------------------------------------ overview: the 3-cube */

const OV = {
	en: { title: 'The 3-cube: an arrow adds one bit b (label = b)', tree: 'carries a value in layer b (bits added in increasing order)', other: 'never used to reach 111' },
	vi: { title: 'Khối lập phương 3 chiều: mỗi mũi tên bật một bit b (nhãn = b)', tree: 'chở giá trị ở tầng b (bật bit theo thứ tự tăng dần)', other: 'không dùng để tới 111' },
} satisfies Record<Lang, Record<string, string>>;

/** Position of a 3-bit mask: popcount = level (0 at the bottom), left to right inside a level. */
const POS: Record<number, [number, number]> = {
	0: [0.5, 1],
	1: [0.15, 0.66],
	2: [0.5, 0.66],
	4: [0.85, 0.66],
	3: [0.15, 0.33],
	5: [0.5, 0.33],
	6: [0.85, 0.33],
	7: [0.5, 0],
};

/**
 * Overview figure: the Hasse diagram of {0, 1, 2}. Green arrows: s -> s | 2^b with b the lowest bit
 * missing from s (relative to 111); they form a tree, so every submask reaches 111 along exactly one path.
 */
export function overview(lang: Lang) {
	const t = OV[lang];
	const nodes = Object.entries(POS).map(([k, [x, y]]) => {
		const m = Number(k);
		return { id: m, label: bin(m, 3), x, y, mark: (m === 7 ? 'active' : undefined) as Mark | undefined };
	});
	const edges: { from: number; to: number; label: string; mark: Mark }[] = [];
	for (let s = 0; s < 8; s++)
		for (let b = 0; b < 3; b++)
			if (!(s & (1 << b))) {
				const lowestMissing = [0, 1, 2].find((c) => !(s & (1 << c)))!;
				edges.push({ from: s, to: s | (1 << b), label: String(b), mark: b === lowestMissing ? 'done' : 'muted' });
			}
	return {
		nodes,
		edges,
		title: t.title,
		legend: [
			{ mark: 'done' as Mark, label: t.tree },
			{ mark: 'muted' as Mark, label: t.other },
		],
	};
}

/** For each submask s of 111: the masks on its path to 111 (bits added in increasing order). */
export function treePaths(target = 7): Record<number, number[]> {
	const out: Record<number, number[]> = {};
	for (let s = 0; s < 8; s++) {
		if ((s & target) !== s) continue;
		const path = [s];
		let cur = s;
		for (let b = 0; b < 3; b++) if (target & (1 << b) && !(cur & (1 << b))) path.push((cur |= 1 << b));
		out[s] = path;
	}
	return out;
}

/* ------------------------------------------------------------------ Compatible Numbers, sample 3 */

export const SAMPLE3 = [10, 6, 9, 8, 2];
export const SAMPLE3_OFFICIAL = [-1, 8, 2, 2, 8];

const WT = {
	en: { title: 'witness[mask] after the sweep (sample 3, 4 bits)', ans: 'queried full ^ x: partner found', none: 'queried full ^ x: no partner (−1)', present: 'a value of the array' },
	vi: { title: 'witness[mask] sau khi quét (ví dụ 3, 4 bit)', ans: 'truy vấn full ^ x: có bạn', none: 'truy vấn full ^ x: không có (−1)', present: 'một giá trị của mảng' },
} satisfies Record<Lang, Record<string, string>>;

export function witnessFigure(lang: Lang, values: number[] = SAMPLE3, bits = 4) {
	const t = WT[lang];
	const w = witnessArray(values, bits);
	const full = (1 << bits) - 1;
	const marks: Record<number, Mark | undefined> = {};
	for (const v of values) marks[v] = 'visited';
	for (const x of values) marks[full ^ x] = w[full ^ x] === -1 ? 'bad' : 'done';
	const half = w.length / 2;
	const part = (from: number) => ({
		values: w.slice(from, from + half),
		subs: w.slice(from, from + half).map((_, k) => bin(from + k, bits)),
		marks: Object.fromEntries(Object.entries(marks).filter(([m]) => +m >= from && +m < from + half).map(([m, v]) => [+m - from, v])) as Record<number, Mark | undefined>,
	});
	return {
		values: w,
		/** Masks 0..7 and 8..15 as two strips of 8 cells (readable at 390 px). */
		rows: [part(0), part(half)],
		marks,
		title: t.title,
		legend: [
			{ mark: 'visited' as Mark, label: t.present },
			{ mark: 'done' as Mark, label: t.ans },
			{ mark: 'bad' as Mark, label: t.none },
		],
	};
}

/* ------------------------------------------------------------------ counterexample: swapped loops */

export const COUNTER = [1, 1, 1, 1];

const CT = {
	en: { right: 'bit outside, mask inside', wrong: 'mask outside, bit inside', bad: 'a[00] counted twice' },
	vi: { right: 'bit ở ngoài, mask ở trong', wrong: 'mask ở ngoài, bit ở trong', bad: 'a[00] bị đếm hai lần' },
} satisfies Record<Lang, Record<string, string>>;

export function counterFigure(lang: Lang) {
	const t = CT[lang];
	const right = subsetZeta(COUNTER, 2);
	const wrong = swappedLoops(COUNTER, 2);
	const subs = COUNTER.map((_, m) => bin(m, 2));
	return {
		right: { values: right, subs, title: `${t.right}: f = ${right.join(' ')}`, marks: { 3: 'done' as Mark } },
		wrong: { values: wrong, subs, title: `${t.wrong}: f = ${wrong.join(' ')}`, marks: { 3: 'bad' as Mark } },
		legend: [
			{ mark: 'done' as Mark, label: lang === 'en' ? 'f[11] = 4: each submask once' : 'f[11] = 4: mỗi mặt nạ con một lần' },
			{ mark: 'bad' as Mark, label: t.bad },
		],
	};
}

/* ------------------------------------------------------------------ numbers of How Far It Scales */

export function scaleRows() {
	return [16, 20, 22, 24, 26].map((b) => ({
		bits: b,
		states: 2 ** b,
		sos: b * 2 ** b,
		three: 3 ** b,
		intBytes: 4 * 2 ** b,
	}));
}

export function scaleNumbers() {
	const n = 1e6;
	return {
		size22: 2 ** 22,
		ops22: 22 * 2 ** 22,
		three22: 3 ** 22,
		four22: 4 ** 22,
		pairs: n * n,
		bytes22: 4 * 2 ** 22,
		maxValueBits: Math.floor(Math.log2(4e6)) + 1,
	};
}
