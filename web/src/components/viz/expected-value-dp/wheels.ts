/**
 * Expected Value DP: the model behind the figures and the visualizer of the Expected Value DP page. The generator
 * `wheelsDp` mirrors expected_value_dp in templates/dp/expected-value-dp.cpp on a small Roulettes instance (ABC314 E):
 * state x = points so far (capped at M), one action per wheel, outcome 0 = self-loop. Table rows: E_i(x) for every
 * wheel, then E(x) = min over the wheels; columns x = 0..M. Values are exact fractions (BigInt), so every number
 * the page prints is checked exactly.
 */
import template from '../../../../../templates/dp/expected-value-dp.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { copyTable, type Cell, type DpRead, type DpTableState } from '../engines/dp-table/dp-table';

export interface Wheel {
	cost: number;
	faces: number[];
}
export interface Instance {
	m: number;
	wheels: Wheel[];
}

/** The worked example: M = 4, wheel A costs 1 and shows {1, 2}, wheel B costs 1 and shows {0, 3}. */
export const EXAMPLE: Instance = { m: 4, wheels: [{ cost: 1, faces: [1, 2] }, { cost: 1, faces: [0, 3] }] };
/** Visualizer limits. */
export const LIMITS = { mMax: 8, wheelsMax: 3, facesMax: 4, costMax: 9 };
export const NAMES = ['A', 'B', 'C'];

export const CODE = extractBlock(template, 'vector<double> expected_value_dp');

/* ------------------------------------------------------------------ exact fractions */

