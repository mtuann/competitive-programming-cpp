/**
 * Shared arrow geometry for kit drawings: SVG `<marker>` ids (drawn by ArrowMarkers.svelte) and the
 * quadratic arc used for "cell i points at cell j" arrows above a row (ArrayStrip, strings rows).
 * Pure functions, unit-tested in kit/arrows.test.ts.
 */
import { markStroke, type Mark } from './marks';

/** A marker colour: a mark, or `none` for an unmarked edge (the plain edge colour). */
export type ArrowKey = Mark | 'none';

/** Every marker colour, in the order ArrowMarkers draws them by default. */
export const ARROW_KEYS = Object.keys(markStroke) as ArrowKey[];

/**
 * Id of the arrow-head marker for `mark` inside one drawing. `uid` must come from `$props.id()` of the
 * component that draws the SVG (hydration-safe, unique per instance); `prefix` keeps ids readable.
 */
export function arrowId(uid: string, mark: ArrowKey | undefined = 'none', prefix = 'cpv-head'): string {
	return `${prefix}-${uid}-${mark ?? 'none'}`;
}

/** `url(#…)` for `marker-end` / `marker-start`. */
export function arrowUrl(uid: string, mark: ArrowKey | undefined = 'none', prefix = 'cpv-head'): string {
	return `url(#${arrowId(uid, mark, prefix)})`;
}

/**
 * Quadratic arc from (xa, baseY) up and over to (xb, baseY). The control point sits `2 * lift` above the
 * base, so the curve's highest point is `lift` above it. The path stops `head` units before the target
 * along the curve's end tangent, so an arrow head of length `head` (refX = 0) lands its tip on the target.
 * Returns the path and a label position `labelGap` above the curve's top.
 */
export function arcPath(xa: number, xb: number, baseY: number, lift: number, head = 10, labelGap = 3): { d: string; lx: number; ly: number } {
	const cy = baseY - 2 * lift;
	const mx = (xa + xb) / 2;
	const len = Math.hypot(xb - mx, baseY - cy) || 1;
	const ex = xb - ((xb - mx) / len) * head;
	const ey = baseY - ((baseY - cy) / len) * head;
	return { d: `M${xa} ${baseY} Q${mx} ${cy} ${ex} ${ey}`, lx: mx, ly: baseY - lift - labelGap };
}
