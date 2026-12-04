/**
 * Graph demos for the 4c graph pages: an EngineDemo whose frame is a graph (which may change between steps, e.g. the
 * auxiliary network of the lower-bounds reduction or a contracted graph) plus a graph-algo state drawn by
 * GraphDemoView.svelte. `frameOf` turns a graph-algo Canvas step into such a frame.
 */
import type { LayoutMode, Pos } from '../engines/graph-algo/layout';
import type { GAState, GAStep, GraphInput, LegendItem } from '../engines/graph-algo/types';
import type { Step } from '../kit/types';

export interface GraphFrame {
	g: GraphInput;
	state: GAState;
	/** Hand positions in [0,1]² (one per node); otherwise `mode` decides. */
	pos?: Pos[];
	mode?: LayoutMode;
	legend: LegendItem[];
	title?: string;
	/** Label of node 0 (default 1: the pages number vertices 1..n). */
	base?: 0 | 1;
}

export function frameOf(st: GAStep, g: GraphInput, extra: Omit<GraphFrame, 'g' | 'state'>): Step<GraphFrame> {
	return { state: { g, state: st.state, ...extra }, line: st.line, msg: st.msg, vars: st.vars, args: st.args };
}

/** n points on a circle of radius r around (cx, cy), the first one on top, clockwise. */
export function ring(n: number, cx = 0.5, cy = 0.5, r = 0.34): Pos[] {
	return Array.from({ length: n }, (_, i) => ({ x: cx + r * Math.sin((2 * Math.PI * i) / n), y: cy - r * Math.cos((2 * Math.PI * i) / n) }));
}
