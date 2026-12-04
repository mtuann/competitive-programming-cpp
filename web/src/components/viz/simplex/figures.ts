/**
 * Static figures and printed numbers of the Simplex page (EN and VI import the same functions).
 * The step figures are steps of simplexSteps (simplex.ts) on the worked example; the overview is the feasible
 * region of the same LP with the path of the simplex method; the cycling table runs the largest-coefficient
 * rule (dantzigTrace) on Chvátal's example. simplex.test.ts asserts every number the page prints.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { cellMarks, type DpTableState } from '../engines/dp-table/dp-table';
import { tableauLegend } from './legend';
import type { Pt, Scene } from '../engines/geometry/types';
import { CHEESE, CHVATAL, dantzigTrace, fmt, simplexSteps } from './simplex';

const T = {
	en: {
		region: 'feasible region',
		path: 'path of the simplex method',
		opt: 'optimal vertex',
		level: 'level line z = 920',
		ovCaption:
			'Cheese, If You Please, sample 1. x1, x2 = pounds of the two blends. The feasible region is a polygon with 5 vertices (z at each: 0, 640, 920, 880, 560). Simplex starts at (0, 0) and moves along edges to better vertices: (200, 0), then (200, 100), where no edge improves z = 3.2 x1 + 2.8 x2. The level line z = 920 touches the region only there.',
		cycCaption:
			"Chvátal's example with the largest-coefficient rule (not the template's rule): six degenerate pivots, z stays 0, and the sixth pivot returns to the starting basis {s1, s2, s3}. The method would loop forever. Bland's rule reaches the optimum z = 1 in 7 pivots.",
		pivotCol: 'pivot',
		enter: 'enters',
		leave: 'leaves',
		basis: 'basis after the pivot',
	},
	vi: {
		region: 'miền khả thi',
		path: 'đường đi của phương pháp đơn hình',
		opt: 'đỉnh tối ưu',
		level: 'đường mức z = 920',
		ovCaption:
			'Cheese, If You Please, ví dụ 1. x1, x2 = số pound của hai loại pha trộn. Miền khả thi là đa giác 5 đỉnh (z tại từng đỉnh: 0, 640, 920, 880, 560). Đơn hình xuất phát ở (0, 0) và đi dọc các cạnh sang đỉnh tốt hơn: (200, 0), rồi (200, 100), nơi không cạnh nào làm tăng z = 3.2 x1 + 2.8 x2. Đường mức z = 920 chỉ chạm miền khả thi tại đó.',
		cycCaption:
			'Ví dụ của Chvátal với quy tắc hệ số lớn nhất (không phải quy tắc của template): sáu lần xoay suy biến, z luôn bằng 0, và lần xoay thứ sáu quay về đúng cơ sở ban đầu {s1, s2, s3}. Thuật toán sẽ lặp vô hạn. Quy tắc Bland tới tối ưu z = 1 sau 7 lần xoay.',
		pivotCol: 'lần xoay',
		enter: 'vào',
		leave: 'ra',
		basis: 'cơ sở sau khi xoay',
	},
} satisfies Record<Lang, Record<string, string>>;

/* ------------------------------------------------------------------ worked example steps */

export const workedSteps = () => collect(simplexSteps(CHEESE));

/** Indices of the step figures in workedSteps(). */
export function stepIndex(S = workedSteps()) {
	const nth = (msg: string, k: number) => S.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return {
		init: 0,
		firstEnter: nth('enter', 0),
		firstRatio: nth('ratio', 0),
		firstPivot: nth('pivot', 0),
		secondRatio: nth('ratio', 1),
		final: S.length - 1,
		total: S.length,
	};
}

/* ------------------------------------------------------------------ overview: the feasible polygon */

/** Vertices of the feasible region of a 2-variable LP, counter-clockwise from the one nearest the origin. */
export function polygon2(A: number[][], b: number[]): Pt[] {
	const rows = [...A.map((r, i) => [r[0], r[1], b[i]]), [-1, 0, 0], [0, -1, 0]];
	const pts: Pt[] = [];
	for (let i = 0; i < rows.length; i++)
		for (let j = i + 1; j < rows.length; j++) {
			const [a1, b1, c1] = rows[i];
			const [a2, b2, c2] = rows[j];
			const det = a1 * b2 - a2 * b1;
			if (Math.abs(det) < 1e-12) continue;
			const p: Pt = [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
			if (rows.every(([a, bb, c]) => a * p[0] + bb * p[1] <= c + 1e-9) && !pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9))
				pts.push([Math.round(p[0] * 1e6) / 1e6 + 0, Math.round(p[1] * 1e6) / 1e6 + 0]);
		}
	const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
	const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
	pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
	const k = pts.reduce((best, p, i) => (Math.hypot(...p) < Math.hypot(...pts[best]) ? i : best), 0);
	return [...pts.slice(k), ...pts.slice(0, k)];
}

export const zOf = (p: Pt) => CHEESE.c[0] * p[0] + CHEESE.c[1] * p[1];

export function overviewScene(_lang: Lang): Scene {
	const poly = polygon2(CHEESE.A, CHEESE.b);
	const path: Pt[] = [
		[0, 0],
		[200, 0],
		[200, 100],
	];
	const label = (p: Pt) => `(${p[0]}, ${p[1]}) z=${fmt(zOf(p))}`;
	return {
		polygons: [{ pts: poly, mark: 'range' }],
		segments: [
			{ a: path[0], b: path[1], mark: 'active', arrow: true },
			{ a: path[1], b: path[2], mark: 'active', arrow: true },
			{ a: [287.5, 0], b: [100, (920 - 320) / 2.8], mark: 'done', dashed: true },
		],
		points: poly.map((p) => ({
			at: p,
			label: label(p),
			mark: (p[0] === 200 && p[1] === 100 ? 'done' : path.some((q) => q[0] === p[0] && q[1] === p[1]) ? 'active' : undefined) as Mark | undefined,
			dir: p[0] === 0 && p[1] === 0 ? 'sw' : p[1] === 0 ? 's' : p[0] === 0 ? 'w' : p[0] === 200 ? 'e' : 'ne',
		})),
		view: { x: [-150, 330], y: [-30, 240] },
	};
}

export function overviewLegend(lang: Lang) {
	const t = T[lang];
	return [
		{ mark: 'range' as Mark, label: t.region },
		{ mark: 'active' as Mark, label: t.path },
		{ mark: 'done' as Mark, label: `${t.opt}; ${t.level}` },
	];
}

export const overviewCaption = (lang: Lang) => T[lang].ovCaption;

/* ------------------------------------------------------------------ counterexample: cycling */

export function cycleRows(lang: Lang): DpTableState {
	const t = T[lang];
	const d = dantzigTrace(CHVATAL, 6);
	return {
		cells: d.map((p) => [p.enter, p.leave, [...p.basis].sort().join(' '), fmt(p.z)]),
		rowHeaders: d.map((_, i) => i + 1),
		colHeaders: [t.enter, t.leave, t.basis, 'z'],
		corner: t.pivotCol,
		path: [[5, 2]],
	};
}

export const cycleCaption = (lang: Lang) => T[lang].cycCaption;

/** Legend of one step figure: the tableau legend restricted to the marks the step uses. */
export function stepLegend(at: number, lang: Lang, S = workedSteps()) {
	const used = new Set(Object.values(cellMarks(S[at].state)));
	return tableauLegend[lang].filter((it) => used.has(it.mark));
}
export function cycleLegend(lang: Lang) {
	return [{ mark: 'done' as Mark, label: lang === 'en' ? 'the starting basis again' : 'lại đúng cơ sở ban đầu' }];
}
