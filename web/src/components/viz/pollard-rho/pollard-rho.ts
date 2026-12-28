/**
 * Model and visualizer steps of the Pollard-Rho page (dp-table engine): rho_attempt exactly as in
 * templates/math/pollard-rho-factorize.cpp (x -> x^2 + c mod n, Brent's cycle finding, gcd batched over
 * BATCH = 128 steps, replay when the batch overshoots). One row per hare step of a compare loop.
 * The column "y mod p" shows the hidden prime p (the smallest prime factor of n), which the algorithm
 * never sees: it is there to show why the gcd finds p.
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/pollard-rho-factorize.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export const RHO_CODE = extractBlock(template, 'u64 rho_attempt(');
export const BATCH = 128;
/** Worked example: n = 3599 = 59 * 61, x0 = 2, c = 1. */
export const EXAMPLE = { n: 3599, x0: 2, c: 1 };
/** The visualizer accepts odd composite n in this range (n^2 stays below 2^53). */
export const N_MIN = 9;
export const N_MAX = 100000;
/** Stop drawing after this many table rows (a huge cycle would make an unreadable table). */
export const ROW_CAP = 64;

export function gcd(a: number, b: number): number {
	while (b) [a, b] = [b, a % b];
	return a;
}
export const mulMod = (a: number, b: number, m: number) => Number((BigInt(a) * BigInt(b)) % BigInt(m));
export function smallestPrime(n: number): number {
	for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
	return n;
}
export const isPrime = (n: number) => n >= 2 && smallestPrime(n) === n;
/** The sequence x_0 = x0, x_{i+1} = x_i^2 + c mod m. */
export function sequence(x0: number, c: number, m: number, len: number): number[] {
	const out = [x0 % m];
	while (out.length < len) out.push((mulMod(out[out.length - 1], out[out.length - 1], m) + c) % m);
	return out;
}
/** Tail length mu and cycle length lambda of x -> x^2 + c mod m from x0 (by first-seen times). */
export function rhoShape(x0: number, c: number, m: number): { mu: number; lambda: number } {
	const seen = new Map<number, number>();
	let x = x0 % m;
	for (let i = 0; ; i++) {
		const j = seen.get(x);
		if (j !== undefined) return { mu: j, lambda: i - j };
		seen.set(x, i);
		x = (mulMod(x, x, m) + c) % m;
	}
}

export interface Row {
	/** round length r of Brent's loop */
	r: number;
	/** index of the tortoise x in the sequence, and its value */
	xi: number;
	x: number;
	/** index of the hare y, its value, |x - y|, the running product q */
	yi: number;
	y: number;
	diff: number;
	q: number;
	/** gcd(q, n) when this row ends a batch */
	g?: number;
	replay?: boolean;
}
export interface Trace {
	rows: Row[];
	result: number;
	/** true when the run stopped at ROW_CAP rows */
	capped: boolean;
}

/** rho_attempt of the template, recording every hare step of the compare loops and of the replay. */
export function rhoTrace(n: number, x0: number, c: number, batch = BATCH, cap = Infinity): Trace {
	const f = (v: number) => (mulMod(v, v, n) + c) % n;
	const rows: Row[] = [];
	let x = x0 % n,
		y = x0 % n,
		saved = y,
		q = 1,
		g = 1,
		pos = 0,
		xi = 0,
		savedPos = 0;
	for (let r = 1; g === 1; r *= 2) {
		x = y;
		xi = pos;
		for (let i = 0; i < r; i++) y = f(y);
		pos += r;
		for (let k = 0; k < r && g === 1; k += batch) {
			saved = y;
			savedPos = pos;
			for (let i = 0; i < Math.min(batch, r - k); i++) {
				y = f(y);
				pos++;
				const diff = Math.abs(x - y);
				q = mulMod(q, diff, n);
				rows.push({ r, xi, x, yi: pos, y, diff, q });
				if (rows.length >= cap) return { rows, result: 1, capped: true };
			}
			g = gcd(q, n);
			rows[rows.length - 1].g = g;
		}
	}
	if (g === n) {
		do {
			saved = f(saved);
			savedPos++;
			const diff = Math.abs(x - saved);
			g = gcd(diff, n);
			rows.push({ r: 0, xi, x, yi: savedPos, y: saved, diff, q: diff, g, replay: true });
			if (rows.length >= cap && g === 1) return { rows, result: 1, capped: true };
		} while (g === 1);
	}
	return { rows, result: g, capped: false };
}

