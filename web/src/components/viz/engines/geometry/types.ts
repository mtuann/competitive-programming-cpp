/**
 * geometry engine: a 2D plane scene (Plane.svelte) and the stepper frame (GeometryView.svelte).
 * Coordinates are world units with y pointing UP (math convention); the Plane flips them for SVG.
 */
import type { Mark } from '../../kit/marks';
import type { ChipPanel as Panel, LegendItem, Stat } from '../../kit/stepper/demo';

export type { LegendItem, Panel, Stat };

export type Pt = [number, number];
export type Dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface GPoint {
	at: Pt;
	label?: string;
	mark?: Mark;
	/** Where the label sits relative to the point (default 'ne'). */
	dir?: Dir;
}
export interface GSegment {
	a: Pt;
	b: Pt;
	mark?: Mark;
	label?: string;
	dashed?: boolean;
	/** Arrowhead at b (a vector a -> b). */
	arrow?: boolean;
}
/** Ray from `from` through `through`, clipped to the view. */
export interface GRay {
	from: Pt;
	through: Pt;
	mark?: Mark;
	label?: string;
	dashed?: boolean;
}
export interface GPolygon {
	pts: Pt[];
	mark?: Mark;
	label?: string;
	/** Draw as an open polyline (a chain) instead of a closed, filled polygon. */
	open?: boolean;
	/** Fill a closed polygon (semi-transparent). Default true. */
	fill?: boolean;
}
export interface GCircle {
	c: Pt;
	r: number;
	mark?: Mark;
	fill?: boolean;
}
/** The half-plane to the LEFT of the directed line a -> b (cross(b - a, p - a) >= 0), clipped to the view. */
export interface GHalfPlane {
	a: Pt;
	b: Pt;
	mark?: Mark;
	label?: string;
}
/**
 * Signed-area triangle (a, b, c): coloured by orientation — counter-clockwise (cross > 0) `done`,
 * clockwise (cross < 0) `bad`, collinear `muted` — with the sign drawn at its centroid.
 * Set `mark` to override the colour.
 */
export interface GTriangle {
	a: Pt;
	b: Pt;
	c: Pt;
	mark?: Mark;
	label?: string;
}

export interface Scene {
	title?: string;
	points?: GPoint[];
	segments?: GSegment[];
	rays?: GRay[];
	polygons?: GPolygon[];
	circles?: GCircle[];
	halfPlanes?: GHalfPlane[];
	triangles?: GTriangle[];
	/** Fixed view box in world units; default auto-fits every element with a margin. */
	view?: { x: [number, number]; y: [number, number] };
	/** Grid lines and tick labels (default true). */
	grid?: boolean;
	/** Bold x = 0 and y = 0 axes when visible (default true). */
	axes?: boolean;
}

export interface GeoFrame {
	scene: Scene;
	panels?: Panel[];
	stats?: Stat[];
	legend?: LegendItem[];
}

// ---- exact integer geometry helpers (shared by demos and tests) ---------------------------------

export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const cross2 = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
/** cross(b - a, c - a): > 0 when a, b, c turn counter-clockwise (c is left of a -> b). */
export const orient = (a: Pt, b: Pt, c: Pt) => cross2(sub(b, a), sub(c, a));
export const sign = (v: number) => (v > 0 ? 1 : v < 0 ? -1 : 0);
export const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

export function onSegment(a: Pt, b: Pt, p: Pt): boolean {
	return orient(a, b, p) === 0 && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
}

export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
	const [d1, d2, d3, d4] = [sign(orient(a, b, c)), sign(orient(a, b, d)), sign(orient(c, d, a)), sign(orient(c, d, b))];
	if ((d1 === 0 && onSegment(a, b, c)) || (d2 === 0 && onSegment(a, b, d)) || (d3 === 0 && onSegment(c, d, a)) || (d4 === 0 && onSegment(c, d, b))) return true;
	return d1 * d2 < 0 && d3 * d4 < 0;
}

