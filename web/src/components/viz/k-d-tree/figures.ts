/**
 * Figures and printed numbers of the k-d Tree page (EN and VI import the same functions). Step indices are searched in
 * the demos' runs, never typed by hand; figures.test.ts asserts every number of the prose that is not a measurement.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GSegment, Pt } from '../engines/geometry/types';
import { boxPoly, buildDemo, buildTree, kdErrors, manhattan, nearestDemo, nearestEvents, POINTS, sumDemo, type Tree } from './kd';

export { buildDemo, nearestDemo, sumDemo, POINTS };

/** Step indices of the worked example. */
export function workedSteps() {
	const b = collect(buildDemo.run(buildDemo.example, 'en'));
	const s = collect(sumDemo.run(sumDemo.example, 'en'));
	const q = collect(nearestDemo.run(nearestDemo.example, 'en'));
	const visit = (id: number) => q.findIndex((x) => x.msg !== 'prune' && x.args?.id === id);
	return {
		root: 0,
		left: b.findIndex((x) => x.msg === 'split.y'),
		sumInside: s.findIndex((x) => x.msg === 'inside'),
		nearLeaf: visit(5),
		nearPruned: q.findIndex((x, i) => x.msg === 'prune' && q[i + 1]?.msg !== 'prune'),
		nearCross: visit(8),
		buildTotal: b.length,
		sumTotal: s.length,
		nearTotal: q.length,
	};
}

// ---- the bad input for nearest neighbor: every point at the same distance -------------------------------------------

export const CENTER: Pt = [5, 5];
export const RING: Pt[] = Array.from({ length: 4 }, (_, d) => [
	[5 + d, 9 - d] as Pt,
	[9 - d, 5 - d] as Pt,
	[5 - d, 1 + d] as Pt,
	[1 + d, 5 + d] as Pt,
]).flat();

export function ringNumbers() {
	const T = buildTree(RING);
	const r = nearestEvents(T, CENTER);
	return { n: RING.length, dist: new Set(RING.map((p) => manhattan(p, CENTER))), visited: r.visited, best: r.best, closer: T.node.filter((b) => b.r - b.l > 1).every((b) => gap(b, CENTER) < 4), inner: T.node.filter((b) => b.r - b.l > 1).length };
}
const gap = (b: { x0: number; x1: number; y0: number; y1: number }, q: Pt) => Math.max(b.x0 - q[0], q[0] - b.x1, 0) + Math.max(b.y0 - q[1], q[1] - b.y1, 0);

const ringText = {
	en: { ring: 'points, all at distance 4', q: 'query at the center', box: 'boxes of two or more points: every one is closer than 4' },
	vi: { ring: 'các điểm, tất cả ở khoảng cách 4', q: 'truy vấn ở tâm', box: 'các hộp có từ hai điểm trở lên: hộp nào cũng gần hơn 4' },
} satisfies Record<Lang, Record<string, string>>;

const still = (id: string, messages: Messages, draw: (lang: Lang) => GeoFrame): EngineDemo<Pt[], GeoFrame> => ({
	id,
	code: '// figure',
	messages,
	errors: kdErrors,
	fields: [{ key: 'p', label: { en: 'Points', vi: 'Các điểm' } }],
	example: POINTS,
	random: () => POINTS,
	format: (p) => ({ p: p.map(([x, y]) => `${x} ${y}`).join(', ') }),
	parse: () => ({ ok: true, value: POINTS }),
	run: function* (_: Pt[], lang: Lang): Generator<Step<GeoFrame>> {
		yield { state: draw(lang), line: 1, msg: 'fig', vars: {}, args: {} };
	},
});

