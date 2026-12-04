/**
 * Figures of the General Matching page (EN and VI import the same functions): step indices of the worked example,
 * and the overview figure (the alternating tree with the blossom, and the contracted graph G / B), drawn with the
 * static kit GraphView. Every number the page prints is asserted in figures.test.ts.
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import { blossomExample, blossomPositions, blossomRun, cexGraph, type BlossomResult } from './blossom';

export const exampleSteps = () => collect(blossomRun(blossomExample));

/** Step indices of the worked example, found by what happens in them. */
export function blossomFrames() {
	const st = exampleSteps();
	const all = (msg: string) => st.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0);
	const roots = all('root');
	const augs = all('augment');
	const grows = all('grow');
	return {
		total: st.length,
		firstAug: augs[0],
		thirdAug: augs[2],
		root7: roots[3],
		grow1: grows[0],
		grow3: grows[2],
		blossom: all('blossom')[0],
		augment: augs[3],
		done: all('done')[0],
	};
}

export const exampleResult = (): BlossomResult => exampleSteps().at(-1)!.state.result as unknown as BlossomResult;
export const naiveResult = (): BlossomResult => collect(blossomRun(cexGraph, true)).at(-1)!.state.result as unknown as BlossomResult;
export const cexResult = (): BlossomResult => collect(blossomRun(cexGraph)).at(-1)!.state.result as unknown as BlossomResult;

interface GNode {
	id: number | string;
	label: number | string;
	x: number;
	y: number;
	sub?: string;
	mark?: Mark;
}
interface GEdge {
	from: number | string;
	to: number | string;
	mark?: Mark;
	dashed?: boolean;
}

/** Left half of the overview: the tree of search 7 when edge 4 – 5 closes the 5-cycle (matched edges solid). */
export function overviewTree(lang: Lang = 'en'): { nodes: GNode[]; edges: GEdge[]; title: string; height: number } {
	const even = new Set([7, 1, 4, 5]);
	const odd = new Set([2, 3, 6]);
	const nodes: GNode[] = blossomPositions.map((p, i) => ({
		id: i + 1,
		label: i + 1,
		x: p.x,
		y: p.y,
		mark: even.has(i + 1) ? 'visited' : odd.has(i + 1) ? 'candidate' : undefined,
		sub: even.has(i + 1) ? '+' : odd.has(i + 1) ? '−' : undefined,
	}));
	const matched = new Set(['1-2', '3-4', '5-6']);
	const tree = new Set(['2-7', '1-3', '6-1']);
	const edges: GEdge[] = blossomExample.edges.map((e) => {
		const k = `${e.u + 1}-${e.v + 1}`;
		return { from: e.u + 1, to: e.v + 1, mark: matched.has(k) ? 'done' : tree.has(k) ? 'visited' : undefined, dashed: !matched.has(k) && !tree.has(k) };
	});
	edges.push({ from: 4, to: 5, mark: 'active' });
	const title = lang === 'vi' ? 'G: cạnh 4 – 5 khép chu trình lẻ 1 – 3 – 4 – 5 – 6' : 'G: edge 4 – 5 closes the odd cycle 1 – 3 – 4 – 5 – 6';
	return { nodes, edges: edges.filter((e) => !(e.from === 4 && e.to === 5 && e.mark !== 'active')), title, height: 260 };
}

/** Right half: G / B, the cycle 1 – 3 – 4 – 5 – 6 shrunk to one vertex B; the path 7 – 2 = B – 8 is augmenting. */
export function overviewContracted(lang: Lang = 'en'): { nodes: GNode[]; edges: GEdge[]; title: string; height: number } {
	return {
		title: lang === 'vi' ? 'G / B: co chu trình thành một đỉnh B' : 'G / B: the cycle shrunk to one vertex B',
		height: 110,
		nodes: [
			{ id: 7, label: 7, x: 0.02, y: 0.5, mark: 'active' },
			{ id: 2, label: 2, x: 0.3, y: 0.5, mark: 'candidate' },
			{ id: 'B', label: 'B', x: 0.62, y: 0.5, mark: 'range', sub: 'b=1' },
			{ id: 8, label: 8, x: 0.98, y: 0.5, mark: 'active' },
		],
		edges: [
			{ from: 7, to: 2, mark: 'active' },
			{ from: 2, to: 'B', mark: 'done' },
			{ from: 'B', to: 8, mark: 'active' },
		],
	};
}

export const overviewLegend = (lang: Lang) =>
	[
		{ mark: 'done' as Mark, label: lang === 'vi' ? 'cạnh ghép' : 'matched edge' },
		{ mark: 'visited' as Mark, label: lang === 'vi' ? 'đỉnh chẵn (+) / cạnh cây' : 'even vertex (+) / tree edge' },
		{ mark: 'candidate' as Mark, label: lang === 'vi' ? 'đỉnh lẻ (−)' : 'odd vertex (−)' },
		{ mark: 'range' as Mark, label: lang === 'vi' ? 'bông hoa co thành một đỉnh' : 'blossom shrunk to one vertex' },
		{ mark: 'active' as Mark, label: lang === 'vi' ? 'cạnh khép chu trình lẻ / đường tăng' : 'edge closing the odd cycle / augmenting path' },
	];
