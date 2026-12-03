/**
 * Model and visualizer steps of the Chinese Remainder page (dp-table engine): crt_system and
 * merge_congruence exactly as in templates/math/chinese-remainder.cpp. One table row per congruence;
 * row 0 is the start x ≡ 0 (mod 1). Columns: the new congruence (a_i, m_i), the gcd g, diff, the shift t,
 * and the merged class (a, M).
 */
import type { Messages, Step } from '../kit/types';
import template from '../../../../../templates/math/chinese-remainder.cpp?raw';
import { extractBlock, lineFinder, lineOf } from '../kit/stepper/code';
import { copyTable, emptyTable, type DpTableState } from '../engines/dp-table/dp-table';

export const CRT_CODE = extractBlock(template, 'CRTResult merge_congruence(', 'CRTResult linear_congruence(');

export type Eq = [a: number, m: number];
/** Worked example: x ≡ 2 (mod 6), x ≡ 4 (mod 10), x ≡ 5 (mod 7) -> x ≡ 194 (mod 210). */
export const EXAMPLE: Eq[] = [
	[2, 6],
	[4, 10],
	[5, 7],
];
/** Counterexample of the page: x ≡ 1 (mod 4), x ≡ 2 (mod 6) has no solution. */
export const BAD: Eq[] = [
	[1, 4],
	[2, 6],
];

export const normMod = (x: number, m: number) => ((x % m) + m) % m;

/** ext_gcd as in the template (a, b >= 0): returns [g, x, y] with a·x + b·y = g. */
export function extGcd(a: number, b: number): [number, number, number] {
	if (b === 0) return [a, 1, 0];
	const [g, x1, y1] = extGcd(b, a % b);
	return [g, y1, x1 - Math.trunc(a / b) * y1];
}

export interface Merge {
	a1: number;
	m1: number;
	a2: number;
	m2: number;
	g: number;
	/** p from ext_gcd(m1, m2): m1·p + m2·q = g. */
	p: number;
	diff: number;
	ok: boolean;
	/** m2 / g */
	mod: number;
	/** p mod (m2 / g): the inverse of m1 / g modulo m2 / g. */
	inv: number;
	t: number;
	a: number;
	M: number;
}

/** merge_congruence of the template, with every intermediate value. */
export function merge(a1: number, m1: number, a2: number, m2: number): Merge {
	a1 = normMod(a1, m1);
	a2 = normMod(a2, m2);
	const [g, p] = extGcd(m1, m2);
	const diff = a2 - a1;
	const mod = m2 / g;
	const ok = diff % g === 0;
	const inv = normMod(p, mod);
	const t = ok ? normMod(((diff / g) * inv) % mod, mod) : 0;
	return { a1, m1, a2, m2, g, p, diff, ok, mod, inv, t, a: ok ? a1 + m1 * t : 0, M: ok ? (m1 / g) * m2 : 0 };
}

/** crt_system: the fold from (0, 1); stops at the first inconsistent congruence. */
export function crtSystem(eqs: Eq[]): { merges: Merge[]; ok: boolean; a: number; M: number } {
	let a = 0;
	let M = 1;
	const merges: Merge[] = [];
	for (const [ai, mi] of eqs) {
		const r = merge(a, M, ai, mi);
		merges.push(r);
		if (!r.ok) return { merges, ok: false, a: 0, M: 0 };
		a = r.a;
		M = r.M;
	}
	return { merges, ok: true, a, M };
}

/** Brute force: smallest x in [0, lcm) satisfying every congruence, or null. */
export function crtBrute(eqs: Eq[]): { x: number | null; L: number } {
	const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
	const L = eqs.reduce((l, [, m]) => (l / gcd(l, m)) * m, 1);
	for (let x = 0; x < L; x++) if (eqs.every(([a, m]) => normMod(x - a, m) === 0)) return { x, L };
	return { x: null, L };
}

export const messages: Messages = {
	en: {
		start: 'Start from x ≡ 0 (mod 1): every integer. crt_system folds the congruences into this class one by one.',
		gcd: 'Merge x ≡ {a} (mod {M}) with x ≡ {ai} (mod {mi}): ext_gcd gives g = gcd({M}, {mi}) = {g} and {M}·({p}) + {mi}·({q}) = {g}.',
		check: 'diff = {ai} − {a} = {diff}, and {diff} is divisible by g = {g}: the two classes meet.',
		fail: 'diff = {ai} − {a} = {diff} is not divisible by g = {g}: no x can satisfy both, so the system has no solution.',
		solve: 'x = {a} + {M}·t needs ({M}/{g})·t ≡ {diff}/{g} (mod {mod}). The inverse of {Mg} modulo {mod} is {inv}, so t = ({dg}·{inv}) mod {mod} = {t}.',
		merged: 'x = {a} + {M}·{t} = {na}, and the new modulus is lcm = ({M}/{g})·{mi} = {nM}. So x ≡ {na} (mod {nM}).',
		done: 'Done: every solution is x ≡ {a} (mod {M}); the smallest non-negative one is {a}.',
		none: 'Stopped: crt_system returns ok = false at the first inconsistent congruence.',
	},
	vi: {
		start: 'Bắt đầu từ x ≡ 0 (mod 1): mọi số nguyên. crt_system lần lượt gộp từng phương trình đồng dư vào lớp này.',
		gcd: 'Gộp x ≡ {a} (mod {M}) với x ≡ {ai} (mod {mi}): ext_gcd cho g = gcd({M}, {mi}) = {g} và {M}·({p}) + {mi}·({q}) = {g}.',
		check: 'diff = {ai} − {a} = {diff}, và {diff} chia hết cho g = {g}: hai lớp có phần chung.',
		fail: 'diff = {ai} − {a} = {diff} không chia hết cho g = {g}: không có x nào thỏa cả hai, nên hệ vô nghiệm.',
		solve: 'x = {a} + {M}·t cần ({M}/{g})·t ≡ {diff}/{g} (mod {mod}). Nghịch đảo của {Mg} theo modulo {mod} là {inv}, nên t = ({dg}·{inv}) mod {mod} = {t}.',
		merged: 'x = {a} + {M}·{t} = {na}, và modulo mới là lcm = ({M}/{g})·{mi} = {nM}. Vậy x ≡ {na} (mod {nM}).',
		done: 'Xong: mọi nghiệm là x ≡ {a} (mod {M}); nghiệm không âm nhỏ nhất là {a}.',
		none: 'Dừng: crt_system trả về ok = false ngay ở phương trình đồng dư mâu thuẫn đầu tiên.',
	},
};

