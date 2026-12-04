/**
 * Figures of the Directed MST page (EN and VI import the same functions). Every frame is a step of the Chu-Liu run on
 * the worked example, picked by what happens in it (never by a hard-coded index); figures.test.ts asserts every number
 * the page prints. Vertex numbers in messages are the printed 1..n.
 */
import { collect } from '../kit/types';
import { Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Mark } from '../engines/graph-algo/types';
import { chuliuDef, dmstExample, type ChuLiuResult } from './chuliu';

export { chuliuDef, dmstExample };

export const chuliuRun = (g: GraphInput = dmstExample, root = 1): GAStep[] => collect(chuliuDef.run(g, { root: root - 1 }), 5000);

const find = (steps: GAStep[], msg: string, args: Record<string, string | number> = {}, from = 0) =>
	steps.findIndex((s, i) => i >= from && s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function workedFrames() {
	const s = chuliuRun();
	const r2 = find(s, 'round', { k: 2 });
	return {
		/** round 1: the cheapest edge into 2 is 4 -> 2 (3), not 1 -> 2 (8). */
		pick2: find(s, 'pick', { v: '2' }),
		/** the two cycles of round 1. */
		cycleA: find(s, 'cycle', { name: 'A' }),
		cycleB: find(s, 'cycle', { name: 'B' }),
		/** round 1 contracted: total 9, reduced weights on the edges. */
		contract1: find(s, 'contract', { k: 1 }),
		/** round 2: A and B choose each other. */
		round2: r2,
		cycleC: find(s, 'cycle', { name: 'C' }),
		/** round 3: no cycle, total 17. */
		nocycle: find(s, 'nocycle'),
		expandC: find(s, 'expand', { name: 'C' }),
		expandA: find(s, 'expand', { name: 'A' }),
		last: s.length - 1,
		count: s.length,
	};
}

export function chuliuAnswer(g: GraphInput = dmstExample, root = 1): ChuLiuResult & { printed: string[] } {
	const s = chuliuRun(g, root);
	const res = s[s.length - 1].state.result as unknown as ChuLiuResult;
	return { ...res, printed: res.edges.map((i) => `${g.edges[i].u + 1}→${g.edges[i].v + 1}`) };
}

/* ------------------------------------------------------------------ counterexample: growing from the root */

/** 1 -> 2 (2), 1 -> 3 (10), 3 -> 2 (1), root 1: growing like Prim weighs 12, the optimum 11. */
export const growExample: GraphInput = {
	n: 3,
	directed: true,
	weighted: true,
	edges: [
		{ u: 0, v: 1, w: 2 },
		{ u: 0, v: 2, w: 10 },
		{ u: 2, v: 1, w: 1 },
	],
};
export const growPositions = [
	{ x: 0.1, y: 0.5 },
	{ x: 0.9, y: 0.1 },
	{ x: 0.9, y: 0.9 },
];

const growMessages = {
	en: {
		grow: 'Grow from the root like Prim: the cheapest edge leaving the tree is {u} → {v} ({w}); total = {total}.',
		done: 'Every vertex is reached, total {total}. But 1 → 3, 3 → 2 costs {best}: an early cheap edge into 2 blocked the cheaper way in.',
	},
	vi: {
		grow: 'Mở rộng từ gốc như Prim: cạnh rẻ nhất đi ra khỏi cây là {u} → {v} ({w}); total = {total}.',
		done: 'Đã tới mọi đỉnh, tổng {total}. Nhưng 1 → 3, 3 → 2 chỉ tốn {best}: một cạnh rẻ đi vào 2 chọn quá sớm đã chặn đường vào rẻ hơn.',
	},
};

function* growSteps(g: GraphInput, sel: Record<string, number>): Generator<GAStep> {
	const c = new Canvas(g);
	const inTree = Array(g.n).fill(false);
	inTree[sel.root ?? 0] = true;
	c.mark[sel.root ?? 0] = 'done';
	let total = 0;
	while (true) {
		let best = -1;
		g.edges.forEach((e, i) => {
			if (inTree[e.u] && !inTree[e.v] && (best < 0 || e.w < g.edges[best].w)) best = i;
		});
		if (best < 0) break;
		const e = g.edges[best];
		inTree[e.v] = true;
		total += e.w;
		c.edgeMark[best] = 'done';
		c.mark[e.v] = 'done';
		yield c.step('grow', { args: { u: e.u + 1, v: e.v + 1, w: e.w, total }, edgeMarks: { [best]: 'active' } });
	}
	const optimum = chuliuAnswer(g, (sel.root ?? 0) + 1).total ?? NaN;
	yield c.step('done', { args: { total, best: optimum }, result: { total, optimum } });
}

export const growDef: GraphAlgoDef = {
	key: 'grow',
	code: '',
	messages: growMessages,
	directed: true,
	weighted: true,
	base: 1,
	example: growExample,
	positions: growPositions,
	selectors: [{ id: 'root', label: { en: 'Root', vi: 'Gốc' }, default: 0 }],
	legend: [
		{ mark: 'active', label: { en: 'edge just added', vi: 'cạnh vừa thêm' } },
		{ mark: 'done', label: { en: 'tree so far', vi: 'cây hiện tại' } },
	] as { mark: Mark; label: { en: string; vi: string } }[],
	run: growSteps,
};

export const growRun = () => collect(growDef.run(growExample, { root: 0 }), 100);
