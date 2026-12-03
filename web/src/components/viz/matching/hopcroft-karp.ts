/**
 * Hopcroft-Karp on the pairing engine, running the lines of templates/graphs/hopcroft-karp.cpp (left 1..nl,
 * right 1..nr, 0 = unmatched and dist[0] = NIL). One step per BFS layering and one per DFS result.
 */
import template from '../../../../../templates/graphs/hopcroft-karp.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { PairCanvas, type PairEdge, type PairingDef, type PairStep, type Panel } from '../engines/pairing/types';
import { bipInputLabel, formatBip, parseBip, randomBip, type BipInput } from '../engines/pairing/bipartite';

export const code = extractBlock(template, 'bool bfs()', 'int main()');
export const hkLines = lineTable(code, {
	bfs: 'return dist[0] != INF;',
	dfsTake: 'match_l[u] = v;',
	dfsFail: 'dist[u] = INF;\n',
	loop: 'if (match_l[u] == 0 && dfs(u)) ++size;',
	size: 'return size;',
});
// lineTable matches one line; "dist[u] = INF;" also appears in bfs(), so find the one inside dfs()
hkLines.dfsFail = (() => {
	const lines = code.split('\n');
	const d = lines.findIndex((l) => l.includes('bool dfs(int u)'));
	return lines.findIndex((l, i) => i > d && l.trim() === 'dist[u] = INF;') + 1;
})();
const L = hkLines;

export const messages = {
	en: {
		bfs: 'Phase {p}: BFS from the free left vertices {list}. Labels are dist; a free right vertex is first reached at length {len}, so dist[0] = {d0}.',
		none: 'Phase {p}: BFS reaches no free right vertex: the matching ({k} pairs) is maximum.',
		take: 'Phase {p}: dfs({u}) finds the shortest augmenting path {path}; size {k}.',
		fail: 'Phase {p}: dfs({u}) finds no path along the layers; {u} leaves this phase.',
		end: 'Hopcroft-Karp: {k} pairs after {p} phases with augmenting paths.',
	},
	vi: {
		bfs: 'Pha {p}: BFS từ các đỉnh trái còn trống {list}. Nhãn là dist; đỉnh phải trống đầu tiên gặp ở độ dài {len}, nên dist[0] = {d0}.',
		none: 'Pha {p}: BFS không tới được đỉnh phải trống nào: cặp ghép ({k} cặp) là cực đại.',
		take: 'Pha {p}: dfs({u}) tìm được đường tăng ngắn nhất {path}; còn {k} cặp.',
		fail: 'Pha {p}: dfs({u}) không có đường theo các lớp; {u} rời pha này.',
		end: 'Hopcroft-Karp: {k} cặp sau {p} pha có đường tăng.',
	},
};

export interface HkResult {
	size: number;
	match_l: number[];
	match_r: number[];
	/** phases that found at least one path, and the shortest length (edges) in each */
	lengths: number[];
	/** augmenting paths per phase */
	perPhase: number[];
}

const INF = 1 << 30;

