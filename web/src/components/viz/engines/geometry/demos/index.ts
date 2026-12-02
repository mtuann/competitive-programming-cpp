/** Demo registry for the geometry engine. */
import { convexHullDemo } from './convex-hull';
import { pipDemo } from './point-in-polygon';
import { segmentDemo } from './segment-intersection';
import { shoelaceDemo } from './shoelace';

export const geoDemos = {
	'convex-hull': convexHullDemo,
	'segment-intersection': segmentDemo,
	shoelace: shoelaceDemo,
	'point-in-polygon': pipDemo,
} as const;

export type GeoDemoName = keyof typeof geoDemos;