export class Q {
	readonly n: bigint;
	readonly d: bigint;
	constructor(n: bigint | number, d: bigint | number = 1n) {
		let a = BigInt(n), b = BigInt(d);
		if (b < 0n) (a = -a), (b = -b);
		const g = Q.gcd(a < 0n ? -a : a, b) || 1n;
		this.n = a / g;
		this.d = b / g;
	}
	static gcd(a: bigint, b: bigint): bigint {
		return b === 0n ? a : Q.gcd(b, a % b);
	}
	add(o: Q) { return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
	sub(o: Q) { return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
	mul(o: Q) { return new Q(this.n * o.n, this.d * o.d); }
	div(o: Q) { return new Q(this.n * o.d, this.d * o.n); }
	lt(o: Q) { return this.n * o.d < o.n * this.d; }
	eq(o: Q) { return this.n === o.n && this.d === o.d; }
	value() { return Number(this.n) / Number(this.d); }
	toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
}

/** E_i(x) and E(x) for every x, plus the best wheel per state (ties: the first wheel). */
export function solve(inst: Instance) {
	const { m, wheels } = inst;
	const e: Q[] = Array.from({ length: m + 1 }, () => new Q(0));
	const per: (Q | null)[][] = wheels.map(() => Array<Q | null>(m + 1).fill(null));
	const best: number[] = Array(m).fill(0);
	for (let x = m - 1; x >= 0; x--) {
		wheels.forEach((w, i) => {
			const p = new Q(1, w.faces.length);
			let stay = new Q(0), rest = new Q(w.cost);
			for (const f of w.faces) {
				const y = Math.min(x + f, m);
				if (y === x) stay = stay.add(p);
				else rest = rest.add(p.mul(e[y]));
			}
			per[i][x] = rest.div(new Q(1).sub(stay));
		});
		let b = 0;
		for (let i = 1; i < wheels.length; i++) if (per[i][x]!.lt(per[b][x]!)) b = i;
		best[x] = b;
		e[x] = per[b][x]!;
	}
	return { e, per, best };
}

/** The expected cost of a fixed rule "always wheel i" (the worked example compares it with the optimum). */
export function fixedRule(inst: Instance, i: number): Q {
	return solve({ m: inst.m, wheels: [inst.wheels[i]] }).e[0];
}

/* ------------------------------------------------------------------ legend */

export const legend = {
	en: [
		{ mark: 'active' as Mark, label: 'cell being computed' },
		{ mark: 'visited' as Mark, label: 'final values it reads' },
		{ mark: 'done' as Mark, label: 'the best wheel at this state' },
		{ mark: 'muted' as Mark, label: 'end state: no play' },
	],
	vi: [
		{ mark: 'active' as Mark, label: 'ô đang tính' },
		{ mark: 'visited' as Mark, label: 'các giá trị đã chốt được đọc' },
		{ mark: 'done' as Mark, label: 'vòng quay tốt nhất ở trạng thái này' },
		{ mark: 'muted' as Mark, label: 'trạng thái kết thúc: không quay' },
	],
};

/* ------------------------------------------------------------------ messages */

export const messages: Messages = {
	en: {
		'ev.init': 'e[{m}] = 0: with {m} points you are done (an end state). The states are filled from x = {last} down to 0, so every later state is final when x is computed.',
		'ev.action': 'x = {x}, wheel {w} (cost {c}): self-loop probability stay = {stay}; rest = {c}{terms} = {rest}. Solve e = rest + stay · e: E_{w}({x}) = rest / (1 − stay) = {v}.',
		'ev.best': 'E({x}) = min({all}) = {v}: wheel {w} is the best play with {x} points.',
		'ev.done': 'E(0) = {v} ≈ {dec}: the answer. Best wheel for x = 0..{last}: {policy}.',
	},
	vi: {
		'ev.init': 'e[{m}] = 0: có {m} điểm là xong (trạng thái kết thúc). Các trạng thái được điền từ x = {last} xuống 0, nên mọi trạng thái sau đã chốt khi tính x.',
		'ev.action': 'x = {x}, vòng quay {w} (giá {c}): xác suất vòng tự thân stay = {stay}; rest = {c}{terms} = {rest}. Giải e = rest + stay · e: E_{w}({x}) = rest / (1 − stay) = {v}.',
		'ev.best': 'E({x}) = min({all}) = {v}: vòng quay {w} là lựa chọn tốt nhất khi có {x} điểm.',
		'ev.done': 'E(0) = {v} ≈ {dec}: đáp án. Vòng quay tốt nhất với x = 0..{last}: {policy}.',
	},
};

/* ------------------------------------------------------------------ generator */

/**
 * Steps: init, then for x = M - 1 down to 0 one step per wheel (its solved value) and one "best" step,
 * then the answer. The worked example (M = 4, two wheels) gives 1 + 4 · 3 + 1 = 14 steps.
 */
export function* wheelsDp(inst: Instance, _lang: Lang = 'en', code = CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const { m, wheels } = inst;
	const W = wheels.length;
	const rowE = W; // the last row holds E(x)
	const cells: (string | number | null)[][] = Array.from({ length: W + 1 }, () => Array<string | number | null>(m + 1).fill(null));
	const e: Q[] = Array.from({ length: m + 1 }, () => new Q(0));
	const per: Q[][] = wheels.map(() => Array<Q>(m + 1).fill(new Q(0)));
	const chosen: Record<string, Mark | undefined> = {};
	const endCells: Cell[] = wheels.map((_, i) => [i, m] as Cell);
	for (let i = 0; i < W; i++) cells[i][m] = '–';
	const base = {
		rowHeaders: [...wheels.map((_, i) => `E_${NAMES[i]}`), 'E'],
		colHeaders: Array.from({ length: m + 1 }, (_, x) => x),
		corner: 'x',
	};
	const snap = (extra: Partial<DpTableState> = {}): DpTableState => ({
		...base,
		cells: copyTable(cells),
		muted: endCells,
		...extra,
		marks: { ...chosen, ...(extra.marks ?? {}) },
	});

	cells[rowE][m] = 0;
	yield { state: snap({ active: [rowE, m] }), line: line('vector<double> e(n, 0.0);'), msg: 'ev.init', vars: { n: m + 1 }, args: { m, last: m - 1 } };

	const policy: string[] = [];
	for (let x = m - 1; x >= 0; x--) {
		for (let i = 0; i < W; i++) {
			const w = wheels[i];
			const k = w.faces.length;
			const p = new Q(1, k);
			let stay = new Q(0), rest = new Q(w.cost);
			const terms: string[] = [];
			const reads: DpRead[] = [];
			const seen = new Map<number, number>();
			for (const f of w.faces) {
				const y = Math.min(x + f, m);
				if (y === x) stay = stay.add(p);
				else {
					rest = rest.add(p.mul(e[y]));
					seen.set(y, (seen.get(y) ?? 0) + 1);
				}
			}
			for (const [y, c] of [...seen.entries()].sort((a, b) => a[0] - b[0])) {
				const pr = new Q(c, k);
				terms.push(` + ${pr}·${e[y]}`);
				reads.push({ at: [rowE, y], label: `×${pr}` });
			}
			const v = rest.div(new Q(1).sub(stay));
			per[i][x] = v;
			cells[i][x] = v.toString();
			yield {
				state: snap({ active: [i, x], reads }),
				line: line('double v = rest / (1 - stay);'),
				msg: 'ev.action',
				vars: { x, stay: stay.toString(), rest: rest.toString(), v: v.toString() },
				args: { x, w: NAMES[i], c: w.cost, stay: stay.toString(), terms: terms.join(''), rest: rest.toString(), v: v.toString() },
			};
		}
		let b = 0;
		for (let i = 1; i < W; i++) if (per[i][x].lt(per[b][x])) b = i;
		e[x] = per[b][x];
		cells[rowE][x] = e[x].toString();
		chosen[`${b},${x}`] = 'done';
		policy[x] = NAMES[b];
		const reads: DpRead[] = wheels.map((_, i) => ({ at: [i, x] as Cell, chosen: i === b }));
		yield {
			state: snap({ active: [rowE, x], reads }),
			line: line('e[x] = best;'),
			msg: 'ev.best',
			vars: { x, best: e[x].toString() },
			args: { x, all: per.map((r) => r[x].toString()).join(', '), v: e[x].toString(), w: NAMES[b] },
		};
	}
	yield {
		state: snap({ path: [[rowE, 0]] }),
		line: line('return e;'),
		msg: 'ev.done',
		vars: { 'e[0]': e[0].toString() },
		args: { v: e[0].toString(), dec: e[0].value().toFixed(4), last: m - 1, policy: policy.join(' ') },
	};
}

/** Parse "M; c f f ..; c f f .." for the visualizer (e.g. "4; 1 1 2; 1 0 3"); null when invalid. */
export function parseInstance(raw: string): Instance | null {
	const parts = raw.split(';').map((s) => s.trim()).filter(Boolean);
	if (parts.length < 2 || parts.length > LIMITS.wheelsMax + 1) return null;
	const m = Number(parts[0]);
	if (!Number.isInteger(m) || m < 1 || m > LIMITS.mMax) return null;
	const wheels: Wheel[] = [];
	for (const p of parts.slice(1)) {
		const v = p.split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length < 2 || v.length > LIMITS.facesMax + 1 || v.some((t) => !Number.isInteger(t))) return null;
		const [cost, ...faces] = v;
		if (cost < 1 || cost > LIMITS.costMax) return null;
		if (faces.some((f) => f < 0 || f > m) || !faces.some((f) => f > 0)) return null;
		wheels.push({ cost, faces });
	}
	return { m, wheels };
}

/** Text form of an instance (inverse of parseInstance). */
export const formatInstance = (inst: Instance) => [String(inst.m), ...inst.wheels.map((w) => [w.cost, ...w.faces].join(' '))].join('; ');
