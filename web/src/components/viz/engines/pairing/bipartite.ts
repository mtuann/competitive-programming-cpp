/**
 * The edge-list input of bipartite pages: "nl nr: u-v u-v ..." with left u in 1..nl and right v in 1..nr
 * (the templates' numbering). Used by the matching visualizers.
 */
import type { LText, ParseResult } from './types';

export interface BipInput {
	nl: number;
	nr: number;
	/** In input order (the order of adj[u] in the template). */
	edges: { u: number; v: number }[];
}

export const BIP_MAX_SIDE = 6;
export const BIP_MAX_EDGES = 16;

const err = (en: string, vi: string): { ok: false; error: LText } => ({ ok: false, error: { en, vi } });

export function parseBip(text: string): ParseResult<BipInput> {
	const m = text.trim().match(/^(\d+)\s+(\d+)\s*:(.*)$/s);
	if (!m) return err('Write "nl nr: u-v u-v ...", e.g. "3 3: 1-1 1-2 2-1".', 'Viết "nl nr: u-v u-v ...", ví dụ "3 3: 1-1 1-2 2-1".');
	const nl = Number(m[1]);
	const nr = Number(m[2]);
	if (nl < 1 || nr < 1 || nl > BIP_MAX_SIDE || nr > BIP_MAX_SIDE)
		return err(`Each side has 1..${BIP_MAX_SIDE} vertices.`, `Mỗi phía có 1..${BIP_MAX_SIDE} đỉnh.`);
	const tokens = m[3].trim().split(/\s+/).filter(Boolean);
	if (tokens.length === 0) return err('Type at least one edge u-v.', 'Hãy nhập ít nhất một cạnh u-v.');
	if (tokens.length > BIP_MAX_EDGES) return err(`At most ${BIP_MAX_EDGES} edges.`, `Tối đa ${BIP_MAX_EDGES} cạnh.`);
	const edges: { u: number; v: number }[] = [];
	const seen = new Set<string>();
	for (const t of tokens) {
		const e = t.match(/^(\d+)-(\d+)$/);
		if (!e) return err(`"${t}" is not an edge; write u-v.`, `"${t}" không phải là cạnh; hãy viết u-v.`);
		const u = Number(e[1]);
		const v = Number(e[2]);
		if (u < 1 || u > nl) return err(`Left vertex ${u} is out of range 1..${nl}.`, `Đỉnh trái ${u} nằm ngoài 1..${nl}.`);
		if (v < 1 || v > nr) return err(`Right vertex ${v} is out of range 1..${nr}.`, `Đỉnh phải ${v} nằm ngoài 1..${nr}.`);
		if (seen.has(t)) return err(`Edge "${t}" appears twice.`, `Cạnh "${t}" xuất hiện hai lần.`);
		seen.add(t);
		edges.push({ u, v });
	}
	return { ok: true, input: { nl, nr, edges } };
}

export function formatBip(g: BipInput): string {
	return `${g.nl} ${g.nr}: ${g.edges.map((e) => `${e.u}-${e.v}`).join(' ')}`;
}

/** Random bipartite graph: 3..5 vertices per side, every vertex of the left side has an edge. */
export function randomBip(rand: () => number): BipInput {
	const r = (k: number) => Math.floor(rand() * k);
	const nl = 3 + r(3);
	const nr = 3 + r(3);
	const seen = new Set<string>();
	const edges: { u: number; v: number }[] = [];
	const add = (u: number, v: number) => {
		const k = `${u}-${v}`;
		if (!seen.has(k)) seen.add(k), edges.push({ u, v });
	};
	for (let u = 1; u <= nl; u += 1) add(u, 1 + r(nr));
	const m = Math.min(BIP_MAX_EDGES, nl + 2 + r(4));
	for (let t = 0; t < 50 && edges.length < m; t += 1) add(1 + r(nl), 1 + r(nr));
	// shuffle so the order of adj[u] is random too
	for (let i = edges.length - 1; i > 0; i -= 1) {
		const j = r(i + 1);
		[edges[i], edges[j]] = [edges[j], edges[i]];
	}
	edges.sort((a, b) => a.u - b.u);
	return { nl, nr, edges };
}

export const bipInputLabel: LText = {
	en: `nl nr: edges u-v (left u, right v), up to ${BIP_MAX_SIDE} per side and ${BIP_MAX_EDGES} edges`,
	vi: `nl nr: các cạnh u-v (u bên trái, v bên phải), tối đa ${BIP_MAX_SIDE} đỉnh mỗi phía và ${BIP_MAX_EDGES} cạnh`,
};