export const COLS = ['a_i', 'm_i', 'g', 'diff', 't', 'a', 'M'];
const C = { ai: 0, mi: 1, g: 2, diff: 3, t: 4, a: 5, M: 6 } as const;

export function* crtSteps(eqs: Eq[], code = CRT_CODE): Generator<Step<DpTableState>> {
	const line = lineFinder(code);
	const L = {
		start: line('CRTResult cur{true, 0, 1};'),
		gcd: line('long long g = ext_gcd(m1, m2, p, q);'),
		check: line('if (diff % g != 0)'),
		t: line('long long t = (long long)'),
		a: line('long long a = (long long)'),
		ret: line('return {true, a, lcm};'),
		fail: line('if (!cur.ok) return cur;'),
	};
	const doneLine = lineOf(code, 'return cur;', L.fail + 1);
	const n = eqs.length;
	const cells = emptyTable(n + 1, 7);
	cells[0][C.a] = 0;
	cells[0][C.M] = 1;
	for (let i = 0; i < n; i++) {
		cells[i + 1][C.ai] = eqs[i][0];
		cells[i + 1][C.mi] = eqs[i][1];
	}
	const rowHeaders = ['start', ...eqs.map((_, i) => `#${i + 1}`)];
	const st = (extra: Partial<DpTableState>): DpTableState => ({ cells: copyTable(cells), rowHeaders, colHeaders: COLS, corner: 'eq', ...extra });
	yield { state: st({ active: [0, C.M], marks: { [`0,${C.a}`]: 'active' } }), line: L.start, msg: 'start', vars: { a: 0, M: 1 } };

	let a = 0;
	let M = 1;
	for (let i = 0; i < n; i++) {
		const r = i + 1;
		const m = merge(a, M, eqs[i][0], eqs[i][1]);
		const [, , q] = extGcd(M, m.m2);
		const base = { a, M, ai: m.a2, mi: m.m2 };
		cells[r][C.ai] = m.a2;
		cells[r][C.g] = m.g;
		yield {
			state: st({ active: [r, C.g], focusRow: r, reads: [{ at: [r - 1, C.M], label: 'M' }, { at: [r, C.mi], label: 'm_i' }] }),
			line: L.gcd,
			msg: 'gcd',
			vars: { ...base, g: m.g },
			args: { p: m.p, q },
		};
		cells[r][C.diff] = m.diff;
		if (!m.ok) {
			yield {
				state: st({ active: [r, C.diff], bad: [[r, C.diff], [r, C.g]], focusRow: r, reads: [{ at: [r - 1, C.a], label: 'a' }, { at: [r, C.ai], label: 'a_i' }] }),
				line: L.check,
				msg: 'fail',
				vars: { ...base, g: m.g, diff: m.diff },
			};
			const muted = [];
			for (let k = r + 1; k <= n; k++) for (let c = 0; c < 7; c++) muted.push([k, c] as const);
			yield { state: st({ bad: [[r, C.diff]], muted }), line: L.fail, msg: 'none', vars: { ok: 'false' } };
			return;
		}
		yield {
			state: st({ active: [r, C.diff], focusRow: r, reads: [{ at: [r - 1, C.a], label: 'a' }, { at: [r, C.ai], label: 'a_i' }, { at: [r, C.g], label: 'g' }] }),
			line: L.check,
			msg: 'check',
			vars: { ...base, g: m.g, diff: m.diff },
		};
		cells[r][C.t] = m.t;
		yield {
			state: st({ active: [r, C.t], focusRow: r, reads: [{ at: [r, C.diff], label: 'diff' }, { at: [r, C.g], label: 'g' }, { at: [r - 1, C.M], label: 'M' }] }),
			line: L.t,
			msg: 'solve',
			vars: { ...base, g: m.g, diff: m.diff, t: m.t },
			args: { mod: m.mod, inv: m.inv, Mg: M / m.g, dg: m.diff / m.g },
		};
		cells[r][C.a] = m.a;
		cells[r][C.M] = m.M;
		yield {
			state: st({ active: [r, C.a], marks: { [`${r},${C.M}`]: 'active' }, focusRow: r, reads: [{ at: [r - 1, C.a], label: 'a' }, { at: [r - 1, C.M], label: 'M' }, { at: [r, C.t], label: 't' }] }),
			line: L.a,
			msg: 'merged',
			vars: { ...base, g: m.g, t: m.t, na: m.a, nM: m.M },
		};
		a = m.a;
		M = m.M;
	}
	yield { state: st({ path: [[n, C.a], [n, C.M]] }), line: doneLine, msg: 'done', vars: { a, M } };
}
