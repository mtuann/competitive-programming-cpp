/**
 * Kuhn's maximum bipartite matching and König's vertex cover on the pairing engine, running the lines of
 * templates/graphs/kuhn-matching.cpp (left 1..nl, right 1..nr, 0 = unmatched). Every printed vertex is the
 * template's own number; right vertices are drawn with a prime (2′).
 */
import template from '../../../../../templates/graphs/kuhn-matching.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { PairCanvas, type PairEdge, type PairingDef, type PairStep, type Panel } from '../engines/pairing/types';
import { bipInputLabel, formatBip, parseBip, randomBip, type BipInput } from '../engines/pairing/bipartite';

export const code = extractBlock(template, 'bool try_kuhn(int u)', 'int main()');
export const kuhnLines = lineTable(code, {
	skip: 'if (seen[v] == stamp) continue;',
	test: 'if (match_r[v] == 0 || try_kuhn(',
	take: 'match_l[u] = v;',
	fail: ['bool try_kuhn', 'return false;'],
	start: '++stamp;',
	count: 'if (try_kuhn(u)) ++size;',
	size: 'return size;',
	zfree: 'if (match_l[u] == 0) zl[u] = 1',
	zright: 'zr[v] = 1;',
	zleft: 'if (w && !zl[w])',
	cover: 'return {left, right};',
});
const L = kuhnLines;

export const messages = {
	en: {
		start: 'Search {u}: a new stamp ({u}) makes every right vertex untried. Can boy {u} get a partner?',
		skip: 'Edge {u} – {v}′: {v}′ was already tried in this search, skip it.',
		free: 'Edge {u} – {v}′: {v}′ is free (match_r[{v}] = 0).',
		busy: 'Edge {u} – {v}′: {v}′ is matched to {w}. Ask {w} to move: try_kuhn({w}).',
		take: 'Match {u} – {v}′. Matching size {k}.',
		reroute: 'Augmenting path {path}: flip it. Matched edges on it leave, the others enter; size {k}.',
		fail: 'try_kuhn({u}) fails: every edge of {u} is tried and none can be freed.',
		lost: 'Search {u} found no augmenting path: {u} stays unmatched (size {k}).',
		size: 'Maximum matching: {k} pairs.',
		zfree: 'König: start from the unmatched left vertices {list}; they are in Z.',
		zright: 'From {u} along {u} – {v}′: {v}′ joins Z.',
		zleft: '{v}′ is matched to {w}: go back along the matched edge, {w} joins Z.',
		cover: 'Cover = left vertices not in Z ({left}) + right vertices in Z ({right}): {c} vertices = {k} pairs, and every edge is touched.',
	},
	vi: {
		start: 'Lượt tìm {u}: dấu mới ({u}) coi mọi đỉnh phải là chưa thử. Bạn nam {u} có ghép được không?',
		skip: 'Cạnh {u} – {v}′: {v}′ đã được thử trong lượt này, bỏ qua.',
		free: 'Cạnh {u} – {v}′: {v}′ còn trống (match_r[{v}] = 0).',
		busy: 'Cạnh {u} – {v}′: {v}′ đang ghép với {w}. Nhờ {w} đổi chỗ: try_kuhn({w}).',
		take: 'Ghép {u} – {v}′. Cặp ghép có {k} cạnh.',
		reroute: 'Đường tăng {path}: lật nó. Các cạnh đang ghép trên đường bị bỏ, các cạnh còn lại được ghép; còn {k} cạnh.',
		fail: 'try_kuhn({u}) thất bại: mọi cạnh của {u} đã thử và không giải phóng được cạnh nào.',
		lost: 'Lượt tìm {u} không có đường tăng: {u} vẫn chưa ghép (cặp ghép có {k} cạnh).',
		size: 'Cặp ghép cực đại: {k} cặp.',
		zfree: 'König: bắt đầu từ các đỉnh trái chưa ghép {list}; chúng thuộc Z.',
		zright: 'Từ {u} theo cạnh {u} – {v}′: {v}′ vào Z.',
		zleft: '{v}′ đang ghép với {w}: đi ngược cạnh ghép, {w} vào Z.',
		cover: 'Phủ = các đỉnh trái không thuộc Z ({left}) + các đỉnh phải thuộc Z ({right}): {c} đỉnh = {k} cặp, và mọi cạnh đều được chạm.',
	},
};

export interface KuhnResult {
	size: number;
	/** index 0 unused, 0 = unmatched */
	match_l: number[];
	match_r: number[];
	coverLeft: number[];
	coverRight: number[];
	/** searches that succeeded through at least one re-route */
	reroutes: number;
	/** the augmenting paths of successful searches, as "u – v′ = w – x′" strings */
	paths: string[];
	/** searches (1..nl) that failed */
	failed: number[];
}

