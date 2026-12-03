/**
 * Model and visualizer steps of the Burnside / Pólya page: burnside_orbits() of
 * templates/combinatorics/burnside-cyclic-necklaces.cpp on the rotation group of an n-bead necklace.
 * For every rotation r the beads split into cycles (i -> i + r mod n); a colouring fixed by r is constant on
 * each cycle, so fix(r) = m^cycles. The answer is the average of fix(r) over the n rotations.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/combinatorics/burnside-cyclic-necklaces.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';

export const CODE = extractBlock(template, 'int cycle_count(', 'long long count_necklaces(long long n, long long m) {');

export interface NecklaceInput {
	n: number;
	m: number;
}
/** Worked example: 6 beads, 2 colours -> 14 necklaces. */
export const EXAMPLE: NecklaceInput = { n: 6, m: 2 };
export const LIMITS = { nMax: 8, mMax: 4 };

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Rotation by r as a permutation: position i goes to (i + r) mod n. */
export const rotation = (n: number, r: number) => Array.from({ length: n }, (_, i) => (i + r) % n);

/** Cycles of a permutation, each listed from its smallest element in the order the template walks it. */
export function cyclesOf(p: number[]): number[][] {
	const seen = p.map(() => false);
	const out: number[][] = [];
	for (let s = 0; s < p.length; s++) {
		if (seen[s]) continue;
		const cyc: number[] = [];
		for (let v = s; !seen[v]; v = p[v]) (seen[v] = true), cyc.push(v);
		out.push(cyc);
	}
	return out;
}

/** One row of the calculation table: rotation r, its number of cycles, m^cycles, running sum. */
export interface RotRow {
	r: number;
	cycles: number;
	fix: number;
	sum: number;
}
export function rotationRows({ n, m }: NecklaceInput): RotRow[] {
	let sum = 0;
	return Array.from({ length: n }, (_, r) => {
		const cycles = cyclesOf(rotation(n, r)).length;
		const fix = m ** cycles;
		sum += fix;
		return { r, cycles, fix, sum };
	});
}
export const necklaces = (input: NecklaceInput) => rotationRows(input).at(-1)!.sum / input.n;

/** Brute force: smallest rotation of every colouring, count the distinct ones. */
export function necklaceBrute({ n, m }: NecklaceInput, flips = false): number {
	const seen = new Set<string>();
	const s = Array<number>(n).fill(0);
	for (;;) {
		let best = s.join(',');
		for (let r = 0; r < n; r++) {
			const t = Array<number>(n);
			for (let i = 0; i < n; i++) t[(i + r) % n] = s[i];
			const a = t.join(',');
			if (a < best) best = a;
			if (flips) {
				const b = [...t].reverse().join(',');
				if (b < best) best = b;
			}
		}
		seen.add(best);
		let i = 0;
		while (i < n && s[i] === m - 1) s[i++] = 0;
		if (i === n) break;
		s[i]++;
	}
	return seen.size;
}

export interface BurnsideState {
	n: number;
	m: number;
	/** current rotation (null before the first one) */
	r: number | null;
	perm: number[];
	/** cycle number (1-based) of each bead in the current rotation, null = not walked yet */
	cycleOf: (number | null)[];
	/** cycle being walked (1-based), null when none */
	current: number | null;
	/** fix(r) for the rotations done so far, null = not yet */
	fix: (number | null)[];
	sum: number;
	done: boolean;
}

export const messages: Messages = {
	en: {
		start: 'The group has {n} rotations of a necklace with {n} beads and {m} colours. sum = 0.',
		identity: 'r = 0 (the identity) moves nothing: every bead is a cycle of its own, {n} cycles.',
		cycle: 'r = {r}: cycle {c} is {list} (length {len}). A fixed colouring gives all these beads one colour.',
		fix: 'r = {r}: {cycles} cycles, so fix = {m}^{cycles} = {fix} colourings are unchanged by this rotation. sum = {sum}.',
		done: 'All {n} rotations done: sum = {sum}, and the number of necklaces is {sum} / {n} = {answer}.',
	},
	vi: {
		start: 'Nhóm có {n} phép quay của vòng cổ {n} hạt với {m} màu. sum = 0.',
		identity: 'r = 0 (phép đồng nhất) không di chuyển gì: mỗi hạt là một chu trình riêng, có {n} chu trình.',
		cycle: 'r = {r}: chu trình {c} là {list} (độ dài {len}). Một cách tô cố định phải tô cùng một màu cho mọi hạt này.',
		fix: 'r = {r}: có {cycles} chu trình, nên fix = {m}^{cycles} = {fix} cách tô không đổi qua phép quay này. sum = {sum}.',
		done: 'Xong cả {n} phép quay: sum = {sum}, và số vòng cổ là {sum} / {n} = {answer}.',
	},
};

