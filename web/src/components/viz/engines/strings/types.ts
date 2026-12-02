/**
 * strings engine: the drawing model (aligned character / integer rows on one column grid, a pattern row
 * that slides under the text, Z-box, border brackets, fall-back arcs, an optional trie), its pure layout,
 * and the reference algorithms the demos and tests share (prefix function, KMP, Z, rolling hash, trie).
 * Pure TypeScript: no Svelte, no DOM.
 */
import type { Mark } from '../../kit/marks';
import { rangeLevels } from '../../kit/marks';
import type { Panel } from '../../kit/panels';
import type { Chip, LegendItem, Stat } from '../../kit/stepper/demo';
import type { Step } from '../../kit/types';

export type { Chip, LegendItem, Mark, Panel, Stat };

/* ------------------------------------------------------------------ frame model */

/** A named pointer under a cell (i, j, l, r, k). `at` may be `values.length` (one past the end, e.g. r of [l, r)). */
export interface StrPointer {
	at: number;
	label: string;
	mark?: Mark;
}

/** Inclusive cell range of a row (row-local indices). */
export interface StrSpan {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
}

/** Curved arrow above a row from cell `from` to cell `to` (a fall-back j = pi[j-1], a copy z[i-l] → z[i]). */
export interface StrArc {
	from: number;
	to: number;
	label?: string;
	mark?: Mark;
}

export interface StrRow {
	title?: string;
	/** One cell per value; `null` = not computed yet (dashed empty cell). */
	values: (string | number | null)[];
	/** Shift the row right by this many columns (pattern[0] under text[offset]). Default 0. */
	offset?: number;
	/** With `offset` > 0: a dashed arrow from column 0 to the row's start, labelled (e.g. "shift 3"). */
	shift?: { label: string; mark?: Mark };
	marks?: Record<number, Mark | undefined>;
	/** Small second line inside a cell (a character code, a count). */
	subs?: (string | number | undefined)[];
	pointers?: StrPointer[];
	/** Brackets above the cells (border prefix / suffix, matched part); overlapping ones stack. */
	brackets?: StrSpan[];
	/** A tinted box behind cells [from, to] (window, Z-box); with a label it also gets a bracket. */
	box?: StrSpan | null;
	arcs?: StrArc[];
	/** Number under cell 0; null hides the indices. Default 0 (row-local: a shifted pattern counts from 0). */
	indexBase?: number | null;
}

/** One trie node for kit/TreeView (label = node id, sub = counters, edgeLabel = character). */
export interface StrTrieNode {
	id: number;
	parent: number | null;
	label: string | number;
	sub?: string;
	edgeLabel?: string;
	mark?: Mark;
	edgeMark?: Mark;
}

export interface StrFrame {
	rows: StrRow[];
	trie?: { title?: string; nodes: StrTrieNode[] };
	panels?: Panel[];
	stats?: Stat[];
	legend?: LegendItem[];
	/** Machine-readable results for tests and pages. Not drawn. */
	result?: Record<string, unknown>;
}

export type StrStep = Step<StrFrame>;

/* ------------------------------------------------------------------ layout (pure, tested) */

export const GAP = 4;
export const CELL_H = 36;
export const TITLE_H = 17;
export const LEVEL_H = 22;
export const ARC_H = 30;
export const INDEX_H = 14;
export const POINTER_H = 26;
export const POINTER_ROW = 13;
export const ROW_GAP = 10;
/** Arrow-head length: arcs stop this far before the target so the tip lands on the cell border. */
export const HEAD = 9;

export interface RowLayout {
	row: StrRow;
	off: number;
	titleY: number;
	/** Bracket entries (row.brackets + the labelled box) with their stacking level. */
	brackets: (StrSpan & { level: number })[];
	bracketBase: number;
	arcBase: number;
	cellsTop: number;
	indexY: number;
	pointerTop: number;
	pointerRows: number[];
	bottom: number;
}

export interface FrameLayout {
	cellW: number;
	pad: number;
	cols: number;
	width: number;
	height: number;
	rows: RowLayout[];
	/** x of the left edge of column c. */
	x: (c: number) => number;
}

const cellText = (v: string | number | null) => (v === null ? '' : String(v));