/** factorize with deterministic attempts (x0 = 2, c = 1, 2, ...) instead of random ones: the split tree. */
export interface SplitNode {
	n: bigint;
	parent: bigint | null;
	id: string;
	parentId: string | null;
	prime: boolean;
	how?: string;
}
function isPrimeBig(n: bigint): boolean {
	if (n < 2n) return false;
	for (let d = 2n; d * d <= n; d++) if (n % d === 0n) return false;
	return true;
}
function rhoBig(n: bigint, x0: bigint, c: bigint): bigint {
	const f = (v: bigint) => (v * v + c) % n;
	const g2 = (a: bigint, b: bigint): bigint => (b === 0n ? a : g2(b, a % b));
	let x = x0,
		y = x0,
		q = 1n,
		g = 1n,
		saved = x0;
	for (let r = 1; g === 1n; r *= 2) {
		x = y;
		for (let i = 0; i < r; i++) y = f(y);
		for (let k = 0; k < r && g === 1n; k += BATCH) {
			saved = y;
			for (let i = 0; i < Math.min(BATCH, r - k); i++) {
				y = f(y);
				q = (q * (x > y ? x - y : y - x)) % n;
			}
			g = g2(q, n);
		}
	}
	if (g === n)
		do {
			saved = f(saved);
			g = g2(x > saved ? x - saved : saved - x, n);
		} while (g === 1n);
	return g;
}
export function splitTree(n: bigint): SplitNode[] {
	const out: SplitNode[] = [];
	let next = 0;
	const rec = (m: bigint, parentId: string | null, parent: bigint | null) => {
		const id = `s${next++}`;
		if (m === 1n) return;
		if (isPrimeBig(m)) {
			out.push({ n: m, parent, id, parentId, prime: true });
			return;
		}
		let d: bigint;
		let how: string;
		if (m % 2n === 0n) {
			d = 2n;
			how = 'even';
		} else {
			let c = 1n;
			for (;;) {
				d = rhoBig(m, 2n, c);
				if (d !== m) break;
				c++;
			}
			how = `c = ${c}`;
		}
		out.push({ n: m, parent, id, parentId, prime: false, how });
		rec(d, id, m);
		rec(m / d, id, m);
	};
	rec(n, null, null);
	return out;
}

export const messages: Messages = {
	en: {
		start: 'n = {n}, x₀ = {x0}, c = {c}: walk x → x² + {c} (mod n). Brent keeps the tortoise x still and lets the hare y run r = 1, 2, 4, … steps.',
		jump: 'Round r = {r}: the tortoise stays at x = x{xi} = {x}; the hare jumps r steps to x{yi0} without comparing.',
		step: 'Hare at x{yi} = {y}: |x − y| = {diff}; q = q · {diff} mod n = {q}. No gcd yet: it is batched.',
		stepHit: 'Hare at x{yi} = {y}: |x − y| = {diff} and y ≡ x (mod {p}) in secret, so p divides the difference; q = {q} now carries the factor {p}.',
		gcd1: 'End of the batch: gcd(q, n) = gcd({q}, {n}) = 1. No factor yet: double r.',
		found: 'End of the batch: gcd(q, n) = gcd({q}, {n}) = {g}, a proper divisor. {n} = {g} · {other}.',
		over: 'gcd(q, n) = n: the batch overshot (q became a multiple of n). Replay it one step at a time from its start.',
		replay: 'Replay x{yi} = {y}: gcd(|x − y|, n) = gcd({diff}, {n}) = {g}.',
		replayFound: 'Replay x{yi} = {y}: gcd({diff}, {n}) = {g}, a proper divisor. {n} = {g} · {other}.',
		fail: 'Replay x{yi} = {y}: gcd = n: x ≡ y modulo every prime at once. This (x₀, c) failed; pollard_rho retries with a new random start and constant.',
		cap: 'Stopped after {rows} rows to keep the table readable; the run would go on.',
	},
	vi: {
		start: 'n = {n}, x₀ = {x0}, c = {c}: đi theo x → x² + {c} (mod n). Brent giữ rùa x đứng yên và cho thỏ y chạy r = 1, 2, 4, … bước.',
		jump: 'Vòng r = {r}: rùa đứng ở x = x{xi} = {x}; thỏ nhảy r bước tới x{yi0} mà không so sánh.',
		step: 'Thỏ ở x{yi} = {y}: |x − y| = {diff}; q = q · {diff} mod n = {q}. Chưa tính gcd: gcd được gộp theo lô.',
		stepHit: 'Thỏ ở x{yi} = {y}: |x − y| = {diff} và y ≡ x (mod {p}) một cách ngầm, nên p là ước của hiệu; q = {q} giờ mang thừa số {p}.',
		gcd1: 'Hết lô: gcd(q, n) = gcd({q}, {n}) = 1. Chưa có ước: nhân đôi r.',
		found: 'Hết lô: gcd(q, n) = gcd({q}, {n}) = {g}, một ước thực sự. {n} = {g} · {other}.',
		over: 'gcd(q, n) = n: lô đã vượt quá (q thành bội của n). Chạy lại lô đó từng bước từ đầu lô.',
		replay: 'Chạy lại x{yi} = {y}: gcd(|x − y|, n) = gcd({diff}, {n}) = {g}.',
		replayFound: 'Chạy lại x{yi} = {y}: gcd({diff}, {n}) = {g}, một ước thực sự. {n} = {g} · {other}.',
		fail: 'Chạy lại x{yi} = {y}: gcd = n: x ≡ y theo mọi ước nguyên tố cùng lúc. Cặp (x₀, c) này thất bại; pollard_rho thử lại với điểm đầu và hằng số ngẫu nhiên mới.',
		cap: 'Dừng sau {rows} hàng để bảng còn dễ đọc; lần chạy vẫn tiếp tục.',
	},
};

