/**
 * Convex Hull page: the geometry engine's Andrew demo, opened on the CSES 2195 sample, in both policies.
 * Corners only = templates/geometry/convex-hull.cpp `convex_hull`; keep collinear = `convex_hull_boundary`.
 */
import template from '../../../../../templates/geometry/convex-hull.cpp?raw';
import type { EngineDemo } from '../kit/stepper/demo';
import { extractBlock } from '../kit/stepper/demo';
import { convexHull, convexHullDemo } from '../engines/geometry/demos/convex-hull';
import type { GeoFrame, Pt } from '../engines/geometry/types';

/** The sample of CSES 2195 Convex Hull. */
export const SAMPLE: Pt[] = [
	[2, 1],
	[2, 5],
	[3, 3],
	[4, 3],
	[4, 4],
	[6, 3],
];

export const BOUNDARY_CODE = extractBlock(template, 'vector<Point> convex_hull_boundary');

export const hullDemo: EngineDemo<Pt[], GeoFrame> = { ...convexHullDemo, id: 'hull', example: SAMPLE };

export const hullBoundaryDemo: EngineDemo<Pt[], GeoFrame> = {
	...convexHullDemo,
	id: 'hullb',
	code: BOUNDARY_CODE,
	example: SAMPLE,
	run: (p, lang) => convexHull(p, lang, BOUNDARY_CODE, true),
};