/** The template's algorithm, then König's cover. */
export function* kuhnSteps(g: BipInput): Generator<PairStep> {
	const { nl, nr } = g;
	const adj: { v: number; id: number }[][] = Array.from({ length: nl + 1 }, () => []);
	g.edges.forEach((e, id) => adj[e.u].push({ v: e.v, id }));
	const c = new PairCanvas(nl, nr);
	const matchL = Array(nl + 1).fill(0);
	const matchR = Array(nr + 1).fill(0);
	const seen = Array(nr + 1).fill(0);
	const edgeMark: (Mark | undefined)[] = g.edges.map(() => undefined);
	const stack: number[] = [];
	let size = 0;
	let reroutes = 0;
	const paths: string[] = [];
	const failed: number[] = [];
	const edges = (over: Record<number, Mark | undefined> = {}): PairEdge[] =>
		g.edges.map((e, i) => ({ u: e.u, v: e.v, mark: i in over ? over[i] : edgeMark[i] }));
	const syncEdges = () => g.edges.forEach((e, i) => (edgeMark[i] = matchL[e.u] === e.v ? 'done' : undefined));
	const panels = (): Panel[] => [
		{ kind: 'array', title: 'match_l', values: matchL.slice(1), indexBase: 1 },
		{ kind: 'array', title: 'match_r', values: matchR.slice(1), indexBase: 1 },
		{ kind: 'stack', title: { en: 'try_kuhn calls', vi: 'các lời gọi try_kuhn' }, items: [...stack], marks: stack.map((_, i) => (i === stack.length - 1 ? 'active' : 'candidate')) },
	];
	// the alternating path of the current search: left u_0, right v_1, left u_1, ...
	const trail: { u: number; v: number; id: number }[] = [];

	function* tryKuhn(u: number, stamp: number): Generator<PairStep, boolean> {
		stack.push(u);
		c.markL(u, 'active');
		for (const { v, id } of adj[u]) {
			if (seen[v] === stamp) {
				yield c.step('skip', { line: L.skip, vars: { u, v, stamp }, args: { u, v }, edges: edges({ [id]: 'muted' }), panels: panels() });
				continue;
			}
			seen[v] = stamp;
			c.markR(v, 'visited');
			if (matchR[v] === 0) {
				yield c.step('free', { line: L.test, vars: { u, v, stamp }, args: { u, v }, edges: edges({ [id]: 'active' }), rightMarks: { [v]: 'candidate' }, panels: panels() });
				trail.push({ u, v, id });
				matchL[u] = v;
				matchR[v] = u;
				stack.pop();
				c.markL(u, undefined);
				return true;
			}
			const w = matchR[v];
			yield c.step('busy', { line: L.test, vars: { u, v, stamp }, args: { u, v, w }, edges: edges({ [id]: 'active' }), panels: panels() });
			trail.push({ u, v, id });
			c.markL(u, 'candidate');
			const ok = yield* tryKuhn(w, stamp);
			c.markL(u, 'active');
			if (ok) {
				matchL[u] = v;
				matchR[v] = u;
				stack.pop();
				c.markL(u, undefined);
				return true;
			}
			trail.pop();
		}
		yield c.step('fail', { line: L.fail, vars: { u, stamp }, args: { u }, edges: edges(), leftMarks: { [u]: 'bad' }, panels: panels() });
		stack.pop();
		c.markL(u, undefined);
		return false;
	}

	for (let u = 1; u <= nl; u += 1) {
		for (let j = 1; j <= nr; j += 1) c.markR(j, undefined);
		yield c.step('start', { line: L.start, vars: { u, stamp: u }, args: { u }, edges: edges(), leftMarks: { [u]: 'active' }, panels: panels() });
		trail.length = 0;
		const ok = yield* tryKuhn(u, u);
		const over: Record<number, Mark> = {};
		for (const t of trail) over[t.id] = 'active';
		if (ok) {
			size += 1;
			const path = trail.map((t, i) => (i === 0 ? `${t.u} – ${t.v}′` : `${t.u} – ${t.v}′`)).join(' = ');
			paths.push(path);
			syncEdges();
			if (trail.length > 1) {
				reroutes += 1;
				yield c.step('reroute', { line: L.take, vars: { u, stamp: u }, args: { path, k: size }, edges: edges(over), panels: panels() });
			} else {
				yield c.step('take', { line: L.take, vars: { u, v: matchL[u], stamp: u }, args: { u, v: matchL[u], k: size }, edges: edges(), panels: panels() });
			}
		} else {
			failed.push(u);
			yield c.step('lost', { line: L.count, vars: { u, stamp: u }, args: { u, k: size }, edges: edges(), leftMarks: { [u]: 'bad' }, panels: panels() });
		}
	}
	for (let j = 1; j <= nr; j += 1) c.markR(j, undefined);
	for (let i = 1; i <= nl; i += 1) c.markL(i, matchL[i] ? 'done' : undefined);
	for (let j = 1; j <= nr; j += 1) c.markR(j, matchR[j] ? 'done' : undefined);
	yield c.step('size', { line: L.size, args: { k: size }, edges: edges(), panels: panels() });

	// König: alternating search from the free left vertices
	c.clear();
	const zl = Array(nl + 1).fill(false);
	const zr = Array(nr + 1).fill(false);
	const st: number[] = [];
	for (let u = 1; u <= nl; u += 1) if (matchL[u] === 0) (zl[u] = true), st.push(u), c.markL(u, 'candidate');
	const zPanels = (): Panel[] => [
		{ kind: 'chips', title: { en: 'Z (left)', vi: 'Z (trái)' }, items: zl.flatMap((z, i) => (z ? [{ text: `${i}`, mark: 'candidate' as Mark }] : [])) },
		{ kind: 'chips', title: { en: 'Z (right)', vi: 'Z (phải)' }, items: zr.flatMap((z, j) => (z ? [{ text: `${j}′`, mark: 'candidate' as Mark }] : [])) },
	];
	if (st.length) yield c.step('zfree', { line: L.zfree, args: { list: st.join(', ') }, edges: edges(), panels: zPanels() });
	while (st.length) {
		const u = st.pop()!;
		for (const { v, id } of adj[u]) {
			if (zr[v]) continue;
			zr[v] = true;
			c.markR(v, 'candidate');
			yield c.step('zright', { line: L.zright, vars: { u, v }, args: { u, v }, edges: edges({ [id]: 'active' }), panels: zPanels() });
			const w = matchR[v];
			if (w && !zl[w]) {
				zl[w] = true;
				c.markL(w, 'candidate');
				st.push(w);
				const mid = g.edges.findIndex((e) => e.u === w && e.v === v);
				yield c.step('zleft', { line: L.zleft, vars: { v, w }, args: { v, w }, edges: edges({ [mid]: 'active' }), panels: zPanels() });
			}
		}
	}
	const coverLeft: number[] = [];
	const coverRight: number[] = [];
	c.clear();
	for (let u = 1; u <= nl; u += 1) if (!zl[u]) coverLeft.push(u), c.markL(u, 'visited');
	for (let v = 1; v <= nr; v += 1) if (zr[v]) coverRight.push(v), c.markR(v, 'visited');
	const result: KuhnResult = { size, match_l: matchL, match_r: matchR, coverLeft, coverRight, reroutes, paths, failed };
	yield c.step('cover', {
		line: L.cover,
		args: { left: coverLeft.join(', ') || '∅', right: coverRight.map((v) => `${v}′`).join(', ') || '∅', c: coverLeft.length + coverRight.length, k: size },
		edges: edges(),
		panels: zPanels(),
		legend: coverLegend,
		result: result as unknown as Record<string, unknown>,
	});
}

