/**
 * Static figures and computed numbers of the Continued Fractions And The Stern-Brocot Tree page (EN and VI
 * share them). Every number the page prints is computed here and asserted in stern-brocot.test.ts.
 * Figures never rely on color alone: path edges carry L / R, the target carries a star, deciding limits a '*'.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import type { DpTableState } from '../engines/dp-table/dp-table';
import { EXAMPLE, convergents, euclid, fr, sbEncode, show, walk, walkSteps, type Frac } from './stern-brocot';

/** Overview: the Stern-Brocot tree to depth 3, with the path to 3/5 (L, R, L). */
export const OVERVIEW_TARGET = fr(3, 5);
export function overview() {
	type Node = { id: string; parent: string | null; label: string; mark?: Mark; edgeMark?: Mark; edgeLabel?: string; badge?: string };
	const nodes: Node[] = [];
	const path = new Set<string>();
	// ids on the path to the target
	{
		let lo = fr(0, 1);
		let hi = fr(1, 0);
		let m = fr(1, 1);
		path.add(show(m));
		while (m.p !== OVERVIEW_TARGET.p || m.q !== OVERVIEW_TARGET.q) {
			if (OVERVIEW_TARGET.p * m.q < m.p * OVERVIEW_TARGET.q) hi = m;
			else lo = m;
			m = fr(lo.p + hi.p, lo.q + hi.q);
			path.add(show(m));
		}
	}
	const build = (lo: Frac, hi: Frac, parent: string | null, edge: string | undefined, depth: number) => {
		const m = fr(lo.p + hi.p, lo.q + hi.q);
		const id = show(m);
		const onPath = path.has(id);
		const isTarget = m.p === OVERVIEW_TARGET.p && m.q === OVERVIEW_TARGET.q;
		nodes.push({
			id,
			parent,
			label: id,
			mark: isTarget ? 'done' : onPath ? 'visited' : undefined,
			edgeMark: onPath && parent !== null ? 'visited' : undefined,
			edgeLabel: onPath && parent !== null ? edge : undefined,
			badge: isTarget ? '★' : undefined,
		});
		if (depth < 3) {
			build(lo, m, id, 'L', depth + 1);
			build(m, hi, id, 'R', depth + 1);
		}
	};
	build(fr(0, 1), fr(1, 0), null, undefined, 0);
	return nodes;
}

/** Step 1: Euclid's division chain of 415/93. */
export function euclidTable(lang: Lang): DpTableState {
	const rows = euclid(EXAMPLE.x, EXAMPLE.y);
	return {
		cells: rows.map((r) => [r.p, r.q, r.a, r.r]),
		rowHeaders: rows.map((_, i) => `i = ${i}`),
		colHeaders: ['p', 'q', 'a_i = ⌊p/q⌋', 'p mod q'],
		corner: 'i',
		path: rows.map((_, i) => [i, 2] as [number, number]),
		title: lang === 'en' ? 'Euclid on 415/93: the quotients are the terms' : 'Euclid trên 415/93: các thương là các hệ số',
	};
}

/** Step 2: convergents of [4; 2, 6, 7] with the determinant p_i q_{i-1} - p_{i-1} q_i. */
export function convergentTable(lang: Lang): DpTableState {
	const a = euclid(EXAMPLE.x, EXAMPLE.y).map((r) => r.a);
	const c = convergents(a);
	const P = [0, 1, ...c.map((f) => f.p)];
	const Q = [1, 0, ...c.map((f) => f.q)];
	const det = c.map((_, i) => P[i + 2] * Q[i + 1] - P[i + 1] * Q[i + 2]);
	return {
		cells: [
			['', '', ...a],
			P,
			Q,
			['', '', ...det.map((d) => (d > 0 ? `+${d}` : String(d)))],
		],
		rowHeaders: ['a_i', 'p_i', 'q_i', 'det'],
		colHeaders: ['−2', '−1', '0', '1', '2', '3'],
		corner: 'i',
		muted: [[0, 0], [0, 1], [3, 0], [3, 1]],
		path: [[1, 5], [2, 5]],
		title: lang === 'en' ? 'p_i = a_i p_{i−1} + p_{i−2} (same for q); det = p_i q_{i−1} − p_{i−1} q_i' : 'p_i = a_i p_{i−1} + p_{i−2} (q cũng vậy); det = p_i q_{i−1} − p_{i−1} q_i',
	};
}

export const walkStepsExample = () => collect(walkSteps(EXAMPLE.n, EXAMPLE.x, EXAMPLE.y));
/** Indices of the worked-example step figures. */
export function walkIndex() {
	const s = walkStepsExample();
	const runs = s.map((x, i) => [x.msg, i] as const).filter(([m]) => m === 'runR' || m === 'runL').map(([, i]) => i);
	return { start: 0, r1: runs[0], r2: runs[1], r3: runs[2], stop: s.length - 1, total: s.length };
}

/**
 * Counterexample: the last convergent inside the box is not the best lower bound.
 * 415/93 with numerators and denominators at most 50.
 */
export function counterexample(lang: Lang): DpTableState {
	const target = EXAMPLE.x / EXAMPLE.y;
	const cand: { f: Frac; kind: string; ok: boolean }[] = [
		{ f: fr(4, 1), kind: lang === 'en' ? 'convergent' : 'giản phân', ok: true },
		{ f: fr(49, 11), kind: lang === 'en' ? 'semiconvergent' : 'giản phân trung gian', ok: true },
		{ f: fr(58, 13), kind: lang === 'en' ? 'convergent' : 'giản phân', ok: false },
	];
	const dec = (v: number) => (lang === 'en' ? v.toFixed(4) : v.toFixed(4).replace('.', ','));
	return {
		cells: cand.map((c) => [c.kind, dec(c.f.p / c.f.q), dec(Math.abs(target - c.f.p / c.f.q)) + (c.f.p === 49 ? ' ★' : '') + (c.f.p === 4 ? (lang === 'en' ? ' ✗ shortcut' : ' ✗ lối tắt') : ''), c.ok ? '✓' : '✗ 58 > 50']),
		rowHeaders: cand.map((c) => show(c.f)),
		colHeaders: lang === 'en' ? ['kind', 'value', 'distance', 'in box'] : ['loại', 'giá trị', 'khoảng cách', 'trong hộp'],
		corner: '≤ 415/93',
		marks: { '0,2': 'bad', '1,2': 'done', '2,3': 'muted' },
		title: lang === 'en' ? 'Lower candidates for 415/93 ≈ 4.4624, box 50' : 'Các ứng viên phía dưới cho 415/93 ≈ 4,4624, hộp 50',
	};
}

/** Numbers of the page. */
export function numbers() {
	const w = walk(EXAMPLE.n, EXAMPLE.x, EXAMPLE.y);
	const sample1 = walk(7, 3, 10);
	return {
		cf: euclid(EXAMPLE.x, EXAMPLE.y).map((r) => r.a),
		convergents: convergents(euclid(EXAMPLE.x, EXAMPLE.y).map((r) => r.a)).map(show),
		runs: w.runs.map((r) => `${r.dir}${r.k}`),
		answer: [show(w.lo), show(w.hi)],
		sample1: [show(sample1.lo), show(sample1.hi)],
		sample1Runs: sample1.runs.map((r) => `${r.dir}${r.k}`),
		path35: sbEncode(3, 5).map((r) => `${r.c}${r.n}`).join(' '),
		path511: sbEncode(5, 11).map((r) => `${r.c}${r.n}`).join(' '),
	};
}