export function* burnsideSteps({ n, m }: NecklaceInput, code = CODE): Generator<Step<BurnsideState>> {
	const line = lineFinder(code);
	const L = {
		start: line('long long sum = 0;'),
		cycle: line('++cycles;'),
		fix: line('sum = (sum + mod_pow(m, c)) % MOD;'),
		ret: line('return sum * mod_inv((long long)group.size()) % MOD;'),
	};
	const fix: (number | null)[] = Array(n).fill(null);
	let sum = 0;
	const base = (r: number | null, perm: number[], cycleOf: (number | null)[], current: number | null, done = false): BurnsideState => ({
		n,
		m,
		r,
		perm: [...perm],
		cycleOf: [...cycleOf],
		current,
		fix: [...fix],
		sum,
		done,
	});
	yield { state: base(null, rotation(n, 0), Array(n).fill(null), null), line: L.start, msg: 'start', vars: { sum }, args: { n, m } };
	for (let r = 0; r < n; r++) {
		const perm = rotation(n, r);
		const cycles = cyclesOf(perm);
		const cycleOf: (number | null)[] = Array(n).fill(null);
		if (r === 0) {
			cycles.forEach((c, k) => c.forEach((v) => (cycleOf[v] = k + 1)));
			yield { state: base(r, perm, cycleOf, null), line: L.cycle, msg: 'identity', vars: { r, cycles: n }, args: { n } };
		} else {
			for (let k = 0; k < cycles.length; k++) {
				cycles[k].forEach((v) => (cycleOf[v] = k + 1));
				yield {
					state: base(r, perm, cycleOf, k + 1),
					line: L.cycle,
					msg: 'cycle',
					vars: { r, cycles: k + 1 },
					args: { c: k + 1, list: cycles[k].join(' → '), len: cycles[k].length },
				};
			}
		}
		fix[r] = m ** cycles.length;
		sum += fix[r]!;
		yield { state: base(r, perm, cycleOf, null), line: L.fix, msg: 'fix', vars: { r, c: cycles.length, sum }, args: { cycles: cycles.length, m, fix: fix[r]! } };
	}
	yield { state: base(null, rotation(n, 0), Array(n).fill(null), null, true), line: L.ret, msg: 'done', vars: { sum }, args: { n, answer: sum / n } };
}

/** Marks of the beads and arrows in one state (kit/marks.ts meaning). */
export function beadMarks(s: BurnsideState): (Mark | undefined)[] {
	return s.cycleOf.map((c) => (s.done ? 'done' : c === null ? undefined : c === s.current ? 'active' : 'visited'));
}

/** Legend and labels of the view. */
export const VIEW_TEXT: Record<Lang, { beads: (r: number | null) => string; fix: string; legend: { mark: Mark; label: string }[]; input: string; err: string }> = {
	en: {
		beads: (r) => (r === null ? 'Necklace positions 0..n−1' : `Rotation r = ${r}: bead i moves to i + ${r} mod n (letter = cycle)`),
		fix: 'fix(r) = m^cycles for r = 0..n−1',
		legend: [
			{ mark: 'active', label: 'cycle being walked / current rotation' },
			{ mark: 'visited', label: 'earlier cycles of this rotation' },
			{ mark: 'done', label: 'all rotations counted' },
		],
		input: '"n m" with 1 ≤ n ≤ 8 beads and 1 ≤ m ≤ 4 colours',
		err: 'Write two whole numbers "n m" with 1 ≤ n ≤ 8 and 1 ≤ m ≤ 4.',
	},
	vi: {
		beads: (r) => (r === null ? 'Các vị trí 0..n−1 của vòng cổ' : `Phép quay r = ${r}: hạt i đi tới i + ${r} mod n (chữ cái = chu trình)`),
		fix: 'fix(r) = m^(số chu trình) với r = 0..n−1',
		legend: [
			{ mark: 'active', label: 'chu trình đang duyệt / phép quay hiện tại' },
			{ mark: 'visited', label: 'các chu trình trước của phép quay này' },
			{ mark: 'done', label: 'đã đếm xong mọi phép quay' },
		],
		input: '"n m" với 1 ≤ n ≤ 8 hạt và 1 ≤ m ≤ 4 màu',
		err: 'Hãy viết hai số nguyên "n m" với 1 ≤ n ≤ 8 và 1 ≤ m ≤ 4.',
	},
};

export function parseInput(s: string): NecklaceInput | null {
	const p = s.trim().split(/\s+/).map(Number);
	if (p.length !== 2 || !p.every(Number.isInteger)) return null;
	const [n, m] = p;
	if (n < 1 || n > LIMITS.nMax || m < 1 || m > LIMITS.mMax) return null;
	return { n, m };
}