/** The page's worked example (boys 1..4, girls 1..4; adj order as listed). */
export const EXAMPLE: BipInput = {
	nl: 4,
	nr: 4,
	edges: [
		[1, 4],
		[2, 4],
		[2, 3],
		[2, 2],
		[3, 3],
		[3, 1],
		[4, 4],
	].map(([u, v]) => ({ u, v })),
};

export const legend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'active', label: { en: 'current vertex / edge tried / augmenting path', vi: 'đỉnh / cạnh đang thử / đường tăng' } },
	{ mark: 'candidate', label: { en: 'waiting in a try_kuhn call / free target', vi: 'đang chờ trong lời gọi try_kuhn / đỉnh đích còn trống' } },
	{ mark: 'visited', label: { en: 'right vertex tried in this search', vi: 'đỉnh phải đã thử trong lượt này' } },
	{ mark: 'done', label: { en: 'matched edge', vi: 'cạnh đang ghép' } },
	{ mark: 'bad', label: { en: 'search failed', vi: 'lượt tìm thất bại' } },
	{ mark: 'muted', label: { en: 'skipped: already tried', vi: 'bỏ qua: đã thử' } },
];
export const coverLegend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'visited', label: { en: 'in the minimum vertex cover', vi: 'thuộc phủ đỉnh nhỏ nhất' } },
	{ mark: 'done', label: { en: 'matched edge', vi: 'cạnh đang ghép' } },
];

export const kuhnDef: PairingDef<BipInput> = {
	key: 'kuhn',
	code,
	messages,
	legend,
	example: EXAMPLE,
	parse: parseBip,
	format: formatBip,
	random: randomBip,
	inputLabel: bipInputLabel,
	sides: [
		{ en: 'boys (left)', vi: 'nam (trái)' },
		{ en: 'girls (right)', vi: 'nữ (phải)' },
	],
	run: kuhnSteps,
};