export const COLS = ['r', 'x', 'y', '|x − y|', 'q', 'gcd', 'y mod p'];

export function* rhoSteps(n: number, x0: number, c: number, code = RHO_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('u64 x = x0, y = x0'),
		jump: line('for (u64 i = 0; i < r; ++i) y = f(y);'),
		step: line('q = mul_mod(q,'),
		gcd: line('g = gcd(q, n);'),
		replay: line('g = gcd(x > saved'),
		ret: line('return g;'),
	};
	const p = smallestPrime(n);
	const { rows, result, capped } = rhoTrace(n, x0, c, BATCH, ROW_CAP);
	const cells: (string | number | null)[][] = [];
	const rowHeaders: string[] = [];
	const corner = `n = ${n}`;
	const st = (extra: Partial<DpTableState>): DpTableState => ({
		cells: cells.map((r) => [...r]),
		rowHeaders: [...rowHeaders],
		colHeaders: COLS.map((h) => (h === 'y mod p' ? `y mod ${p}` : h)),
		corner,
		...extra,
	});
	yield { state: st({}), line: L.start, msg: 'start', vars: { n, x0, c } };
	let lastR = 0;
	let hitRows: [number, number][] = [];
	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		if (!row.replay && row.r !== lastR) {
			lastR = row.r;
			yield { state: st({ marks: marksOf(hitRows) }), line: L.jump, msg: 'jump', vars: { r: row.r, x: row.x }, args: { xi: row.xi, yi0: row.xi + row.r } };
		}
		if (row.replay && (i === 0 || !rows[i - 1].replay)) {
			yield { state: st({ marks: marksOf(hitRows) }), line: L.gcd, msg: 'over', vars: { n } };
		}
		cells.push([row.replay ? '·' : row.r, row.x, row.y, row.diff, row.replay ? '·' : row.q, null, row.y % p]);
		rowHeaders.push(`x${row.yi}`);
		const ri = cells.length - 1;
		const secret = row.y % p === row.x % p;
		if (secret) hitRows = [...hitRows, [ri, 6], [ri, 3]];
		const vars = { yi: row.yi, y: row.y, diff: row.diff, q: row.q };
		if (row.replay) {
			cells[ri][5] = row.g ?? null;
			const g = row.g ?? 1;
			const msg = g === 1 ? 'replay' : g === n ? 'fail' : 'replayFound';
			const done = g !== 1 && g !== n;
			yield {
				state: st({ active: [ri, 5], focusRow: ri, marks: marksOf(hitRows), path: done ? [[ri, 5]] : undefined, bad: g === n ? [[ri, 5]] : undefined }),
				line: msg === 'replay' ? L.replay : L.ret,
				msg,
				vars: { yi: row.yi, y: row.y, diff: row.diff, g },
				args: { n, other: done ? n / g : 0 },
			};
			continue;
		}
		yield { state: st({ active: [ri, 4], focusRow: ri, marks: marksOf(hitRows) }), line: L.step, msg: secret ? 'stepHit' : 'step', vars, args: { p } };
		if (row.g !== undefined) {
			cells[ri][5] = row.g;
			const g = row.g;
			if (g === 1) yield { state: st({ active: [ri, 5], marks: marksOf(hitRows) }), line: L.gcd, msg: 'gcd1', vars: { q: row.q, n } };
			else if (g !== n) yield { state: st({ path: [[ri, 5]], marks: marksOf(hitRows) }), line: L.ret, msg: 'found', vars: { q: row.q, g }, args: { n, other: n / g } };
			// g === n: the replay rows follow
		}
	}
	if (capped) yield { state: st({ marks: marksOf(hitRows) }), line: L.step, msg: 'cap', vars: { rows: rows.length } };
	void result;
}

function marksOf(cells: [number, number][]): Record<string, 'candidate'> {
	const out: Record<string, 'candidate'> = {};
	for (const [r, c] of cells) out[`${r},${c}`] = 'candidate';
	return out;
}

/** Visualizer input "n x0 c": n odd composite in [N_MIN, N_MAX], 0 <= x0 < n, 1 <= c < n. */
export function parseInput(s: string): { n: number; x0: number; c: number } | null {
	const t = s.trim().split(/[\s,]+/).map(Number);
	if (t.length < 1 || t.length > 3 || t.some((v) => !Number.isInteger(v))) return null;
	const [n, x0 = 2, c = 1] = t;
	if (n < N_MIN || n > N_MAX || n % 2 === 0 || isPrime(n)) return null;
	if (x0 < 0 || x0 >= n || c < 1 || c >= n) return null;
	return { n, x0, c };
}