export function* hkSteps(g: BipInput): Generator<PairStep> {
	const { nl, nr } = g;
	const adj: { v: number; id: number }[][] = Array.from({ length: nl + 1 }, () => []);
	g.edges.forEach((e, id) => adj[e.u].push({ v: e.v, id }));
	const c = new PairCanvas(nl, nr);
	const matchL = Array(nl + 1).fill(0);
	const matchR = Array(nr + 1).fill(0);
	const dist = Array(nl + 1).fill(INF);
	let size = 0;
	let phase = 0;
	const lengths: number[] = [];
	const perPhase: number[] = [];
	const edges = (over: Record<number, Mark | undefined> = {}): PairEdge[] =>
		g.edges.map((e, i) => ({ u: e.u, v: e.v, mark: i in over ? over[i] : matchL[e.u] === e.v ? 'done' : undefined }));
	const fmt = (d: number) => (d >= INF ? '∞' : String(d));
	const panels = (): Panel[] => [
		{ kind: 'array', title: 'dist', values: dist.slice(1).map(fmt), indexBase: 1 },
		{ kind: 'array', title: 'match_l', values: matchL.slice(1), indexBase: 1 },
		{ kind: 'array', title: 'match_r', values: matchR.slice(1), indexBase: 1 },
	];
	const showDist = () => {
		for (let u = 1; u <= nl; u += 1) c.subL(u, dist[u] >= INF ? undefined : `d=${dist[u]}`);
	};

	function bfs(): boolean {
		const q: number[] = [];
		for (let u = 1; u <= nl; u += 1) {
			if (matchL[u] === 0) (dist[u] = 0), q.push(u);
			else dist[u] = INF;
		}
		dist[0] = INF;
		while (q.length) {
			const u = q.shift()!;
			if (dist[u] >= dist[0]) continue;
			for (const { v } of adj[u]) {
				const w = matchR[v];
				if (dist[w] === INF) {
					dist[w] = dist[u] + 1;
					if (w) q.push(w);
				}
			}
		}
		return dist[0] !== INF;
	}
	const trail: { u: number; v: number; id: number }[] = [];
	function dfs(u: number): boolean {
		if (u === 0) return true;
		for (const { v, id } of adj[u]) {
			const w = matchR[v];
			if (dist[w] === dist[u] + 1) {
				trail.push({ u, v, id });
				if (dfs(w)) {
					matchL[u] = v;
					matchR[v] = u;
					return true;
				}
				trail.pop();
			}
		}
		dist[u] = INF;
		return false;
	}

	for (;;) {
		phase += 1;
		const free = Array.from({ length: nl }, (_, k) => k + 1).filter((u) => matchL[u] === 0);
		const found = bfs();
		c.clear();
		showDist();
		for (const u of free) c.markL(u, 'candidate');
		if (!found) {
			for (let u = 1; u <= nl; u += 1) c.subL(u, undefined);
			yield c.step('none', { line: L.bfs, args: { p: phase, k: size }, edges: edges(), panels: panels() });
			break;
		}
		const len = 2 * dist[0] - 1;
		lengths.push(len);
		yield c.step('bfs', { line: L.bfs, args: { p: phase, list: free.join(', '), len, d0: dist[0] }, edges: edges(), panels: panels() });
		let got = 0;
		for (let u = 1; u <= nl; u += 1) {
			if (matchL[u] !== 0) continue;
			trail.length = 0;
			if (dfs(u)) {
				size += 1;
				got += 1;
				const over: Record<number, Mark> = {};
				for (const t of trail) over[t.id] = 'active';
				c.markL(u, undefined);
				const path = trail.map((t) => `${t.u} – ${t.v}′`).join(' = ');
				yield c.step('take', { line: L.dfsTake, vars: { u }, args: { p: phase, u, path, k: size }, edges: edges(over), panels: panels() });
			} else if (free.includes(u)) {
				c.markL(u, 'bad');
				yield c.step('fail', { line: L.dfsFail, vars: { u }, args: { p: phase, u }, edges: edges(), panels: panels() });
			}
		}
		perPhase.push(got);
	}
	c.clear();
	for (let u = 1; u <= nl; u += 1) c.markL(u, matchL[u] ? 'done' : undefined);
	for (let v = 1; v <= nr; v += 1) c.markR(v, matchR[v] ? 'done' : undefined);
	const result: HkResult = { size, match_l: matchL, match_r: matchR, lengths, perPhase };
	yield c.step('end', { line: L.size, args: { k: size, p: lengths.length }, edges: edges(), panels: panels(), result: result as unknown as Record<string, unknown> });
}

/** A graph where phase 1 takes three edges of length 1 and phase 2 needs a path of length 7. */
export const HK_EXAMPLE: BipInput = {
	nl: 4,
	nr: 4,
	edges: [
		[1, 1],
		[1, 2],
		[2, 2],
		[2, 3],
		[3, 3],
		[3, 4],
		[4, 1],
	].map(([u, v]) => ({ u, v })),
};

export const hkLegend: { mark: Mark; label: { en: string; vi: string } }[] = [
	{ mark: 'candidate', label: { en: 'free left vertex at the start of the phase', vi: 'đỉnh trái còn trống đầu pha' } },
	{ mark: 'active', label: { en: 'augmenting path just flipped', vi: 'đường tăng vừa lật' } },
	{ mark: 'done', label: { en: 'matched edge', vi: 'cạnh đang ghép' } },
	{ mark: 'bad', label: { en: 'dead end in this phase', vi: 'ngõ cụt trong pha này' } },
];

export const hkDef: PairingDef<BipInput> = {
	key: 'hk',
	code,
	messages,
	legend: hkLegend,
	example: HK_EXAMPLE,
	parse: parseBip,
	format: formatBip,
	random: randomBip,
	inputLabel: bipInputLabel,
	sides: [
		{ en: 'left', vi: 'trái' },
		{ en: 'right', vi: 'phải' },
	],
	run: hkSteps,
};
