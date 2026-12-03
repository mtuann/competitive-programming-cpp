/**
 * pairing engine: two-sided algorithms (bipartite matching, assignment, stable marriage) drawn as a left column and a
 * right column of vertices, with the edges each step chooses to show, plus the shared side panels. See README.md.
 *
 * Indices are the templates' own: left vertices 1..nl, right vertices 1..nr. `state.left[i - 1]` is left vertex i.
 */
import type { Mark } from '../../kit/marks';
import type { Lang, LText, Messages, Step } from '../../kit/types';
import type { Panel } from '../../kit/panels';

export type { Lang, LText, Mark, Messages, Panel, Step };
export { tr } from '../../kit/types';

export interface LegendItem {
	mark: Mark;
	label: LText;
}

export interface PairNode {
	mark?: Mark;
	/** Small language-neutral text under the vertex (e.g. "u=3", "#2"). */
	sub?: string;
}

/** An edge between left `u` and right `v` (both 1-based). */
export interface PairEdge {
	u: number;
	v: number;
	mark?: Mark;
	dashed?: boolean;
	label?: string;
}

export interface PairState {
	nl: number;
	nr: number;
	left: PairNode[];
	right: PairNode[];
	/** The edges drawn in this step (a matching page draws every input edge; Gale-Shapley only the proposals). */
	edges: PairEdge[];
	panels: Panel[];
	legend?: LegendItem[];
	/** Machine-readable answer for tests and pages; not drawn. */
	result?: Record<string, unknown>;
}

export type PairStep = Step<PairState>;

export type ParseResult<I> = { ok: true; input: I } | { ok: false; error: LText };

export interface PairingDef<I> {
	/** Share-hash id (`#pr-<key>=<input>~<step>`), unique on the page. */
	key: string;
	title?: LText;
	/** Code panel text, cut from templates/ with extractBlock. */
	code: string;
	messages: Messages;
	legend: LegendItem[];
	example: I;
	/** The text box: parse / format must round-trip; errors in both languages. */
	parse: (text: string) => ParseResult<I>;
	format: (input: I) => string;
	random: (rand: () => number) => I;
	/** Label over the text box, e.g. "nl nr: edges u-v". */
	inputLabel: LText;
	/** Column headings, e.g. boys / girls. */
	sides: [LText, LText];
	/** Vertex labels (default "i" on the left, "i′" on the right). */
	leftLabel?: (i: number) => string;
	rightLabel?: (j: number) => string;
	run: (input: I) => Iterable<PairStep>;
}

/** Mutable drawing state for a generator; `step()` snapshots it (arrays are copied). */
export class PairCanvas {
	left: PairNode[];
	right: PairNode[];
	constructor(
		public nl: number,
		public nr: number,
	) {
		this.left = Array.from({ length: nl }, () => ({}));
		this.right = Array.from({ length: nr }, () => ({}));
	}
	/** Persistent mark of left vertex i / right vertex j (1-based). */
	markL(i: number, m?: Mark) {
		this.left[i - 1].mark = m;
	}
	markR(j: number, m?: Mark) {
		this.right[j - 1].mark = m;
	}
	subL(i: number, s?: string) {
		this.left[i - 1].sub = s;
	}
	subR(j: number, s?: string) {
		this.right[j - 1].sub = s;
	}
	clear() {
		for (const x of [...this.left, ...this.right]) x.mark = undefined;
	}
	step(
		msg: string,
		opt: {
			line?: number;
			vars?: Record<string, string | number>;
			args?: Record<string, string | number>;
			edges?: PairEdge[];
			panels?: Panel[];
			legend?: LegendItem[];
			result?: Record<string, unknown>;
			/** One-step marks keyed by 1-based vertex; they do not change the canvas. */
			leftMarks?: Record<number, Mark | undefined>;
			rightMarks?: Record<number, Mark | undefined>;
		} = {},
	): PairStep {
		const pick = (arr: PairNode[], over?: Record<number, Mark | undefined>) =>
			arr.map((x, k) => ({ sub: x.sub, mark: over && k + 1 in over ? over[k + 1] : x.mark }));
		return {
			msg,
			line: opt.line,
			vars: opt.vars,
			args: opt.args,
			state: {
				nl: this.nl,
				nr: this.nr,
				left: pick(this.left, opt.leftMarks),
				right: pick(this.right, opt.rightMarks),
				edges: structuredClone(opt.edges ?? []),
				panels: structuredClone(opt.panels ?? []),
				legend: opt.legend,
				result: opt.result && structuredClone(opt.result),
			},
		};
	}
}

/** Vertex positions of the two columns in [0,1]² and the drawing size. */
export function columnLayout(nl: number, nr: number) {
	const rows = Math.max(nl, nr, 1);
	const y = (k: number, cnt: number) => (cnt <= 1 ? 0.5 : (k + (rows - cnt) / 2) / (rows - 1));
	return {
		left: Array.from({ length: nl }, (_, k) => ({ x: 0.1, y: y(k, nl) })),
		right: Array.from({ length: nr }, (_, k) => ({ x: 0.9, y: y(k, nr) })),
		width: 340,
		height: Math.max(90, 52 * (rows - 1) + 40),
		radius: 16,
	};
}