/** Shared column grid for every row: one cell width, rows stacked with their brackets, arcs, indices and pointers. */
export function layoutFrame(rows: StrRow[]): FrameLayout {
	const widest = Math.max(1, ...rows.flatMap((r) => r.values.map((v) => cellText(v).length)), ...rows.flatMap((r) => (r.subs ?? []).map((v) => Math.ceil(String(v ?? '').length * 0.75))));
	const W = Math.max(26, Math.ceil(12 + widest * 8.6));
	const cols = Math.max(1, ...rows.map((r) => (r.offset ?? 0) + Math.max(r.values.length, 1, ...(r.pointers ?? []).map((p) => p.at + 1), ...(r.arcs ?? []).map((a) => Math.max(a.from, a.to) + 1))));
	// labels wider than a cell (bracket and pointer labels, shift labels) need a margin on both sides
	const labelOver = rows.flatMap((r) => [...(r.pointers ?? []), ...(r.brackets ?? []), ...(r.box?.label ? [r.box] : [])].map((p) => ((p.label ?? '').length * 6.6 - W) / 2));
	const shiftOver = rows.map((r) => (r.shift && r.offset ? (r.shift.label.length * 6.6 - r.offset * (W + GAP)) / 2 : 0));
	const pad = Math.ceil(Math.max(2, ...labelOver, ...shiftOver));
	const x = (c: number) => pad + c * (W + GAP);
	const gridW = 2 * pad + cols * (W + GAP) - GAP;
	const titleW = Math.max(0, ...rows.map((r) => (r.title ?? '').length * 6.5 + pad + 4));
	let y = 0;
	const out: RowLayout[] = [];
	for (const row of rows) {
		const titleY = y + 12;
		if (row.title) y += TITLE_H;
		const spans: StrSpan[] = [...(row.brackets ?? []), ...(row.box?.label ? [row.box] : [])];
		const levels = rangeLevels(spans);
		const nLevels = spans.length ? Math.max(...levels) + 1 : 0;
		y += nLevels ? 20 + (nLevels - 1) * LEVEL_H : 0;
		const bracketBase = y;
		y += row.arcs?.length ? ARC_H : 0;
		const arcBase = y + 2;
		const cellsTop = y + 4;
		y = cellsTop + CELL_H;
		const indexY = y + 11;
		if (row.indexBase !== null && row.values.length) y += INDEX_H;
		const used = new Map<number, number>();
		const pointerRows = (row.pointers ?? []).map((p) => {
			const k = used.get(p.at) ?? 0;
			used.set(p.at, k + 1);
			return k;
		});
		const pointerTop = y + 2;
		if (pointerRows.length) y += POINTER_H + POINTER_ROW * Math.max(0, ...pointerRows);
		out.push({ row, off: row.offset ?? 0, titleY, brackets: spans.map((s, k) => ({ ...s, level: levels[k] })), bracketBase, arcBase, cellsTop, indexY, pointerTop, pointerRows, bottom: y });
		y += ROW_GAP;
	}
	return { cellW: W, pad, cols, width: Math.ceil(Math.max(gridW, titleW)), height: Math.max(10, y - ROW_GAP + 2), rows: out, x };
}

/* ------------------------------------------------------------------ helpers for demos */

/** Marks every index of an inclusive range. */
export function markRange(from: number, to: number, mark: Mark, into: Record<number, Mark | undefined> = {}) {
	for (let i = from; i <= to; i += 1) into[i] = mark;
	return into;
}

/* ------------------------------------------------------------------ reference algorithms (shared with tests) */

/** Prefix function of templates/strings/kmp.cpp, with the number of character comparisons s[i] vs s[j]. */
export function prefixFunction(s: string): { pi: number[]; comparisons: number } {
	const n = s.length;
	const pi = new Array<number>(n).fill(0);
	let comparisons = 0;
	for (let i = 1; i < n; i += 1) {
		let j = pi[i - 1];
		for (;;) {
			comparisons += 1;
			if (s[i] === s[j]) {
				j += 1;
				break;
			}
			if (j === 0) break;
			j = pi[j - 1];
		}
		pi[i] = j;
	}
	return { pi, comparisons };
}

/** pi[i] = longest proper border of s[0..i], by definition (O(n³)). */
export function brutePrefix(s: string): number[] {
	return [...s].map((_, i) => {
		for (let len = i; len > 0; len -= 1) if (s.slice(0, len) === s.slice(i - len + 1, i + 1)) return len;
		return 0;
	});
}

/** find_matches of templates/strings/kmp.cpp (pattern non-empty), with comparisons text[i] vs pattern[matched]. */
export function kmpSearch(text: string, pat: string): { pos: number[]; comparisons: number } {
	const m = pat.length;
	const { pi } = prefixFunction(pat);
	const pos: number[] = [];
	let comparisons = 0;
	let matched = 0;
	for (let i = 0; i < text.length; i += 1) {
		for (;;) {
			comparisons += 1;
			if (text[i] === pat[matched]) {
				matched += 1;
				break;
			}
			if (matched === 0) break;
			matched = pi[matched - 1];
		}
		if (matched === m) {
			pos.push(i - m + 1);
			matched = pi[matched - 1];
		}
	}
	return { pos, comparisons };
}

