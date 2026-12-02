/** Demo registry of the segment-tree engine (used by SegTreeDemo.svelte and the gallery page). */
import { buildDemo } from './build';
import { descentDemo } from './descent';
import { iterQueryDemo, updateDemo } from './iterative';
import { lazyDemo } from './lazy';
import { minQueryDemo, sumQueryDemo } from './query';

export const stDemos = {
	build: buildDemo,
	update: updateDemo,
	sum: sumQueryDemo,
	min: minQueryDemo,
	descent: descentDemo,
	lazy: lazyDemo,
	iterative: iterQueryDemo,
} as const;

export type StDemoName = keyof typeof stDemos;