/** True when the closed polygon has ≥ 3 vertices, no repeated vertex, and no two non-adjacent edges touch. */
export function isSimplePolygon(p: Pt[]): boolean {
	const n = p.length;
	if (n < 3) return false;
	for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (same(p[i], p[j])) return false;
	for (let i = 0; i < n; i++)
		for (let j = i + 1; j < n; j++) {
			const adjacent = j === i + 1 || (i === 0 && j === n - 1);
			const [a, b, c, d] = [p[i], p[(i + 1) % n], p[j], p[(j + 1) % n]];
			if (adjacent) {
				// adjacent edges may only share their common vertex: reject folding back on itself
				const shared = j === i + 1 ? b : a;
				const other1 = j === i + 1 ? a : b;
				const other2 = j === i + 1 ? d : c;
				if (orient(other1, shared, other2) === 0 && (onSegment(shared, other1, other2) || onSegment(shared, other2, other1))) return false;
			} else if (segmentsIntersect(a, b, c, d)) return false;
		}
	return orient(p[0], p[1], p[2]) !== 0 || p.some((q, i) => i > 2 && orient(p[0], p[1], q) !== 0);
}

// ---- view fitting (pure, tested) -------------------------------------------------------------------

export interface Box {
	x: [number, number];
	y: [number, number];
}

/** Bounding box of every element plus a margin; degenerate spans are widened. */
export function fitView(s: Scene): Box {
	if (s.view) return s.view;
	const pts: Pt[] = [
		...(s.points ?? []).map((p) => p.at),
		...(s.segments ?? []).flatMap((g) => [g.a, g.b]),
		...(s.rays ?? []).flatMap((r) => [r.from, r.through]),
		...(s.polygons ?? []).flatMap((p) => p.pts),
		...(s.circles ?? []).flatMap((c) => [[c.c[0] - c.r, c.c[1] - c.r] as Pt, [c.c[0] + c.r, c.c[1] + c.r] as Pt]),
		...(s.halfPlanes ?? []).flatMap((h) => [h.a, h.b]),
		...(s.triangles ?? []).flatMap((t) => [t.a, t.b, t.c]),
	];
	if (!pts.length) return { x: [-1, 1], y: [-1, 1] };
	let [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
	const m = Math.max(1, 0.12 * Math.max(x1 - x0, y1 - y0));
	return { x: [Math.floor(x0 - m), Math.ceil(x1 + m)], y: [Math.floor(y0 - m), Math.ceil(y1 + m)] };
}

/** Clips the line p + t·d to the box: returns [tMin, tMax] or null. */
export function clipLine(p: Pt, d: Pt, box: Box, tMin = -Infinity, tMax = Infinity): [number, number] | null {
	for (const [k, lo, hi] of [
		[0, box.x[0], box.x[1]],
		[1, box.y[0], box.y[1]],
	] as const) {
		if (d[k] === 0) {
			if (p[k] < lo || p[k] > hi) return null;
		} else {
			let t1 = (lo - p[k]) / d[k];
			let t2 = (hi - p[k]) / d[k];
			if (t1 > t2) [t1, t2] = [t2, t1];
			tMin = Math.max(tMin, t1);
			tMax = Math.min(tMax, t2);
		}
	}
	return tMin <= tMax ? [tMin, tMax] : null;
}

/** The part of the box left of a -> b (Sutherland–Hodgman against one edge). */
export function clipHalfPlane(a: Pt, b: Pt, box: Box): Pt[] {
	const rect: Pt[] = [
		[box.x[0], box.y[0]],
		[box.x[1], box.y[0]],
		[box.x[1], box.y[1]],
		[box.x[0], box.y[1]],
	];
	const side = (p: Pt) => orient(a, b, p);
	const out: Pt[] = [];
	for (let i = 0; i < 4; i++) {
		const p = rect[i];
		const q = rect[(i + 1) % 4];
		const sp = side(p);
		const sq = side(q);
		if (sp >= 0) out.push(p);
		if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) {
			const t = sp / (sp - sq);
			out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
		}
	}
	return out;
}

export function niceStep(span: number, px: number, minPx = 26): number {
	for (const s of [1, 2, 5, 10, 20, 25, 50, 100]) if ((s / span) * px >= minPx) return s;
	return Math.ceil(span / 4);
}