export const ringDemo = still(
	'kd-ring',
	{
		en: { fig: '16 points at Manhattan distance exactly 4 from the query. Every box that holds two or more points reaches closer than 4, so no such box can be skipped.' },
		vi: { fig: '16 điểm ở khoảng cách Manhattan đúng bằng 4 từ điểm truy vấn. Mọi hộp chứa từ hai điểm trở lên đều có chỗ gần hơn 4, nên không hộp nào như vậy bỏ qua được.' },
	},
	(lang) => {
		const T = buildTree(RING);
		const t = ringText[lang];
		return {
			scene: {
				view: { x: [-0.5, 10.5], y: [-0.5, 10.5] },
				polygons: T.node.filter((b) => b.r - b.l > 1 && b.depth >= 2).map((b) => boxPoly(b, 'bad', false)),
				points: [...RING.map((at) => ({ at, mark: 'visited' as const })), { at: CENTER, label: 'q', mark: 'candidate' as const }],
			},
			legend: [
				{ mark: 'candidate', label: t.q },
				{ mark: 'visited', label: t.ring },
				{ mark: 'bad', label: t.box },
			],
		};
	},
);

// ---- the crossing argument: a vertical line meets at most 2 of the 4 grandchildren -------------------------------------

/** Nodes at each depth whose box is crossed by the vertical line x = c (c is not a coordinate of any point). */
export function crossed(T: Tree, c: number): number[] {
	const out: number[] = [];
	for (const m of T.pre) {
		const b = T.node[m];
		if (b.x0 < c && c < b.x1) out[b.depth] = (out[b.depth] ?? 0) + 1;
	}
	return Array.from(out, (v) => v ?? 0);
}
export const SCATTER: Pt[] = Array.from({ length: 31 }, (_, i) => [((i * 11) % 31) / 3, ((i * 17) % 31) / 3] as Pt);
const LINE = 2.5;
const crossText = {
	en: { hit: 'boxes at depth 2 crossed by the line', free: 'boxes at depth 2 not crossed', line: 'a side of the query rectangle' },
	vi: { hit: 'hộp ở độ sâu 2 bị đường thẳng cắt', free: 'hộp ở độ sâu 2 không bị cắt', line: 'một cạnh của hình chữ nhật truy vấn' },
} satisfies Record<Lang, Record<string, string>>;
export const crossDemo = still(
	'kd-cross',
	{
		en: { fig: '31 points. The root split by x leaves the line on one side only; the split by y then gives two boxes on that side. So at most 2 of the 4 grandchildren are crossed.' },
		vi: { fig: '31 điểm. Phép chia theo x ở gốc để đường thẳng nằm hẳn về một phía; phép chia theo y sau đó cho hai hộp ở phía này. Vậy nhiều nhất 2 trong 4 cháu bị cắt.' },
	},
	(lang) => {
		const T = buildTree(SCATTER);
		const t = crossText[lang];
		const line: GSegment = { a: [LINE, -0.4], b: [LINE, 10.4], mark: 'active', dashed: true };
		return {
			scene: {
				view: { x: [-0.5, 10.5], y: [-0.5, 10.5] },
				grid: false,
				polygons: T.node.filter((b) => b.depth === 2).map((b) => boxPoly(b, b.x0 < LINE && LINE < b.x1 ? 'bad' : 'done')),
				segments: [line],
				points: SCATTER.map((at) => ({ at })),
			},
			legend: [
				{ mark: 'active', label: t.line },
				{ mark: 'bad', label: t.hit },
				{ mark: 'done', label: t.free },
			],
		};
	},
);
export const crossNumbers = () => crossed(buildTree(SCATTER), LINE);

// ---- numbers of the proofs and of How Far It Scales ----------------------------------------------------------------------

/** Crossed nodes by depth: V for a vertical line (root splits by x), H for a horizontal line. */
export function lineBounds(n: number) {
	const h = Math.floor(Math.log2(n));
	let V = 0;
	let H = 0;
	for (let t = 0; t <= h; t++) {
		V += 2 ** Math.floor(t / 2);
		H += 2 ** Math.ceil(t / 2);
	}
	return { h, V, H, undecided: 2 * V + 2 * H };
}
/** Exponent p of the query bound O(n^p) when a child may hold a fraction alpha of its parent (plane). */
export const rebuildExponent = (alpha: number) => 1 / (1 + Math.log2(1 / alpha));
/** Total size of the trees built by n insertions of the logarithmic method. */
export const forestWork = (n: number) => Array.from({ length: n }, (_, i) => (i + 1) & -(i + 1)).reduce((a, b) => a + b, 0);