export function bruteMatches(text: string, pat: string): number[] {
	const out: number[] = [];
	for (let i = 0; i + pat.length <= text.length; i += 1) if (text.slice(i, i + pat.length) === pat) out.push(i);
	return out;
}

/** z_function of templates/strings/z-function.cpp ([l, r) box), with its character comparisons. */
export function zFunction(s: string): { z: number[]; comparisons: number } {
	const n = s.length;
	const z = new Array<number>(n).fill(0);
	let l = 0;
	let r = 0;
	let comparisons = 0;
	for (let i = 1; i < n; i += 1) {
		if (i < r) z[i] = Math.min(r - i, z[i - l]);
		while (i + z[i] < n) {
			comparisons += 1;
			if (s[z[i]] !== s[i + z[i]]) break;
			z[i] += 1;
		}
		if (i + z[i] > r) {
			l = i;
			r = i + z[i];
		}
	}
	return { z, comparisons };
}

/** z[i] = LCP of s and s[i..] (z[0] = 0 like the template), with the naive comparison count. */
export function naiveZ(s: string): { z: number[]; comparisons: number } {
	const n = s.length;
	const z = new Array<number>(n).fill(0);
	let comparisons = 0;
	for (let i = 1; i < n; i += 1) {
		while (i + z[i] < n) {
			comparisons += 1;
			if (s[z[i]] !== s[i + z[i]]) break;
			z[i] += 1;
		}
	}
	return { z, comparisons };
}

/* ------------------------------------------------------------------ rolling hash (BigInt, any modulus up to 2^64) */

export const U64 = 1n << 64n;

export interface HashParams {
	base: bigint;
	/** Modulus; 2^64 reproduces the template's unsigned long long overflow exactly. */
	mod: bigint;
}

const norm = (v: bigint, m: bigint) => ((v % m) + m) % m;
/** The template's character value: s[i] + 1 (the char code plus one). */
export const charValue = (c: string) => BigInt(c.charCodeAt(0) + 1);

/** pref[i] = hash of s[0..i), power[i] = base^i, both mod `mod` (the RollingHash constructor). */
export function prefixHashes(s: string, p: HashParams): { pref: bigint[]; power: bigint[] } {
	const pref = [0n];
	const power = [norm(1n, p.mod)];
	for (let i = 0; i < s.length; i += 1) {
		pref.push(norm(pref[i] * p.base + charValue(s[i]), p.mod));
		power.push(norm(power[i] * p.base, p.mod));
	}
	return { pref, power };
}

/** get(l, r) = pref[r] - pref[l] * power[r - l] (half-open, mod `mod`). */
export const getHash = (h: { pref: bigint[]; power: bigint[] }, l: number, r: number, p: HashParams) => norm(h.pref[r] - h.pref[l] * h.power[r - l], p.mod);

/** Horner hash of a whole string (the definition get() must agree with). */
export function directHash(t: string, p: HashParams): bigint {
	let h = 0n;
	for (const c of t) h = norm(h * p.base + charValue(c), p.mod);
	return h;
}

/** Short cell text for a hash value: in full up to 5 digits, else "…" + the last 3. */
export const showHash = (v: bigint) => {
	const s = v.toString();
	return s.length <= 5 ? s : `…${s.slice(-3)}`;
};

/* ------------------------------------------------------------------ trie (templates/strings/trie-basic.cpp) */

export interface TrieNodeModel {
	id: number;
	parent: number | null;
	ch: string;
	next: Map<string, number>;
	pass: number;
	end: number;
}

/** Plain trie with the template's counters: pass_count (root included) and end_count. */
export class TrieModel {
	nodes: TrieNodeModel[] = [{ id: 0, parent: null, ch: '', next: new Map(), pass: 0, end: 0 }];
	insert(w: string) {
		let cur = 0;
		this.nodes[cur].pass += 1;
		for (const ch of w) {
			let nx = this.nodes[cur].next.get(ch);
			if (nx === undefined) {
				nx = this.nodes.length;
				this.nodes.push({ id: nx, parent: cur, ch, next: new Map(), pass: 0, end: 0 });
				this.nodes[cur].next.set(ch, nx);
			}
			cur = nx;
			this.nodes[cur].pass += 1;
		}
		this.nodes[cur].end += 1;
	}
	/** Node of a prefix, or -1. */
	find(w: string): number {
		let cur = 0;
		for (const ch of w) {
			const nx = this.nodes[cur].next.get(ch);
			if (nx === undefined) return -1;
			cur = nx;
		}
		return cur;
	}
	contains(w: string) {
		const v = this.find(w);
		return v >= 0 && this.nodes[v].end > 0;
	}
	/** The prefix spelled by the path root → v. */
	word(v: number): string {
		let s = '';
		for (let u = v; this.nodes[u].parent !== null; u = this.nodes[u].parent!) s = this.nodes[u].ch + s;
		return s;
	}
}
